// WP-L5-I4E — locale-aware attachment publication (real publisher).
//
// Drives publishBundleAttachments against synthetic content roots; must fail
// on the defective baseline (missing locale prefix in destination).

import assert from "node:assert/strict";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { publishBundleAttachments } from "../src/integration/attachment-publisher.ts";
import { AttachmentError } from "../src/lib/attachment-containment.ts";

function scratch(label) {
	const tmpRoot = process.env.TMPDIR ?? path.join(process.cwd(), ".scratch");
	mkdirSync(tmpRoot, { recursive: true });
	return mkdtempSync(path.join(tmpRoot, `wp-i4e-${label}-`));
}

function writeBundle(root, dir, frontmatter, files) {
	const bundleDir = path.join(root, "src", "content", "posts", dir);
	mkdirSync(bundleDir, { recursive: true });
	writeFileSync(
		path.join(bundleDir, "index.md"),
		`---\n${frontmatter}\n---\nbody\n`,
	);
	for (const [name, content] of files) {
		const target = path.join(bundleDir, name);
		mkdirSync(path.dirname(target), { recursive: true });
		writeFileSync(target, content);
	}
}

function publish(root, dist, defaultLocale = "en") {
	return publishBundleAttachments({
		contentRoot: path.join(root, "src", "content", "posts"),
		distDir: dist,
		defaultLocale,
	});
}

test("S1: non-default locale publishes under zh-cn/posts/<slug>/", () => {
	const root = scratch("s1");
	const dist = scratch("s1-dist");
	try {
		writeBundle(root, "hello", "title: t\npublished: 2026-01-01\nlang: zh-CN", [
			["photo.png", "PNG-ZH"],
		]);
		const result = publish(root, dist);
		assert.deepEqual(
			result.published.map((p) => p.destination),
			["zh-cn/posts/hello/photo.png"],
		);
		assert.equal(
			readFileSync(
				path.join(dist, "zh-cn", "posts", "hello", "photo.png"),
				"utf8",
			),
			"PNG-ZH",
		);
		assert.ok(!existsSync(path.join(dist, "posts", "hello", "photo.png")));
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("S2: default locale destination unchanged", () => {
	const root = scratch("s2");
	const dist = scratch("s2-dist");
	try {
		writeBundle(root, "hello", "title: t\npublished: 2026-01-01", [
			["photo.png", "PNG-EN"],
		]);
		const result = publish(root, dist);
		assert.deepEqual(
			result.published.map((p) => p.destination),
			["posts/hello/photo.png"],
		);
		assert.equal(
			readFileSync(path.join(dist, "posts", "hello", "photo.png"), "utf8"),
			"PNG-EN",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("S3: two locales same slug produce distinct files with correct bytes", () => {
	const root = scratch("s3");
	const dist = scratch("s3-dist");
	try {
		writeBundle(root, "hello", "title: t\npublished: 2026-01-01\nlang: zh-CN", [
			["photo.png", "ZH"],
		]);
		writeBundle(
			root,
			"hello-en",
			"title: t\npublished: 2026-01-01\nslug: hello\nlang: en",
			[["photo.png", "EN"]],
		);
		const result = publish(root, dist);
		assert.equal(result.published.length, 2);
		assert.equal(
			readFileSync(
				path.join(dist, "zh-cn", "posts", "hello", "photo.png"),
				"utf8",
			),
			"ZH",
		);
		assert.equal(
			readFileSync(path.join(dist, "posts", "hello", "photo.png"), "utf8"),
			"EN",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("S4: nested attachment under non-default locale", () => {
	const root = scratch("s4");
	const dist = scratch("s4-dist");
	try {
		writeBundle(root, "hello", "title: t\npublished: 2026-01-01\nlang: zh-CN", [
			["img/deep/photo.png", "PNG-NESTED"],
		]);
		const result = publish(root, dist);
		assert.deepEqual(
			result.published.map((p) => p.destination),
			["zh-cn/posts/hello/img/deep/photo.png"],
		);
		assert.ok(
			existsSync(
				path.join(dist, "zh-cn", "posts", "hello", "img", "deep", "photo.png"),
			),
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("S5: configurable default locale (zh-CN) unprefixed, others prefixed", () => {
	const root = scratch("s5");
	const dist = scratch("s5-dist");
	try {
		writeBundle(root, "hello", "title: t\npublished: 2026-01-01\nlang: zh-CN", [
			["photo.png", "ZH-DEFAULT"],
		]);
		writeBundle(
			root,
			"hello-en",
			"title: t\npublished: 2026-01-01\nslug: hello\nlang: en",
			[["photo.png", "EN-PREFIXED"]],
		);
		const result = publish(root, dist, "zh-CN");
		assert.deepEqual(result.published.map((p) => p.destination).sort(), [
			"en/posts/hello/photo.png",
			"posts/hello/photo.png",
		]);
		assert.equal(
			readFileSync(path.join(dist, "posts", "hello", "photo.png"), "utf8"),
			"ZH-DEFAULT",
		);
		assert.equal(
			readFileSync(
				path.join(dist, "en", "posts", "hello", "photo.png"),
				"utf8",
			),
			"EN-PREFIXED",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});

test("S3-negative: same-locale collision still fails closed", () => {
	const root = scratch("s3-neg");
	const dist = scratch("s3-neg-dist");
	try {
		writeBundle(root, "a", "title: t\npublished: 2026-01-01\nslug: dup", [
			["photo.png", "A"],
		]);
		writeBundle(root, "b", "title: t\npublished: 2026-01-01\nslug: dup", [
			["photo.png", "B"],
		]);
		assert.throws(
			() => publish(root, dist),
			(error) => {
				assert.ok(error instanceof AttachmentError || error instanceof Error);
				assert.match(String(error.message), /ATTACHMENT_COLLISION/);
				return true;
			},
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(dist, { recursive: true, force: true });
	}
});
