// WP-L5-I4D D3: Bilibili fetch failure surfaces error panel at build time
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import Key from "../src/i18n/i18nKey.ts";
import { en } from "../src/i18n/languages/en.ts";
import { es } from "../src/i18n/languages/es.ts";
import { ja } from "../src/i18n/languages/ja.ts";
import { ko } from "../src/i18n/languages/ko.ts";
import { ru } from "../src/i18n/languages/ru.ts";
import { zh_CN } from "../src/i18n/languages/zh_CN.ts";
import { zh_TW } from "../src/i18n/languages/zh_TW.ts";

import { fetchBilibiliList } from "../src/utils/bilibili-utils.ts";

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
	const scratch = path.join(repoRoot, ".scratch");
	mkdirSync(path.join(scratch, "tmp"), { recursive: true });
	const root = mkdtempSync(path.join(scratch, "bilibili-build-"));
	context.after(() => rmSync(root, { recursive: true, force: true }));
	const outDir = path.join(root, "dist");
	const spacedPreload = path.join(root, "fetch stub.mjs");
	copyFileSync(preload, spacedPreload);
	writeFileSync(
		path.join(root, "astro.config.mjs"),
		`import config from "../../astro.config.mjs";
export default {
	...config,
	fonts: [],
	root: ${JSON.stringify(repoRoot)},
	cacheDir: ${JSON.stringify(path.join(root, "cache"))},
	vite: {
		...config.vite,
		cacheDir: ${JSON.stringify(path.join(root, "vite-cache"))},
		plugins: [...(config.vite?.plugins ?? []), {
			name: "wp-l5-i4d-fixture-uid",
			enforce: "pre",
			transform(source, id) {
				if (id.endsWith("/src/config/fontConfig.ts")) {
					return source.replace("enable: true", "enable: false");
				}
				if (!id.endsWith("/src/config/siteConfig.ts")) return;
				const updated = source.replace(/(bilibili: \\{[^}]*uid: )""/, '$1"12345678"');
				if (updated === source) throw new Error("Fixture could not configure the Bilibili UID");
				return updated;
			},
		}],
	},
};\n`,
	);
	const env = {
		...process.env,
		TMPDIR: path.join(repoRoot, ".scratch", "tmp"),
		TMP: path.join(repoRoot, ".scratch", "tmp"),
		TEMP: path.join(repoRoot, ".scratch", "tmp"),
		PUBLIC_PAGES_BILIBILI: "true",
		PUBLIC_SITE_LANG: "zh_CN",
		WP_L5_I4D_BILIBILI_STUB: stubMode,
		NODE_OPTIONS: `--import ${pathToFileURL(spacedPreload).href}`,
	};
	const result = spawnSync(
		path.join(repoRoot, "node_modules", ".bin", "astro"),
		[
			"build",
			"--config",
			path.relative(repoRoot, path.join(root, "astro.config.mjs")),
			"--outDir",
			outDir,
		],
		{
			cwd: repoRoot,
			env,
			encoding: "utf-8",
			timeout: 120_000,
		},
	);
	assert.equal(
		result.status,
		0,
		`astro build failed (stub=${stubMode}):\n${result.error ?? ""}\n${result.stdout}\n${result.stderr}`,
	);
	const htmlPath = path.join(outDir, "bilibili", "index.html");
	assert.ok(
		existsSync(htmlPath),
		`Bilibili HTML missing:\n${result.stdout}\n${result.stderr}`,
	);
	assert.match(result.stderr, /Bilibili fixture request: type=1/);
	assert.match(result.stderr, /Bilibili fixture request: type=2/);
	const html = readFileSync(htmlPath, "utf8");
	return html;
}

for (const stubMode of ["fail-http", "fail-code"]) {
	test(`D3: ${stubMode} renders error panel without statistics cards`, (context) => {
		const html = buildBilibiliPage(stubMode, context);
		assert.deepEqual(
			getPageState(html),
			{ hasHeading: true, hasDescription: true, hasStats: false },
			`Unexpected page state for ${stubMode}`,
		);
		if (process.env.WP_L5_I4D_BASELINE !== "1") {
			assert.ok(html.includes(zh_CN[Key.bilibiliFetchError]));
			assert.ok(html.includes(zh_CN[Key.bilibiliFetchErrorDesc]));
		}
	});
}

for (const malformedPage of [1, 2]) {
	test(`D3: malformed success on page ${malformedPage} rejects`, async (context) => {
		context.mock.method(globalThis, "fetch", async (input) => {
			const page = Number(new URL(input).searchParams.get("pn"));
			return Response.json({
				code: 0,
				data:
					page === malformedPage
						? { total: 31 }
						: {
								total: 31,
								list: [{ media_id: 1, title: "fixture", season_id: 1 }],
							},
			});
		});
		await assert.rejects(
			fetchBilibiliList("12345678"),
			/Invalid Bilibili list/,
		);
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
		if (locale !== en) {
			assert.notEqual(
				locale[Key.bilibiliFetchError],
				en[Key.bilibiliFetchError],
				`${name} English heading fallback`,
			);
			assert.notEqual(
				locale[Key.bilibiliFetchErrorDesc],
				en[Key.bilibiliFetchErrorDesc],
				`${name} English description fallback`,
			);
		}
		assert.ok(
			locale[Key.bilibiliFetchErrorDesc]?.trim(),
			`${name} error description`,
		);
	}
});

test("D3: successful empty list keeps normal empty state without error panel", (context) => {
	const html = buildBilibiliPage("empty-ok", context);
	const state = getPageState(html);
	const failureState = {
		hasHeading: true,
		hasDescription: true,
		hasStats: false,
	};
	assert.deepEqual(state, {
		hasHeading: false,
		hasDescription: false,
		hasStats: true,
	});
	assert.throws(() => assert.deepEqual(state, failureState), {
		code: "ERR_ASSERTION",
	});
});

function getPageState(html) {
	return {
		hasHeading: html.includes(errorHeading),
		hasDescription: html.includes(errorDesc),
		hasStats: html.includes(statsMarker),
	};
}
