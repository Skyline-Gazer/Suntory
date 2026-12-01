// Q-SP independent verification. Reads the committed evidence read-only, verifies
// SHA256SUMS, frozen Git objects, Owner authority readback, provenance, every scenario,
// self-tests, CLI exits and accounting. Writes only the verification output directory.
// Usage: node verify-qualification.mjs [--repo <path>] [--out <dir>]
import { createHash } from "node:crypto";
import {
	existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { scan } from "./scan-leaks-qsp.mjs";
import { BASE_SPEC, MARKERS, cleanFiles, fixtureSpecDigest, scenarios, writeFiles } from "./scenarios.mjs";
import { OBLIGATIONS } from "./obligations.mjs";
import { validateEvidenceInventory } from "./inventory.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const EVIDENCE = dirname(HERE);
const DEFAULT_REPO = resolve(EVIDENCE, "../../..");
const FROZEN_COMMIT = "abe3409fed3818d6c319800d4028d7c4df2dc20e";
const FROZEN = {
	"docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs": "77504fba8f01700a4c604d61b7e2f53a5ceceffd705d70aa6a5514f4a60dd983",
	"docs/evidence/2026-11-30-r11/scan-gates.test.mjs": "f0f0274eca67615d296f385223f6a9bc5a76acdb69f401fabcda665e00138f30",
	"docs/evidence/2026-11-30-r11/scan-leaks-v2.test.mjs": "13622bb7a522919ebd06b1812c2e5a9e34a48d9e5ac31d4b741d2c9223838501",
	"docs/evidence/2026-11-30-r11/scan-spec.json": "4780e1df70fb934da694612510b211531ed0bcfbf92077abc1bf7406e8a8f136",
	"docs/evidence/2026-11-30-r11/findings-and-conflict-register.md": "4d0ac41c989d966956b15d8b0ca1737b6927170c481ead57bcd9f48c036c9509",
	"docs/evidence/2026-11-30-r11/shared-poc-security-gates.md": "74191362fa1b3d8b5861d88afc0aaf7ccbfc480122be39f5237aee032f6e1cff",
	"docs/evidence/2026-11-30-r11/residual-handoff-register.md": "6fd930a5c58936e908353d8ae8193e672200c73c351709c42ccceef11b78cf0a",
	"docs/evidence/2026-11-30-r11/scan-v2-results.log": "fe0b4feedc8e424575e985c76e3622c5965cd39e7851c83b50d1164e7798edca",
};
const AUTHORITY = [
	{ id: 7298788701, file: "authority/issue15-comment-7298788701.json" },
	{ id: 7298974845, file: "authority/issue15-comment-7298974845.json" },
];
const EXPECTED_SCENARIOS = 104;
const EXPECTED_TESTS = 144;
const EXPECTED_OBLIGATIONS = 27;
const EXPECTED_CLI = 7;
const EXPECTED_VERIFY_CLI = 10;

function argValue(name, fallback) {
	const i = process.argv.indexOf(name);
	return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback;
}
const REPO = resolve(argValue("--repo", DEFAULT_REPO));
const OUT = resolve(argValue("--out", join(EVIDENCE, "verification")));
mkdirSync(OUT, { recursive: true });
const ENV = {
	node: process.version, platform: process.platform, arch: process.arch,
	uid: process.getuid?.() ?? null, user: process.env.USER ?? null,
	cwd: process.cwd(), tmpdir: tmpdir(),
};
const CHECKS_ONLY = process.env.QSP_VERIFY_CHECKS_ONLY === "1";
const checks = {};
const failures = [];
const incomplete = [];

function digest(buf) { return createHash("sha256").update(buf).digest("hex"); }


// 1. Exact checksum inventory, verified before any regeneration.
{
	const inventory = validateEvidenceInventory(EVIDENCE);
	checks.checksums = inventory.checksums;
	checks.inventory = inventory.inventory;
	if (!checks.checksums.ok) failures.push("checksums");
	if (!checks.inventory.ok) failures.push("inventory");
}

// 1b. Required scenario/test/obligation identities and counts.
try {
	const qualification = JSON.parse(readFileSync(join(EVIDENCE, "results", "qualification.json"), "utf8"));
	const coverage = JSON.parse(readFileSync(join(EVIDENCE, "results", "coverage.json"), "utf8"));
	const fixture = JSON.parse(readFileSync(join(EVIDENCE, "fixtures", "fixture-spec.json"), "utf8"));
	const expectedScenarios = scenarios.map((s) => s.id);
	const qualificationIds = qualification.scenarios.map((s) => s.id);
	const coverageIds = coverage.obligations.map((o) => o.obligation);
	const fixtureIds = fixture.scenarios.map((s) => s.id);
	const matrixRows = readFileSync(join(EVIDENCE, "coverage-matrix.tsv"), "utf8").trim().split("\n").slice(1).filter(Boolean);
	const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
	const ok = qualification.scenarios.length === EXPECTED_SCENARIOS &&
		same(qualificationIds, expectedScenarios) &&
		qualification.summary.scenarios === EXPECTED_SCENARIOS &&
		qualification.cli.length === EXPECTED_CLI &&
		coverage.obligations.length === EXPECTED_OBLIGATIONS &&
		coverage.obligations.every((o) => o.result === "PASS") &&
		same(coverageIds, OBLIGATIONS.map((o) => o.id)) &&
		fixture.scenarios.length === EXPECTED_SCENARIOS &&
		same(fixtureIds, expectedScenarios) &&
		matrixRows.length === EXPECTED_OBLIGATIONS;
	checks.identity = {
		ok,
		scenarios: qualification.scenarios.length,
		cli: qualification.cli.length,
		obligations: coverage.obligations.length,
		matrixRows: matrixRows.length,
	};
	if (!ok) failures.push("identity");
} catch (err) {
	checks.identity = { ok: false, error: String(err?.message ?? err) };
	failures.push("identity");
}

// 2. Frozen source against actual pinned Git objects.
{
	const results = [];
	let unavailable = false;
	for (const [path, expected] of Object.entries(FROZEN)) {
		const r = spawnSync("git", ["-C", REPO, "cat-file", "-p", `${FROZEN_COMMIT}:${path}`], { encoding: null });
		if (r.status !== 0) {
			unavailable = true;
			results.push({ path, ok: false, reason: "pinned Git object unavailable" });
			continue;
		}
		const actual = digest(r.stdout);
		results.push({ path, expected, actual, ok: actual === expected });
		if (actual !== expected) failures.push(`frozen:${path}`);
	}
	checks.frozen = { ok: !unavailable && results.every((r) => r.ok), unavailable, results };
	if (unavailable) incomplete.push("frozen_git_objects_unavailable");
}

// 3. Owner authority copies against the authoritative comments.
{
	const results = [];
	let unavailable = false;
	for (const a of AUTHORITY) {
		const r = spawnSync("gh", ["api", `repos/Skyline-Gazer/Suntory/issues/comments/${a.id}`], { encoding: "utf8" });
		if (r.status !== 0) {
			unavailable = true;
			results.push({ id: a.id, ok: false, reason: "gh api unavailable" });
			continue;
		}
		let live;
		try { live = JSON.parse(r.stdout); } catch { unavailable = true; results.push({ id: a.id, ok: false, reason: "gh api non-JSON" }); continue; }
		let stored;
		try { stored = JSON.parse(readFileSync(join(EVIDENCE, a.file), "utf8")); } catch {
			unavailable = true;
			results.push({ id: a.id, ok: false, reason: "authority copy unreadable" });
			continue;
		}
		const same = live.id === stored.id && live.created_at === stored.created_at && live.body === stored.body;
		results.push({ id: a.id, ok: same, created_at: live.created_at, body_sha256: digest(Buffer.from(live.body)) });
		if (!same) failures.push(`authority:${a.id}`);
	}
	checks.authority = { ok: !unavailable && results.every((r) => r.ok), unavailable, results };
	if (unavailable) incomplete.push("authority_readback_unavailable");
}

// 4. Provenance and fixture spec.
try {
	const prov = JSON.parse(readFileSync(join(EVIDENCE, "provenance.json"), "utf8"));
	const scannerSha = digest(readFileSync(join(HERE, "scan-leaks-qsp.mjs")));
	const specDigest = fixtureSpecDigest();
	const results = [
		{ name: "scanner_sha256", ok: prov.scanner_sha256 === scannerSha, expected: prov.scanner_sha256, actual: scannerSha },
		{ name: "fixture_spec_digest", ok: prov.fixture_spec_digest === specDigest, expected: prov.fixture_spec_digest, actual: specDigest },
		{ name: "frozen_source_sha256", ok: prov.frozen_scanner_source?.sha256 === FROZEN["docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs"] },
	];
	checks.provenance = { ok: results.every((r) => r.ok), results };
	if (!checks.provenance.ok) failures.push("provenance");
} catch (err) {
	checks.provenance = { ok: false, error: String(err?.message ?? err) };
	failures.push("provenance");
}

// 5. Every scenario in a disposable directory, including accounting.
if (!CHECKS_ONLY) {
{
	const results = [];
	for (const s of scenarios) {
		const skipped = s.skip?.() === true;
		if (skipped) {
			results.push({ id: s.id, skipped: true, ok: false });
			incomplete.push(`scenario_skipped:${s.id}`);
			continue;
		}
		const tree = s.build();
		let report;
		try { report = scan(tree.root, s.spec ? s.spec() : BASE_SPEC, s.mode, s.options); }
		finally { tree.cleanup(); }
		const topSum = Object.values(report.coverage.dispositions).reduce((a, b) => a + b, 0);
		const entrySum = Object.values(report.coverage.archive_entries).reduce((a, b) => a + b, 0);
		const recordSum = report.coverage.archive_records.regular +
			report.coverage.archive_records.directory + report.coverage.archive_records.metadata;
		const accounting = report.coverage.accounting_ok && topSum === report.coverage.total_files &&
			entrySum === report.coverage.archive_entries_total && recordSum === report.coverage.archive_records_total;
		const ok = report.status === s.expected.status && report.exit_code === s.expected.exit &&
			(!s.expected.reason || report.incomplete_reasons.includes(s.expected.reason)) &&
			(report.exit_code !== 2 || report.incomplete_reasons.length > 0) &&
			(!s.verify || s.verify(report)) && accounting;
		results.push({ id: s.id, expected: s.expected, actual: { status: report.status, exit_code: report.exit_code, reasons: report.incomplete_reasons }, accounting, ok });
		if (!ok) failures.push(`scenario:${s.id}`);
	}
	checks.scenarios = { ok: results.length === EXPECTED_SCENARIOS && results.every((r) => r.ok), count: results.length, results };
}

// 6. Full self-test run; skipped tests are INCOMPLETE, not qualification PASS.
{
	const tap = join(OUT, "self-tests.tap");
	const temp = mkdtempSync(join(tmpdir(), "qsp-verify-tests-"));
	const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap",
		"scanner/scan-leaks-qsp-v3-self.test.mjs",
		"scanner/scan-gates-qsp.test.mjs",
		"scanner/qsp-qualification.test.mjs",
		"scanner/verification-mutation.test.mjs",
	], { cwd: EVIDENCE, encoding: "utf8", env: { ...process.env, TMPDIR: temp } });
	rmSync(temp, { recursive: true, force: true });
	const pass = Number((r.stdout.match(/^# pass (\d+)$/m) ?? [])[1] ?? -1);
	const fail = Number((r.stdout.match(/^# fail (\d+)$/m) ?? [])[1] ?? -1);
	const skipped = Number((r.stdout.match(/^# skipped (\d+)$/m) ?? [])[1] ?? 0);
	checks.self_tests = { ok: r.status === 0 && pass === EXPECTED_TESTS && fail === 0 && skipped === 0, exit: r.status, pass, fail, skipped };
	if (!checks.self_tests.ok) failures.push("self_tests");
	if (skipped > 0) incomplete.push("self_tests_skipped");
	writeFileSync(tap, r.stdout);
}

// 7. CLI exit-code matrix, including strict parsing and pre-scan reasons.
{
	const base = mkdtempSync(join(tmpdir(), "qsp-verify-cli-"));
	const dist = join(base, "dist");
	mkdirSync(dist, { recursive: true });
	writeFiles(dist, cleanFiles());
	const spec = join(base, "spec.json");
	writeFileSync(spec, JSON.stringify({ markers: { TITLE: MARKERS.TITLE }, must_appear: ["TITLE"], allowed_public: [{ marker: "TITLE", surfaces: ["**"] }] }));
	const baselineSpec = join(base, "baseline.json");
	writeFileSync(baselineSpec, JSON.stringify({ markers: { TITLE: MARKERS.TITLE }, must_appear: ["TITLE"], allowed_public: [{ marker: "TITLE", surfaces: ["**"] }], expected_failures: [] }));
	const baselineOkSpec = join(base, "baseline-ok.json");
	writeFileSync(baselineOkSpec, JSON.stringify({ markers: { BODY: MARKERS.BODY }, forbidden: ["BODY"], expected_failures: [{ marker: "BODY", surfaces: ["index.html"] }] }));
	const failDir = join(base, "fail");
	mkdirSync(failDir, { recursive: true });
	writeFileSync(join(failDir, "index.html"), MARKERS.BODY);
	const failSpec = join(base, "fail.json");
	writeFileSync(failSpec, JSON.stringify({ markers: { BODY: MARKERS.BODY }, forbidden: ["BODY"] }));
	const empty = join(base, "empty");
	mkdirSync(empty, { recursive: true });
	const badSpec = join(base, "bad.json");
	writeFileSync(badSpec, "{");
	const outDir = join(base, "outdir");
	mkdirSync(outDir);
	const run = (args) => spawnSync(process.execPath, [join(HERE, "scan-leaks-qsp.mjs"), ...args], { encoding: "utf8" });
	const cases = [
		{ id: "pass", args: [dist, "--spec", spec], exit: 0 },
		{ id: "fail", args: [failDir, "--spec", failSpec], exit: 1 },
		{ id: "incomplete", args: [empty, "--spec", spec], exit: 2 },
		{ id: "baseline-without-expectations", args: [dist, "--spec", baselineSpec, "--mode", "baseline"], exit: 2 },
		{ id: "baseline-expected", args: [failDir, "--spec", baselineOkSpec, "--mode", "baseline"], exit: 3 },
		{ id: "invalid-mode", args: [dist, "--spec", spec, "--mode", "production"], exit: 64 },
		{ id: "duplicate", args: [dist, "--spec", spec, "--spec", spec], exit: 64 },
		{ id: "extra-positional", args: [dist, "--spec", spec, "extra"], exit: 64 },
	];
	const results = cases.map((c) => {
		const r = run(c.args);
		let report = null;
		try { report = JSON.parse(r.stdout); } catch { /* usage errors have no JSON */ }
		return { id: c.id, expected: c.exit, actual: r.status, ok: r.status === c.exit, reasons: report?.incomplete_reasons ?? [] };
	});
	const malformed = run([dist, "--spec", badSpec]);
	let malformedReport = null;
	try { malformedReport = JSON.parse(malformed.stdout); } catch { /* handled below */ }
	results.push({
		id: "malformed-spec", expected: 2, actual: malformed.status,
		ok: malformed.status === 2 && malformedReport?.incomplete_reasons?.includes("spec_parse_error"),
		reasons: malformedReport?.incomplete_reasons ?? [],
	});
	const writeFail = run([dist, "--spec", spec, "--json", outDir]);
	let writeReport = null;
	try { writeReport = JSON.parse(writeFail.stdout); } catch { /* handled below */ }
	results.push({
		id: "report-write-failure", expected: 2, actual: writeFail.status,
		ok: writeFail.status === 2 && writeReport?.incomplete_reasons?.includes("report_write_failed"),
		reasons: writeReport?.incomplete_reasons ?? [],
	});
	rmSync(base, { recursive: true, force: true });
	checks.cli = { ok: results.length === EXPECTED_VERIFY_CLI && results.every((r) => r.ok), count: results.length, results };
	if (!checks.cli.ok) failures.push("cli");
}

}
if (CHECKS_ONLY) {
	checks.scenarios = { ok: true, skipped: true };
	checks.self_tests = { ok: true, skipped: true };
	checks.cli = { ok: true, skipped: true };
	incomplete.push("runtime_skipped");
}
// 8. Qualification status: missing mandatory checks are INCOMPLETE; mismatches are FAIL.
const status = incomplete.length > 0 ? "INCOMPLETE" : failures.length > 0 ? "FAIL" : "PASS";
const obligation26 = {
	result: status === "PASS" ? "PASS" : "FAIL",
	checksums_verified: checks.checksums?.ok === true,
	inventory_verified: checks.inventory?.ok === true,
	identity_verified: checks.identity?.ok === true,
	frozen_git_objects_verified: checks.frozen?.ok === true,
	authority_verified: checks.authority?.ok === true,
	provenance_verified: checks.provenance?.ok === true,
	self_tests_verified: checks.self_tests?.ok === true,
	scenarios_verified: checks.scenarios?.ok === true,
	cli_verified: checks.cli?.ok === true,
};
const verification = {
	version: 1,
	status,
	failures,
	incomplete,
	obligation_26: obligation26,
	checks,
	environment: ENV,
	reproduction: "node scanner/verify-qualification.mjs",
};
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "qualification-verification.json"), `${JSON.stringify(verification, null, 1)}\n`);
const log = [
	`QSP_VERIFICATION=${status}`,
	`checksums=${checks.checksums?.ok} entries=${checks.checksums?.entries}`,
	`inventory=${checks.inventory?.ok} identity=${checks.identity?.ok}`,
	`frozen=${checks.frozen?.ok}`,
	`authority=${checks.authority?.ok}`,
	`provenance=${checks.provenance?.ok}`,
	`scenarios=${checks.scenarios?.ok}`,
	`self_tests=${checks.self_tests?.ok} pass=${checks.self_tests?.pass} fail=${checks.self_tests?.fail} skipped=${checks.self_tests?.skipped}`,
	`cli=${checks.cli?.ok}`,
	`failures=${failures.join(",") || "none"}`,
	`incomplete=${incomplete.join(",") || "none"}`,
].join("\n");
writeFileSync(join(OUT, "verification.log"), `${log}\n`);
console.log(log);
process.exit(status === "PASS" ? 0 : status === "INCOMPLETE" ? 2 : 1);
