// P11 gate tests for the R11 acceptance scanner's fail-closed contract.
// Covers what the v2 self-test left open: vacuous scans, missing required artifacts,
// symlinks, all-binary trees, and CLI exit-code propagation (the entrypoint defect
// found in P11: `node scan-leaks-v2.mjs ...` used to exit 0 with no output).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { scan } from "./scan-leaks-v2.mjs";

const spec = {
	markers: { LEAK: "SECRET-LEAK" },
	forbidden: ["LEAK"],
	must_appear: [],
	required_files: ["index.html"],
};

function tree(build) {
	const dir = mkdtempSync(join(tmpdir(), "r11-gate-"));
	build(dir);
	return dir;
}
function run(dir, s = spec, mode = "acceptance") {
	const r = scan(dir, s, mode);
	rmSync(dir, { recursive: true, force: true });
	return r;
}

test("gate: empty dist is INCOMPLETE, never PASS", () => {
	const r = run(tree(() => {}));
	assert.equal(r.exit_code, 2);
	assert.equal(r.status, "INCOMPLETE");
	assert.equal(r.summary.vacuous, true);
});

test("gate: missing dist directory is INCOMPLETE", () => {
	const r = scan("/nonexistent/r11-dist-does-not-exist", spec);
	assert.equal(r.exit_code, 2);
	assert.equal(r.status, "INCOMPLETE");
});

test("gate: required artifact missing => FAIL naming the artifact", () => {
	const r = run(tree((d) => writeFileSync(join(d, "other.html"), "ok")));
	assert.equal(r.exit_code, 1);
	assert.deepEqual(r.missing_required, ["index.html"]);
});

test("gate: all-binary tree is INCOMPLETE (vacuous text coverage)", () => {
	const r = run(tree((d) => writeFileSync(join(d, "index.html"), Buffer.from([0, 1, 2, 3]))));
	assert.equal(r.exit_code, 2);
	assert.equal(r.summary.vacuous, true);
});

test("gate: symlink in dist is INCOMPLETE unless explicitly allowed", () => {
	const r = run(tree((d) => {
		writeFileSync(join(d, "index.html"), "clean");
		symlinkSync(join(d, "index.html"), join(d, "link.html"));
	}));
	assert.equal(r.exit_code, 2);
	assert.equal(r.coverage.symlinks.length, 1);
	const allowed = run(tree((d) => {
		writeFileSync(join(d, "index.html"), "clean");
		symlinkSync(join(d, "index.html"), join(d, "link.html"));
	}), { ...spec, allow_symlinks: true });
	assert.equal(allowed.exit_code, 0);
});

test("gate: CLI propagates exit codes (entrypoint regression)", () => {
	const dir = tree((d) => writeFileSync(join(d, "index.html"), "clean"));
	const specPath = join(tmpdir(), `r11-gate-spec-${process.pid}.json`);
	writeFileSync(specPath, JSON.stringify(spec));
	let code = 0;
	let out = "";
	try {
		out = execFileSync(process.execPath, ["scan-leaks-v2.mjs", dir, "--spec", specPath], { encoding: "utf8" });
	} catch (e) {
		code = e.status;
		out = String(e.stdout ?? "");
	}
	rmSync(dir, { recursive: true, force: true });
	rmSync(specPath, { force: true });
	assert.equal(code, 0);
	assert.match(out, /"exit_code": 0/);
});
