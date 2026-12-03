#!/usr/bin/env node
// Recompute the frozen Q-FIXTURE fixture tree digest:
// 1. regenerate the synthetic fixture tree from generate_fixtures.py @Q-FIXTURE (deterministic, no wall clock/random),
// 2. recompute sha256 over sorted "rel\tsha256\tsize\n" lines (validator tree_inventory/tree_digest algorithm).
// Prints the digest; exit 0 only on success.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync, writeFileSync, readdirSync, lstatSync, readlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = process.env.SUNTORY_REPO || join(here, "..", "..", "..");
const manifest = JSON.parse(readFileSync(join(here, "..", "contract-manifest.json"), "utf8"));
const rev = manifest.pinned_commits.q_fixture;
const genPath = "docs/evidence/2026-12-01-shared-poc-q-fixture/generate_fixtures.py";
const tmp = mkdtempSync(join(tmpdir(), "qfx-tree-"));
try {
  // Materialize the pinned evidence dir (generator + authority owner-comments) via git
  // archive: the generator shells `git -C <script-dir>` and reads authority/owner-comments
  // relative to its own directory, so it must live inside the repo with its siblings.
  const genDir = join(repo, ".qfx-tmp-verify");
  rmSync(genDir, { recursive: true, force: true });
  const evDir = dirname(genPath);
  execFileSync("bash", ["-c", `set -e; mkdir -p "$1"; git -C "$2" archive "$3" "$4" | tar -x --strip-components=3 -C "$1"`,
    "sh", genDir, repo, rev, evDir]);
  const out = tmp + "/out";
  const gen = join(genDir, "generate_fixtures.py");
  const r = spawnSync("python3", [gen, "--out", out], { encoding: "utf8", cwd: genDir });
  if (r.status !== 0) { console.error(r.stderr || r.stdout); process.exit(1); }
  const fixtures = join(out, "fixtures");
  const sha256File = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
  const entries = [];
  const walk = (base) => {
    for (const name of readdirSync(base)) {
      const p = join(base, name);
      const rel = p.slice(fixtures.length + 1).replaceAll("\\", "/");
      if (lstatSync(p).isSymbolicLink()) {
        const type = (() => { try { readdirSync(p); return "dir"; } catch { return "file"; } })();
        entries.push([rel, `link:${type}:${readlinkSync(p)}`, 0]);
      } else if (lstatSync(p).isFile()) {
        entries.push([rel, sha256File(p), lstatSync(p).size]);
      } else if (lstatSync(p).isDirectory()) walk(p);
    }
  };

  walk(fixtures);
  entries.sort((a, b) => a[0] < b[0] ? -1 : 1);
  const d = createHash("sha256");
  for (const [rel, value, size] of entries) d.update(`${rel}\t${value}\t${size}\n`);
  console.log(d.digest("hex"));
} finally {
  // working-tree hygiene: never leave scratch inside the repo checkout
  rmSync(join(repo, ".qfx-tmp-verify"), { recursive: true, force: true });
  rmSync(tmp, { recursive: true, force: true });
}
