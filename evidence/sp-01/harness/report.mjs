#!/usr/bin/env node
// Aggregate SP-01 assertions into gate verdicts. Verdicts are derived only from
// recorded assertions; no assertion is inferred.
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
for (const r of rows) {
  // keep the worst status per assertion id (FAIL > INCOMPLETE > NOT_VERIFIED > PASS)
  const rank = { PASS: 0, NOT_VERIFIED: 1, INCOMPLETE: 2, FAIL: 3 };
  const prev = byId.get(r.id);
  if (!prev || rank[r.status] > rank[prev.status]) byId.set(r.id, r);
}
const get = (id) => byId.get(id);

const gates = {
  "G-P11-40": [
    "tarball-no-unexpected-entries", "tarball-whitelist-equals-file-set", "tarball-no-lifecycle-scripts",
    "tarball-no-content-fixtures-tests", "tarball-no-removed-feature-assets",
  ],
  "G-P11-41": [
    "install-optional-off-npm", "install-optional-off-pnpm", "build-optional-off-npm", "build-optional-off-pnpm",
    "check-optional-off-npm", "check-optional-off-pnpm", "preview-optional-off-npm", "preview-optional-off-pnpm",
    "tarball-engines-match-product-baseline", "tarball-peer-astro-pin",
  ],
  "G-P11-43": [
    "install-optional-off-npm", "install-optional-off-pnpm", "installed-not-source-optional-off-npm",
    "installed-not-source-optional-off-pnpm", "installed-parity-optional-off-npm", "installed-parity-optional-off-pnpm",
    "build-optional-off-npm", "build-optional-off-pnpm", "cli-version-optional-off-npm", "cli-version-optional-off-pnpm",
    "cli-validate-optional-off-npm", "cli-validate-optional-off-pnpm",
  ],
  "G-P11-45": [
    "tarball-exports-resolve", "tarball-no-content-fixtures-tests", "tarball-no-removed-feature-assets", "tarball-no-lifecycle-scripts",
  ],
  "SEC-R11-12": [
    "sec-r11-12-private-flag", "sec-r11-12-files-whitelist", "sec-r11-12-no-publishconfig",
    "tarball-no-lifecycle-scripts", "frozen-c1-digest", "frozen-qpkg-sums",
  ],
};

function verdict(ids) {
  const states = ids.map((id) => (get(id)?.status ?? "MISSING"));
  const failed = ids.filter((id, n) => states[n] === "FAIL");
  const incomplete = ids.filter((id, n) => states[n] === "INCOMPLETE" || states[n] === "MISSING");
  const nv = ids.filter((id, n) => states[n] === "NOT_VERIFIED");
  let v;
  if (failed.length) v = "FAIL";
  else if (incomplete.length) v = "INCOMPLETE";
  else if (nv.length) v = "PARTIAL";
  else v = "PASS";
  return { v, failed, incomplete, nv, states };
}

const lines = ["gate\tverdict\tassertions\tfailed\tnot_verified\tincomplete"];
const summary = {};
for (const [gate, ids] of Object.entries(gates)) {
  const r = verdict(ids);
  summary[gate] = r;
  lines.push([gate, r.v, ids.length, r.failed.join(",") || "-", r.nv.join(",") || "-", r.incomplete.join(",") || "-"].join("\t"));
}

const outcomeRows = fs.readFileSync(path.join(OUT, "outcome-coverage.tsv"), "utf8").split("\n").filter(Boolean).slice(1)
  .map((l) => l.split("\t"));
const outcomeFail = outcomeRows.filter((r) => r[5] === "FAIL").map((r) => r[0]);
const outcomePass = outcomeRows.filter((r) => r[5] === "PASS").map((r) => r[0]);
const outcomeNv = outcomeRows.filter((r) => r[5] === "NOT_VERIFIED").map((r) => r[0]);

const gateFail = Object.entries(summary).filter(([, r]) => r.v === "FAIL").map(([g]) => g);
let overall;
if (gateFail.length || outcomeFail.length) overall = "FAIL";
else if (Object.values(summary).some((r) => r.v !== "PASS") || outcomeNv.length) overall = "PARTIAL";
else overall = "PASS";

lines.push(["SP-01-binding-outcomes", outcomeFail.length ? "FAIL" : outcomeNv.length ? "PARTIAL" : "PASS",
  outcomeRows.length, outcomeFail.join(",") || "-", outcomeNv.join(",") || "-", "-"].join("\t"));
lines.push(["SP-01-GATE", overall, Object.keys(gates).length + 1, gateFail.join(",") || "-", "-", "-"].join("\t"));
fs.writeFileSync(path.join(OUT, "gate-verdicts.tsv"), lines.join("\n") + "\n");

const counts = rows.reduce((acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc; }, {});
fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify({
  assertion_counts: counts,
  gates: Object.fromEntries(Object.entries(summary).map(([g, r]) => [g, r.v])),
  outcome_pass: outcomePass, outcome_fail: outcomeFail, outcome_not_verified: outcomeNv,
  overall_sp01: overall,
}, null, 2));
console.log(JSON.stringify({ counts, gates: Object.fromEntries(Object.entries(summary).map(([g, r]) => [g, r.v])), overall }, null, 2));
