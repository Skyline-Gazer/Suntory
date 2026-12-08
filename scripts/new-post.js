/* This is a script to create a new post markdown file with front-matter */

import fs from "node:fs";
import path from "node:path";
import { pinyin } from "pinyin-pro";
import { isSafeRelativePath, resolveWorkspacePath } from "./lib/safe-path.ts";

function getDate() {
	const today = new Date();
	const year = today.getFullYear();
	const month = String(today.getMonth() + 1).padStart(2, "0");
	const day = String(today.getDate()).padStart(2, "0");

	return `${year}-${month}-${day}`;
}

const args = process.argv.slice(2);

const rawName = args[0];

if (args.length === 0) {
	console.error(`Error: No filename argument provided
Usage: pnpm new-post <name>`);
	process.exit(1);
}

if (typeof rawName !== "string" || rawName.trim() === "") {
	console.error(`Error: Empty filename
Usage: pnpm new-post <name>
The name must stay inside src/content/posts (no "..", absolute paths or backslashes).`);
	process.exit(1);
}

function hasEncodedTraversal(input) {
	let current = input;
	for (let i = 0; i < 3; i++) {
		// Decode ASCII path syntax independently of literal percent signs and Unicode.
		const decoded = current.replace(/%([0-7][0-9a-f])/gi, (_, hex) =>
			String.fromCharCode(Number.parseInt(hex, 16)),
		);
		if (decoded === current) break;
		if (!isSafeRelativePath(decoded)) return true;
		current = decoded;
	}
	return /%(?:25|2e|2f|5c|00)/i.test(current);
}

if (!isSafeRelativePath(rawName) || hasEncodedTraversal(rawName)) {
	console.error(`Error: Invalid filename "${rawName}"
Usage: pnpm new-post <name>
The name must stay inside src/content/posts (no "..", absolute paths or backslashes).`);
	process.exit(1);
}

let fileName = rawName;

// Add .md extension if not present
const fileExtensionRegex = /\.(md|mdx)$/i;
if (!fileExtensionRegex.test(fileName)) {
	fileName += ".md";
}

const stem = fileName.replace(fileExtensionRegex, "");
const segments = stem.split("/");
if (!stem || segments.some((segment) => segment === "" || segment === ".")) {
	console.error(`Error: Invalid filename "${rawName}"
Usage: pnpm new-post <name>
The name must be a non-empty path inside src/content/posts.`);
	process.exit(1);
}

const targetDir = "./src/content/posts/";

const fullPath = resolveWorkspacePath(process.cwd(), targetDir, fileName);
if (!fullPath) {
	console.error(`Error: "${rawName}" resolves outside src/content/posts`);
	process.exit(1);
}

// Generate slug from filename: strip extension, strip trailing /index
let slug = fileName.replace(fileExtensionRegex, "");
if (slug.endsWith("/index")) {
	slug = slug.slice(0, -"/index".length);
}

// Convert Chinese characters to pinyin, keep other chars as-is
slug = slug
	.split("/")
	.map((segment) => {
		if (!/[一-鿿]/.test(segment)) return segment;
		// Process character by character: Chinese → pinyin, others → keep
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

// recursive mode creates multi-level directories
const dirPath = path.dirname(fullPath);
if (!fs.existsSync(dirPath)) {
	fs.mkdirSync(dirPath, { recursive: true });
}

// Stable feed identity (E-R2-002 v1.1, Devin review finding, PR #112): every
// scaffolded post carries an explicit frontmatter `id` so a fresh scaffold
// builds through the feed gate unchanged. Derived from the FULL filename stem
// (all path segments joined), so two leaf bundles like tutorials/setup/index
// and tutorials/deploy/index scaffold distinct ids — only the bare last
// segment would collide (Devin round-2 finding, PR #112).
const postId =
	stem
		.split("/")
		.join("--")
		.toLowerCase()
		.replace(/[^a-z0-9_-]/g, "-")
		.replace(/-+/g, "-")
		.replace(/^-|-$/g, "") || "post";

const content = `---
title: ${JSON.stringify(args[0])}
published: ${getDate()}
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
		console.error(`Error: Post already exists: ${path.relative(process.cwd(), fullPath)}
Choose another name or edit the existing file.`);
		process.exit(1);
	}
	throw error;
}

console.log(`Post ${path.relative(process.cwd(), fullPath)} created`);
