#!/usr/bin/env node
// Aggregate SP-11 assertions into gate verdicts. Verdicts are derived only from
// recorded assertions; nothing is inferred. A gate is FAIL if any of its
// assertions FAIL, PARTIAL if any is NOT_VERIFIED/INCOMPLETE, PASS otherwise.
//
// Usage: node report.mjs --evidence DIR
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const i = args.indexOf("--evidence");
if (i < 0) throw new Error("--evidence required");
const OUT = path.resolve(args[i + 1]);

const rows = fs.readFileSync(path.join(OUT, "assertions.tsv"), "utf8").split("\n").filter(Boolean)
  .map((line) => { const [status, id, detail, evidence] = line.split("\t"); return { status, id, detail, evidence }; });
const byId = new Map();
const rank = { PASS: 0, NOT_VERIFIED: 1, INCOMPLETE: 2, FAIL: 3 };
for (const r of rows) {
  const prev = byId.get(r.id);
  if (!prev || rank[r.status] > rank[prev.status]) byId.set(r.id, r);
}
const ids = (prefix) => [...byId.keys()].filter((id) => id.startsWith(prefix)).sort();

const groups = {
  "SP-11-frozen-inputs": ids("frozen-"),
  "SP-11-execution": ids("install-").concat(ids("installed-"), ids("map-"), ids("build-"), ids("strip-tags-"), ids("cli-")),
  "SP-11-RH-01-output-shape": ids("rh-01-"),
  "SP-11-performance-measurements": ids("perf-").concat(ids("budget-"), ids("optional-cost-")),
  "SP-11-RH-28-runtime": ids("rh-28-").concat(ids("a11y-")),
  "SP-11-negative-controls": ids("nc"),
};

function verdict(list) {
  const failed = list.filter((id) => byId.get(id)?.status === "FAIL");
  const nv = list.filter((id) => byId.get(id)?.status === "NOT_VERIFIED");
  const inc = list.filter((id) => byId.get(id)?.status === "INCOMPLETE" || !byId.get(id));
  let v;
  if (failed.length) v = "FAIL";
  else if (inc.length) v = "INCOMPLETE";
  else if (nv.length) v = "PARTIAL";
  else v = "PASS";
  return { v, failed, nv, inc };
}

const lines = ["gate\tverdict\tassertions\tfailed\tnot_verified\tincomplete"];
const summary = {};
for (const [gate, list] of Object.entries(groups)) {
  const r = verdict(list);
  summary[gate] = r.v;
  lines.push([gate, r.v, list.length, r.failed.join(",") || "-", r.nv.join(",") || "-", r.inc.join(",") || "-"].join("\t"));
}

const outcomeRows = fs.readFileSync(path.join(OUT, "outcome-coverage.tsv"), "utf8").split("\n").filter(Boolean).slice(1).map((l) => l.split("\t"));
const outcomeFail = outcomeRows.filter((r) => r[5] === "FAIL").map((r) => r[0]);
const outcomePass = outcomeRows.filter((r) => r[5] === "PASS").map((r) => r[0]);
const outcomeNv = outcomeRows.filter((r) => r[5] === "NOT_VERIFIED").map((r) => r[0]);
const bindingVerdict = outcomeFail.length ? "FAIL" : outcomeNv.length ? "PARTIAL" : "PASS";
lines.push(["SP-11-binding-outcomes", bindingVerdict, outcomeRows.length, outcomeFail.join(",") || "-", outcomeNv.join(",") || "-", "-"].join("\t"));
summary["SP-11-binding-outcomes"] = bindingVerdict;

const gateFail = Object.entries(summary).filter(([, v]) => v === "FAIL").map(([g]) => g);
let overall;
if (gateFail.length) overall = "FAIL";
else if (Object.values(summary).some((v) => v !== "PASS")) overall = "PARTIAL";
else overall = "PASS";
lines.push(["SP-11-GATE", overall, Object.keys(summary).length, gateFail.join(",") || "-", "-", "-"].join("\t"));
fs.writeFileSync(path.join(OUT, "gate-verdicts.tsv"), lines.join("\n") + "\n");

const counts = rows.reduce((acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc; }, {});
fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify({
  assertion_counts: counts,
  gates: summary,
  outcome_pass: outcomePass,
  outcome_fail: outcomeFail,
  outcome_not_verified: outcomeNv,
  overall_sp11: overall,
}, null, 2));
console.log(JSON.stringify({ counts, gates: summary, overall }, null, 2));
