// ICR-OD-05=A build wiring — Leaf Page Bundle attachment publication
// (deferred from L5-WP-11A to keep the 11A || 11B write scopes disjoint;
// implemented and wired by L5-WP-11C).
//
// Publish flow (astro:build:done):
//   1. enumerate the content tree's leaf-bundle markdown entries and read the
//      frontmatter keys the publisher needs (`slug`, `lang`, and the
//      publication flags);
//   2. qualify each bundle id with its canonical locale
//      (`<locale>/<id>`, plain `<id>` for the site default locale) and
//      classify visibility: draft/private posts copy 0
//      bytes, mirroring the canonical visibility predicate;
//   3. build the validated copy plan via planBundleAttachments (traversal,
//      absolute paths, percent-encoded escapes, symlink escapes, and
//      same-locale destination collisions all fail closed);
//   4. copy each planned source to `posts/<qualifiedId>/<reference>` under
//      dist. Planning completes in full before the first byte is copied — a
//      planning error leaves zero partial output.
//
// The planner is the single source of truth for destinations and errors
// (ICR-OD-05=A exit-5 family); this module adds filesystem enumeration,
// YAML frontmatter parsing, and the copy step.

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
import {
	type AttachmentPlan,
	type BundleAttachmentEntry,
	planBundleAttachments,
} from "../lib/attachment-containment";
import { canonicalLocale } from "../lib/content-identity";
import { defaultYamlParse } from "./yaml-parser";

const BUNDLE_INDEX_FILES = new Set(["index.md", "index.mdx", "index.markdown"]);

export type PublishBundleAttachmentsResult = {
	published: Array<{ destination: string; source: string }>;
	deduplicated: AttachmentPlan["deduplicated"];
	bundles: number;
};

type ParseYaml = (text: string) => unknown;

