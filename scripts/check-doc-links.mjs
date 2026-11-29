#!/usr/bin/env node
// 仓库内 Markdown 链接校验：相对/根相对路径必须存在，页内锚点必须在目标文档中存在。
// 只读、零依赖、不自动修复（#7：不要静默修改文档）。外部 URL 不联网校验。
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set([
	"node_modules",
	".git",
	"dist",
	".astro",
	"research",
]);
// 正文链接指向站点路由（/posts/…/），不是仓库文件，不在此检查
const SKIP_DIR_PREFIXES = ["src/content/"];

export function stripCode(markdown) {
	return markdown
		.replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\1[^\n]*$/gm, "")
		.replace(/`[^`\n]*`/g, "");
}

const INLINE_LINK = /!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
const REFERENCE_DEF = /^ {0,3}\[[^\]]+\]:\s*<?(\S+?)>?(?:\s+"[^"]*")?\s*$/gm;
const HTML_ATTR = /\b(?:href|src)="([^"]+)"/g;

export function extractLinks(markdown) {
	const text = stripCode(markdown);
	const found = [];
	for (const re of [INLINE_LINK, REFERENCE_DEF, HTML_ATTR]) {
		re.lastIndex = 0;
		for (const match of text.matchAll(re)) {
			const line = text.slice(0, match.index).split("\n").length;
			found.push({ target: match[1], line });
		}
	}
	return found.sort((a, b) => a.line - b.line);
}

// GitHub 风格标题 slug：小写、去行内标记与标点、空白转连字符，保留 CJK
export function slugify(heading) {
	return heading
		.trim()
		.toLowerCase()
		.replace(/<[^>]+>/g, "")
		.replace(/[`*_~]/g, "")
		.replace(/[^\p{L}\p{N}\s_-]/gu, "")
		.replace(/\s+/g, "-");
}

export function headingAnchors(markdown) {
	const anchors = new Set();
	for (const line of markdown.split("\n")) {
		const match = line.match(/^#{1,6}\s+(.*)$/);
		if (match) anchors.add(slugify(match[1]));
	}
	return anchors;
}

const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

export function resolveTarget(target, filePath) {
	const bare = target.replace(/^<|>$/g, "");
	if (!bare || EXTERNAL.test(bare)) return null;
	const hashIndex = bare.indexOf("#");
	const rawPath = hashIndex === -1 ? bare : bare.slice(0, hashIndex);
	const fragment = hashIndex === -1 ? "" : bare.slice(hashIndex + 1);
	let decoded = rawPath;
	try {
		decoded = decodeURIComponent(rawPath);
	} catch {
		return { error: "无法解码的 URL 编码" };
	}
	const absolute = decoded.startsWith("/")
		? join(ROOT, decoded)
		: resolve(dirname(filePath), decoded || ".");
	return { path: absolute, fragment, rawPath, isFileAnchor: decoded === "" };
}

export function checkLink(target, filePath) {
	const parsed = resolveTarget(target, filePath);
	if (!parsed) return null;
	if (parsed.error) return { reason: parsed.error };

	if (parsed.isFileAnchor || parsed.fragment) {
		const anchorFile = parsed.isFileAnchor ? filePath : parsed.path;
		if (
			anchorFile.endsWith(".md") &&
			statIsFile(anchorFile) &&
			!headingAnchors(readFileSync(anchorFile, "utf-8")).has(
				slugify(decodeURIComponent(parsed.fragment)),
			)
		) {
			return { reason: `锚点不存在：#${parsed.fragment}` };
		}
	}
	if (parsed.isFileAnchor) return null;
	if (!exists(parsed.path)) return { reason: "目标不存在" };
	return null;
}

function exists(path) {
	try {
		statSync(path);
		return true;
	} catch {
		return false;
	}
}

function statIsFile(path) {
	try {
		return statSync(path).isFile();
	} catch {
		return false;
	}
}

export function collectMarkdownFiles(dir, files = []) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const child = join(dir, entry.name);
		const rel = relative(ROOT, child);
		if (entry.isDirectory()) {
			if (SKIP_DIRS.has(entry.name)) continue;
			if (SKIP_DIR_PREFIXES.some((prefix) => `${rel}/`.startsWith(prefix)))
				continue;
			collectMarkdownFiles(child, files);
		} else if (entry.name.endsWith(".md")) {
			files.push(child);
		}
	}
	return files;
}

export function checkFiles(files) {
	const problems = [];
	for (const file of files) {
		for (const { target, line } of extractLinks(readFileSync(file, "utf-8"))) {
			const failure = checkLink(target, file);
			if (failure) {
				problems.push({
					file: relative(ROOT, file),
					line,
					target,
					reason: failure.reason,
				});
			}
		}
	}
	return problems;
}

const isMain =
	process.argv[1] &&
	resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
	const files = collectMarkdownFiles(ROOT);
	const problems = checkFiles(files);
	for (const problem of problems) {
		console.error(
			`${problem.file}:${problem.line}: ${problem.target} — ${problem.reason}`,
		);
	}
	console.log(
		problems.length === 0
			? `Link check passed: ${files.length} Markdown files.`
			: `Link check failed: ${problems.length} problem(s) in ${files.length} Markdown files.`,
	);
	process.exit(problems.length === 0 ? 0 : 1);
}
