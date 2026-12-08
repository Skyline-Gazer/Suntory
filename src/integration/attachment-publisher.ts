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

import { copyFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
	type AttachmentPlan,
	type BundleAttachmentEntry,
	planBundleAttachments,
} from "../../scripts/lib/attachment-containment";
import {
	canonicalLocale,
	explicitDeclaredId,
} from "../../scripts/lib/content-identity";

const BUNDLE_INDEX_FILES = new Set(["index.md", "index.mdx", "index.markdown"]);

export type PublishBundleAttachmentsResult = {
	published: Array<{ destination: string; source: string }>;
	deduplicated: AttachmentPlan["deduplicated"];
	bundles: number;
};

/**
 * Read a leaf-bundle markdown file's frontmatter keys without a YAML
 * dependency: only flat `key: value` lines before the closing `---` are
 * inspected. Quoted values are unquoted; anything the strict schema would
 * reject is caught by the regular build's content.config validation, so the
 * publisher only mirrors decisions already enforced at config time.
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
		fields[entry[1]] = entry[2].replace(/^["'](.*)["']$/, "$1");
	}
	return fields;
}

function isProtectedPost(fields: Record<string, string> | null): boolean {
	if (!fields) return true; // unparsable frontmatter: never publish
	for (const key of ["draft", "private", "noindex", "unlisted"]) {
		if (fields[key]?.toLowerCase() === "true") return true;
	}
	return false;
}

/**
 * Locale-qualified id: `<locale>/<id>` when the post's lang differs from the
 * site default (canonical lowercase BCP-47), plain `<id>` otherwise. A
 * malformed lang throws through the same canonicalization the feed gate
 * uses — the publisher never invents a locale.
 */
function qualifyId(
	declaredId: string,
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
		? declaredId
		: `${locale.normalized}/${declaredId}`;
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
			const declaredId = fields ? explicitDeclaredId(fields) : undefined;
			// An explicit id qualifies normally (even on protected posts, so the
			// planner's 0-byte rule decides). No explicit id: protected bundles
			// are skipped (0 bytes either way); public ones fail closed through
			// the planner's qualified-id validation — identity never falls back.
			const qualifiedId =
				declaredId !== undefined
					? qualifyId(declaredId, fields?.lang, defaultLocale, filePath)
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
	for (const file of plan.files) {
		// destination is output-relative `posts/<qualifiedId>/<reference>` and
		// always forward-slash separated; the qualifiedId may itself carry a
		// `/` (locale segment), so the destination is split and re-joined.
		const targetPath = path.join(opts.distDir, ...file.destination.split("/"));
		mkdirSync(path.dirname(targetPath), { recursive: true });
		copyFileSync(file.sourceReal, targetPath);
		published.push({ destination: file.destination, source: file.sourceReal });
	}
	return {
		published,
		deduplicated: plan.deduplicated,
		bundles: entries.filter((entry) => !entry.protectedPost).length,
	};
}
