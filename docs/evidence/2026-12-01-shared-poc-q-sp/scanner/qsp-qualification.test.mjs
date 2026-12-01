// Q-SP qualification self-tests. They exercise the scanner through the same scenario
// table the evidence runner uses, so a fixture cannot pass in one place and fail in the other.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scan } from "./scan-leaks-qsp.mjs";
import { BASE_SPEC, MARKERS, scenarios, makeTgz, spec as makeSpec } from "./scenarios.mjs";
import { OBLIGATIONS } from "./obligations.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "scan-leaks-qsp.mjs");

function runScenario(s) {
	const tree = s.build();
	try {
		const report = scan(tree.root, s.spec ? s.spec() : BASE_SPEC, s.mode, s.options);
		return report;
	} finally {
		tree.cleanup();
	}
}

for (const s of scenarios) {
	test(`scenario ${s.id}`, { skip: s.skip?.() === true }, () => {
		const report = runScenario(s);
		assert.equal(report.status, s.expected.status, `${s.id}: ${JSON.stringify(report.incomplete_reasons)}`);
		assert.equal(report.exit_code, s.expected.exit, s.id);
		if (s.expected.reason) {
			assert.ok(report.incomplete_reasons.includes(s.expected.reason), `${s.id}: ${report.incomplete_reasons.join(",")}`);
		}
		if (report.exit_code === 2) assert.ok(report.incomplete_reasons.length > 0, `${s.id}: INCOMPLETE without reason`);
		if (report.status === "PASS") {
			assert.deepEqual(report.unexpected, [], `${s.id}: unexpected hit on PASS`);
			assert.deepEqual(report.violations, [], `${s.id}: violation on PASS`);
			assert.deepEqual(report.missing_required, [], `${s.id}: missing required on PASS`);
			assert.deepEqual(report.required_not_scanned, [], `${s.id}: required not scanned on PASS`);
			assert.deepEqual(report.missing_surfaces, [], `${s.id}: missing surface on PASS`);
			assert.deepEqual(report.forbidden_present, [], `${s.id}: forbidden path on PASS`);
			assert.deepEqual(report.incomplete_reasons, [], `${s.id}: incomplete reason on PASS`);
			assert.deepEqual(report.unsatisfied_surfaces, [], `${s.id}: unsatisfied surface on PASS`);
			assert.equal(report.coverage.accounting_ok, true, `${s.id}: accounting mismatch on PASS`);
			const topSum = Object.values(report.coverage.dispositions).reduce((a, b) => a + b, 0);
			const entrySum = Object.values(report.coverage.archive_entries).reduce((a, b) => a + b, 0);
			assert.equal(topSum, report.coverage.total_files, `${s.id}: top-level disposition sum`);
			assert.equal(entrySum, report.coverage.archive_entries_total, `${s.id}: archive entry disposition sum`);
		}
		if (s.verify) assert.ok(s.verify(report), `${s.id}: scenario-specific verification failed`);
	});
}

test("every obligation is exercised by a scenario or an artifact", () => {
	const ids = new Set(OBLIGATIONS.map((o) => o.id));
	assert.equal(ids.size, OBLIGATIONS.length, "duplicate obligation id");
	const covered = new Set();
	for (const s of scenarios) {
		for (const o of s.obligations) {
			assert.ok(ids.has(o), `${s.id}: unknown obligation ${o}`);
			covered.add(o);
		}
	}
	for (const o of OBLIGATIONS) if (o.covered_by || o.evidence) covered.add(o.id);
	for (const id of ids) assert.ok(covered.has(id), `uncovered obligation ${id}`);
});

