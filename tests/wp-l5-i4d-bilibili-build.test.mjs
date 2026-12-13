// WP-L5-I4D D3: Bilibili fetch failure surfaces error panel at build time
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { zh_CN } from "../src/i18n/languages/zh_CN.ts";
import Key from "../src/i18n/i18nKey.ts";

const repoRoot = path.resolve(fileURLToPath(import.meta.url), "..", "..");
const preload = path.join(
	repoRoot,
	"tests",
	"fixtures",
	"wp-l5-i4d",
	"bilibili-fetch-stub.mjs",
);
const errorHeading = zh_CN[Key.bilibiliFetchError];
const errorDesc = zh_CN[Key.bilibiliFetchErrorDesc];
const statsMarker = zh_CN[Key.animeTotal];

function buildBilibiliPage(stubMode, context) {
	const outDir = mkdtempSync(path.join(repoRoot, ".scratch", "bilibili-build-"));
	context.after(() => rmSync(outDir, { recursive: true, force: true }));
	const env = {
		...process.env,
		TMPDIR: path.join(repoRoot, ".scratch", "tmp"),
		TMP: path.join(repoRoot, ".scratch", "tmp"),
		TEMP: path.join(repoRoot, ".scratch", "tmp"),
		PUBLIC_PAGES_BILIBILI: "true",
		PUBLIC_BILIBILI_UID: "12345678",
		WP_L5_I4D_BILIBILI_STUB: stubMode,
		NODE_OPTIONS: `--import ${preload}`,
	};
	const result = spawnSync(
		"pnpm",
		["exec", "astro", "build", "--force", "--outDir", outDir],
		{
			cwd: repoRoot,
			env,
			encoding: "utf-8",
			shell: process.platform === "win32",
		},
	);
	assert.equal(
		result.status,
		0,
		`astro build failed (stub=${stubMode}):\n${result.stdout}\n${result.stderr}`,
	);
	const htmlPath = path.join(outDir, "bilibili", "index.html");
	const html = readFileSync(htmlPath, "utf8");
	return html;
}

test("D3: failed Bilibili fetch renders error panel without statistics cards", (context) => {
	const html = buildBilibiliPage("fail-http", context);
	assert.match(html, new RegExp(escapeRegExp(errorHeading)));
	assert.match(html, new RegExp(escapeRegExp(errorDesc)));
	assert.doesNotMatch(html, new RegExp(escapeRegExp(statsMarker)));
});

test("D3: successful empty list keeps normal empty state without error panel", (context) => {
	const html = buildBilibiliPage("empty-ok", context);
	assert.doesNotMatch(html, new RegExp(escapeRegExp(errorHeading)));
	assert.match(html, new RegExp(escapeRegExp(statsMarker)));
});

test("D3 negative control: error predicate fails when error copy is absent", (context) => {
	const html = buildBilibiliPage("empty-ok", context);
	assert.throws(() => {
		assert.match(html, new RegExp(escapeRegExp(errorHeading)));
	});
});

function escapeRegExp(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}