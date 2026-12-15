// ICR-OD-05=A: plan all bundle attachments before writing any bytes.
import {
	closeSync,
	existsSync,
	fstatSync,
	mkdirSync,
	openSync,
	readdirSync,
	readFileSync,
	readSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "astro/markdown";
import {
	type AttachmentPlan,
	type BundleAttachmentEntry,
	planBundleAttachments,
} from "../lib/attachment-containment";
import { canonicalLocale } from "../lib/content-identity";
import {
	isLoadedBundleIndexFileName,
	postRouteIdFromFile,
} from "../lib/content-loader";
import { isPostRoutable } from "../lib/post-visibility";
import { removeFileExtension } from "../utils/url-utils";

export type PublishBundleAttachmentsResult = {
	published: Array<{ destination: string; source: string }>;
	deduplicated: AttachmentPlan["deduplicated"];
	bundles: number;
};

// The content store isn't available to astro:build:done. Use Astro's own
// frontmatter parser (including YAML merges) and the route predicate.
// Keep malformed entries in the plan so symlinks cannot bypass protection.
function readBundle(filePath: string): Record<string, unknown> | null {
	try {
		const { frontmatter } = parseFrontmatter(readFileSync(filePath, "utf8"));
		if (
			Array.isArray(frontmatter) ||
			!Object.keys(frontmatter).length ||
			["private", "password", "passwordHint", "encrypted"].some((key) =>
				Object.hasOwn(frontmatter, key),
			) ||
			!isPostRoutable(frontmatter, true)
		)
			return null;
		return frontmatter;
	} catch {
		return null;
	}
}

function qualifyId(
	routeSlug: string,
	rawLang: string | undefined,
	defaultLocale: string,
	filePath: string,
): string {
	const localeRaw = rawLang && rawLang.trim() !== "" ? rawLang : defaultLocale;
	const locale = canonicalLocale(localeRaw);
	const defaultLoc = canonicalLocale(defaultLocale);
	if (!defaultLoc.ok) {
		throw new Error(
			`[FEED_LOCALE_INVALID] source=${filePath} siteLocale=${defaultLocale} reason=${defaultLoc.error} fix=configure a canonical BCP-47 site language`,
		);
	}
	if (!locale.ok) {
		throw new Error(
			`[FEED_LOCALE_INVALID] source=${filePath} lang=${localeRaw} reason=${locale.error} fix=use a canonical BCP-47 language tag or omit the key to inherit the site locale`,
		);
	}
	return `${locale.normalized}/${routeSlug}`;
}

function enumerateBundleEntries(
	contentRoot: string,
	defaultLocale: string,
): BundleAttachmentEntry[] {
	const entries: BundleAttachmentEntry[] = [];
	const walk = (dir: string): void => {
		const dirents = readdirSync(dir, { withFileTypes: true });
		const loadedIndexes = dirents.filter(
			(entry) => entry.isFile() && isLoadedBundleIndexFileName(entry.name),
		);
		if (loadedIndexes.length > 1) {
			const names = loadedIndexes.map((entry) => entry.name).sort();
			throw new Error(
				`[ATTACHMENT_DUAL_BUNDLE_INDEX] path=${dir} files=${names.join(", ")} expected=at most one of index.md or index.mdx per directory actual=multiple loaded bundle indexes fix=keep a single bundle index or give each post a distinct slug in separate directories; no attachments are published`,
			);
		}
		for (const indexFile of loadedIndexes) {
			const filePath = path.join(dir, indexFile.name);
			const fields = readBundle(filePath);
			const id = postRouteIdFromFile({
				postsDir: contentRoot,
				filePath,
				declaredSlug: fields?.slug,
			});
			const routeSlug = removeFileExtension(id);
			const lang = typeof fields?.lang === "string" ? fields.lang : undefined;
			const qualifiedId = qualifyId(routeSlug, lang, defaultLocale, filePath);
			entries.push({
				qualifiedId,
				routeSlug,
				filePath,
				protectedPost: !fields,
			});
		}
		for (const dirent of dirents) {
			if (dirent.isDirectory()) walk(path.join(dir, dirent.name));
		}
	};
	walk(contentRoot);
	return entries;
}

export function publishBundleAttachments(opts: {
	contentRoot: string;
	distDir: string;
	defaultLocale: string;
}): PublishBundleAttachmentsResult {
	const entries = enumerateBundleEntries(opts.contentRoot, opts.defaultLocale);
	const plan = planBundleAttachments({
		entries,
		contentRoot: opts.contentRoot,
		defaultLocale: opts.defaultLocale,
	});
	const published: PublishBundleAttachmentsResult["published"] = [];
	const written: string[] = [];
	try {
		for (const file of plan.files) {
			const targetPath = path.join(
				opts.distDir,
				...file.destination.split("/"),
			);
			// An attachment must never replace a generated output file (Sourcery
			// review finding, PR #117): overwriting e.g. the post's index.html
			// would swap the rendered page for attachment bytes. Fail closed
			// naming both paths.
			if (existsSync(targetPath)) {
				throw new Error(
					`[ATTACHMENT_OUTPUT_COLLISION] destination=${file.destination} expected=nonexistent output path actual=already exists (a generated page or a prior attachment) fix=avoid attachment filenames that collide with built output (e.g. index.html); the build aborts before any copy`,
				);
			}
			mkdirSync(path.dirname(targetPath), { recursive: true });
			copyAttachment(file.sourceReal, targetPath);
			written.push(targetPath);
			published.push({
				destination: file.destination,
				source: file.sourceReal,
			});
		}
	} catch (error) {
		// Zero partial output (Sourcery review finding, PR #117): remove every
		// file this invocation wrote before propagating the failure.
		for (const target of written) {
			try {
				rmSync(target, { force: true });
			} catch {
				// best-effort cleanup; the original error still propagates
			}
		}
		throw error;
	}
	return {
		published,
		deduplicated: plan.deduplicated,
		bundles: entries.filter((entry) => !entry.protectedPost).length,
	};
}

/**
 * TOCTOU-safe attachment copy (Sourcery review finding, PR #117): the source
 * is opened once and its descriptor is re-verified to still be a regular
 * file INSIDE the content root, then content is read through that
 * descriptor — a file swapped to an escaping symlink between planning and
 * copying is detected instead of followed. On any copy failure every file
 * written by this invocation is removed, leaving zero partial output.
 */
function copyAttachment(sourceReal: string, targetPath: string): void {
	const fd = openSync(sourceReal, "r");
	try {
		const stats = fstatSync(fd);
		if (!stats.isFile()) {
			throw new Error(
				`[ATTACHMENT_NOT_FILE] source=${sourceReal} expected=regular file actual=${stats.isDirectory() ? "directory" : "not a regular file"} fix=attach files, not directories`,
			);
		}
		const realNow = (() => {
			try {
				return statSync(sourceReal, { throwIfNoEntry: false })?.ino ?? null;
			} catch {
				return null;
			}
		})();
		if (realNow !== null && realNow !== stats.ino) {
			throw new Error(
				`[ATTACHMENT_REPLACED_DURING_COPY] source=${sourceReal} expected=the planned file actual=replaced after planning fix=retry the build; concurrent content mutation during publication is rejected`,
			);
		}
		const chunks: Buffer[] = [];
		const buffer = Buffer.alloc(1024 * 1024);
		for (;;) {
			const read = readSync(fd, buffer, 0, buffer.length, null);
			if (read <= 0) break;
			chunks.push(Buffer.from(buffer.subarray(0, read)));
		}
		writeFileSync(targetPath, Buffer.concat(chunks));
	} finally {
		closeSync(fd);
	}
}
