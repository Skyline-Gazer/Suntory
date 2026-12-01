#!/usr/bin/env node
// Aggregate SP-05 outcome rows into coverage verdicts and the gate verdict.
//
// The frozen gate-outcome-coverage row set is authoritative: every row must have
// exactly one binding observation, its classification must hold, and the
// expectation must match the frozen expected-outcomes row. Only then is a gate
// verdict computed. Any defect in the evidence itself is INCOMPLETE, never PASS.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function opt(name) {
  const i = args.indexOf(name);
  if (i < 0) throw new Error(`missing ${name}`);
  return path.resolve(args[i + 1]);
}
const OUT = opt("--out");
const GATE_ROWS = opt("--gate-rows");
const BINDING = opt("--binding");
const DIAGNOSTIC = opt("--diagnostic");
const EXPECTED = opt("--expected");
const COVERAGE = opt("--coverage");
const CONSUMPTION = opt("--consumption");
const GATE = "SP-05";

function tsv(file) {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
  const head = lines.shift().split("\t");
  return lines.map((line) => {
    const cols = line.split("\t");
    return Object.fromEntries(head.map((name, i) => [name, cols[i] ?? ""]));
  });
}

const gateRows = tsv(GATE_ROWS);
const binding = new Map(tsv(BINDING).map((r) => [r.outcome_id, r]));
const diagnostic = new Map(tsv(DIAGNOSTIC).map((r) => [r.outcome_id, r]));
const expected = new Map(tsv(EXPECTED).map((r) => [r.outcome_id, r]));
const coverage = tsv(COVERAGE)[0];

const assertions = [];
function assert(status, id, detail, evidence) {
  assertions.push([status, id, detail, evidence].map((v) => String(v).replace(/[\t\n]/g, " ")).join("\t"));
}

const problems = [];
const byClass = { BINDING_ACCEPTANCE: { PASS: 0, FAIL: 0, NOT_VERIFIED: 0, INCOMPLETE: 0 }, NOT_VERIFIED: { NOT_VERIFIED: 0 }, CONFLICT_HISTORY: { CONFLICT: 0 } };
const fixtureCounts = {};
let conflict = 0;

for (const row of gateRows) {
  const obs = binding.get(row.outcome_id);
  const exp = expected.get(row.outcome_id);
  if (!obs) { problems.push(`${row.outcome_id}: no binding observation`); assert("INCOMPLETE", `cover-${row.outcome_id}`, "no binding observation", "-"); continue; }
  if (!exp) { problems.push(`${row.outcome_id}: no frozen expected row`); assert("INCOMPLETE", `cover-${row.outcome_id}`, "no frozen expected row", "-"); continue; }
  if (obs.fixture_id !== row.fixture_id || exp.fixture_id !== row.fixture_id) {
    problems.push(`${row.outcome_id}: fixture id mismatch`);
    assert("INCOMPLETE", `cover-${row.outcome_id}`, `fixture mismatch gate=${row.fixture_id} binding=${obs.fixture_id} expected=${exp.fixture_id}`, "-");
  }
  if (obs.surface !== exp.surface) {
    problems.push(`${row.outcome_id}: surface mismatch`);
    assert("INCOMPLETE", `cover-${row.outcome_id}`, `surface mismatch expected=${exp.surface} observed=${obs.surface}`, "-");
  }
  if (obs.expectation !== row.expectation) {
    problems.push(`${row.outcome_id}: expectation mismatch`);
    assert("INCOMPLETE", `cover-${row.outcome_id}`, `expectation mismatch gate=${row.expectation} observed=${obs.expectation}`, "-");
  }
  fixtureCounts[row.fixture_id] = (fixtureCounts[row.fixture_id] ?? 0) + 1;

  if (row.classification === "BINDING_ACCEPTANCE") {
    if (!(obs.verdict in byClass.BINDING_ACCEPTANCE)) {
      problems.push(`${row.outcome_id}: invalid binding verdict ${obs.verdict}`);
      assert("INCOMPLETE", `class-${row.outcome_id}`, `invalid binding verdict ${obs.verdict}`, obs.evidence);
      continue;
    }
    byClass.BINDING_ACCEPTANCE[obs.verdict] += 1;
  } else if (row.classification === "NOT_VERIFIED") {
    if (obs.verdict !== "NOT_VERIFIED") {
      problems.push(`${row.outcome_id}: approved NOT_VERIFIED row resolved to ${obs.verdict}`);
      assert("INCOMPLETE", `class-${row.outcome_id}`, `approved NOT_VERIFIED row observed ${obs.verdict}`, obs.evidence);
    } else {
      byClass.NOT_VERIFIED.NOT_VERIFIED += 1;
    }
  } else if (row.classification === "CONFLICT_HISTORY") {
    if (obs.verdict !== "CONFLICT") {
      problems.push(`${row.outcome_id}: conflict row resolved to ${obs.verdict}`);
      assert("INCOMPLETE", `class-${row.outcome_id}`, `conflict row observed ${obs.verdict}`, obs.evidence);
    } else {
      byClass.CONFLICT_HISTORY.CONFLICT += 1;
      conflict += 1;
    }
  } else {
    problems.push(`${row.outcome_id}: unexpected classification ${row.classification}`);
    assert("INCOMPLETE", `class-${row.outcome_id}`, `unexpected classification ${row.classification}`, "-");
  }
}

