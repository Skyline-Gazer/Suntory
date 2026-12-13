// WP-L5-I4D D1/D2: UTF-8 mailto handling (Node unit + markdown pipeline)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { fileURLToPath } from "node:url";
import rehypeEmailProtection from "../src/plugins/rehype-email-protection.mjs";
import { encodeMailto, MAILTO_ONCLICK_SCRIPT } from "../src/utils/email-utils.ts";

const repoRoot = path.resolve(fileURLToPath(import.meta.url), "..", "..");
const utf8Address = "测试@例え.jp";

function runMailtoOnclick(encoded, originalAddress) {
	const el = {
		_href: "#",
		getAttribute(name) {
			return name === "data-encoded-email" ? encoded : null;
		},
		set href(value) {
			this._href = value;
		},
		get href() {
			return this._href;
		},
		removeAttribute() {},
		click() {},
	};
	runHandlerScript(MAILTO_ONCLICK_SCRIPT, el);
	assert.equal(el.href, `mailto:${originalAddress}`);
}

function runHandlerScript(script, el) {
	const bound = script.replace(/\.call\(this\)\s*;?\s*$/, ".call(el);");
	// eslint-disable-next-line no-new-func
	Function("el", bound)(el);
}

function htmlAttrToJs(attr) {
	return attr
		.replace(/&#x27;/g, "'")
		.replace(/&quot;/g, '"')
		.replace(/&amp;/g, "&");
}

test("D1: non-ASCII mailbox survives MAILTO_ONCLICK_SCRIPT", () => {
	const encoded = encodeMailto(utf8Address);
	runMailtoOnclick(encoded, utf8Address);
});

test("D1 negative control: Latin-1-only address still decodes", () => {
	const ascii = "user@example.com";
	runMailtoOnclick(encodeMailto(ascii), ascii);
});

test("D2: fixture post with non-ASCII mailto builds through markdown processor", async () => {
	const fixturePath = path.join(
		repoRoot,
		"tests",
		"fixtures",
		"wp-l5-i4d",
		"utf8-mailto-post.md",
	);
	const source = readFileSync(fixturePath, "utf8");
	const processor = await createMarkdownProcessor({
		rehypePlugins: [[rehypeEmailProtection, { method: "base64" }]],
	});
	const { code, metadata } = await processor.render(source, {
		filepath: fixturePath,
	});
	assert.match(code, /data-encoded-email=/);
	const match = code.match(/data-encoded-email="([^"]+)"/);
	assert.ok(match, "protected anchor must expose encoded payload");
	const encoded = match[1];
	const decoded = Buffer.from(encoded, "base64").toString("utf8");
	assert.equal(decoded, utf8Address);
	assert.ok(metadata, "markdown processor should return metadata");
});

test("D2: generated inline decoder yields the original address", async () => {
	const fixturePath = path.join(
		repoRoot,
		"tests",
		"fixtures",
		"wp-l5-i4d",
		"utf8-mailto-post.md",
	);
	const source = readFileSync(fixturePath, "utf8");
	const processor = await createMarkdownProcessor({
		rehypePlugins: [[rehypeEmailProtection, { method: "base64" }]],
	});
	const { code } = await processor.render(source, { filepath: fixturePath });
	const onclickMatch = code.match(/onclick="([^"]+)"/);
	assert.ok(onclickMatch, "protected link must ship an onclick decoder");
	const encodedMatch = code.match(/data-encoded-email="([^"]+)"/);
	const encoded = encodedMatch[1];
	const el = {
		_href: "#",
		getAttribute(name) {
			if (name === "data-encoded-email") return encoded;
			return null;
		},
		set href(value) {
			this._href = value;
		},
		get href() {
			return this._href;
		},
		removeAttribute() {},
		click() {},
	};
	const onclick = htmlAttrToJs(onclickMatch[1]);
	runHandlerScript(onclick, el);
	assert.equal(el.href, `mailto:${utf8Address}`);
});