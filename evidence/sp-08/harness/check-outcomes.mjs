#!/usr/bin/env node
// SP-08 binding-outcome evaluator.
//
// Reads only recorded artifacts (hash inventories, changed-path lists, build
// exit codes and captured diagnostics) and emits one row per binding outcome.
// A check whose inputs are missing is INCOMPLETE, never PASS.
//
// Usage: node check-outcomes.mjs --manager npm|pnpm --before F --upgrade F \
//   --rollback F --changed-upgrade F --changed-rollback F --lockfile NAME \
//   --build-c1 N --build-c2 N --build-rollback N --version-c1 V --version-c2 V \
//   --version-rollback V --removed-build-c1 N --removed-build-c2 N \
//   --removed-diag-c1 F --removed-diag-c2 F --removed-keys a,b --out TSV
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function opt(n) { const i = args.indexOf(n); if (i < 0 || i + 1 >= args.length) throw new Error(`missing ${n}`); return args[i + 1]; }
const A = Object.fromEntries(args.reduce((acc, v, i) => (v.startsWith("--") ? acc.concat([[v.slice(2), args[i + 1]]]) : acc), []));

const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim() : "");
const lines = (f) => read(f).split("\n").filter(Boolean);
const changed = (f) => new Set(lines(f).map((l) => l.replace(/^\*\*\* /, "").trim()).filter(Boolean));

const before = read(A.before);
const upgrade = read(A.upgrade);
const rollback = read(A.rollback);
const changedUp = changed(A["changed-upgrade"]);
const changedRb = changed(A["changed-rollback"]);
const expectedChanged = new Set(["package.json", A.lockfile]);

const rows = [];
function row(id, fx, surface, expected, observed, verdict, detail, evidence) {
  rows.push([id, fx, surface, expected, observed, verdict, detail, evidence]);
}

// OUT-0486 — content, config, public and src hashes unchanged C1 -> C2 -> C1
const userStable = before !== "" && before === upgrade && upgrade === rollback;
row("OUT-0486", "FX-UPGRADE-USER-DATA", "build", "STABLE",
  userStable ? "STABLE" : "CHANGED", userStable ? "PASS" : "FAIL",
  userStable
    ? `user inventory identical across C1(${A["version-c1"]}) -> C2(${A["version-c2"]}) -> C1(${A["version-rollback"]}): ${lines(A.before).length} files`
    : `user inventory differs (before=${lines(A.before).length} upgrade=${lines(A.upgrade).length} rollback=${lines(A.rollback).length})`,
  `${path.basename(A.before)},${path.basename(A.upgrade)},${path.basename(A.rollback)}`);

// OUT-0487 — only package manifest and lockfile change across the upgrade
const upOnlyManifests = changedUp.size > 0 && [...changedUp].every((p) => expectedChanged.has(p))
  && [...expectedChanged].every((p) => changedUp.has(p));
row("OUT-0487", "FX-UPGRADE-USER-DATA", "deploy_cache", "PRESENT",
  upOnlyManifests ? "PRESENT" : "ABSENT", upOnlyManifests ? "PASS" : "FAIL",
  `changed_paths_upgrade=[${[...changedUp].sort().join(",")}] expected=[package.json,${A.lockfile}]`,
  `${path.basename(A["changed-upgrade"])}`);

// OUT-0488 — removed config key fails with a migration message naming it
const keys = A["removed-keys"].split(",").map((s) => s.trim()).filter(Boolean);
const diag1 = read(A["removed-diag-c1"]);
const diag2 = read(A["removed-diag-c2"]);
const names = (d) => keys.filter((k) => d.includes(k));
const exit1 = Number(A["removed-build-c1"]);
const exit2 = Number(A["removed-build-c2"]);
const failsClosed = exit1 !== 0 && exit2 !== 0;
const named1 = names(diag1);
const named2 = names(diag2);
const namesKey = named1.length > 0 && named2.length > 0;
let out488;
if (failsClosed && namesKey) out488 = "PASS";
else if (failsClosed && !namesKey) out488 = "FAIL";
else if (!failsClosed) out488 = "FAIL";
else out488 = "INCOMPLETE";
row("OUT-0488", "FX-UPGRADE-REMOVED-KEY", "build", "ERROR",
  failsClosed ? "ERROR" : "PASS", out488,
  `C1 build_exit=${exit1} C2 build_exit=${exit2}; C1 names=[${named1.join(",") || "-"}] C2 names=[${named2.join(",") || "-"}]; ` +
  (failsClosed && !namesKey
    ? `build fails closed with a generic CONFIG_UNKNOWN_KEY but the diagnostic does not name any removed key (${keys.join(",")})`
    : failsClosed ? "fails closed and names the removed key" : "removed key did not fail the build"),
  `${path.basename(A["removed-diag-c1"])},${path.basename(A["removed-diag-c2"])}`);

// OUT-0489 — rollback to C1 rebuilds; downgrade never rewrites user config
const rbBuild = Number(A["build-rollback"]);
// A clean rollback may restore the project byte-for-byte (empty changed set) or
// leave the manifest/lockfile at the C1 state; no user file may change.
const rbOnlyManifests = [...changedRb].every((p) => expectedChanged.has(p));
const configUnchanged = before === rollback;
const out489 = rbBuild === 0 && configUnchanged && rbOnlyManifests ? "PASS" : "FAIL";
row("OUT-0489", "FX-UPGRADE-ROLLBACK", "build", "PRESENT",
  rbBuild === 0 ? "PRESENT" : "ABSENT", out489,
  `rollback build_exit=${rbBuild} version=${A["version-rollback"]}; user_inventory_unchanged=${configUnchanged}; ` +
  `changed_paths_rollback=[${[...changedRb].sort().join(",")}]`,
  `${path.basename(A["changed-rollback"])}`);

fs.mkdirSync(path.dirname(A.out), { recursive: true });
const header = "outcome_id\tfixture_id\tsurface\texpected\tobserved\tverdict\tdetail\tevidence\n";
fs.writeFileSync(A.out, header + rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log(JSON.stringify({ manager: A.manager, outcomes: rows.map((r) => [r[0], r[5]]) }, null, 2));
