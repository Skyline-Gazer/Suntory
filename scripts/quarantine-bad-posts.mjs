/**
 * 隔离引用了不存在图片的文章
 * 把这些文章移到 src/content/posts/_quarantine/
 * Astro 不会构建 _quarantine 里的文章
 */

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { resolveWithinRoot } from "./lib/safe-path.ts";

const POSTS_DIR = "src/content/posts";
const QUARANTINE_DIR = "src/content/_quarantine";

if (!fs.existsSync(QUARANTINE_DIR)) {
	fs.mkdirSync(QUARANTINE_DIR, { recursive: true });
}

// 图片是不是外链：http(s) / 协议相对的 //xxx / 其它协议都算。
// 前言和正文共用这一个判断，免得两边规则又对不齐。
function isExternalUrl(url) {
	return /^(https?:\/\/|\/\/|[\w+.-]+:)/i.test(url);
}

// 先把代码剥掉，否则示例代码里的 ![...] 会被当成真引用。
// 围栏块（``` / ~~~）和行内代码（反引号）直接删；
// 缩进块只在“前面是空行”的连续缩进行才算代码，免得把列表嵌套子项也误删。
function stripCode(md) {
	const out = md
		.replace(/```[\s\S]*?```/g, "")
		.replace(/~~~[\s\S]*?~~~/g, "")
		.replace(/`[^`\n]+`/g, "");

	const lines = out.split("\n");
	const kept = [];
	let i = 0;
	while (i < lines.length) {
		const line = lines[i];
		const indented = /^ {4,}|\t/.test(line);
		const prevBlank = i === 0 || lines[i - 1].trim() === "";
		if (indented && prevBlank) {
			while (i < lines.length && /^ {4,}|\t/.test(lines[i])) i++;
			continue;
		}
		kept.push(line);
		i++;
	}
	return kept.join("\n");
}

function walk(dir) {
	// L5-WP-10 (P2-NEW-OD-01): symlink-safe traversal. lstatSync never follows
	// symlinks; directory symlinks are reported and skipped, never descended.
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const p = path.join(dir, entry.name);
		if (entry.isSymbolicLink()) {
			console.warn(`⚠️ Skipped symlink (content not followed): ${p}`);
			return [];
		}
		if (entry.isDirectory()) return walk(p);
		return /\.mdx?$/.test(entry.name) ? [p] : [];
	});
}

// Legacy encryption keys (F-34 removal): fail closed and quarantine cleanly.
function hasLegacyEncryption(data) {
	return "password" in data || "passwordHint" in data || "encrypted" in data;
}

// Contained rename: refuses to move any file whose canonical path escapes
// POSTS_DIR, and refuses symlinked sources (checked before inspecting).
// Never overwrites an existing quarantine copy — evidence from a previous run
// must survive; a colliding move is a loud fail-closed refusal instead.
// TOCTOU note: containment is re-verified on realpath, but guarding against a
// concurrent ancestor swap would require O_NOFOLLOW open handles; this script
// is the only writer of both trees (caller-owned serialization, see
// scripts/lib/safe-path.ts).
function quarantineFile(file) {
	const contained = resolveWithinRoot(
		POSTS_DIR,
		path.relative(POSTS_DIR, file),
	);
	if (!contained) {
		console.error(
			`🚫 FAIL-CLOSED: refusing to inspect/move path outside posts root or through a symlink: ${file}`,
		);
		return false;
	}
	const target = path.resolve(QUARANTINE_DIR, path.relative(POSTS_DIR, file));
	const containedTarget = resolveWithinRoot(
		QUARANTINE_DIR,
		path.relative(QUARANTINE_DIR, target),
	);
	if (!containedTarget) {
		console.error(
			`🚫 FAIL-CLOSED: quarantine target escapes quarantine root: ${target}`,
		);
		return false;
	}
	if (fs.existsSync(containedTarget)) {
		console.error(
			`🚫 FAIL-CLOSED: quarantine copy already exists, refusing to overwrite evidence: ${containedTarget}`,
		);
		return false;
	}
	fs.mkdirSync(path.dirname(containedTarget), { recursive: true });
	fs.renameSync(contained, containedTarget);
	console.log(`🚫 Quarantined: ${contained} -> ${containedTarget}`);
	return true;
}

function hasMissingImage(file) {
	let raw;
	try {
		raw = fs.readFileSync(file, "utf8");
	} catch (err) {
		if (err?.code === "ENOENT") {
			// A concurrent instance already moved this file — treat as handled.
			return false;
		}
		throw err;
	}
	let data;
	let content;
	try {
		({ data, content } = matter(raw));
	} catch (err) {
		// Malformed frontmatter — unreachable from main() (it quarantines on
		// its own parse failure), but keep the guard for direct callers: a
		// cached failed parse can return empty data instead of throwing on
		// the second attempt (gray-matter engine cache).
		console.warn(
			`⚠️ frontmatter parse failed, quarantining: ${file}\n   ${err.message}`,
		);
		return true;
	}

	const images = new Set();

	// "api" 是主题内置的随机封面，不是真路径，跳过；外链也跳过
	if (
		typeof data.image === "string" &&
		data.image !== "api" &&
		!isExternalUrl(data.image)
	) {
		images.add(data.image);
	}

	// 正文里的 ![alt](path)：剥完代码再提，URL 同样用 isExternalUrl 判内外
	const codeStripped = stripCode(content);
	const mdImages = [...codeStripped.matchAll(/!\[.*?\]\((.+?)\)/g)]
		.map((m) => m[1])
		.filter((p) => !isExternalUrl(p));

	for (const p of mdImages) images.add(p);

	return [...images].some((img) => {
		const abs = img.startsWith("/")
			? path.join("public", img)
			: path.resolve(path.dirname(file), img);

		return !fs.existsSync(abs);
	});
}

function main() {
	const files = walk(POSTS_DIR);
	let moved = 0;
	for (const file of files) {
		const contained = resolveWithinRoot(
			POSTS_DIR,
			path.relative(POSTS_DIR, file),
		);
		if (!contained) {
			console.error(
				`🚫 FAIL-CLOSED: refusing to inspect path outside posts root or through a symlink: ${file}`,
			);
			continue;
		}
		let data;
		try {
			data = matter(fs.readFileSync(contained, "utf8")).data;
		} catch (err) {
			if (err?.code === "ENOENT") {
				// A concurrent instance already moved this file — treat as handled.
				continue;
			}
			// Malformed frontmatter (Devin review finding, PR #111): quarantine
			// here, fail-closed. Delegating to hasMissingImage's re-parse does
			// NOT work — gray-matter caches the failed engine result, so the
			// second parse returns empty data instead of throwing, and a
			// malformed post with no missing images would stay in place and
			// keep breaking the build with no diagnostic.
			console.warn(
				`⚠️ frontmatter parse failed, quarantining: ${contained}\n   ${err.message}`,
			);
			if (quarantineFile(contained)) moved++;
			continue;
		}
		if (data && hasLegacyEncryption(data)) {
			if (quarantineFile(contained)) {
				moved++;
			}
			continue;
		}
		if (hasMissingImage(contained)) {
			if (quarantineFile(contained)) moved++;
		}
	}

	console.log(`\n✅ Done. Quarantined ${moved} broken posts.`);
}

main();
