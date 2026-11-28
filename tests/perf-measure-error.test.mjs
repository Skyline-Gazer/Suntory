import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

/**
 * F-19 + CodeRabbit review: the spawned preview server needs an `error`
 * listener (an ENOENT on the preview command otherwise escapes as an
 * uncaught exception), and a process that exits before the server is ready
 * must be reported immediately with its captured startup output instead of
 * surfacing as a 20s timeout.
 */
test("perf measure reports preview spawn failure and early exit", async () => {
	const source = await readFile(
		fileURLToPath(new URL("../scripts/perf/measure.mjs", import.meta.url)),
		"utf8",
	);
	assert.match(source, /serverProcess\.on\(\s*["']error["']/);
	// An exit before readiness rejects instead of waiting for the timeout;
	// the diagnostic is built on `close`, after the streams are drained.
	assert.match(source, /serverProcess\.once\(\s*["']close["']/);
	assert.match(source, /Promise\.race\(/);
	// Startup diagnostics are captured, not discarded, and decoded with a
	// persistent UTF-8 decoder so split multibyte characters survive.
	assert.match(source, /stdio:\s*\[\s*"ignore",\s*"pipe",\s*"pipe"\s*\]/);
	assert.match(source, /setEncoding\(\s*["']utf8["']\)/);
});
