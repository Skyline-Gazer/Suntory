import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * 结构化解析 CSS 声明而非对源码整段做正则匹配（F-82）：
 * 去掉注释后按声明语法切分，值与目标断言一一对应，重排/换行不再破坏断言。
 */
function parseDeclarations(css) {
	const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
	const declarations = new Map();
	const declarationRe =
		/(?<=[;{}])\s*(--[\w-]+|font-family)\s*:\s*([^;{}]+)\s*;/g;
	for (const match of withoutComments.matchAll(declarationRe)) {
		declarations.set(match[1], match[2].trim());
	}
	return declarations;
}

const EXPECTED_MONO_FAMILY =
	"var(--m3e-font-mono-stack, var(--font-mono, var(--m3e-font-mono-fallback)))";
const MONO_FAMILY_CONSUMERS = [
	"--m3e-font-mono-stack",
	"--m3e-font-mono-fallback",
	"--font-mono",
];

describe("font CSS variable contract", () => {
	it("keeps the composed mono stack one-way and acyclic", async () => {
		const fontFacesCss = await readFile(
			join(ROOT, "src/styles/font-faces.css"),
			"utf8",
		);
		const fontFaces = parseDeclarations(fontFacesCss);
		const main = parseDeclarations(
			await readFile(join(ROOT, "src/styles/main.css"), "utf8"),
		);

		assert.equal(fontFaces.get("--m3e-font-mono-family"), EXPECTED_MONO_FAMILY);
		// --m3e-font-mono-stack 由 Layout 在启用 CJK 补充时运行时注入，
		// 这里只对静态声明了的消费方做禁环检查。
		for (const consumer of MONO_FAMILY_CONSUMERS) {
			// 两份样式表都要查：`??` 只看第一处声明，font-faces.css 里一旦声明了
			// 同名消费方，main.css 中的禁环写法就永远不被检查（F-82）。
			for (const [name, sheet] of [
				["src/styles/font-faces.css", fontFaces],
				["src/styles/main.css", main],
			]) {
				const value = sheet.get(consumer);
				if (value === undefined) continue;
				assert.ok(
					!value.includes("--m3e-font-mono-family"),
					`${consumer} in ${name} must not reference --m3e-font-mono-family (would cycle)`,
				);
			}
		}
		assert.equal(main.get("--font-mono"), "var(--m3e-font-mono-fallback)");
		assert.match(
			fontFacesCss.replace(/\/\*[\s\S]*?\*\//g, ""),
			/font-family:\s*var\(--m3e-font-mono-family\)\s*!important\s*;/,
		);
	});
});
