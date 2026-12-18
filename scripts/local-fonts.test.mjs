import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fontsList } from "../src/config/fontConfig.ts";

const resolve = createRequire(import.meta.url).resolve;
const pkg = JSON.parse(
	readFileSync(new URL("../package.json", import.meta.url)),
);
for (const [name, id, version, weights] of [
	["Inter", "inter", "5.3.2", [300, 400, 500, 600, 700]],
	["JetBrains Mono", "jetbrains-mono", "5.3.1", [400, 700]],
	["Zen Maru Gothic", "zen-maru-gothic", "5.3.2", [300, 400, 500, 700]],
]) {
	test(`${name} uses only supported local faces`, () => {
		const font = fontsList.find((f) => f.name === name);
		assert.equal(font.provider, "local");
		const key = `@fontsource/${id}`;
		assert.equal(pkg.dependencies[key], version);
		const ranges = JSON.parse(readFileSync(resolve(`${key}/unicode.json`)));
		const variants = font.options.variants;
		assert.equal(variants.length, weights.length * 2);
		for (const subset of ["latin", "cyrillic"])
			for (const weight of weights) {
				const file = `${key}/files/${id}-${subset}-${weight}-normal.woff2`;
				const face = variants.find((v) => v.src[0] === file);
				assert.deepEqual(face.src, [file]);
				assert.equal(Number(face.weight), weight);
				assert.equal(face.style, "normal");
				assert.equal(face.unicodeRange.join(","), ranges[subset]);
				assert.equal(
					readFileSync(resolve(file)).subarray(0, 4).toString(),
					"wOF2",
				);
			}
	});
}
