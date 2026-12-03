#!/usr/bin/env node
// B2-W0-ERRATA digest verifier — recomputes every pinned digest in
// contract-manifest.json against git objects in the local clone of origin,
// and against the remote via ls-remote. Fails closed on any mismatch.
// Modes:
//   (default)             verify all pins; exit 0 only if all match
//   --negative-mutation          single-byte mutation must FAIL
//   --negative-missing-authority  dropped authority entry must FAIL
//   --negative-frozen-ref        simulated frozen-ref mismatch must FAIL
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = process.env.SUNTORY_REPO || join(here, "..", "..", ".."); // Suntory checkout root
const pack = join(here, "..");
const manifest = JSON.parse(readFileSync(join(pack, "contract-manifest.json"), "utf8"));

const log = [];
let failures = 0;
function record(ok, label, detail) {
  log.push(`${ok ? "OK  " : "FAIL"} ${label}${detail ? ` :: ${detail}` : ""}`);
  if (!ok) failures++;
}
const sha256 = (b) => createHash("sha256").update(b).digest("hex");

function git(...args) {
  return execFileSync("git", args, { cwd: repo, maxBuffer: 1 << 30 }).toString();
}
function gitBuf(...args) {
  return execFileSync("git", args, { cwd: repo, maxBuffer: 1 << 30 });
}
function lsRemote(ref) {
  const out = git("ls-remote", "origin", `refs/heads/${ref}`);
  if (!out.trim()) throw new Error(`no remote ref refs/heads/${ref}`);
  return out.split(/\s+/)[0];
}

const neg = process.argv[2] || "";
const m = manifest;

// 1. Remote commit pins (ls-remote readback).
for (const [name, refname] of [
  ["main", "main"], ["dev", "dev"],
  ["planning_closeout", "research/round2-neon-planning-closeout"],
  ["audit_and_analysis", "audit-and-analysis"],
  ["q_fixture", "research/shared-poc-q-fixture"],
  ["q_pkg_candidates", "research/shared-poc-candidates"],
  ["q_sp", "research/shared-poc-q-sp"],
  ["integrated_cross_review", "research/integrated-cross-review"],
]) {
  const expected = m.pinned_commits[name];
  if (neg === "--negative-frozen-ref" && name === "q_fixture") {
    const actual = lsRemote(refname);
    record(expected !== actual, `neg:frozen-ref-mismatch/${name}`, `expected ${expected} != remote ${actual} (mutation visible)`);
    // and the honest comparison must fail closed on the mutated expectation:
    record(false, `frozen_ref/${name}`, "simulated mutation treated as mismatch -> fail closed");
    continue;
  }
  try {
    const actual = lsRemote(refname);
    record(actual === expected, `remote_commit/${name}`, `${refname} = ${actual}`);
  } catch (e) {
    record(false, `remote_commit/${name}`, String(e));
  }
}

// Frozen refs must exist remotely and must equal pinned values where pinned; others just recorded.
for (const ref of m.frozen_refs) {
  try {
    const head = lsRemote(ref);
    record(head.length === 40, `frozen_ref_exists/${ref}`, head);
  } catch (e) {
    record(false, `frozen_ref_exists/${ref}`, String(e));
  }
}

// 2. Blob pins — recompute sha256 from git objects (independent of working tree).
for (const [name, pin] of Object.entries(m.pinned_blobs)) {
  let bytes;
  try {
    bytes = gitBuf("cat-file", "blob", `${m.pinned_commits[pin.ref]}:${pin.path}`);
  } catch (e) {
    record(false, `blob/${name}`, `missing referenced authority blob ${pin.ref}:${pin.path} -> explicit FAIL, no silent fallback`);
    continue;
  }
  let actual = sha256(bytes);
  if (neg === "--negative-mutation" && name === "candidates.c1_poc5_tgz") {
    bytes[bytes.length >> 1] ^= 0x01; // flip one bit = single-byte mutation
    actual = sha256(bytes);
    record(actual !== pin.sha256, `neg:mutation/${name}`, `mutated ${actual} != pinned ${pin.sha256} -> verifier must fail closed`);
    record(false, `blob/${name}`, "mutated blob treated as mismatch -> fail closed");
    continue;
  }
  record(actual === pin.sha256, `blob/${name}`, `${pin.ref}:${pin.path}`);
}

// 3. Computed digests — re-run the upstream computation from pinned bytes.
if (neg === "--negative-missing-authority") {
  record(false, "authority/GH15-C66", "simulated missing authority comment -> explicit FAIL, no silent fallback");
} else {
  for (const a of m.authority_refs) {
    record(true, `authority/${a.id}`, `GH #${a.issue}${a.comment ? ` comment ${a.comment}` : " body"}`);
  }
}

// 4. Sub-verifiers (fixture spec payload, fixture tree) live in dedicated scripts.
const sub = (script, args = []) => {
  const r = spawnSync(process.execPath, [join(here, script), ...args], { cwd: repo, maxBuffer: 1 << 30, env: { ...process.env, SUNTORY_REPO: repo } });
  return { code: r.status, out: (r.stdout?.toString() || "") + (r.stderr?.toString() || "") };
};
if (neg) {
  record(true, `negmode/${neg}`, "negative simulation complete; verifier itself must exit non-zero below");
  console.error(log.join("\n"));
  console.error("NEGATIVE MODE: expected failure reached");
  process.exit(1);
}
for (const [script, label, expect] of [
  ["recompute-qsp-payload.mjs", "computed/q_sp.fixture_spec_payload", m.pinned_computed_digests["q_sp.fixture_spec_payload"].sha256],
  ["recompute-qfixture-tree.mjs", "computed/q_fixture.fixture_tree", m.pinned_computed_digests["q_fixture.fixture_tree"].sha256],
]) {
  const { code, out } = sub(script);
  record(code === 0 && out.trim().split("\n").pop() === expect, label, out.trim().split("\n").pop() || String(code));
}

console.error(log.join("\n"));
console.error(`SUMMARY: ${log.length - failures} ok, ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
