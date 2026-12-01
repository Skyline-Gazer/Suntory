#!/usr/bin/env node
// Aggregate SP-07-BASE assertions and binding outcomes into gate verdicts.
// Verdicts derive only from recorded assertions and outcome rows; nothing is
// inferred, and a CANDIDATE probe row never counts as a binding PASS.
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
const rank = { PASS: 0, NOT_VERIFIED: 1, PARTIAL: 2, INCOMPLETE: 3, FAIL: 4 };
const byId = new Map();
for (const r of rows) {
  const prev = byId.get(r.id);
  if (!prev || (rank[r.status] ?? 5) > (rank[prev.status] ?? 5)) byId.set(r.id, r);
}
const get = (id) => byId.get(id);
const ids = (prefix) => [...new Set(rows.map((r) => r.id))].filter((id) => id.startsWith(prefix));

function verdict(list) {
  const states = list.map((id) => (get(id)?.status ?? "MISSING"));
  const failed = list.filter((id, n) => states[n] === "FAIL");
  const incomplete = list.filter((id, n) => states[n] === "INCOMPLETE" || states[n] === "MISSING");
  const partial = list.filter((id, n) => states[n] === "PARTIAL");
  const nv = list.filter((id, n) => states[n] === "NOT_VERIFIED");
  let v;
  if (failed.length) v = "FAIL";
  else if (incomplete.length) v = "INCOMPLETE";
  else if (partial.length || nv.length) v = "PARTIAL";
  else v = "PASS";
  return { v, failed, incomplete, partial, nv, states };
}

const groups = {
  "SP-07-frozen-integrity": ids("frozen-"),
  "SP-07-build-matrix": [...ids("install-"), ...ids("installed-version-"), ...ids("map-"), ...ids("build-")],
  "SP-07-determinism": ids("det-"),
  "SP-07-cache": ids("cache-"),
  "SP-07-scale": ids("scale-"),
  "SP-07-transitions": [...ids("trans-"), ...ids("route-inventory-")],
  "SP-07-candidate-probes": ids("candidate-"),
  "SP-07-negative-controls": ids("nc"),
};

const lines = ["gate\tverdict\tassertions\tfailed\tpartial\tnot_verified\tincomplete"];
const summary = {};
for (const [gate, list] of Object.entries(groups)) {
  const r = verdict(list);
  summary[gate] = r;
  lines.push([gate, r.v, list.length, r.failed.join(",") || "-", r.partial.join(",") || "-", r.nv.join(",") || "-", r.incomplete.join(",") || "-"].join("\t"));
}

const outcomeRows = fs.readFileSync(path.join(OUT, "outcome-coverage.tsv"), "utf8").split("\n").filter(Boolean).slice(1)
  .map((l) => l.split("\t"));
const binding = outcomeRows.filter((r) => r[5] !== "CANDIDATE");
const candidates = outcomeRows.filter((r) => r[5] === "CANDIDATE");
const of = (v) => binding.filter((r) => r[5] === v).map((r) => r[0]);
const outcomeFail = of("FAIL");
const outcomePartial = of("PARTIAL");
const outcomeNv = of("NOT_VERIFIED");
const outcomePass = of("PASS");
const bindingVerdict = outcomeFail.length ? "FAIL" : outcomePartial.length ? "PARTIAL" : outcomeNv.length ? "PARTIAL" : "PASS";

lines.push(["SP-07-binding-outcomes", bindingVerdict, binding.length,
  outcomeFail.join(",") || "-", outcomePartial.join(",") || "-", outcomeNv.join(",") || "-", "-"].join("\t"));

const groupFail = Object.entries(summary).filter(([, r]) => r.v === "FAIL").map(([g]) => g);
const groupNonPass = Object.entries(summary).filter(([, r]) => r.v !== "PASS").map(([g]) => g);
let overall;
if (groupFail.length || outcomeFail.length) overall = "FAIL";
else if (groupNonPass.length || outcomePartial.length || outcomeNv.length) overall = "PARTIAL";
else overall = "PASS";
lines.push(["SP-07-GATE", overall, Object.keys(groups).length + 1, groupFail.join(",") || "-", "-", "-", "-"].join("\t"));
fs.writeFileSync(path.join(OUT, "gate-verdicts.tsv"), lines.join("\n") + "\n");

const counts = rows.reduce((acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc; }, {});
fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify({
  assertion_counts: counts,
  groups: Object.fromEntries(Object.entries(summary).map(([g, r]) => [g, r.v])),
  binding_outcomes: { pass: outcomePass, fail: outcomeFail, partial: outcomePartial, not_verified: outcomeNv },
  candidate_probes: candidates.map((r) => ({ outcome: r[0], verdict: r[5], detail: r[6] })),
  overall_sp07: overall,
}, null, 2) + "\n");
console.log(JSON.stringify({
  counts,
  groups: Object.fromEntries(Object.entries(summary).map(([g, r]) => [g, r.v])),
  binding: { pass: outcomePass.length, fail: outcomeFail.length, partial: outcomePartial.length, nv: outcomeNv.length },
  overall,
}, null, 2));
