// WP-L5-I4D D1/D2: UTF-8 mailto handling (Node unit + markdown pipeline)
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	copyFileSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import rehypeEmailProtection from "../src/plugins/rehype-email-protection.mjs";
import {
	encodeMailto,
	MAILTO_ONCLICK_SCRIPT,
} from "../src/utils/email-utils.ts";

const repoRoot = path.resolve(fileURLToPath(import.meta.url), "..", "..");
const utf8Address = "测试@例え.jp";

function executeOnclick(script, encoded) {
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
	runHandlerScript(script, el);
	return el.href;
}

function runHandlerScript(script, el) {
	const bound = script.replace(/\.call\(this\)\s*;?\s*$/, ".call(el);");
	Function("el", bound)(el);
}

function htmlAttrToJs(attr) {
	return attr
		.replace(/&#x27;/g, "'")
		.replace(/&quot;/g, '"')
		.replace(/&amp;/g, "&");
}

test("D1: non-ASCII mailbox survives MAILTO_ONCLICK_SCRIPT", () => {
	const href = executeOnclick(MAILTO_ONCLICK_SCRIPT, encodeMailto(utf8Address));
	assert.equal(href, `mailto:${utf8Address}`);
});

test("D1: leading U+FEFF survives the mailto decoder", () => {
	const address = "\uFEFFdesk@example.com";
	assert.equal(
		executeOnclick(MAILTO_ONCLICK_SCRIPT, encodeMailto(address)),
		`mailto:${address}`,
	);
});

test("D1: ASCII remains intact and a wrong mailbox fails the equality predicate", () => {
	const ascii = "user@example.com";
	const href = executeOnclick(MAILTO_ONCLICK_SCRIPT, encodeMailto(ascii));
	assert.equal(href, `mailto:${ascii}`);
	assert.throws(() => assert.equal(href, `mailto:${utf8Address}`), {
		code: "ERR_ASSERTION",
	});
});

test("D2 boundary: the plugin encodes and restores a raw UTF-8 href", () => {
	const href = `mailto:${utf8Address}`;
	const tree = {
		type: "root",
		children: [
			{ type: "element", tagName: "a", properties: { href }, children: [] },
		],
	};
	rehypeEmailProtection()(tree);

	const { properties } = tree.children[0];
	assert.equal(properties.href, "#");
	const encoded = properties.dataEncodedEmail;
	assert.equal(Buffer.from(encoded, "base64").toString("utf8"), utf8Address);
	assert.equal(executeOnclick(properties.onclick, encoded), href);
	assert.throws(
		() =>
			assert.equal(
				executeOnclick(properties.onclick, encodeMailto("other@example.com")),
				href,
			),
		{ code: "ERR_ASSERTION" },
	);
});

test("D2 retained build: the generated mailto resolves to the original address", (context) => {
	const scratch = path.join(repoRoot, ".scratch");
	mkdirSync(scratch, { recursive: true });
	const root = mkdtempSync(path.join(scratch, "mailto-site-"));
	context.after(() => rmSync(root, { recursive: true, force: true }));
	const pages = path.join(root, "src", "pages");
	mkdirSync(pages, { recursive: true });
	copyFileSync(
		path.join(
			repoRoot,
			"tests",
			"fixtures",
			"wp-l5-i4d",
			"utf8-mailto-post.md",
		),
		path.join(pages, "index.md"),
	);
	writeFileSync(
		path.join(root, "astro.config.mjs"),
		`import { defineConfig } from "astro/config";
import { themeMarkdown } from "../../src/integration/theme-markdown.mjs";
export default defineConfig({ cacheDir: ".cache", markdown: themeMarkdown() });
`,
	);
	const result = spawnSync(
		path.join(repoRoot, "node_modules", ".bin", "astro"),
		["build"],
		{
			cwd: root,
			encoding: "utf8",
			timeout: 120_000,
		},
	);
	assert.equal(
		result.status,
		0,
		`${result.error ?? ""}
${result.stdout}
${result.stderr}`,
	);
	const html = readFileSync(path.join(root, "dist", "index.html"), "utf8");
	const anchors = [
		...html.matchAll(
			/<a href="#" data-encoded-email="([^"]+)" onclick="([^"]+)"/g,
		),
	];
	assert.equal(
		anchors.length,
		3,
		"built page must contain all protected anchors",
	);
	const [, encoded, onclick] = anchors[0];
	const script = htmlAttrToJs(onclick);
	const payload = Buffer.from(encoded, "base64").toString("utf8");
	const href = executeOnclick(script, encoded);
	assert.equal(decodeURI(payload), utf8Address);
	assert.ok(href.startsWith("mailto:"));
	assert.equal(decodeURI(href), `mailto:${utf8Address}`);
	context.diagnostic(`Built payload: ${payload}; decoded href: ${href}`);
	const [, escapedEncoded, escapedOnclick] = anchors[1];
	const escapedHref = executeOnclick(
		htmlAttrToJs(escapedOnclick),
		escapedEncoded,
	);
	const escapedUrl = new URL(escapedHref);
	assert.equal(escapedUrl.protocol, "mailto:");
	assert.equal(decodeURI(escapedUrl.pathname), "测试%3Fdesk@例え.jp");
	const fields = escapedUrl.searchParams;
	assert.equal(fields.get("subject"), "Sales & Support");
	assert.equal(fields.get("body"), "Hello\r\nThanks");
	const [, leadingEncoded, leadingOnclick] = anchors[2];
	assert.equal(
		decodeURI(executeOnclick(htmlAttrToJs(leadingOnclick), leadingEncoded)),
		"mailto:\uFEFFdesk@example.com",
	);
	assert.ok(
		!html.includes(utf8Address),
		"the unencoded address must stay out of HTML",
	);
});
