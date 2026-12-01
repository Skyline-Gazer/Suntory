#!/usr/bin/env node
// Aggregate SP-04 assertions and binding outcomes into gate verdicts. Verdicts
// are derived only from recorded assertions and outcome rows; nothing is inferred.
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

const groups = {
  "SP-04-frozen-integrity": rows.map((r) => r.id).filter((id) => id.startsWith("frozen-")),
  "SP-04-execution-inputs": ["exe-005-trans-v1", "exe-006-trans-v2", "exe-007-trans-v3"],
  "SP-04-negative-controls": rows.map((r) => r.id).filter((id) => id.startsWith("nc")),
};

function verdict(ids) {
  const states = ids.map((id) => (get(id)?.status ?? "MISSING"));
  const failed = ids.filter((id, n) => states[n] === "FAIL");
  const incomplete = ids.filter((id, n) => states[n] === "INCOMPLETE" || states[n] === "MISSING");
  const partial = ids.filter((id, n) => states[n] === "PARTIAL");
  const nv = ids.filter((id, n) => states[n] === "NOT_VERIFIED");
  let v;
  if (failed.length) v = "FAIL";
  else if (incomplete.length) v = "INCOMPLETE";
  else if (partial.length) v = "PARTIAL";
  else if (nv.length) v = "PARTIAL";
  else v = "PASS";
  return { v, failed, incomplete, partial, nv, states };
}

const lines = ["gate\tverdict\tassertions\tfailed\tpartial\tnot_verified\tincomplete"];
const summary = {};
for (const [gate, ids] of Object.entries(groups)) {
  const r = verdict(ids);
  summary[gate] = r;
  lines.push([gate, r.v, ids.length, r.failed.join(",") || "-", r.partial.join(",") || "-", r.nv.join(",") || "-", r.incomplete.join(",") || "-"].join("\t"));
}

const outcomeRows = fs.readFileSync(path.join(OUT, "outcome-coverage.tsv"), "utf8").split("\n").filter(Boolean).slice(1)
  .map((l) => l.split("\t"));
const outcomeFail = outcomeRows.filter((r) => r[5] === "FAIL").map((r) => r[0]);
const outcomePass = outcomeRows.filter((r) => r[5] === "PASS").map((r) => r[0]);
const outcomePartial = outcomeRows.filter((r) => r[5] === "PARTIAL").map((r) => r[0]);
const outcomeNv = outcomeRows.filter((r) => r[5] === "NOT_VERIFIED").map((r) => r[0]);

const groupFail = Object.entries(summary).filter(([, r]) => r.v === "FAIL").map(([g]) => g);
const groupNonPass = Object.entries(summary).filter(([, r]) => r.v !== "PASS").map(([g]) => g);
let overall;
if (groupFail.length || outcomeFail.length) overall = "FAIL";
else if (groupNonPass.length || outcomePartial.length || outcomeNv.length) overall = "PARTIAL";
else overall = "PASS";

lines.push(["SP-04-binding-outcomes",
  outcomeFail.length ? "FAIL" : outcomePartial.length ? "PARTIAL" : outcomeNv.length ? "PARTIAL" : "PASS",
  outcomeRows.length, outcomeFail.join(",") || "-", outcomePartial.join(",") || "-", outcomeNv.join(",") || "-", "-"].join("\t"));
lines.push(["SP-04-GATE", overall, Object.keys(groups).length + 1, groupFail.join(",") || "-", "-", "-", "-"].join("\t"));
fs.writeFileSync(path.join(OUT, "gate-verdicts.tsv"), lines.join("\n") + "\n");

const counts = rows.reduce((acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc; }, {});
fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify({
  assertion_counts: counts,
  groups: Object.fromEntries(Object.entries(summary).map(([g, r]) => [g, r.v])),
  outcome_pass: outcomePass, outcome_fail: outcomeFail, outcome_partial: outcomePartial, outcome_not_verified: outcomeNv,
  overall_sp04: overall,
}, null, 2));
console.log(JSON.stringify({ counts, groups: Object.fromEntries(Object.entries(summary).map(([g, r]) => [g, r.v])), overall }, null, 2));
