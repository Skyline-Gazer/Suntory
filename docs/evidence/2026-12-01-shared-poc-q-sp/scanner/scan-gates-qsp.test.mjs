// P11 gate tests for the R11 acceptance scanner's fail-closed contract.
// Covers what the v2 self-test left open: vacuous scans, missing required artifacts,
// symlinks, all-binary trees, and CLI exit-code propagation (the entrypoint defect
// found in P11: `node scan-leaks-qsp.mjs ...` used to exit 0 with no output).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { scan } from "./scan-leaks-qsp.mjs";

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
		out = execFileSync(process.execPath, [fileURLToPath(new URL("./scan-leaks-qsp.mjs", import.meta.url)), dir, "--spec", specPath], { encoding: "utf8" });
	} catch (e) {
		code = e.status;
		out = String(e.stdout ?? "");
	}
	rmSync(dir, { recursive: true, force: true });
	rmSync(specPath, { force: true });
	assert.equal(code, 0);
	assert.match(out, /"exit_code": 0/);
});

// ---- P11 D2: remaining static false-PASS families -------------------------
import { execFileSync as runCli } from "node:child_process";
import { readFileSync as readCli } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join as pjoin } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = pjoin(HERE, "scan-leaks-qsp.mjs");

function cli(args) {
	try {
		const out = runCli(process.execPath, [CLI, ...args], { encoding: "utf8" });
		return { code: 0, out };
	} catch (e) {
		return { code: e.status, out: String(e.stdout ?? ""), err: String(e.stderr ?? "") };
	}
}
function specFile(obj) {
	const d = mkdtempSync(join(tmpdir(), "r11-spec-"));
	const p = join(d, "spec.json");
	writeFileSync(p, JSON.stringify(obj));
	return { p, d };
}
function fixture(files) {
	const d = mkdtempSync(join(tmpdir(), "r11-fx-"));
	for (const [rel, data] of Object.entries(files)) {
		mkdirSync(join(d, rel, ".."), { recursive: true });
		writeFileSync(join(d, rel), data);
	}
	return d;
}

test("D2.1 zero-byte required text file => FAIL, not scanned", () => {
	const r = run(tree((d) => {
		writeFileSync(join(d, "index.html"), "");
		writeFileSync(join(d, "other.txt"), "text");
	}));
	assert.equal(r.exit_code, 1);
	assert.deepEqual(r.missing_required, ["index.html (zero-byte)"]);
	assert.ok(r.coverage.zero_byte_files.includes("index.html"));
});

test("D2.2 invalid spec: empty markers / unknown refs / bad surfaces => INCOMPLETE", () => {
	for (const bad of [
		{ markers: {}, forbidden: [] },
		{ markers: { A: "x" }, forbidden: ["NOPE"] },
		{ markers: { A: "x" }, must_appear: [{ marker: "A", surfaces: [] }] },
		{ markers: { A: "x" }, allowed_public: [{ marker: "A" }] },
		{ markers: { A: "" } },
	]) {
		const r = scan("/tmp", bad, "acceptance");
		assert.equal(r.exit_code, 2);
		assert.ok(r.spec_errors.length > 0);
	}
});

test("D2.2b invalid mode => INCOMPLETE via scan(), 64 via CLI", () => {
	const dir = fixture({ "index.html": "ok" });
	const r = scan(dir, spec, "production");
	assert.equal(r.exit_code, 2);
	assert.match(r.spec_errors.join("\n"), /mode: unsupported/);
	const { p, d } = specFile(spec);
	const c = cli([dir, "--spec", p, "--mode", "production"]);
	rmSync(dir, { recursive: true, force: true });
	rmSync(d, { recursive: true, force: true });
	assert.equal(c.code, 64);
});

test("D2.3 required file present but binary => not scanned => FAIL", () => {
	const r = run(tree((d) => {
		writeFileSync(join(d, "index.html"), Buffer.from([0, 1, 2, 3]));
		writeFileSync(join(d, "other.txt"), "text");
	}));
	assert.equal(r.exit_code, 1);
	assert.deepEqual(r.required_not_scanned, ["index.html"]);
});

test("D2.4 positive marker only on an unrelated surface => FAIL", () => {
	const s = { markers: { OK: "OK-MARK" }, forbidden: [], must_appear: [{ marker: "OK", surfaces: ["target.html"] }] };
	const r = run(tree((d) => {
		writeFileSync(join(d, "target.html"), "no marker");
		writeFileSync(join(d, "other.html"), "OK-MARK");
	}), s);
	assert.equal(r.exit_code, 1);
	assert.deepEqual(r.absentSanity, ["OK@[target.html]"]);
});

