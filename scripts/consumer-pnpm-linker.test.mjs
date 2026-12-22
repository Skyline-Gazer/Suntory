// R9 pnpm — consumer sites must use hoisted linker so Astro resolves theme routes.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
	scaffoldConsumerSite,
	writeConsumerNpmrc,
} from "./lib/consumer-contract.mjs";

test("scaffolded consumer .npmrc requires hoisted pnpm linker", () => {
	const site = mkdtempSync(join("/tmp", "suntory-pnpm-rc-"));
	try {
		scaffoldConsumerSite(site);
		const npmrc = readFileSync(join(site, ".npmrc"), "utf8");
		assert.match(npmrc, /^registry=https:\/\/registry\.npmjs\.org\/$/m);
		assert.match(npmrc, /^node-linker=hoisted$/m);
	} finally {
		rmSync(site, { recursive: true, force: true });
	}
});

test("writeConsumerNpmrc is used by starter template copy", () => {
	const site = mkdtempSync(join("/tmp", "suntory-pnpm-rc2-"));
	try {
		writeConsumerNpmrc(site);
		assert.match(
			readFileSync(join(site, ".npmrc"), "utf8"),
			/node-linker=hoisted/,
		);
	} finally {
		rmSync(site, { recursive: true, force: true });
	}
});
