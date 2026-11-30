/**
 * RH-33.1 path-safety suite for repro.sh's staging-root guard.
 * Every run gets a NEW private mktemp workdir; there is no caller OUTPUT_DIR and
 * no recursive deletion. These tests extract the GUARD block verbatim from
 * repro.sh and drive it in a sandbox, plus one integration call into the real
 * repro.sh (REPRO_GUARD_ONLY=1 stops right after workdir creation).
 * Non-zero exit on any unexpected result. Run: node repro-safety.mjs
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = resolve(fileURLToPath(import.meta.url).replace(/[^/]+$/, ""));
let pass = 0, fail = 0;
function t(name, fn) {
	try { fn(); console.log(`PASS  ${name}`); pass++; }
	catch (e) { console.log(`FAIL  ${name}\n      ${e.message.split("\n").slice(0, 4).join("\n      ")}`); fail++; }
}
function ok(v, m = "expected truthy") { if (!v) throw new Error(m); }

// Source tree hint: the copied workdir does not contain repro.sh.
const SOURCE_ROOT = (() => {
	const candidates = [process.env.REPRO_SRC, here].filter(Boolean);
	for (const c of candidates) if (existsSync(join(c, "repro.sh"))) return c;
	throw new Error("repro.sh not found (set REPRO_SRC)");
})();

const repro = readFileSync(join(SOURCE_ROOT, "repro.sh"), "utf8");
const guard = (() => {
	const m = repro.match(/## GUARD-BEGIN ##([\s\S]*?)## GUARD-END ##/);
	if (!m) throw new Error("repro.sh has no GUARD block");
	return m[1];
})();

/** Run the extracted guard in a sandbox with the same shell flags as repro.sh. */
function runGuard({ parent, src = SOURCE_ROOT, home = process.env.HOME }) {
	const dir = mkdtempSync("/tmp/r03-safety-XXXXXX");
	const script = join(dir, "guard.sh");
	writeFileSync(
		script,
		[
			"#!/usr/bin/env bash",
			"set -uo pipefail",
			`SRC=${JSON.stringify(src)}`,
			`PARENT=${JSON.stringify(parent)}`,
			`HOME=${JSON.stringify(home)}`,
			guard,
			'echo "GUARD_ACCEPTED $OUT"',
		].join("\n"),
	);
	const r = spawnSync("bash", [script], { encoding: "utf8" });
	rmSync(dir, { recursive: true, force: true });
	return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

t("S01 guard refuses a relative staging root (exit 64)", () => {
	const r = runGuard({ parent: "relative/staging" });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/must be an absolute path/.test(r.stderr), r.stderr);
});

t("S02 guard refuses staging root / (exit 64)", () => {
	const r = runGuard({ parent: "/" });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/must not be \//.test(r.stderr), r.stderr);
});

t("S03 guard refuses $HOME as staging root (exit 64)", () => {
	const r = runGuard({ parent: process.env.HOME });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/must not be \$HOME|must not contain the evidence tree/.test(r.stderr), r.stderr);
});

t("S04 guard refuses a staging root inside $HOME (exit 64)", () => {
	const home = process.env.HOME;
	const r = runGuard({ parent: join(home, "r03-staging-probe") });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/not usable|must not be \$HOME|must not contain the evidence tree/.test(r.stderr), r.stderr);
	ok(!existsSync(join(home, "r03-staging-probe")), "guard created a directory under $HOME before refusing");
});

t("S05 guard refuses the evidence tree and anything inside it (exit 64)", () => {
	const inside = runGuard({ parent: SOURCE_ROOT });
	ok(inside.status === 64, `status ${inside.status}: ${inside.stderr}`);
	ok(/inside the evidence tree/.test(inside.stderr), inside.stderr);
	const nested = runGuard({ parent: join(SOURCE_ROOT, "docs") });
	ok(nested.status === 64, `status ${nested.status}: ${nested.stderr}`);
});

t("S06 guard refuses a staging root that is a regular file (exit 64)", () => {
	const dir = mkdtempSync("/tmp/r03-safety-XXXXXX");
	const file = join(dir, "not-a-dir");
	writeFileSync(file, "x");
	const r = spawnSync(
		"bash",
		[
			"-c",
			["set -uo pipefail", `SRC=${JSON.stringify(SOURCE_ROOT)}`, `PARENT=${JSON.stringify(file)}`, guard, 'echo "GUARD_ACCEPTED $OUT"'].join("\n"),
		],
		{ encoding: "utf8" },
	);
	rmSync(dir, { recursive: true, force: true });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/not usable|not a directory/.test(r.stderr ?? ""), r.stderr);
});

