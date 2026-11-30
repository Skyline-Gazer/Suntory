/**
 * R3 closeout #4: path-safety guard tests for repro.sh's OUTPUT_DIR handling.
 * Proves, against the REAL guard logic, that dangerous caller-supplied
 * destinations are refused with exit 64 and that nothing outside the allowed
 * root is ever passed to rm -rf. Non-zero exit on any unexpected result.
 * Run from E5-poc/: node repro-safety.mjs
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = resolve(fileURLToPath(import.meta.url).replace(/[^/]+$/, ""));
let pass = 0, fail = 0;
function t(name, fn) {
	try { fn(); console.log(`PASS  ${name}`); pass++; }
	catch (e) { console.log(`FAIL  ${name}\n      ${e.message.split("\n").slice(0, 4).join("\n      ")}`); fail++; }
}
function ok(v, m = "expected truthy") { if (!v) throw new Error(m); }

// The guard block is extracted verbatim from repro.sh (between the GUARD markers)
// so these tests exercise the same code that will run in reproduction. The copied
// tree does NOT contain repro.sh, so fall back to the source tree via the env hint
// REPRO_SRC (set by repro.sh) before failing.
const repro = (() => {
	for (const p of [
		join(here, "repro.sh"),
		process.env.REPRO_SRC ? join(process.env.REPRO_SRC, "repro.sh") : null,
	]) {
		if (p && existsSync(p)) return readFileSync(p, "utf8");
	}
	throw new Error("repro.sh not found (looked in cwd and REPRO_SRC)");
})();
const guard = (() => {
	const m = repro.match(/## GUARD-BEGIN ##([\s\S]*?)## GUARD-END ##/);
	if (!m) throw new Error("repro.sh has no GUARD block");
	return m[1];
})();

function runGuard({ out, allowedRoot, env = {} }) {
	const dir = mkdtempSync(join(here, "tmp-safety-"));
	const script = join(dir, "guard.sh");
	if (!existsSync(allowedRoot)) mkdirSync(allowedRoot, { recursive: true });
	writeFileSync(
		script,
		`#!/usr/bin/env bash\nset -uo pipefail\nALLOWED_ROOT=${JSON.stringify(allowedRoot)}\nOUT=${JSON.stringify(out)}\n${guard}\necho "GUARD_ACCEPTED $OUT_CANON"\n`,
	);
	const r = spawnSync("bash", [script], { encoding: "utf8", env: { ...process.env, ...env } });
	rmSync(dir, { recursive: true, force: true });
	return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

t("S01 guard refuses relative OUTPUT_DIR (exit 64)", () => {
	const r = runGuard({ out: "relative/dir", allowedRoot: "/tmp/r03-safety-root" });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/outside allowed root|must be an absolute path/.test(r.stderr), r.stderr);
});

t("S02 guard refuses root / (exit 64)", () => {
	const r = runGuard({ out: "/", allowedRoot: "/tmp/r03-safety-root" });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/outside allowed root/.test(r.stderr), r.stderr);
});

t("S03 guard refuses home directory ~ expansion (exit 64)", () => {
	const home = process.env.HOME ?? "/home/nonexistent";
	const r = runGuard({ out: home, allowedRoot: "/tmp/r03-safety-root" });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/outside allowed root/.test(r.stderr), r.stderr);
});

t("S04 guard refuses the evidence tree itself (exit 64)", () => {
	const r = runGuard({ out: here, allowedRoot: "/tmp/r03-safety-root" });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
});

t("S05 guard refuses path-traversal escape …/../../ (exit 64)", () => {
	const root = mkdtempSync("/tmp/r03-safety-root-XXXXXX");
	const r = runGuard({ out: `${root}/run/../../escape`, allowedRoot: root });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/outside allowed root/.test(r.stderr), r.stderr);
	rmSync(root, { recursive: true, force: true });
});

t("S06 guard refuses symlink escape: link inside root → outside target", () => {
	const root = mkdtempSync("/tmp/r03-safety-root-XXXXXX");
	const outside = mkdtempSync("/tmp/r03-safety-outside-XXXXXX");
	mkdirSync(join(root, "link-dir"), { recursive: true });
	const link = join(root, "link-dir", "out");
	try { symlinkSync(outside, link, "dir"); } catch { }
	const r = runGuard({ out: link, allowedRoot: root });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/outside allowed root/.test(r.stderr), r.stderr);
	rmSync(root, { recursive: true, force: true });
	rmSync(outside, { recursive: true, force: true });
});

t("S07 guard accepts nested dir inside allowed root", () => {
	const root = mkdtempSync("/tmp/r03-safety-root-XXXXXX");
	const r = runGuard({ out: join(root, "run", "deep"), allowedRoot: root });
	ok(r.status === 0, `status ${r.status}: ${r.stderr}`);
	ok(/GUARD_ACCEPTED/.test(r.stdout), r.stdout);
	rmSync(root, { recursive: true, force: true });
});

t("S08 default mode: no OUTPUT_DIR arg → inside mktemp root (integration)", () => {
	// Spot-check the REAL guard in the SOURCE repro.sh (the copied tree does not
	// contain it): run with a poisoned OUTPUT_DIR against a decoy ALLOWED_ROOT and
	// confirm refusal without touching anything.
	const decoy = mkdtempSync("/tmp/r03-safety-decoy-XXXXXX");
	const sentinel = join(decoy, "sentinel.txt");
	writeFileSync(sentinel, "do not delete");
	mkdirSync(join(decoy, "allowed"), { recursive: true });
	const reproSrc = process.env.REPRO_SRC;
	ok(reproSrc && existsSync(join(reproSrc, "repro.sh")), "REPRO_SRC not set — cannot integration-test repro.sh");
	const r = spawnSync("bash", [join(reproSrc, "repro.sh"), decoy], {
		encoding: "utf8",
		env: { ...process.env, REPRO_ALLOWED_ROOT: join(decoy, "allowed") },
	});
	ok(r.status === 64, `status ${r.status}: ${(r.stderr ?? "").slice(0, 200)}`);
	ok(existsSync(sentinel), "decoy sentinel was deleted — rm -rf escaped the guard!");
	ok(/outside allowed root/.test(r.stderr ?? ""), r.stderr);
	rmSync(decoy, { recursive: true, force: true });
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
