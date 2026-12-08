// L5-WP-11A TDD case 2 (ICR-OD-05=A): locale-qualified Leaf Page Bundle
// attachment containment.
//
// Drives scripts/lib/attachment-containment.ts against synthetic bundles in
// tmpdirs:
//   - distinct localized leaf bundles sharing an `id` and attachment filename
//     plan cleanly to locale-qualified destinations without collision;
//   - same-locale collisions, `../` traversal, absolute paths,
//     percent-encoded escapes, and symlinks pointing outside the content
//     root all fail closed;
//   - draft/private (protected) posts copy 0 bytes.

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
import {
	AttachmentError,
	isSafeAttachmentReference,
	planBundleAttachments,
} from "./lib/attachment-containment.ts";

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
		qualifiedId,
		filePath: path.join(root, localeDir, bundleName, "index.md"),
		protectedPost: opts.protectedPost === true,
	};
}

function failureOf(fn) {
	try {
		fn();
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
	assert.fail("expected the call to fail closed");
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

test("protected (draft/private/legacy) bundles plan 0 bytes", () => {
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
