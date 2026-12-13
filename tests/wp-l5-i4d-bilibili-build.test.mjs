// WP-L5-I4D D3: Bilibili fetch failure surfaces error panel at build time
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { en } from "../src/i18n/languages/en.ts";
import { es } from "../src/i18n/languages/es.ts";
import { ja } from "../src/i18n/languages/ja.ts";
import { ko } from "../src/i18n/languages/ko.ts";
import { ru } from "../src/i18n/languages/ru.ts";
import { zh_TW } from "../src/i18n/languages/zh_TW.ts";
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
const errorHeading = "哔哩哔哩数据加载失败";
const errorDesc = "构建时无法获取追番数据，请稍后重试。";
const statsMarker = zh_CN[Key.animeTotal];

function buildBilibiliPage(stubMode, context) {
	const outDir = mkdtempSync(
		path.join(repoRoot, ".scratch", "bilibili-build-"),
	);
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
		path.join(repoRoot, "node_modules", ".bin", "astro"),
		["build", "--force", "--outDir", outDir],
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

for (const stubMode of ["fail-http", "fail-code"]) {
	test(`D3: ${stubMode} renders error panel without statistics cards`, (context) => {
		const html = buildBilibiliPage(stubMode, context);
		const hasHeading = html.includes(errorHeading);
		const hasDescription = html.includes(errorDesc);
		const hasStats = html.includes(statsMarker);
		assert.deepEqual(
			{ hasHeading, hasDescription, hasStats },
			{ hasHeading: true, hasDescription: true, hasStats: false },
			`Unexpected page state for ${stubMode}`,
		);
		if (process.env.WP_L5_I4D_BASELINE !== "1") {
			assert.ok(html.includes(zh_CN[Key.bilibiliFetchError]));
			assert.ok(html.includes(zh_CN[Key.bilibiliFetchErrorDesc]));
		}
	});
}

test("D3: all seven locales define error copy", {
	skip: process.env.WP_L5_I4D_BASELINE === "1",
}, () => {
	for (const [name, locale] of Object.entries({
		en,
		es,
		ja,
		ko,
		ru,
		zh_CN,
		zh_TW,
	})) {
		assert.ok(locale[Key.bilibiliFetchError]?.trim(), `${name} error heading`);
		assert.ok(
			locale[Key.bilibiliFetchErrorDesc]?.trim(),
			`${name} error description`,
		);
	}
});

test("D3: successful empty list keeps normal empty state without error panel", (context) => {
	const html = buildBilibiliPage("empty-ok", context);
	assert.doesNotMatch(html, new RegExp(escapeRegExp(errorHeading)));
	assert.match(html, new RegExp(escapeRegExp(statsMarker)));

	assert.throws(
		() => {
			assert.match(html, new RegExp(escapeRegExp(errorHeading)));
		},
		{ code: "ERR_ASSERTION" },
	);
});

function escapeRegExp(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