test("CLI preserves 0/1/2/3 and rejects usage with 64", () => {
	const base = mkdtempSync(join(tmpdir(), "qsp-cli-"));
	const clean = join(base, "clean");
	const fail = join(base, "fail");
	const empty = join(base, "empty");
	const baseDir = join(base, "baseline");
	for (const d of [clean, fail, empty, baseDir]) mkdirSync(d, { recursive: true });
	writeFileSync(join(clean, "index.html"), "PUBLIC-OK");
	writeFileSync(join(fail, "index.html"), MARKERS.BODY);
	writeFileSync(join(baseDir, "index.html"), MARKERS.BODY);
	const specs = {
		pass: join(base, "pass.json"),
		fail: join(base, "fail.json"),
		empty: join(base, "empty.json"),
		baseline: join(base, "baseline.json"),
	};
	writeFileSync(specs.pass, JSON.stringify({ markers: { BODY: MARKERS.BODY }, forbidden: ["BODY"] }));
	writeFileSync(specs.fail, JSON.stringify({ markers: { BODY: MARKERS.BODY }, forbidden: ["BODY"] }));
	writeFileSync(specs.empty, JSON.stringify({ markers: { BODY: MARKERS.BODY }, forbidden: ["BODY"] }));
	writeFileSync(specs.baseline, JSON.stringify({
		markers: { BODY: MARKERS.BODY },
		forbidden: ["BODY"],
		expected_failures: [{ marker: "BODY", surfaces: ["index.html"] }],
	}));
	const run = (args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
	try {
		assert.equal(run([clean, "--spec", specs.pass]).status, 0);
		assert.equal(run([fail, "--spec", specs.fail]).status, 1);
		assert.equal(run([empty, "--spec", specs.empty]).status, 2);
		assert.equal(run([baseDir, "--spec", specs.baseline, "--mode", "baseline"]).status, 3);
		assert.equal(run([clean, "--spec", specs.pass, "--mode", "production"]).status, 64);
		assert.equal(run([clean, "--spec", specs.pass, "--bogus", "x"]).status, 64);
		const linked = join(base, "scanner-link.mjs");
		execFileSync("ln", ["-s", CLI, linked]);
		assert.equal(spawnSync(process.execPath, [linked, clean, "--spec", specs.pass], { encoding: "utf8" }).status, 0);
	} finally {
		rmSync(base, { recursive: true, force: true });
	}
});

test("tarball reader accepts system tar output", (t) => {
	let tarPath;
	try { tarPath = execFileSync("which", ["tar"], { encoding: "utf8" }).trim(); } catch { t.skip("tar unavailable"); return; }
	const base = mkdtempSync(join(tmpdir(), "qsp-systar-"));
	const src = join(base, "src");
	const dist = join(base, "dist");
	mkdirSync(src, { recursive: true });
	mkdirSync(dist, { recursive: true });
	writeFileSync(join(src, "index.html"), MARKERS.BODY);
	const archive = join(dist, "bundle.tar.gz");
	execFileSync(tarPath, ["-czf", archive, "-C", src, "index.html"]);
	try {
		const r = scan(dist, makeSpec());
		assert.equal(r.status, "FAIL");
		assert.ok(r.unexpected.some((h) => h.marker === "BODY" && h.file.startsWith("bundle.tar.gz!")));
	} finally {
		rmSync(base, { recursive: true, force: true });
	}
});

test("scanner provenance header pins the frozen R11 source hash", () => {
	const src = readFileSync(new URL("./scan-leaks-qsp.mjs", import.meta.url), "utf8");
	assert.match(src, /77504fba8f01700a4c604d61b7e2f53a5ceceffd705d70aa6a5514f4a60dd983/);
	assert.match(src, /0 = PASS \| 1 = FAIL \| 2 = INCOMPLETE \| 3 = BASELINE/);
});

test("generated tarball builder is readable by the scanner (synthetic path)", () => {
	const base = mkdtempSync(join(tmpdir(), "qsp-selftar-"));
	const dist = join(base, "dist");
	mkdirSync(dist, { recursive: true });
	writeFileSync(join(dist, "package.tgz"), makeTgz({ "protected/body.txt": MARKERS.BODY }));
	try {
		const r = scan(dist, makeSpec({ required_files: [], required_surfaces: [], forbidden_paths: [], must_appear: [] }));
		assert.equal(r.status, "FAIL");
		assert.ok(r.unexpected.some((h) => h.file.startsWith("package.tgz!")));
	} finally {
		rmSync(base, { recursive: true, force: true });
	}
});

test("CLI strict parsing and machine-readable pre-scan failures", () => {
	const base = mkdtempSync(join(tmpdir(), "qsp-cli-strict-"));
	const dist = join(base, "dist");
	mkdirSync(dist, { recursive: true });
	writeFileSync(join(dist, "index.html"), MARKERS.TITLE);
	const specPath = join(base, "spec.json");
	writeFileSync(specPath, JSON.stringify({ markers: { TITLE: MARKERS.TITLE }, must_appear: ["TITLE"] }));
	const run = (args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
	try {
		assert.equal(run([dist, "--spec", specPath, "--spec", specPath]).status, 64);
		assert.equal(run([dist, "--spec", specPath, "extra"]).status, 64);
		assert.equal(run([dist]).status, 64);
		assert.equal(run([dist, "--spec", specPath, "--mode", "acceptance", "--mode", "baseline"]).status, 64);

		const badSpec = join(base, "bad.json");
		writeFileSync(badSpec, "{");
		const malformed = run([dist, "--spec", badSpec]);
		assert.equal(malformed.status, 2);
		assert.ok(JSON.parse(malformed.stdout).incomplete_reasons.includes("spec_parse_error"));

		const missingSpec = join(base, "missing.json");
		const unreadable = run([dist, "--spec", missingSpec]);
		assert.equal(unreadable.status, 2);
		assert.ok(JSON.parse(unreadable.stdout).incomplete_reasons.includes("spec_unreadable"));

		const outDir = join(base, "outdir");
		mkdirSync(outDir);
		const writeFail = run([dist, "--spec", specPath, "--json", outDir]);
		assert.equal(writeFail.status, 2);
		assert.ok(JSON.parse(writeFail.stdout).incomplete_reasons.includes("report_write_failed"));
	} finally {
		rmSync(base, { recursive: true, force: true });
	}
});