test("D2.5 dist root symlink => INCOMPLETE", () => {
	const real = tree((d) => writeFileSync(join(d, "index.html"), "clean"));
	const link = `${real}-link`;
	symlinkSync(real, link);
	const r = scan(link, spec);
	rmSync(link, { force: true });
	rmSync(real, { recursive: true, force: true });
	assert.equal(r.exit_code, 2);
	assert.equal(r.coverage.root_symlink, true);
});

test("D2.6 required_files absolute or escaping => spec INCOMPLETE", () => {
	for (const p of ["/etc/passwd", "../outside.html", "a/../../b.html", "C:/x"]) {
		const r = scan("/tmp", { ...spec, required_files: [p] }, "acceptance");
		assert.equal(r.exit_code, 2, p);
		assert.ok(r.spec_errors.length > 0, p);
	}
});

test("D2.7 allow_symlinks cannot bypass scanning; escape => INCOMPLETE", () => {
	const inside = run(tree((d) => {
		writeFileSync(join(d, "index.html"), "clean");
		writeFileSync(join(d, "real.txt"), "SECRET-LEAK");
		symlinkSync(join(d, "real.txt"), join(d, "link.txt"));
	}), { ...spec, allow_symlinks: true });
	assert.equal(inside.exit_code, 1, "symlinked content must still be scanned");
	assert.ok(inside.unexpected.some((h) => h.file === "link.txt"), "symlink target must be scanned");

	const outsideDir = mkdtempSync(join(tmpdir(), "r11-out-"));
	const outsideFile = join(outsideDir, "secret.txt");
	writeFileSync(outsideFile, "SECRET-LEAK");
	const escaping = run(tree((d) => {
		writeFileSync(join(d, "index.html"), "clean");
		symlinkSync(outsideFile, join(d, "escape.txt"));
	}), { ...spec, allow_symlinks: true });
	rmSync(outsideDir, { recursive: true, force: true });
	assert.equal(escaping.exit_code, 2);
	assert.deepEqual(escaping.coverage.symlink_escape, ["escape.txt"]);
});

test("D2.8 CLI rejects unknown flags => 64", () => {
	const dir = fixture({ "index.html": "ok" });
	const { p, d } = specFile(spec);
	const c = cli([dir, "--spec", p, "--bogus", "x"]);
	rmSync(dir, { recursive: true, force: true });
	rmSync(d, { recursive: true, force: true });
	assert.equal(c.code, 64);
});

test("D2.9 CLI invoked through a symlink still runs (entry regression)", () => {
	const dir = fixture({ "index.html": "ok" });
	const { p, d } = specFile(spec);
	const link = pjoin(d, "scan-link.mjs");
	symlinkSync(CLI, link);
	let code = 0;
	let out = "";
	try { out = runCli(process.execPath, [link, dir, "--spec", p], { encoding: "utf8" }); }
	catch (e) { code = e.status; out = String(e.stdout ?? ""); }
	rmSync(dir, { recursive: true, force: true });
	rmSync(d, { recursive: true, force: true });
	assert.equal(code, 0);
	assert.match(out, /"status": "PASS"/);
});

test("D2.10 baseline expected hit missing => INCOMPLETE and named", () => {
	const s = { markers: { BAD: "LEAK-XYZ" }, forbidden: ["BAD"], expected_failures: [{ marker: "BAD", surfaces: ["index.html"] }] };
	const r = run(tree((d) => writeFileSync(join(d, "index.html"), "clean")), s, "baseline");
	assert.equal(r.exit_code, 2);
	assert.deepEqual(r.expected_missing, ["BAD@[index.html]"]);
});

test("D2.11 CLI covers all four exit codes on real invocations", () => {
	const passDir = fixture({ "index.html": "ok" });
	const failDir = fixture({ "index.html": "SECRET-LEAK" });
	const emptyDir = mkdtempSync(join(tmpdir(), "r11-empty-"));
	const baseDir = fixture({ "index.html": "SECRET-LEAK" });
	const { p: passSpec, d: d1 } = specFile(spec);
	const { p: failSpec, d: d2 } = specFile(spec);
	const { p: emptySpec, d: d3 } = specFile(spec);
	const { p: baseSpec, d: d4 } = specFile({ markers: { BAD: "SECRET-LEAK" }, forbidden: ["BAD"], expected_failures: [{ marker: "BAD", surfaces: ["index.html"] }] });

	assert.equal(cli([passDir, "--spec", passSpec]).code, 0);
	assert.equal(cli([failDir, "--spec", failSpec]).code, 1);
	assert.equal(cli([emptyDir, "--spec", emptySpec]).code, 2);
	assert.equal(cli([baseDir, "--spec", baseSpec, "--mode", "baseline"]).code, 3);

	for (const d of [passDir, failDir, emptyDir, baseDir, d1, d2, d3, d4]) rmSync(d, { recursive: true, force: true });
});
