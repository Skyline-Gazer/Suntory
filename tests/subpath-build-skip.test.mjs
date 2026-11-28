import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const SUBPATH_TEST = fileURLToPath(
	new URL("./subpath-build.test.mjs", import.meta.url),
);

test("subpath test reports a skip instead of silently passing without a build", () => {
	// Run the spec in an empty directory so dist/ is absent; the runner must
	// surface an explicit skip rather than counting an empty pass (F-72).
	const cwd = mkdtempSync(join(tmpdir(), "shirone-subpath-skip-"));
	// Strip the test-runner context so the child does not detect a nested
	// node:test run and skip its files.
	const { NODE_TEST_CONTEXT: _runnerContext, ...childEnv } = process.env;
	const { status, stdout } = spawnSync(
		process.execPath,
		["--test", SUBPATH_TEST],
		{ cwd, encoding: "utf8", env: childEnv },
	);
	assert.equal(status, 0, stdout);
	assert.match(stdout, /# dist\/ is absent/);
	assert.match(stdout, /pass 0\b/);
	assert.match(stdout, /skipped 1\b/);
});
