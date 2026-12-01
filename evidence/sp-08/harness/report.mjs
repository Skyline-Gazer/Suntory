#!/usr/bin/env node
// Aggregate SP-08 assertions into gate verdicts. Verdicts are derived only from
// recorded assertions and binding outcomes; nothing is inferred.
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
const get = (id) => byId.get(id);

const gates = {
  "G-P11-42": [
    // two immutable versions, upgrade and rollback builds (both package managers)
    "upgrade-c1-install-npm", "upgrade-c1-build-npm", "upgrade-c2-install-npm", "upgrade-c2-build-npm",
    "upgrade-rollback-install-npm", "upgrade-rollback-build-npm",
    "upgrade-c1-install-pnpm", "upgrade-c1-build-pnpm", "upgrade-c2-install-pnpm", "upgrade-c2-build-pnpm",
    "upgrade-rollback-install-pnpm", "upgrade-rollback-build-pnpm",
    "upgrade-version-c1-npm", "upgrade-version-c2-npm", "upgrade-version-rollback-npm",
    "upgrade-version-c1-pnpm", "upgrade-version-c2-pnpm", "upgrade-version-rollback-pnpm",
    // user content/config hashes unchanged; manifests-only change; rollback does not rewrite config
    "user-data-stable-npm", "user-data-stable-pnpm",
    "manifests-only-npm", "manifests-only-pnpm",
    "rollback-user-config-npm", "rollback-user-config-pnpm",
    // removed feature diagnostics (per manager and candidate version)
    "removed-key-fails-c1-npm", "removed-key-fails-c2-npm",
    "removed-key-fails-c1-pnpm", "removed-key-fails-c2-pnpm",
    "removed-key-names-c1-npm", "removed-key-names-c2-npm",
    "removed-key-names-c1-pnpm", "removed-key-names-c2-pnpm",
    "removed-key-config-restored-c1-npm", "removed-key-config-restored-c2-npm",
    "removed-key-config-restored-c1-pnpm", "removed-key-config-restored-c2-pnpm",
    // force path backs up
    "force-backup",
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
  return { v, failed, incomplete, nv };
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
const outcomeNv = outcomeRows.filter((r) => r[5] !== "PASS" && r[5] !== "FAIL").map((r) => r[0]);

const gateFail = Object.entries(summary).filter(([, r]) => r.v === "FAIL").map(([g]) => g);
const gatePartial = Object.entries(summary).filter(([, r]) => r.v === "PARTIAL" || r.v === "INCOMPLETE").map(([g]) => g);
let overall;
if (gateFail.length || outcomeFail.length) overall = "FAIL";
else if (gatePartial.length || outcomeNv.length) overall = "PARTIAL";
else overall = "PASS";

lines.push(["SP-08-binding-outcomes", outcomeFail.length ? "FAIL" : outcomeNv.length ? "PARTIAL" : "PASS",
  outcomeRows.length, outcomeFail.join(",") || "-", outcomeNv.join(",") || "-", "-"].join("\t"));
lines.push(["SP-08-GATE", overall, Object.keys(gates).length + 1, gateFail.join(",") || "-", gatePartial.join(",") || "-", "-"].join("\t"));
fs.writeFileSync(path.join(OUT, "gate-verdicts.tsv"), lines.join("\n") + "\n");

const counts = rows.reduce((acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc; }, {});
fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify({
  assertion_counts: counts,
  gates: Object.fromEntries(Object.entries(summary).map(([g, r]) => [g, r.v])),
  outcome_pass: outcomePass, outcome_fail: outcomeFail, outcome_not_verified: outcomeNv,
  overall_sp08: overall,
}, null, 2));
console.log(JSON.stringify({ counts, gates: Object.fromEntries(Object.entries(summary).map(([g, r]) => [g, r.v])), overall }, null, 2));
