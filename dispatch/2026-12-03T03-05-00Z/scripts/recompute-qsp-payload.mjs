#!/usr/bin/env node
// Recompute the Q-SP fixture-spec payload digest (spec_payload_digest) from the
// pinned scanner bytes: imports scanner/scenarios.mjs from Q-SP@8559fc22 and
// runs fixtureSpecDigest(). Prints the digest; exit 0 only on success.
// Payload = deterministic digest of the scenario specification material
// (id, obligations, description, mode, options, expected, per-scenario spec sha, skip).
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, chmodSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = process.env.SUNTORY_REPO || join(here, "..", "..", "..");
const manifest = JSON.parse(readFileSync(join(here, "..", "contract-manifest.json"), "utf8"));
const rev = manifest.pinned_commits.q_sp;
const base = "docs/evidence/2026-12-01-shared-poc-q-sp/scanner";
const tmp = mkdtempSync(join(tmpdir(), "qsp-payload-"));
try {
  // Materialize the exact pinned scanner bytes (no working-tree dependence).
  const files = execFileSync("git", ["ls-tree", "-r", "--name-only", rev, base], { cwd: repo }).toString().trim().split("\n");
  for (const f of files) {
    const rel = f.slice(base.length + 1);
    const dest = join(tmp, rel);
    writeFileSync(dest, execFileSync("git", ["cat-file", "blob", `${rev}:${f}`], { cwd: repo }));
    chmodSync(dest, 0o755);
  }
  const probe = `
    import { fixtureSpecDigest } from "file://${join(tmp, "scenarios.mjs")}";
    console.log(fixtureSpecDigest());
  `;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", probe], { encoding: "utf8", cwd: tmp });
  const out = (r.stdout || "").trim();
  if (r.status !== 0 || !/^[0-9a-f]{64}$/.test(out.split("\n").pop())) {
    console.error((r.stderr || r.stdout || "").toString());
    process.exit(1);
  }
  console.log(out.split("\n").pop());
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
