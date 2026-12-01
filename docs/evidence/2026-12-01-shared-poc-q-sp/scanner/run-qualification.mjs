// Q-SP evidence runner. Executes the shared scenario table, writes machine-readable
// reports, the fixture spec, the coverage matrix and the CLI exit-code matrix.
// Reproduction: node run-qualification.mjs
import {
	mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, symlinkSync, existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { scan } from "./scan-leaks-qsp.mjs";
import {
	BASE_SPEC, MARKERS, fixtureSpecDigest, scenarios, sha, writeFiles,
} from "./scenarios.mjs";
import { OBLIGATIONS } from "./obligations.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const EVIDENCE = dirname(HERE);
const REPORTS = join(EVIDENCE, "results", "reports");
const CLI = join(HERE, "scan-leaks-qsp.mjs");
const FROZEN = {
	path: "research/r11@abe3409f docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs",
	sha256: "77504fba8f01700a4c604d61b7e2f53a5ceceffd705d70aa6a5514f4a60dd983",
	gate_sha256: "f0f0274eca67615d296f385223f6a9bc5a76acdb69f401fabcda665e00138f30",
	selftest_sha256: "13622bb7a522919ebd06b1812c2e5a9e34a48d9e5ac31d4b741d2c9223838501",
	commit: "abe3409fed3818d6c319800d4028d7c4df2dc20e",
};
const AUTHORITY = {
	research_archive: "2d3be761df75c10dbc72c2dbb0c8573941d47c70",
	od_e_comment: "https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7298788701",
	execution_comment: "https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7298974845",
};

mkdirSync(REPORTS, { recursive: true });
mkdirSync(join(EVIDENCE, "fixtures"), { recursive: true });
const scannerSha = sha(readFileSync(new URL("./scan-leaks-qsp.mjs", import.meta.url)));

// ---- scenarios -------------------------------------------------------------
const results = [];
let scenarioFailures = 0;
for (const s of scenarios) {
	const skipped = s.skip?.() === true;
	let report = null;
	let error = null;
	if (!skipped) {
		const tree = s.build();
		try {
			report = scan(tree.root, s.spec ? s.spec() : BASE_SPEC, s.mode, s.options);
		} catch (err) {
			error = String(err?.stack ?? err);
		} finally {
			tree.cleanup();
		}
	}
	let ok = !skipped && !error;
	if (ok) {
		ok = report.status === s.expected.status && report.exit_code === s.expected.exit;
		if (s.expected.reason) ok = ok && report.incomplete_reasons.includes(s.expected.reason);
		if (report.exit_code === 2) ok = ok && report.incomplete_reasons.length > 0;
		if (s.verify) ok = ok && Boolean(s.verify(report));
	}
	if (!ok) scenarioFailures++;
	const record = {
		id: s.id,
		obligations: s.obligations,
		description: s.description,
		mode: s.mode,
		expected: s.expected,
		skipped,
		ok,
		...(error ? { error } : {}),
		...(report ? {
			actual: {
				status: report.status,
				exit_code: report.exit_code,
				incomplete_reasons: report.incomplete_reasons,
				summary: report.summary,
				archives_scanned: report.coverage.archives_scanned.length,
				archive_entries_scanned: report.coverage.archive_entries_scanned,
				absence_controls: report.coverage.absence_controls,
			},
		} : {}),
	};
	results.push(record);
	if (report) {
		writeFileSync(join(REPORTS, `${s.id}.json`), `${JSON.stringify(report, null, 1)}\n`);
	}
	console.log(`SCENARIO ${ok ? "PASS" : "FAIL"} ${s.id} expected=${s.expected.status}/${s.expected.exit}` +
		` actual=${skipped ? "SKIPPED" : error ? "ERROR" : `${report.status}/${report.exit_code}`}`);
}

// ---- CLI exit-code matrix --------------------------------------------------
const cliBase = mkdtempSync(join(tmpdir(), "qsp-cli-evidence-"));
const passDir = join(cliBase, "pass");
const failDir = join(cliBase, "fail");
const baseDir = join(cliBase, "baseline");
const emptyDir = join(cliBase, "empty");
for (const d of [passDir, failDir, baseDir, emptyDir]) mkdirSync(d, { recursive: true });
writeFiles(passDir, { "index.html": MARKERS.TITLE });
writeFiles(failDir, { "index.html": `${MARKERS.TITLE} ${MARKERS.BODY}` });
writeFiles(baseDir, { "index.html": `${MARKERS.TITLE} ${MARKERS.BODY}` });
const specPass = join(cliBase, "pass.json");
const specFail = join(cliBase, "fail.json");
const specBase = join(cliBase, "baseline.json");
writeFileSync(specPass, JSON.stringify({
	markers: { TITLE: MARKERS.TITLE, BODY: MARKERS.BODY },
	forbidden: ["BODY"],
	allowed_public: [{ marker: "TITLE", surfaces: ["index.html"] }],
	must_appear: [{ marker: "TITLE", surfaces: ["index.html"] }],
}));
writeFileSync(specFail, JSON.stringify({
	markers: { TITLE: MARKERS.TITLE, BODY: MARKERS.BODY },
	forbidden: ["BODY"],
	allowed_public: [{ marker: "TITLE", surfaces: ["index.html"] }],
}));
writeFileSync(specBase, JSON.stringify({
	markers: { TITLE: MARKERS.TITLE, BODY: MARKERS.BODY },
	forbidden: ["BODY"],
	allowed_public: [{ marker: "TITLE", surfaces: ["index.html"] }],
	expected_failures: [{ marker: "BODY", surfaces: ["index.html"] }],
}));
const cliLink = join(cliBase, "scanner-link.mjs");
symlinkSync(CLI, cliLink);
const runCli = (args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
const cliCases = [
	{ case: "pass", args: [passDir, "--spec", specPass], expected: 0 },
	{ case: "fail", args: [failDir, "--spec", specFail], expected: 1 },
	{ case: "incomplete-empty", args: [emptyDir, "--spec", specPass], expected: 2 },
	{ case: "baseline", args: [baseDir, "--spec", specBase, "--mode", "baseline"], expected: 3 },
	{ case: "invalid-mode", args: [passDir, "--spec", specPass, "--mode", "production"], expected: 64 },
	{ case: "unknown-flag", args: [passDir, "--spec", specPass, "--bogus", "x"], expected: 64 },
];
const cliResults = cliCases.map((c) => {
	const r = runCli(c.args);
	return {
		case: c.case,
		expected_exit: c.expected,
		actual_exit: r.status,
		ok: r.status === c.expected,
		stdout_last: String(r.stdout ?? "").trim().split("\n").slice(-1)[0] ?? "",
		stderr: String(r.stderr ?? "").trim().slice(0, 400),
	};
});
// Symlinked invocation must run (entrypoint regression from SEC-R11-16).
const symlinkRun = spawnSync(process.execPath, [cliLink, passDir, "--spec", specPass], { encoding: "utf8" });
cliResults.push({
	case: "symlink-invocation",
	expected_exit: 0,
	actual_exit: symlinkRun.status,
	ok: symlinkRun.status === 0,
	stdout_last: String(symlinkRun.stdout ?? "").trim().split("\n").slice(-1)[0] ?? "",
	stderr: String(symlinkRun.stderr ?? "").trim().slice(0, 400),
});
rmSync(cliBase, { recursive: true, force: true });
const cliFailures = cliResults.filter((c) => !c.ok).length;
for (const c of cliResults) {
	console.log(`CLI ${c.ok ? "PASS" : "FAIL"} ${c.case} expected=${c.expected_exit} actual=${c.actual_exit}`);
}

// ---- coverage matrix -------------------------------------------------------
const byObligation = new Map(OBLIGATIONS.map((o) => [o.id, []]));
for (const r of results) {
	for (const id of r.obligations) byObligation.get(id)?.push(r);
}
const coverageRows = OBLIGATIONS.map((o) => {
	const rows = byObligation.get(o.id) ?? [];
	const actual = rows.map((r) => `${r.id}=${r.skipped ? "SKIPPED" : `${r.actual?.status ?? "ERROR"}/${r.actual?.exit_code ?? "?"}`}`).join("; ");
	const expected = rows.map((r) => `${r.id}=${r.expected.status}/${r.expected.exit}`).join("; ");
	const evidencePath = o.evidence ? join(EVIDENCE, o.evidence) : null;
	let evidenceStatus = null;
	if (evidencePath && existsSync(evidencePath)) {
		try { evidenceStatus = JSON.parse(readFileSync(evidencePath, "utf8")).status; } catch { evidenceStatus = null; }
	}
	const uncovered = rows.length === 0 && !o.covered_by && evidenceStatus !== "PASS";
	const failed = rows.some((r) => !r.ok) || uncovered;
	return {
		obligation: o.id,
		requirement: o.requirement,
		refs: o.refs,
		scenarios: rows.length ? rows.map((r) => r.id).join("; ") : `evidence: ${o.evidence}`,
		expected,
		actual: rows.length ? actual : `verification=${evidenceStatus ?? "MISSING"}`,
		result: failed ? "FAIL" : "PASS",
	};
});
const uncovered = coverageRows.filter((r) => r.result === "FAIL").map((r) => r.obligation);

// ---- write evidence --------------------------------------------------------
const generated = new Date().toISOString();
const qualification = {
	version: 1,
	generated_at: generated,
	fixture_set: "QSP synthetic qualification fixtures (distinct from canonical Q-FIXTURE)",
	authority: AUTHORITY,
	environment: { node: process.version, platform: process.platform, arch: process.arch },
	scanner: { file: "scan-leaks-qsp.mjs", sha256: scannerSha, frozen_source: FROZEN },
	fixture_spec_digest: fixtureSpecDigest(),
	summary: {
		scenarios: results.length,
		passed: results.filter((r) => r.ok && !r.skipped).length,
		failed: scenarioFailures,
		skipped: results.filter((r) => r.skipped).length,
		cli_failures: cliFailures,
		uncovered_obligations: uncovered.length,
	},
	scenarios: results,
	cli: cliResults,
};
writeFileSync(join(EVIDENCE, "results", "qualification.json"), `${JSON.stringify(qualification, null, 1)}\n`);
writeFileSync(join(EVIDENCE, "results", "cli-exit-codes.json"), `${JSON.stringify({ generated_at: generated, cases: cliResults }, null, 1)}\n`);
writeFileSync(join(EVIDENCE, "results", "coverage.json"), `${JSON.stringify({
	generated_at: generated,
	obligations: coverageRows,
	uncovered,
}, null, 1)}\n`);

const tsv = [
	"obligation\trequirement\treferences\tscenarios\texpected\tactual\tresult",
	...coverageRows.map((r) => [r.obligation, r.requirement, r.refs, r.scenarios, r.expected, r.actual, r.result]
		.map((v) => String(v).replace(/[\t\r\n]/g, " ")).join("\t")),
].join("\n");
writeFileSync(join(EVIDENCE, "coverage-matrix.tsv"), `${tsv}\n`);

const fixtureSpec = {
	generated_at: generated,
	fixture_set: "QSP synthetic qualification fixtures (distinct from canonical Q-FIXTURE)",
	digest: fixtureSpecDigest(),
	base_spec: BASE_SPEC,
	scenarios: scenarios.map((s) => ({
		id: s.id,
		obligations: s.obligations,
		description: s.description,
		mode: s.mode,
		expected: s.expected,
		skip: s.skip?.() === true,
		resolved_spec: s.spec ? s.spec() : BASE_SPEC,
	})),
};
writeFileSync(join(EVIDENCE, "fixtures", "fixture-spec.json"), `${JSON.stringify(fixtureSpec, null, 1)}\n`);

const provenance = {
	generated_at: generated,
	authority: AUTHORITY,
	frozen_scanner_source: FROZEN,
	scanner_sha256: scannerSha,
	fixture_spec_digest: fixtureSpecDigest(),
	scenarios_sha256: sha(readFileSync(new URL("./scenarios.mjs", import.meta.url))),
	obligations_sha256: sha(readFileSync(new URL("./obligations.mjs", import.meta.url))),
	runner_sha256: sha(readFileSync(new URL("./run-qualification.mjs", import.meta.url))),
	node: process.version,
	reproduction: "node scanner/run-qualification.mjs",
};
writeFileSync(join(EVIDENCE, "provenance.json"), `${JSON.stringify(provenance, null, 1)}\n`);

// ---- console + exit --------------------------------------------------------
console.log(`SCENARIOS total=${results.length} passed=${qualification.summary.passed} failed=${scenarioFailures} skipped=${qualification.summary.skipped}`);
console.log(`CLI cases=${cliResults.length} failures=${cliFailures}`);
console.log(`COVERAGE obligations=${OBLIGATIONS.length} uncovered=${uncovered.length}`);
console.log(`SCANNER sha256=${scannerSha}`);
console.log(`FIXTURE_SPEC sha256=${fixtureSpec.digest}`);
const pass = scenarioFailures === 0 && cliFailures === 0 && uncovered.length === 0;
console.log(`QSP_QUALIFICATION=${pass ? "PASS" : "FAIL"}`);
process.exit(pass ? 0 : 1);
