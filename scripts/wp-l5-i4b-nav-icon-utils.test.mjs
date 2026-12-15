// WP-L5-I4B — G2, G4 unit tests for resolveNavIcon
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { resolveNavIcon } from "../src/utils/nav-icon-utils.ts";

test("G2 iconurl takes precedence as image URL", () => {
	const r = resolveNavIcon("mdi:home", "https://cdn.example/icon.png");
	assert.equal(r.kind, "url");
	assert.equal(r.src, "https://cdn.example/icon.png");
});

test("G2 http/https// and / icon strings resolve as URL", () => {
	for (const src of [
		"http://x/a.png",
		"https://x/a.png",
		"//cdn/a.png",
		"/assets/a.png",
	]) {
		const r = resolveNavIcon(src);
		assert.equal(r.kind, "url", src);
		assert.equal(r.src, src);
	}
});

test("G2 iconify name resolves as iconify", () => {
	const r = resolveNavIcon("material-symbols:home");
	assert.deepEqual(r, { kind: "iconify", name: "material-symbols:home" });
});

test("G2 absent or empty icon resolves to none", () => {
	assert.deepEqual(resolveNavIcon(), { kind: "none" });
	assert.deepEqual(resolveNavIcon(""), { kind: "none" });
	assert.deepEqual(resolveNavIcon("   "), { kind: "none" });
});

test("G4 negative control: iconify name is not treated as URL", () => {
	const r = resolveNavIcon("fa7-solid:house");
	assert.equal(r.kind, "iconify");
});

test("G1 type accepts iconurl (structural)", () => {
	const src = readFileSync("src/types/navBarConfig.ts", "utf8");
	assert.match(src, /iconurl\?: string/);
});