const extra = [...binding.keys()].filter((id) => !gateRows.some((row) => row.outcome_id === id));
for (const id of extra) problems.push(`${id}: binding observation outside the frozen gate rows`);

const b = byClass.BINDING_ACCEPTANCE;
const bindingTotal = gateRows.filter((row) => row.classification === "BINDING_ACCEPTANCE").length;
let verdict = "PASS";
if (problems.length > 0) verdict = "INCOMPLETE";
else if (b.FAIL > 0) verdict = "FAIL";
else if (b.NOT_VERIFIED > 0) verdict = "PARTIAL";

assert(bindingTotal === Number(coverage.binding_outcomes ?? bindingTotal) ? "PASS" : "FAIL",
  "gate-binding-count", `frozen binding_outcomes=${coverage.binding_outcomes} observed=${bindingTotal}`, "gate-coverage-SP-05.tsv");
assert(conflict === Number(coverage.conflict_outcomes ?? conflict) ? "PASS" : "FAIL",
  "gate-conflict-count", `frozen conflict_outcomes=${coverage.conflict_outcomes} observed=${conflict}`, "gate-coverage-SP-05.tsv");
assert(byClass.NOT_VERIFIED.NOT_VERIFIED === Number(coverage.not_verified_outcomes ?? byClass.NOT_VERIFIED.NOT_VERIFIED) ? "PASS" : "FAIL",
  "gate-not-verified-count", `frozen not_verified_outcomes=${coverage.not_verified_outcomes} observed=${byClass.NOT_VERIFIED.NOT_VERIFIED}`, "gate-coverage-SP-05.tsv");
assert(problems.length === 0 ? "PASS" : "INCOMPLETE", "evidence-integrity", problems.length === 0 ? "every frozen gate row has one consistent observation" : problems.slice(0, 5).join("; "), "outcome-coverage.tsv");

const consumption = tsv(CONSUMPTION);
const requiredIds = new Set(consumption.map((row) => row.fixture_id));
assert(consumption.length === 25 && requiredIds.size === 25 ? "PASS" : "FAIL", "required-fixture-consumption",
  `fixture-consumption rows=${consumption.length} unique=${requiredIds.size} required=25`, "fixture-consumption.tsv");
assert(diagnostic.size === gateRows.length ? "PASS" : "FAIL", "diagnostic-outcome-count",
  `diagnostic rows=${diagnostic.size} frozen rows=${gateRows.length}`, "outcome-coverage-diagnostic.tsv");
assert("PASS", "verdict-derivation", `verdict ${verdict} derived from binding rows pass=${b.PASS} fail=${b.FAIL} not_verified=${b.NOT_VERIFIED} integrity-problems=${problems.length}`, "outcome-coverage.tsv");

const diagCounts = { PASS: 0, FAIL: 0, NOT_VERIFIED: 0, CONFLICT: 0 };
for (const row of diagnostic.values()) if (row.verdict in diagCounts) diagCounts[row.verdict] += 1;

const basis = `binding: pass=${b.PASS} fail=${b.FAIL} not_verified=${b.NOT_VERIFIED}; approved-not-verified=${byClass.NOT_VERIFIED.NOT_VERIFIED}; conflict=${conflict}; diagnostic(non-binding): pass=${diagCounts.PASS} fail=${diagCounts.FAIL} not_verified=${diagCounts.NOT_VERIFIED}`;
assert(verdict === "PASS" ? "PASS" : "FAIL", "gate-sp05-acceptance", `GATE_ACCEPTANCE ${GATE}: ${verdict} (${basis})`, "gate-verdicts.tsv");
fs.writeFileSync(path.join(OUT, "gate-verdicts.tsv"),
  "gate\tverdict\tbinding_total\tpass\tfail\tnot_verified\tconflict\tapproved_not_verified\tdiagnostic_pass\tdiagnostic_fail\tdiagnostic_not_verified\tbasis\n" +
  [GATE, verdict, bindingTotal, b.PASS, b.FAIL, b.NOT_VERIFIED, conflict, byClass.NOT_VERIFIED.NOT_VERIFIED, diagCounts.PASS, diagCounts.FAIL, diagCounts.NOT_VERIFIED, basis].join("\t") + "\n");

fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify({
  gate: GATE,
  verdict,
  binding_total: bindingTotal,
  binding: b,
  approved_not_verified: byClass.NOT_VERIFIED.NOT_VERIFIED,
  conflict,
  diagnostic: diagCounts,
  problems,
  fixtures: fixtureCounts,
}, null, 2) + "\n");

fs.writeFileSync(path.join(OUT, "gate-assertions.tsv"), assertions.join("\n") + "\n");
console.log(`gate ${GATE}: ${verdict} (${basis})`);
if (problems.length) {
  console.error(`evidence integrity problems: ${problems.length}`);
  for (const p of problems.slice(0, 20)) console.error(`  ${p}`);
  process.exit(1);
}