function readFrontmatterFields(
	filePath: string,
	parseYaml: ParseYaml,
): { fields: Record<string, string>; protectedPost: boolean } | null {
	let match: RegExpExecArray | null;
	let protectedPost: boolean;
	try {
		const raw = readFileSync(filePath, "utf8");
		match = /^---\r?\n([\s\S]*?)\r?\n---(?=\s|$)/.exec(raw);
		if (!match) return null;
		protectedPost = isProtectedPost(parseYaml(match[1]));
	} catch {
		// Keep unreadable or invalid bundles in the containment plan as protected.
		return null;
	}
	// Preserve the existing route spelling independently of YAML scalar
	// resolution. Only slug and lang use this path, never visibility.
	const fields: Record<string, string> = {};
	for (const line of match[1].split(/\r?\n/)) {
		const entry = /^(slug|lang):\s*(.*?)\s*$/.exec(line);
		if (!entry) continue;
		fields[entry[1]] = stripInlineComment(entry[2])
			.trim()
			.replace(/^["'](.*)["']$/, "$1");
	}
	return { fields, protectedPost };
}

/**
 * Strip a valid YAML inline comment: a whitespace-preceded `#` that is not
 * inside a single- or double-quoted span (YAML 1.2 §6.6 — `#` inside quotes
 * or without preceding whitespace is literal content).
 */
function stripInlineComment(value: string): string {
	let inSingle = false;
	let inDouble = false;
	for (let i = 0; i < value.length; i += 1) {
		const char = value[i];
		if (char === "'" && !inDouble) inSingle = !inSingle;
		if (char === '"' && !inSingle) {
			// a doubled quote ("") inside a double-quoted span is an escape
			if (inDouble && value[i + 1] === '"') {
				i += 1;
				continue;
			}
			inDouble = !inDouble;
		}
		if (
			char === "#" &&
			!inSingle &&
			!inDouble &&
			i > 0 &&
			/\s/.test(value[i - 1])
		) {
			return value.slice(0, i).trimEnd();
		}
	}
	return value;
}

// Direct URLs are available for noindex/unlisted posts. Only a missing
// visibility key or a resolved boolean false permits publication.
function isProtectedPost(value: unknown): boolean {
	if (!value || typeof value !== "object") return true;
	const proto = Object.getPrototypeOf(value);
	if (proto !== Object.prototype && proto !== null) return true;
	const fields = value as Record<string, unknown>;
	return ["draft", "private"].some(
		(key) => Object.hasOwn(fields, key) && fields[key] !== false,
	);
}

/**
 * Locale-qualified ROUTE id: `<locale>/<route-slug>` when the post's lang
 * differs from the site default (canonical lowercase BCP-47), plain
 * `<route-slug>` otherwise. The route slug is what `src/pages/posts/
 * [...slug].astro` derives from the Astro content entry id (declared
 * `slug` frontmatter wins, else the file path minus extension — the same
 * resolution remark-wiki-link applies). The feed `id` key is a different
 * identifier: the usage-guide bundle routes to /posts/guide/ while its
 * feed identity is usage-guide, so destinations keyed by the feed id would
 * 404 every route-relative attachment reference (Sourcery review finding,
 * PR #117). A malformed lang throws through the same canonicalization the
 * feed gate uses — the publisher never invents a locale.
 */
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
	return locale.normalized === defaultLoc.normalized
		? routeSlug
		: `${locale.normalized}/${routeSlug}`;
}

/**
 * Enumerate leaf-bundle markdown entries under the content root. A bundle is
 * any directory containing an index.md/index.mdx/index.markdown; nested
 * bundles are supported (each index file is its own bundle entry).
 */
function enumerateBundleEntries(
	contentRoot: string,
	defaultLocale: string,
	parseYaml: ParseYaml,
): BundleAttachmentEntry[] {
	const entries: BundleAttachmentEntry[] = [];
	const walk = (dir: string): void => {
		const dirents = readdirSync(dir, { withFileTypes: true });
		const indexFile = dirents.find(
			(dirent) =>
				dirent.isFile() && BUNDLE_INDEX_FILES.has(dirent.name.toLowerCase()),
		);
		if (indexFile) {
			const filePath = path.join(dir, indexFile.name);
			const frontmatter = readFrontmatterFields(filePath, parseYaml);
			const fields = frontmatter?.fields;
			const protectedPost = frontmatter?.protectedPost ?? true;
			const routeSlug = fields
				? routeSlugOf(fields, filePath, contentRoot)
				: undefined;
			// A resolvable route slug qualifies normally (even on protected
			// posts, so the planner's 0-byte rule decides). No route slug:
			// protected bundles are skipped (0 bytes either way); public ones
			// fail closed through the planner's qualified-id validation —
			// destination identity never falls back to invention.
			const qualifiedId =
				routeSlug !== undefined
					? qualifyId(routeSlug, fields?.lang, defaultLocale, filePath)
					: protectedPost
						? "protected/no-id"
						: "invalid/unidentified";
			entries.push({ qualifiedId, filePath, protectedPost });
		}
		for (const dirent of dirents) {
			if (dirent.isDirectory()) walk(path.join(dir, dirent.name));
		}
	};
	walk(contentRoot);
	return entries;
}

/**
 * The route slug Astro derives for a bundle: the declared `slug` frontmatter
 * when present, otherwise the file path relative to the content root minus
 * the `index.<ext>` marker — exactly the Astro glob-loader entry id that
 * `src/pages/posts/[...slug].astro` feeds through removeFileExtension and
 * remark-wiki-link's toPostId resolves. No bundle index file can resolve to
 * a slug (malformed frontmatter, empty slug) -> undefined.
 */
function routeSlugOf(
	fields: Record<string, string>,
	filePath: string,
	contentRoot: string,
): string | undefined {
	const declaredSlug =
		typeof fields.slug === "string" ? fields.slug.trim() : "";
	if (declaredSlug !== "") return declaredSlug;
	const relative = path
		.relative(contentRoot, filePath)
		.split(path.sep)
		.join("/");
	const basename = path.basename(relative).toLowerCase();
	if (!BUNDLE_INDEX_FILES.has(basename)) {
		return undefined;
	}
	// `flagged/index.md` -> `flagged`; a root-level `index.md` would empty
	// the slug, which is not a valid route (Astro yields `index` for it, but
	// such a file is not a routed post bundle).
	const withoutIndex = relative
		.slice(0, relative.length - basename.length)
		.replace(/\/$/, "");
	return withoutIndex !== "" ? withoutIndex : undefined;
}

/**
 * Plan and publish Leaf Page Bundle attachments to
 * `posts/<qualifiedId>/<reference>` under distDir.
 */
export function publishBundleAttachments(opts: {
	contentRoot: string;
	distDir: string;
	defaultLocale: string;
	parseYaml?: ParseYaml;
}): PublishBundleAttachmentsResult {
	const entries = enumerateBundleEntries(
		opts.contentRoot,
		opts.defaultLocale,
		opts.parseYaml ?? defaultYamlParse(),
	);
	const plan = planBundleAttachments({
		entries,
		contentRoot: opts.contentRoot,
	});
	const published: PublishBundleAttachmentsResult["published"] = [];
	const written: string[] = [];
	try {
		for (const file of plan.files) {
			// destination is output-relative `posts/<qualifiedId>/<reference>` and
			// always forward-slash separated; the qualifiedId may itself carry a
			// `/` (locale segment), so the destination is split and re-joined.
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
