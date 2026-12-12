// L5-WP-11A TDD case 2 (ICR-OD-05=A): locale-qualified Leaf Page Bundle
// attachment containment.
//
// Drives src/lib/attachment-containment.ts against synthetic bundles in
// tmpdirs:
//   - distinct localized leaf bundles sharing an `id` and attachment filename
//     plan cleanly to locale-qualified destinations without collision;
//   - same-locale collisions, `../` traversal, absolute paths,
//     percent-encoded escapes, and symlinks pointing outside the content
//     root all fail closed;
//   - draft/legacy (protected) posts copy 0 bytes.

import assert from "node:assert/strict";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { publishBundleAttachments } from "../src/integration/attachment-publisher.ts";
import {
	AttachmentError,
	isSafeAttachmentReference,
	planBundleAttachments,
} from "../src/lib/attachment-containment.ts";

function tempRoot(label) {
	return mkdtempSync(path.join(tmpdir(), `suntory-attach-${label}-`));
}

function makeBundle(root, localeDir, bundleName, files) {
	const bundle = path.join(root, localeDir, bundleName);
	mkdirSync(bundle, { recursive: true });
	writeFileSync(path.join(bundle, "index.md"), "---\ntitle: t\n---\nbody\n");
	for (const [name, content] of Object.entries(files)) {
		const target = path.join(bundle, name);
		mkdirSync(path.dirname(target), { recursive: true });
		writeFileSync(target, content);
	}
	return bundle;
}

function entry(root, localeDir, bundleName, qualifiedId, opts = {}) {
	return {
		routeSlug: qualifiedId,
		qualifiedId,
		filePath: path.join(root, localeDir, bundleName, "index.md"),
		protectedPost: opts.protectedPost === true,
	};
}

function failureOf(fn) {
	let plan;
	try {
		plan = fn();
	} catch (error) {
		assert.ok(
			error instanceof AttachmentError,
			`expected AttachmentError, got: ${error}`,
		);
		return {
			code: error.code,
			message: error.message,
			paths: error.sourcePaths,
		};
	}
	assert.fail(
		`expected the call to fail closed, received ${JSON.stringify(plan)}`,
	);
}

