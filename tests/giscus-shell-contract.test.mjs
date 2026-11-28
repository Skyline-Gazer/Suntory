import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import stylus from "stylus";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GISCUS_COMPONENT = "src/components/organisms/comment/Giscus.astro";

async function compiledGiscusShellCss() {
	const source = await readFile(join(ROOT, GISCUS_COMPONENT), "utf8");
	const block = source.match(/const giscusStylus = `([\s\S]*?)`;/);
	assert.ok(block, "Giscus.astro must embed its shell styles in giscusStylus");
	return stylus.render(block[1]);
}

/** 解析编译后 CSS 的规则表：[[选择器, 声明映射], …]（F-82 结构化断言）。
 * 用数组而不是 Map：同名选择器的每一条规则都要被检查，Map 会让后写的规则悄悄
 * 顶掉前一条，「没有任何规则禁用配色方案」就退化成只看最后一条。 */
function parseRules(css) {
	const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
	return (
		[...stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
			.map((match) => [
				match[1].trim(),
				new Map(
					match[2]
						.split(";")
						.map((declaration) => declaration.trim())
						.filter(Boolean)
						.map((declaration) => {
							const separator = declaration.indexOf(":");
							return [
								declaration.slice(0, separator).trim(),
								declaration.slice(separator + 1).trim(),
							];
						}),
				),
			])
			// 空声明块（如纯嵌套容器）没有可断言的声明，跳过以免噪音
			.filter(([, declarations]) => declarations.size > 0)
	);
}

test("giscus iframe shell keeps both color schemes enabled", async () => {
	const css = await compiledGiscusShellCss();
	const rules = parseRules(css);

	// 浏览器偏好暗色而站点为亮色时，light-only 的 iframe 会被 Chromium 强制铺上
	// 不透明深色画布，评论区出现黑底（Shirone#80）。外壳必须声明 light dark。
	const frameRules = rules.filter(([selector]) =>
		selector.includes(".giscus-frame"),
	);
	assert.ok(frameRules.length > 0, ".giscus-frame rules must exist");
	assert.ok(
		frameRules.some(
			([, declarations]) => declarations.get("color-scheme") === "light dark",
		),
		".giscus-frame must declare color-scheme: light dark",
	);
	for (const [, declarations] of rules) {
		assert.ok(
			declarations.get("color-scheme") !== "normal" &&
				declarations.get("color-scheme") !== "only light",
			"no rule may disable a color scheme (normal / only light)",
		);
	}
});