t("S07 guard refuses an unwritable staging root (exit 64)", () => {
	const dir = mkdtempSync("/tmp/r03-safety-XXXXXX");
	const ro = join(dir, "readonly");
	mkdirSync(ro);
	try {
		spawnSync("chmod", ["0555", ro]);
		const r = runGuard({ parent: ro });
		ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
		ok(/not writable|not usable/.test(r.stderr), r.stderr);
	} finally {
		spawnSync("chmod", ["0755", ro]);
		rmSync(dir, { recursive: true, force: true });
	}
});

t("S08 guard creates a fresh child inside a safe root, never the root itself, and deletes nothing", () => {
	const root = mkdtempSync("/tmp/r03-safe-root-XXXXXX");
	const sentinel = join(root, "sentinel.txt");
	writeFileSync(sentinel, "pre-existing content must survive");
	const first = runGuard({ parent: root });
	ok(first.status === 0, `status ${first.status}: ${first.stderr}`);
	const w1 = /GUARD_ACCEPTED (\S+)/.exec(first.stdout)?.[1];
	ok(w1 && w1 !== root, `workdir must differ from staging root, got ${w1}`);
	ok(w1.startsWith(root + "/"), `workdir ${w1} not inside ${root}`);
	ok(existsSync(sentinel), "guard deleted a pre-existing sentinel file");
	const second = runGuard({ parent: root });
	const w2 = /GUARD_ACCEPTED (\S+)/.exec(second.stdout)?.[1];
	ok(second.status === 0 && w2 && w2 !== w1, "second run reused the same workdir");
	ok(existsSync(w1), "second run removed the first run's workdir");
	rmSync(root, { recursive: true, force: true });
});

t("S09 guard refuses a symlinked root that canonicalizes to $HOME", () => {
	const dir = mkdtempSync("/tmp/r03-safety-XXXXXX");
	const link = join(dir, "home-link");
	let linked = true;
	try { symlinkSync(process.env.HOME, link, "dir"); } catch { linked = false; }
	if (!linked) { rmSync(dir, { recursive: true, force: true }); return; }
	const r = runGuard({ parent: link });
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/REFUSED/.test(r.stderr), r.stderr);
	rmSync(dir, { recursive: true, force: true });
});

t("S10 integration: real repro.sh creates its own workdir and never touches the staging root", () => {
	const decoy = mkdtempSync("/tmp/r03-safety-decoy-XXXXXX");
	const sentinel = join(decoy, "sentinel.txt");
	writeFileSync(sentinel, "do not delete");
	const before = readdirSync(decoy).sort();
	const r1 = spawnSync("bash", [join(SOURCE_ROOT, "repro.sh")], {
		encoding: "utf8",
		env: { ...process.env, REPRO_ALLOWED_ROOT: decoy, REPRO_GUARD_ONLY: "1" },
	});
	ok(r1.status === 0, `status ${r1.status}: ${r1.stderr}`);
	const w1 = /GUARD_ONLY (\S+)/.exec(r1.stdout ?? "")?.[1];
	ok(w1 && w1.startsWith(decoy + "/") && w1 !== decoy, `unexpected workdir ${w1}`);
	const r2 = spawnSync("bash", [join(SOURCE_ROOT, "repro.sh")], {
		encoding: "utf8",
		env: { ...process.env, REPRO_ALLOWED_ROOT: decoy, REPRO_GUARD_ONLY: "1" },
	});
	const w2 = /GUARD_ONLY (\S+)/.exec(r2.stdout ?? "")?.[1];
	ok(r2.status === 0 && w2 && w2 !== w1, "second integration run reused the workdir");
	ok(existsSync(sentinel), "integration run deleted the decoy sentinel");
	const after = readdirSync(decoy).filter((n) => !n.startsWith("r03-repro-"));
	ok(JSON.stringify(before) === JSON.stringify(after.sort()), `staging root content changed: ${before} -> ${after}`);
	rmSync(decoy, { recursive: true, force: true });
});

t("S11 integration: real repro.sh refuses an unsafe staging root without writing", () => {
	const r = spawnSync("bash", [join(SOURCE_ROOT, "repro.sh")], {
		encoding: "utf8",
		env: { ...process.env, REPRO_ALLOWED_ROOT: process.env.HOME },
	});
	ok(r.status === 64, `status ${r.status}: ${r.stderr}`);
	ok(/REFUSED/.test(r.stderr ?? ""), r.stderr);
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