test("localized bundles sharing an id and filename plan to locale-qualified destinations", () => {
	const root = tempRoot("locale-ok");
	try {
		makeBundle(root, "zh-cn", "hero", { "photo.png": "ZH" });
		makeBundle(root, "ja", "hero", { "photo.png": "JA" });
		const plan = planBundleAttachments({
			entries: [
				entry(root, "zh-cn", "hero", "hero", {}),
				entry(root, "ja", "hero", "ja/hero", {}),
			],
			contentRoot: root,
		});
		const destinations = plan.files.map((f) => f.destination).sort();
		// Default-locale posts keep an unqualified id; non-default locales are
		// qualified by their locale segment (mirroring the route scheme).
		assert.deepEqual(destinations, [
			"posts/hero/photo.png",
			"posts/ja/hero/photo.png",
		]);
		assert.equal(plan.files.length, 2);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("protected (draft/legacy/legacy) bundles plan 0 bytes", () => {
	const root = tempRoot("protected");
	try {
		makeBundle(root, ".", "secret", { "leak.png": "SECRET" });
		const plan = planBundleAttachments({
			entries: [entry(root, ".", "secret", "secret", { protectedPost: true })],
			contentRoot: root,
		});
		assert.equal(plan.files.length, 0);
		assert.equal(plan.deduplicated.length, 0);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("same-locale destination collisions fail closed naming both sources", () => {
	const root = tempRoot("same-locale");
	try {
		makeBundle(root, ".", "first", { "photo.png": "A" });
		makeBundle(root, ".", "second", { "photo.png": "B" });
		const result = failureOf(() =>
			planBundleAttachments({
				entries: [
					entry(root, ".", "first", "dup-id", {}),
					entry(root, ".", "second", "dup-id", {}),
				],
				contentRoot: root,
			}),
		);
		assert.equal(result.code, "ATTACHMENT_COLLISION");
		assert.match(result.message, /ATTACHMENT_COLLISION/);
		assert.ok(result.message.includes("first"), result.message);
		assert.ok(result.message.includes("second"), result.message);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("case-only destination collisions fail closed (case-insensitive filesystems)", () => {
	const root = tempRoot("case-collision");
	try {
		makeBundle(root, ".", "lower", { "photo.png": "A" });
		makeBundle(root, ".", "upper", { "Photo.png": "B" });
		const result = failureOf(() =>
			planBundleAttachments({
				entries: [
					entry(root, ".", "lower", "post", {}),
					entry(root, ".", "upper", "post", {}),
				],
				contentRoot: root,
			}),
		);
		assert.equal(result.code, "ATTACHMENT_COLLISION");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("lexical `../` traversal in a filename fails closed", () => {
	const root = tempRoot("traversal");
	try {
		// A bundle directory cannot literally contain a `..` named file, so the
		// lexical predicate is exercised directly (the plan-time scan would
		// reject the same reference if it arrived via explicit frontmatter).
		const result = isSafeAttachmentReference("../outside.png");
		assert.equal(result.ok, false);
		assert.equal(result.ok ? null : result.code, "ATTACHMENT_TRAVERSAL");
		assert.doesNotThrow(() => {
			const plan = planBundleAttachments({ entries: [], contentRoot: root });
			assert.equal(plan.files.length, 0);
		});
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("absolute attachment paths fail closed", () => {
	assert.equal(isSafeAttachmentReference("/etc/passwd").ok, false);
	assert.equal(isSafeAttachmentReference("C:\\win\\evil.png").ok, false);
	assert.equal(isSafeAttachmentReference("//host/share.png").ok, false);
	const absolute = isSafeAttachmentReference("/etc/passwd");
	assert.equal(absolute.ok ? null : absolute.code, "ATTACHMENT_ABSOLUTE");
});

test("percent-encoded escapes fail closed", () => {
	const encoded = isSafeAttachmentReference("%2e%2e/evil.png");
	assert.equal(encoded.ok, false);
	assert.equal(encoded.ok ? null : encoded.code, "ATTACHMENT_ENCODED_ESCAPE");
	const nul = isSafeAttachmentReference("a%00b.png");
	assert.equal(nul.ok ? null : nul.code, "ATTACHMENT_ENCODED_ESCAPE");
	const backslash = isSafeAttachmentReference("a%5cb.png");
	assert.equal(
		backslash.ok ? null : backslash.code,
		"ATTACHMENT_ENCODED_ESCAPE",
	);
	// A literal percent that is not an escape stays legal.
	assert.ok(isSafeAttachmentReference("100%_chart.png").ok);
});

test("symlinks pointing outside the content root fail closed", () => {
	const root = tempRoot("symlink-escape");
	const outside = tempRoot("outside");
	try {
		writeFileSync(path.join(outside, "external.png"), "EXTERNAL");
		makeBundle(root, ".", "linked", {});
		symlinkSync(
			path.join(outside, "external.png"),
			path.join(root, "linked", "escape.png"),
		);
		const result = failureOf(() =>
			planBundleAttachments({
				entries: [entry(root, ".", "linked", "linked", {})],
				contentRoot: root,
			}),
		);
		assert.equal(result.code, "ATTACHMENT_SYMLINK_ESCAPE");
		assert.match(result.message, /ATTACHMENT_SYMLINK_ESCAPE/);
		// The external file is untouched.
		assert.ok(existsSync(path.join(outside, "external.png")));
		assert.equal(
			planBundleAttachments({
				entries: [
					entry(root, ".", "linked", "linked", { protectedPost: true }),
				],
				contentRoot: root,
			}).files.length,
			0,
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(outside, { recursive: true, force: true });
	}
});

test("contained symlinks inside the content root plan cleanly", () => {
	const root = tempRoot("symlink-contained");
	try {
		makeBundle(root, ".", "assets", { "real.png": "REAL" });
		makeBundle(root, ".", "linked", {});
		symlinkSync(
			path.join(root, "assets", "real.png"),
			path.join(root, "linked", "link.png"),
		);
		const plan = planBundleAttachments({
			entries: [entry(root, ".", "linked", "linked", {})],
			contentRoot: root,
		});
		assert.equal(plan.files.length, 1);
		assert.equal(plan.files[0].destination, "posts/linked/link.png");
		assert.equal(
			plan.files[0].sourceReal,
			path.join(root, "assets", "real.png"),
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("symlinked bundle directory roots fail closed", () => {
	const root = tempRoot("symlink-root");
	const outside = tempRoot("outside-root");
	try {
		makeBundle(outside, ".", "real-bundle", { "photo.png": "X" });
		symlinkSync(path.join(outside, "real-bundle"), path.join(root, "aliased"));
		const result = failureOf(() =>
			planBundleAttachments({
				entries: [
					{
						routeSlug: "aliased",
						qualifiedId: "aliased",
						filePath: path.join(root, "aliased", "index.md"),
						protectedPost: false,
					},
				],
				contentRoot: root,
			}),
		);
		assert.equal(result.code, "ATTACHMENT_BUNDLE_ROOT");
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(outside, { recursive: true, force: true });
	}
});

test("missing attachment files fail closed (dangling reference)", () => {
	const root = tempRoot("missing");
	try {
		// A dangling symlink inside the bundle reaches the ATTACHMENT_MISSING
		// path: lstat sees the entry but realpath cannot resolve it (Sourcery
		// review finding, PR #112 — the previous fixture built an empty bundle
		// and only asserted the vacuous 0-file plan).
		makeBundle(root, ".", "dangling", {});
		symlinkSync(
			path.join(root, "dangling", "never-committed.bin"),
			path.join(root, "dangling", "ghost.bin"),
		);
		const result = failureOf(() =>
			planBundleAttachments({
				entries: [entry(root, ".", "dangling", "dangling", {})],
				contentRoot: root,
			}),
		);
		assert.equal(result.code, "ATTACHMENT_MISSING");
		assert.match(result.message, /ghost\.bin/);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("empty bundle directories plan zero files (vacuous-case guard)", () => {
	const root = tempRoot("empty-bundle");
	try {
		makeBundle(root, ".", "empty-bundle", {});
		const plan = planBundleAttachments({
			entries: [entry(root, ".", "empty-bundle", "empty-bundle", {})],
			contentRoot: root,
		});
		assert.equal(plan.files.length, 0);
		assert.equal(plan.deduplicated.length, 0);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("plan is deterministic across runs", () => {
	const root = tempRoot("determinism");
	try {
		makeBundle(root, ".", "post", { "b.bin": "B", "a.bin": "A" });
		const first = planBundleAttachments({
			entries: [entry(root, ".", "post", "post", {})],
			contentRoot: root,
		});
		const second = planBundleAttachments({
			entries: [entry(root, ".", "post", "post", {})],
			contentRoot: root,
		});
		assert.deepEqual(
			first.files.map((f) => f.destination),
			second.files.map((f) => f.destination),
		);
		assert.deepEqual(
			first.files.map((f) => f.destination),
			["posts/post/a.bin", "posts/post/b.bin"],
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

// Regression coverage for PR #112 review findings (Sourcery:266,
// Sourcery Unicode collision, CodeRabbit file-vs-directory collision):

test("nested bundle subdirectories are enumerated with relative paths preserved", () => {
	const root = tempRoot("nested");
	try {
		makeBundle(root, ".", "post", {
			"assets/img/deep/photo.png": "IMG",
			"docs/readme.txt": "DOC",
		});
		const plan = planBundleAttachments({
			entries: [entry(root, ".", "post", "post", {})],
			contentRoot: root,
		});
		assert.deepEqual(plan.files.map((f) => f.destination).sort(), [
			"posts/post/assets/img/deep/photo.png",
			"posts/post/docs/readme.txt",
		]);
		assert.deepEqual(plan.files.map((f) => f.reference).sort(), [
			"assets/img/deep/photo.png",
			"docs/readme.txt",
		]);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("nested markdown at any depth is never planned as an attachment", () => {
	const root = tempRoot("nested-md");
	try {
		makeBundle(root, ".", "post", { "notes/appendix.md": "# appendix" });
		const plan = planBundleAttachments({
			entries: [entry(root, ".", "post", "post", {})],
			contentRoot: root,
		});
		assert.equal(plan.files.length, 0);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("file-versus-directory destination collisions fail closed", () => {
	const root = tempRoot("file-dir");
	try {
		makeBundle(root, ".", "first", { "photo.png": "A" });
		makeBundle(root, ".", "second", { "photo.png/meta.txt": "B" });
		const result = failureOf(() =>
			planBundleAttachments({
				entries: [
					entry(root, ".", "first", "dup-id", {}),
					entry(root, ".", "second", "dup-id", {}),
				],
				contentRoot: root,
			}),
		);
		assert.equal(result.code, "ATTACHMENT_COLLISION");
		assert.match(result.message, /conflicts=/);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("NFC-equivalent destination names collide (normalization-insensitive FS)", () => {
	const root = tempRoot("nfc");
	try {
		// Composed é vs decomposed e + combining accent.
		makeBundle(root, ".", "first", { "café.png": "A" });
		makeBundle(root, ".", "second", { "café.png": "B" });
		const result = failureOf(() =>
			planBundleAttachments({
				entries: [
					entry(root, ".", "first", "dup-id", {}),
					entry(root, ".", "second", "dup-id", {}),
				],
				contentRoot: root,
			}),
		);
		assert.equal(result.code, "ATTACHMENT_COLLISION");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
// ---------------------------------------------------------------------------
// publishBundleAttachments (L5-WP-11C build wiring, Sourcery review PR #117):
// enumeration, visibility mirroring, route-slug destinations, and the
// filesystem copy contract.
// ---------------------------------------------------------------------------

function publisherTree(label) {
	const root = mkdtempSync(path.join(tmpdir(), `suntory-pub-${label}-`));
	const dist = mkdtempSync(path.join(tmpdir(), `suntory-dist-${label}-`));
	return { root, dist };
}

function writeBundle(root, bundlePath, frontmatter, files = []) {
	const dir = path.join(root, "src", "content", "posts", bundlePath);
	mkdirSync(dir, { recursive: true });
	writeFileSync(path.join(dir, "index.md"), `---\n${frontmatter}\n---\nbody\n`);
	for (const [name, content] of files) {
		const target = path.join(dir, name);
		mkdirSync(path.dirname(target), { recursive: true });
		writeFileSync(target, content);
	}
}

test("published attachments land under the ROUTE slug, not the feed id", () => {
	const { root, dist } = publisherTree("route-slug");
	try {
		// declared slug differs from the feed id: route is /posts/guide/,
		// feed identity is usage-guide (the PR #117 finding).
		writeBundle(
			root,
			"guide",
			"id: usage-guide\nslug: guide\ntitle: t\npublished: 2026-01-01",
			[["photo.png", "PNGDATA"]],
		);
		const result = publishBundleAttachments({
			contentRoot: path.join(root, "src", "content", "posts"),
			distDir: dist,
			defaultLocale: "en",
		});
		assert.ok(
			existsSync(path.join(dist, "posts", "guide", "photo.png")),
			"destination must follow the route slug",
		);
		assert.ok(
			!existsSync(path.join(dist, "posts", "usage-guide")),
			"the feed id must not mint a destination",
		);
		assert.deepEqual(
			result.published.map((p) => p.destination),
			["posts/guide/photo.png"],
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("noindex/unlisted bundles publish attachments (direct-URL contract)", () => {
	const { root, dist } = publisherTree("noindex");
	try {
		writeBundle(
			root,
			"flagged",
			"id: flagged\ntitle: t\npublished: 2026-01-01\nnoindex: true",
			[["media.png", "MEDIA"]],
		);
		const result = publishBundleAttachments({
			contentRoot: path.join(root, "src", "content", "posts"),
			distDir: dist,
			defaultLocale: "en",
		});
		assert.ok(
			existsSync(path.join(dist, "posts", "flagged", "media.png")),
			"noindex posts render at their direct URL, so attachments ship",
		);
		assert.equal(result.published.length, 1);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("draft/legacy bundles copy 0 bytes", () => {
	const { root, dist } = publisherTree("protected");
	try {
		writeBundle(
			root,
			"drafty",
			"id: drafty\ntitle: t\npublished: 2026-01-01\ndraft: true",
			[["secret.png", "SECRET"]],
		);
		writeBundle(
			root,
			"privy",
			"id: privy\ntitle: t\npublished: 2026-01-01\nprivate: true",
			[["secret2.png", "SECRET2"]],
		);
		const result = publishBundleAttachments({
			contentRoot: path.join(root, "src", "content", "posts"),
			distDir: dist,
			defaultLocale: "en",
		});
		assert.equal(result.published.length, 0);
		assert.ok(!existsSync(path.join(dist, "posts", "drafty")));
		assert.ok(!existsSync(path.join(dist, "posts", "privy")));
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("inline YAML comments on protected flags do not leak attachments", () => {
	const { root, dist } = publisherTree("inline-comment");
	try {
		// `private: true # rotated 2026` is a valid YAML boolean with an
		// inline comment; a naive value parser would read "true # rotated
		// 2026" and classify the post as public (PR #117 finding).
		writeBundle(
			root,
			"commented",
			"id: commented\ntitle: t\npublished: 2026-01-01\nprivate: true # rotated 2026",
			[["leak.png", "SHOULD-NOT-SHIP"]],
		);
		const result = publishBundleAttachments({
			contentRoot: path.join(root, "src", "content", "posts"),
			distDir: dist,
			defaultLocale: "en",
		});
		assert.equal(result.published.length, 0);
		assert.ok(!existsSync(path.join(dist, "posts", "commented")));
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("draft and legacy fields fail closed regardless of scalar spelling", () => {
	const { root, dist } = publisherTree("coercion");
	try {
		// YAML 1.2 §10: `True`/`TRUE` are true; `false` is false; a bare
		// truthy *string* like `yes` is not a boolean — the schema rejects
		// it, so the build fails before attachments matter, and guessing
		// `yes` public would leak the bundle (Devin review finding, PR #117
		// round 2). Both protected keys are exercised.
		writeBundle(
			root,
			"true-upper",
			"id: true-upper\ntitle: t\npublished: 2026-01-01\nprivate: True",
			[["a.png", "A"]],
		);
		writeBundle(
			root,
			"all-caps",
			"id: all-caps\ntitle: t\npublished: 2026-01-01\ndraft: TRUE",
			[["b.png", "B"]],
		);
		writeBundle(
			root,
			"explicit-false",
			"id: explicit-false\ntitle: t\npublished: 2026-01-01\nprivate: false",
			[["c.png", "C"]],
		);
		writeBundle(
			root,
			"bare-yes-string",
			"id: bare-yes-string\ntitle: t\npublished: 2026-01-01\nprivate: yes",
			[["d.png", "D"]],
		);
		let threw = null;
		try {
			publishBundleAttachments({
				contentRoot: path.join(root, "src", "content", "posts"),
				distDir: dist,
				defaultLocale: "en",
			});
		} catch (error) {
			threw = error;
		}
		// the publisher runs plan-only to completion: the `yes` bundle classifies
		// as protected (0 bytes) instead of leaking; nothing throws
		assert.equal(threw, null, "publication must not throw on a public tree");
		assert.ok(!existsSync(path.join(dist, "posts", "bare-yes-string")));
		// Even a resolved false on the removed key must stay protected.
		assert.ok(!existsSync(path.join(dist, "posts", "explicit-false", "c.png")));
		assert.ok(!existsSync(path.join(dist, "posts", "true-upper")));
		assert.ok(!existsSync(path.join(dist, "posts", "all-caps")));
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("localized attachments follow their respective page paths", () => {
	const { root, dist } = publisherTree("locale");
	try {
		writeBundle(
			root,
			"my-bundle",
			"id: my-bundle\ntitle: t\npublished: 2026-01-01\nlang: zh-CN",
			[["photo.png", "ZH"]],
		);
		writeBundle(
			root,
			"en/my-bundle",
			"id: my-bundle\ntitle: t\npublished: 2026-01-01\nlang: en",
			[["photo.png", "EN"]],
		);
		const result = publishBundleAttachments({
			contentRoot: path.join(root, "src", "content", "posts"),
			distDir: dist,
			defaultLocale: "en",
		});
		const zh = readFileSync(
			path.join(dist, "posts", "my-bundle", "photo.png"),
			"utf8",
		);
		const en = readFileSync(
			path.join(dist, "posts", "en", "my-bundle", "photo.png"),
			"utf8",
		);
		assert.equal(zh, "ZH");
		assert.equal(en, "EN");
		assert.equal(result.published.length, 2);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("attachment never overwrites generated output (index.html)", () => {
	const { root, dist } = publisherTree("collision");
	try {
		writeBundle(root, "page", "id: page\ntitle: t\npublished: 2026-01-01", [
			["index.html", "ATTACKER-BYTES"],
		]);
		// Simulate the generated post page already present in dist.
		mkdirSync(path.join(dist, "posts", "page"), { recursive: true });
		writeFileSync(path.join(dist, "posts", "page", "index.html"), "RENDERED");
		assert.throws(
			() =>
				publishBundleAttachments({
					contentRoot: path.join(root, "src", "content", "posts"),
					distDir: dist,
					defaultLocale: "en",
				}),
			/ATTACHMENT_OUTPUT_COLLISION/,
		);
		assert.equal(
			readFileSync(path.join(dist, "posts", "page", "index.html"), "utf8"),
			"RENDERED",
			"the rendered page must survive",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("public symlink to a protected bundle fails closed naming both paths", () => {
	const root = tempRoot("protected-link");
	try {
		const post = makeBundle(root, ".", "public-post", {});
		const secret = makeBundle(root, ".", "private-post", {
			"secret.png": "SECRET",
		});
		const target = path.join(secret, "secret.png");
		symlinkSync(target, path.join(post, "leak.png"));
		const result = failureOf(() =>
			planBundleAttachments({
				entries: [
					entry(root, ".", "public-post", "public-post"),
					entry(root, ".", "private-post", "private-post", {
						protectedPost: true,
					}),
				],
				contentRoot: root,
			}),
		);
		assert.equal(result.code, "ATTACHMENT_PROTECTED_SOURCE");
		assert.ok(result.message.includes("public-post/leak.png"));
		assert.ok(result.message.includes(target));
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("public parent of a protected bundle fails closed naming both bundles", () => {
	const root = tempRoot("protected-child");
	try {
		const parent = makeBundle(root, ".", "parent", {});
		const child = makeBundle(root, "parent", "child", {
			"secret.pdf": "SECRET",
		});
		const result = failureOf(() =>
			planBundleAttachments({
				entries: [
					entry(root, ".", "parent", "parent"),
					entry(root, "parent", "child", "child", { protectedPost: true }),
				],
				contentRoot: root,
			}),
		);
		assert.equal(result.code, "ATTACHMENT_PROTECTED_SOURCE");
		assert.ok(result.message.includes(path.join(parent, "index.md")));
		assert.ok(result.message.includes(path.join(child, "index.md")));
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("public nested bundle owns its attachments even with a custom slug", () => {
	const root = tempRoot("public-child");
	try {
		makeBundle(root, ".", "parent", {});
		makeBundle(root, "parent", "child", { "photo.png": "PHOTO" });
		const plan = planBundleAttachments({
			entries: [
				entry(root, ".", "parent", "parent"),
				entry(root, "parent", "child", "custom"),
			],
			contentRoot: root,
		});
		assert.deepEqual(
			plan.files.map((file) => file.destination),
			["posts/custom/photo.png"],
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("attachment visibility follows YAML mappings and fails closed on invalid values", () => {
	const { root, dist } = publisherTree("yaml");
	try {
		const protectedCases = {
			doubleDraft: '"draft": true',
			singlePrivate: "'private': true",
			singleDraft: "'draft': true",
			doublePrivate: '"private": true',
			spaced: "draft : true",
			flow: "{private: true}",
			alias: "noindex: &on true\nprivate: *on",
			duplicate: "draft: true\ndraft: false",
			block: "private: |\n  false",
			stringTrue: 'draft: "true"',
			stringFalse: 'private: "false"',
			malformed: "title: [",
			sequence: "- title: demo",
			scalar: "false",
			nullable: "private: null",
			aliasOff: "draft: &off false\nprivate: *off",
			tagged: "private: !!bool false",
			flowPublic: "{draft: false, private: false}",

			privateOff: "private: false",
		};
		const publicCases = {
			draftoff: "draft: false",
			absent: "title: demo",
		};
		for (const [name, fields] of Object.entries({
			...protectedCases,
			...publicCases,
		})) {
			writeBundle(root, name, fields, [["clip.bin", name]]);
		}
		const result = publishBundleAttachments({
			contentRoot: path.join(root, "src", "content", "posts"),
			distDir: dist,
			defaultLocale: "en",
		});
		assert.deepEqual(
			result.published.map((file) => file.destination).sort(),
			Object.keys(publicCases)
				.map((name) => `posts/${name}/clip.bin`)
				.sort(),
		);
		for (const name of Object.keys(protectedCases))
			assert.ok(!existsSync(path.join(dist, "posts", name, "clip.bin")), name);
		for (const name of Object.keys(publicCases))
			assert.equal(
				readFileSync(path.join(dist, "posts", name, "clip.bin"), "utf8"),
				name,
			);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("Astro resolves a merged draft even when the config YAML parser misses it", () => {
	const { root, dist } = publisherTree("merge");
	try {
		writeBundle(
			root,
			"merged",
			"title: t\npublished: 2026-01-01\n<<: {draft: true}",
			[["note.bin", "hidden"]],
		);
		assert.deepEqual(
			publishBundleAttachments({
				contentRoot: path.join(root, "src", "content", "posts"),
				distDir: dist,
				defaultLocale: "en",
			}).published,
			[],
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("only supported bundle indexes publish to the resolved route slug", () => {
	const root = tempRoot("routes");
	try {
		const posts = path.join(root, "posts");
		const distDir = path.join(root, "dist");
		for (const ext of ["md", "mdx", "markdown"]) {
			const dir = path.join(posts, "Group", ext);
			mkdirSync(dir, { recursive: true });
			writeFileSync(
				path.join(dir, `index.${ext}`),
				"---\ntitle: t\nlang: zh-CN\n" +
					(ext === "mdx" ? '"slug": custom.md\n' : "") +
					"---\n",
			);
			writeFileSync(path.join(dir, "note.bin"), ext);
		}
		assert.deepEqual(
			publishBundleAttachments({
				contentRoot: posts,
				distDir,
				defaultLocale: "en",
			}).published.map((f) => f.destination),
			["posts/custom/note.bin", "posts/group/md/note.bin"],
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("two locales cannot write the same physical route and diagnostics name both", () => {
	const { root, dist } = publisherTree("locale-conflict");
	try {
		for (const locale of ["en", "zh-CN"]) {
			writeBundle(root, locale, `lang: ${locale}\nslug: shared`, [
				["note.bin", locale],
			]);
		}
		assert.throws(
			() =>
				publishBundleAttachments({
					contentRoot: path.join(root, "src", "content", "posts"),
					distDir: dist,
					defaultLocale: "en",
				}),
			/ATTACHMENT_COLLISION.*en\/shared.*zh-cn\/shared/,
		);
		assert.ok(!existsSync(path.join(dist, "posts")));
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});
