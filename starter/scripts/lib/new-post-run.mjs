/* Create a new post markdown file with front-matter (shared by theme + starter). */

import fs from "node:fs";
import path from "node:path";
import { pinyin } from "pinyin-pro";
import { isSafeRelativePath, resolveWorkspacePath } from "./safe-path.mjs";

/** UTC midnight ISO for the local calendar day (Astro YAML core → z.date()). */
function formatPublishedForFrontmatter() {
	const today = new Date();
	const year = today.getFullYear();
	const month = String(today.getMonth() + 1).padStart(2, "0");
	const day = String(today.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}T00:00:00.000Z`;
}

function hasEncodedTraversal(input) {
	let current = input;
	for (let i = 0; i < 3; i++) {
		const decoded = current.replace(/%([0-7][0-9a-f])/gi, (_, hex) =>
			String.fromCharCode(Number.parseInt(hex, 16)),
		);
		if (decoded === current) break;
		if (!isSafeRelativePath(decoded)) return true;
		current = decoded;
	}
	return /%(?:25|2e|2f|5c|00)/i.test(current);
}

/**
 * @param {{ postsRelDir: string, postsLabel: string, argv?: string[], usageCommand?: string }} options
 */
export function runNewPostFromArgv({
	postsRelDir,
	postsLabel,
	argv = process.argv.slice(2),
	usageCommand = "pnpm new-post <name>",
}) {
	const rawName = argv[0];
	if (argv.length === 0) {
		console.error(`Error: No filename argument provided
Usage: ${usageCommand}`);
		process.exit(1);
	}
	if (typeof rawName !== "string" || rawName.trim() === "") {
		console.error(`Error: Empty filename
Usage: ${usageCommand}
The name must stay inside ${postsLabel} (no "..", absolute paths or backslashes).`);
		process.exit(1);
	}
	if (rawName === "--") {
		console.error(`Error: Invalid filename "--"
Usage: ${usageCommand}
With pnpm, do not use npm's "--" separator; use "pnpm new-post <name>" or "pnpm run new-post <name>".`);
		process.exit(1);
	}
	if (!isSafeRelativePath(rawName) || hasEncodedTraversal(rawName)) {
		console.error(`Error: Invalid filename "${rawName}"
Usage: ${usageCommand}
The name must stay inside ${postsLabel} (no "..", absolute paths or backslashes).`);
		process.exit(1);
	}
	let fileName = rawName;
	const fileExtensionRegex = /\.(md|mdx)$/i;
	if (!fileExtensionRegex.test(fileName)) {
		fileName += ".md";
	}
	const stem = fileName.replace(fileExtensionRegex, "");
	const segments = stem.split("/");
	if (!stem || segments.some((segment) => segment === "" || segment === ".")) {
		console.error(`Error: Invalid filename "${rawName}"
Usage: ${usageCommand}
The name must be a non-empty path inside ${postsLabel}.`);
		process.exit(1);
	}
	const targetDir = postsRelDir.endsWith("/") ? postsRelDir : `${postsRelDir}/`;
	const fullPath = resolveWorkspacePath(process.cwd(), targetDir, fileName);
	if (!fullPath) {
		console.error(`Error: "${rawName}" resolves outside ${postsLabel}`);
		process.exit(1);
	}
	let slug = fileName.replace(fileExtensionRegex, "");
	if (slug.endsWith("/index")) {
		slug = slug.slice(0, -"/index".length);
	}
	slug = slug
		.split("/")
		.map((segment) => {
			if (!/[一-鿿]/.test(segment)) return segment;
			const chars = [...segment];
			const parts = [];
			let buf = "";
			for (const ch of chars) {
				if (/[一-鿿]/.test(ch)) {
					if (buf) {
						parts.push(buf);
						buf = "";
					}
					parts.push(pinyin(ch, { toneType: "none", type: "array" })[0]);
				} else {
					buf += ch;
				}
			}
			if (buf) parts.push(buf);
			return parts
				.join("-")
				.toLowerCase()
				.replace(/[^a-z0-9-]/g, "")
				.replace(/-+/g, "-")
				.replace(/^-|-$/g, "");
		})
		.join("/");
	const dirPath = path.dirname(fullPath);
	if (!fs.existsSync(dirPath)) {
		fs.mkdirSync(dirPath, { recursive: true });
	}
	const postId =
		stem
			.split("/")
			.join("--")
			.toLowerCase()
			.replace(/[^a-z0-9_-]/g, "-")
			.replace(/-+/g, "-")
			.replace(/^-|-$/g, "") || "post";
	const content = `---
title: ${JSON.stringify(rawName)}
published: ${formatPublishedForFrontmatter()}
description: ''
image: ''
tags: []
category: ''
draft: false
lang: ''
id: ${JSON.stringify(postId)}
slug: ${JSON.stringify(slug)}
---
`;
	try {
		fs.writeFileSync(fullPath, content, { flag: "wx" });
	} catch (error) {
		if (error && error.code === "EEXIST") {
			console.error(
				`Error: Post already exists: ${path.relative(process.cwd(), fullPath)}
Choose another name or edit the existing file.`,
			);
			process.exit(1);
		}
		throw error;
	}
	console.log(`Post ${path.relative(process.cwd(), fullPath)} created`);
}
