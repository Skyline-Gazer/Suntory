// WP-L5-I4E baseline probe (GC, 2026-12-14).
// Drives the REAL publisher (publishBundleAttachments, which performs its own
// bundle enumeration) against synthetic content roots, and reports the
// destination each attachment is published to and whether the file exists at
// the locale-aware route directory.
//
// Usage, from the Suntory worktree at the baseline SHA:
//   TMPDIR=<workspace tmp> node --import tsx <this file> <worktree>
//
// No file inside the worktree is written. Every fixture lives under TMPDIR.

import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import path from "node:path";

const worktree = process.argv[2];
if (!worktree) {
	console.error("usage: node --import tsx i4e-baseline-probe.mjs <worktree>");
	process.exit(2);
}
const tmpRoot = process.env.TMPDIR;
if (!tmpRoot) {
	console.error("TMPDIR must be set");
	process.exit(2);
}

const { publishBundleAttachments } = await import(
	path.join(worktree, "src/integration/attachment-publisher.ts")
);

const base = mkdtempSync(path.join(tmpRoot, "i4e-probe-"));

function bundle(root, dir, frontmatter, files) {
	const d = path.join(root, "src", "content", "posts", dir);
	mkdirSync(d, { recursive: true });
	writeFileSync(path.join(d, "index.md"), `---\n${frontmatter}\n---\nbody\n`);
	for (const [name, content] of files) {
		const target = path.join(d, name);
		mkdirSync(path.dirname(target), { recursive: true });
		writeFileSync(target, content);
	}
}

function run(label, build) {
	const root = mkdtempSync(path.join(base, "root-"));
	const dist = mkdtempSync(path.join(base, "dist-"));
	build(root);
	try {
		const result = publishBundleAttachments({
			contentRoot: path.join(root, "src", "content", "posts"),
			distDir: dist,
			defaultLocale: "en",
		});
		console.log(
			`${label} destinations=${JSON.stringify(result.published.map((p) => p.destination))}`,
		);
		const candidates = [
			"posts/hello/photo.png",
			"zh-cn/posts/hello/photo.png",
			"zh-CN/posts/hello/photo.png",
			"en/posts/hello/photo.png",
			"posts/hello/img/deep/photo.png",
			"zh-cn/posts/hello/img/deep/photo.png",
		];
		for (const rel of candidates) {
			if (existsSync(path.join(dist, rel))) console.log(`${label} onDisk=${rel}`);
		}
	} catch (error) {
		console.log(`${label} THREW=${String(error.message).split("\n")[0]}`);
	}
}

run("S1-nondefault-locale", (root) =>
	bundle(root, "hello", "title: t\npublished: 2026-01-01\nlang: zh-CN", [
		["photo.png", "PNG"],
	]),
);
run("S2-default-locale", (root) =>
	bundle(root, "hello", "title: t\npublished: 2026-01-01", [["photo.png", "PNG"]]),
);
run("S3-two-locales-same-slug", (root) => {
	bundle(root, "hello", "title: t\npublished: 2026-01-01\nlang: zh-CN", [
		["photo.png", "ZH"],
	]);
	bundle(root, "hello-en", "title: t\npublished: 2026-01-01\nslug: hello\nlang: en", [
		["photo.png", "EN"],
	]);
});
run("S4-nested-nondefault-locale", (root) =>
	bundle(root, "hello", "title: t\npublished: 2026-01-01\nlang: zh-CN", [
		["img/deep/photo.png", "PNG"],
	]),
);
