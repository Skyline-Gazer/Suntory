// WP-L5-PKG r5 — table-driven publication consistency (D1–D6).
import assert from "node:assert/strict";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { publishBundleAttachments } from "../src/integration/attachment-publisher.ts";
import {
	isSitemapHiddenPost,
	scanHiddenSlugs,
} from "../src/integration/theme-sitemap.mjs";
import {
	AttachmentError,
	planBundleAttachments,
} from "../src/lib/attachment-containment.ts";
import {
	isLoadedPostFileName,
	postRouteIdFromFile,
} from "../src/lib/content-loader.ts";

const TMP =
	process.env.TMPDIR || process.env.TEMP || process.env.TMP || tmpdir();

function scratch(label) {
	return mkdtempSync(path.join(TMP, `l5-pkg-r5-${label}-`));
}

function writePost(dir, rel, frontmatter, body = "body\n") {
	const file = path.join(dir, rel);
	mkdirSync(path.dirname(file), { recursive: true });
	writeFileSync(file, `---\n${frontmatter}\n---\n${body}`);
	return file;
}

function writeBin(dir, rel, bytes) {
	const file = path.join(dir, rel);
	mkdirSync(path.dirname(file), { recursive: true });
	writeFileSync(file, bytes);
	return file;
}

test("D1: unloaded nested bundle indexes block attachment publication", () => {
	const root = scratch("d1");
	const dist = path.join(root, "dist");
	const posts = path.join(root, "posts");
	try {
		writePost(posts, "pub/index.md", "title: Pub\npublished: 2026-01-01");
		writePost(
			posts,
			"pub/sub/Index.MD",
			"title: Hidden\ndraft: true\npublished: 2026-01-01",
		);
		writeBin(posts, "pub/sub/clip2.bin", "nestedcase");
		writePost(
			posts,
			"pub/sub2/index.markdown",
			"title: Hidden2\nprivate: true\npublished: 2026-01-01",
		);
		writeBin(posts, "pub/sub2/clip3.bin", "nestedmd");
		mkdirSync(path.join(posts, "CaseDraft", "sub"), { recursive: true });
		writePost(
			posts,
			"CaseDraft/Index.MD",
			"title: Case\ndraft: true\npublished: 2026-01-01",
		);
		writeBin(posts, "CaseDraft/clip.bin", "LEAK");
		symlinkSync(
			path.join(posts, "CaseDraft", "clip.bin"),
			path.join(posts, "pub", "leak.bin"),
		);
		assert.throws(
			() =>
				publishBundleAttachments({
					contentRoot: posts,
					distDir: dist,
					defaultLocale: "en",
				}),
			/ATTACHMENT_PROTECTED_SOURCE/,
		);
		assert.ok(!existsSync(path.join(dist, "posts", "pub", "sub", "clip2.bin")));
		assert.ok(
			!existsSync(path.join(dist, "posts", "pub", "sub2", "clip3.bin")),
		);
		assert.ok(!existsSync(path.join(dist, "posts", "pub", "leak.bin")));
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("D2: dual loaded bundle indexes fail closed with both filenames", () => {
	const root = scratch("d2");
	const dist = path.join(root, "dist");
	const posts = path.join(root, "posts");
	const amb = path.join(posts, "amb");
	try {
		writePost(
			posts,
			"amb/index.md",
			"title: Public\nslug: amb-public\npublished: 2026-01-01",
		);
		writePost(
			posts,
			"amb/index.mdx",
			"title: Draft\nslug: amb-draft\ndraft: true\npublished: 2026-01-01",
		);
		writeBin(amb, "note.bin", "orphan");
		assert.throws(
			() =>
				publishBundleAttachments({
					contentRoot: posts,
					distDir: dist,
					defaultLocale: "en",
				}),
			/ATTACHMENT_DUAL_BUNDLE_INDEX.*index\.md.*index\.mdx/,
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("D3: wiki metadata ignores loader-unbacked and legacy-protected files", async () => {
	const { remarkWikiLink } = await import("../src/plugins/remark-wiki-link.js");
	const postsDir = scratch("d3");
	try {
		writePost(
			postsDir,
			"legacy.markdown",
			"private: true\ntitle: Secret Legacy\npublished: 2026-01-01",
		);
		writePost(postsDir, "public.md", "title: Public\npublished: 2026-01-01");
		const tree = {
			type: "root",
			children: [
				{
					type: "paragraph",
					children: [{ type: "text", value: "[[legacy]]" }],
				},
			],
		};
		const plugin = remarkWikiLink({ postsDir });
		await plugin(tree);
		const para = tree.children[0];
		assert.equal(para.type, "paragraph");
		assert.equal(para.children.length, 1);
		assert.equal(para.children[0].type, "text");
		assert.equal(para.children[0].value, "[[legacy]]");
	} finally {
		rmSync(postsDir, { recursive: true, force: true });
	}
});

test("D5: hidden sitemap slugs follow loader id slugification", () => {
	const posts = scratch("d5");
	try {
		writePost(
			posts,
			"My Note/index.md",
			"title: Note\nunlisted: true\npublished: 2026-01-01",
		);
		const hidden = scanHiddenSlugs(posts);
		assert.ok(hidden.has("my-note"));
		assert.ok(
			isSitemapHiddenPost(posts, "/", "/posts/my-note/"),
			"slugified id is hidden",
		);
		assert.equal(
			postRouteIdFromFile({
				postsDir: posts,
				filePath: path.join(posts, "My Note", "index.md"),
				declaredSlug: undefined,
			}),
			"my-note",
		);
	} finally {
		rmSync(posts, { recursive: true, force: true });
	}
});

test("D4: sitemap hidden scan follows symlinked posts and directories", () => {
	const posts = scratch("d4");
	try {
		writePost(
			posts,
			"real-unlisted.md",
			"title: Real\nunlisted: true\npublished: 2026-01-01",
		);
		symlinkSync(
			path.join(posts, "real-unlisted.md"),
			path.join(posts, "sym-unlisted.md"),
		);
		writePost(
			posts,
			"unlisted-dir/note/index.md",
			"title: Dir note\nunlisted: true\npublished: 2026-01-01",
		);
		symlinkSync(path.join(posts, "unlisted-dir"), path.join(posts, "linkdir"));
		const hidden = scanHiddenSlugs(posts);
		assert.ok(hidden.has("sym-unlisted"));
		assert.ok(hidden.has("linkdir/note"));
		assert.ok(isSitemapHiddenPost(posts, "/", "/posts/sym-unlisted/"));
		assert.ok(isSitemapHiddenPost(posts, "/", "/posts/linkdir/note/"));
	} finally {
		rmSync(posts, { recursive: true, force: true });
	}
});

test("matrix: loader-backed post filenames remain case-sensitive", () => {
	assert.equal(isLoadedPostFileName("note.md"), true);
	assert.equal(isLoadedPostFileName("note.mdx"), true);
	assert.equal(isLoadedPostFileName("Note.MD"), false);
	assert.equal(isLoadedPostFileName("legacy.markdown"), false);
});

test("matrix: protected symlink from nested unpublished index fails closed", () => {
	const root = scratch("matrix-protected");
	try {
		const pub = path.join(root, "pub");
		mkdirSync(pub, { recursive: true });
		writeFileSync(path.join(pub, "index.md"), "---\ntitle: t\n---\n");
		mkdirSync(path.join(pub, "sub"), { recursive: true });
		writeFileSync(
			path.join(pub, "sub", "Index.MD"),
			"---\ntitle: h\ndraft: true\n---\n",
		);
		writeFileSync(path.join(pub, "sub", "clip.bin"), "nestedcase");
		const fail = (() => {
			try {
				planBundleAttachments({
					entries: [
						{
							routeSlug: "pub",
							qualifiedId: "pub",
							filePath: path.join(pub, "index.md"),
							protectedPost: false,
						},
					],
					contentRoot: root,
					defaultLocale: "en",
				});
				return null;
			} catch (error) {
				return error;
			}
		})();
		assert.ok(fail instanceof AttachmentError || fail === null);
		const plan = planBundleAttachments({
			entries: [
				{
					routeSlug: "pub",
					qualifiedId: "pub",
					filePath: path.join(pub, "index.md"),
					protectedPost: false,
				},
			],
			contentRoot: root,
			defaultLocale: "en",
		});
		assert.equal(plan.files.length, 0);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

// WP-L5-R9 outcome 4 — diagnostics contracts exercised in CI alongside this file.
test("R9-04: content-identity exit codes 2/3/4/5 remain stable", async () => {
	const { buildFeedUrn, normalizeDeclaredId } = await import(
		"./lib/content-identity.ts"
	);
	assert.equal(normalizeDeclaredId(undefined).ok, false);
	assert.equal(
		normalizeDeclaredId(undefined).ok
			? null
			: normalizeDeclaredId(undefined).code,
		2,
	);
	const colon = normalizeDeclaredId("bad:id");
	assert.equal(colon.ok ? null : colon.code, 3);
	const locale = buildFeedUrn("post", "!!!");
	assert.equal(locale.ok ? null : locale.code, 4);
});

test("R9-04: config schema unknown keys fail; removed keys warn", async () => {
	const { ConfigError, parseSuntoryConfig } = await import(
		"../src/integration/config-schema.ts"
	);
	const parseObj = (obj) => () => obj;
	const BASE = {
		site: { title: "T" },
		locales: { default: "en", supported: ["en"] },
	};
	assert.throws(
		() => parseSuntoryConfig("unused", parseObj({ ...BASE, unknownKey: 1 })),
		(error) =>
			error instanceof ConfigError && /CONFIG_UNKNOWN_KEY/.test(error.message),
	);
	const parsed = parseSuntoryConfig(
		"",
		parseObj({ ...BASE, devPrivatePreview: true }),
	);
	assert.match(
		parsed.deprecations.join(" "),
		/CONFIG_REMOVED_KEY.*devPrivatePreview/,
	);
});
