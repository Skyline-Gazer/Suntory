import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { test } from "node:test";

const repoRoot = path.resolve(import.meta.dirname, "..");
const nodeOpts = {
	env: { ...process.env, NODE_OPTIONS: "--experimental-strip-types" },
};

function runScript(name) {
	const script = path.join(repoRoot, "scripts", name);
	return spawnSync(process.execPath, [script], {
		...nodeOpts,
		cwd: repoRoot,
		encoding: "utf8",
	});
}

test("C5: failed fetchWithDedup does not emit unhandledRejection", () => {
	const result = runScript("wp-l5-i4c-fetch-dedup.c5.mjs");
	if (result.status !== 0) {
		console.error(result.stdout);
		console.error(result.stderr);
	}
	assert.equal(result.status, 0, result.stderr || result.stdout);
});

test("C5 negative: detached finally rejection can surface as unhandledRejection", () => {
	const result = runScript("wp-l5-i4c-fetch-dedup.c5-negative.mjs");
	if (result.status !== 0) {
		console.error(result.stdout);
		console.error(result.stderr);
	}
	assert.equal(result.status, 0, result.stderr || result.stdout);
});
