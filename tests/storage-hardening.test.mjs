import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// F-30 / F-70 / F-110：localStorage 访问必须在“存储被禁”时静默降级，脏值不得进入渲染管线。
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const layoutMode = readFileSync(join(root, "src/utils/layout-mode.ts"), "utf8");
const settingUtils = readFileSync(
	join(root, "src/utils/setting-utils.ts"),
	"utf8",
);
const layout = readFileSync(join(root, "src/layouts/Layout.astro"), "utf8");

test("storeMode survives disabled storage (F-30)", () => {
	const fn = layoutMode.match(/export function storeMode[\s\S]*?\n}/)?.[0];
	assert.ok(fn, "storeMode 函数存在");
	assert.match(fn, /try\s*\{/);
	assert.match(fn, /catch/);
});

test("getHue rejects non-numeric stored values (F-110)", () => {
	const fn =
		layoutMode.match(/export function getHue[\s\S]*?\n}/)?.[0] ??
		settingUtils.match(/export function getHue[\s\S]*?\n}/)?.[0];
	assert.ok(fn, "getHue 函数存在");
	assert.match(fn, /Number\.isFinite/);
	// 完全数值校验（拒绝 '120oops' 等前缀解析误判）
	assert.match(fn, /\/\^\\d\+\(\?:\\\.\\d\+\)\?\$\/\.test/);
	// 存储访问被浏览器策略阻止时回落，不中断初始化
	assert.match(fn, /catch/);
	assert.match(fn, /getDefaultHue\(\)/);
	// 脏值不再被写回
	const setHue = settingUtils.match(/export function setHue[\s\S]*?\n}/)?.[0];
	assert.ok(setHue);
	assert.match(setHue, /String\(hue\)/);
});

test("bootstrap script never touches localStorage unguarded (F-70)", () => {
	const script = layout.match(
		/<script is:inline define:vars[\s\S]*?<\/script>/,
	)?.[0];
	assert.ok(script, "首屏引导脚本存在");
	// 唯一一次直接访问在 readStorage 的 try/catch 内
	const direct = script.match(/localStorage\.getItem\(/g)?.length ?? 0;
	assert.equal(direct, 1);
	assert.match(
		script,
		/const readStorage = \(key\) => \{[\s\S]*?try[\s\S]*?catch/,
	);
	// 其余读取全部走 readStorage
	for (const key of [
		"theme",
		"hue",
		"mc-motion",
		"wallpaper-mode",
		"texture-preset",
		"texture-opacity",
	]) {
		assert.match(script, new RegExp(`readStorage\\('${key}'\\)`));
	}
});

test("bootstrap script validates stored hue (F-110)", () => {
	const script = layout.match(
		/<script is:inline define:vars[\s\S]*?<\/script>/,
	)?.[0];
	assert.match(
		script ?? "",
		/\/\^\\d\+\(\?:\\\.\\d\+\)\?\$\/\.exec\(storedHue\.trim\(\)\)/,
	);
	// 应用校验后的数值，而非原始字符串
	assert.match(script ?? "", /hueMatch \? hueMatch\[0\] : configHue/);
});
