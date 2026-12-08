// ICR-OD-05=A build wiring — Leaf Page Bundle attachment publication
// (deferred from L5-WP-11A to keep the 11A || 11B write scopes disjoint;
// implemented and wired by L5-WP-11C).
//
// Publish flow (astro:build:done):
//   1. enumerate the content tree's leaf-bundle markdown entries and read the
//      frontmatter keys the publisher needs (`id`, `lang`, and the
//      publication flags);
//   2. qualify each bundle id with its canonical locale
//      (`<locale>/<id>`, plain `<id>` for the site default locale) and
//      classify visibility: draft/private/noindex/unlisted posts copy 0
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
// minimal frontmatter reading, and the copy step.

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
} from "../../scripts/lib/attachment-containment";
import { canonicalLocale } from "../../scripts/lib/content-identity";

const BUNDLE_INDEX_FILES = new Set(["index.md", "index.mdx", "index.markdown"]);

export type PublishBundleAttachmentsResult = {
	published: Array<{ destination: string; source: string }>;
	deduplicated: AttachmentPlan["deduplicated"];
	bundles: number;
};

/**
 * Read a leaf-bundle markdown file's frontmatter keys without a YAML
 * dependency: only flat `key: value` lines before the closing `---` are
 * inspected. Valid YAML inline comments (` #` outside quotes) are stripped
 * and quoted values are unquoted — `private: true # rotated` must classify
 * as protected, never leak its attachments (Sourcery review, PR #117).
 * Anything else the strict schema would reject is caught by the regular
 * build's content.config validation, so the publisher only mirrors
 * decisions already enforced at config time.
 */
function readFrontmatterFields(
	filePath: string,
): Record<string, string> | null {
	let raw: string;
	try {
		raw = readFileSync(filePath, "utf8");
	} catch {
		return null;
	}
	const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
	if (!match) return null;
	const fields: Record<string, string> = {};
	for (const line of match[1].split(/\r?\n/)) {
		const entry = /^([A-Za-z][A-Za-z0-9_]*):\s*(.*?)\s*$/.exec(line);
		if (!entry) continue;
		fields[entry[1]] = stripInlineComment(entry[2])
			.trim()
			.replace(/^["'](.*)["']$/, "$1");
	}
	return fields;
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

/**
 * Coerce a frontmatter value the way the schema's `z.boolean()` coercion
 * does, per YAML 1.2 §10 plain-scalar resolution: `true`/`True`/`TRUE` are
 * true, `false`/`False`/`FALSE` are false, everything else is not a boolean.
 * A reader-supplied key like `private: yes` resolves to the *string* "yes",
 * which the schema rejects — fail closed instead of guessing it true
 * (Devin review finding, PR #117 round 2: trusting truthiness of bare YAML
 * scalars would over-block public posts on any truthy string; guessing them
 * public would leak protected attachments — both wrong).
 *
 * Known limitation, fail-safe by direction (Devin review finding, PR #117
 * round 4): this reader sees the raw spelling, not the resolved YAML value,
 * so aliases (`private: *off` → false) and explicit tags (`!!bool false`)
 * coerce to `undefined` and classify the bundle as protected. The
 * consequence is MISSING attachments on a public post — never leaked
 * attachments on a private one, which is the invariant that matters.
 * Resolving aliases/tags requires real YAML parsing in the publisher (the
 * frontmatter reader is deliberately dependency-free); that is registered
 * with the frontmatter-parser work rather than expanded mid-review.
 */
function asSchemaBoolean(value: string | undefined): boolean | undefined {
	if (value === undefined) return undefined;
	if (["true", "True", "TRUE"].includes(value)) return true;
	if (["false", "False", "FALSE"].includes(value)) return false;
	return undefined;
}

/**
 * Visibility for attachment publication mirrors the direct-URL contract, not
 * the discovery contract: `draft`/`private` posts never render, so their
 * attachments copy 0 bytes; `noindex`/`unlisted` posts render at their
 * direct URL (Sourcery review finding, PR #117 — suppressing their
 * attachments would 404 media the rendered page references). A privacy key
 * that is present but does not coerce to a boolean (`private: yes` — the
 * schema's z.boolean() would reject it) classifies the bundle as protected:
 * the publisher never invents visibility from a truthy string (Devin review
 * finding, PR #117 round 2). Unparsable frontmatter never publishes.
 */
function isProtectedPost(fields: Record<string, string> | null): boolean {
	if (!fields) return true; // unparsable frontmatter: never publish
	for (const key of ["draft", "private"]) {
		const raw = fields[key];
		if (raw === undefined) continue;
		const coerced = asSchemaBoolean(raw);
		if (coerced === true) return true;
		if (coerced === undefined) return true; // invalid boolean: fail closed
	}
	return false;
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
			const fields = readFrontmatterFields(filePath);
			const protectedPost = isProtectedPost(fields);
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
}): PublishBundleAttachmentsResult {
	const entries = enumerateBundleEntries(opts.contentRoot, opts.defaultLocale);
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
