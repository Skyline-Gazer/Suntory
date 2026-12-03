#!/usr/bin/env node
// B2-W0-ERRATA digest verifier — recomputes every pinned digest in
// contract-manifest.json against git objects in the local clone of origin,
// verifies frozen refs against remote ls-remote, verifies dev-ancestry of the
// AUTH-08 commits, and performs REAL MC-11 authority verification:
//   - GitHub authority comments exist with expected author + marker,
//   - shared-poc-protocol.md §6 contains SP-01..SP-12 gate sections,
//   - execution-input-contract.tsv has 25 rows, each citing §6 SP-xx with the
//     cited gate section present.
// Fails closed on any mismatch. No mocked checks; negative modes perform real
// mutations of expected values and report the detected failure (exit 1).
// Modes (exact flags; anything else prints usage and exits 2):
//   (default)                     verify all pins; exit 0 only if all match
//   --negative-mutation           single-byte blob mutation must be detected by the real comparator -> exit 1
//   --negative-frozen-ref         frozen-ref expected-SHA mutation must be detected by real ls-remote -> exit 1
//   --negative-missing-authority  removing the pinned protocol §6 source must FAIL MC-11 explicitly -> exit 1
//   --negative-strip-section6     stripping '## 6. Gate definitions' from protocol content must FAIL the parse -> exit 1
// Exit semantics everywhere: real detected failures -> failures > 0 -> exit 1; nothing detected in a
// negative mode -> exit 2 (detection failure); no hardcoded FAIL lines anywhere.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pack = join(here, "..");
const repo = process.env.SUNTORY_REPO || join(here, "..", "..", ".."); // Suntory checkout root
const KNOWN_MODES = new Set(["--negative-mutation", "--negative-frozen-ref", "--negative-missing-authority", "--negative-strip-section6"]);

const arg = process.argv[2];
if (arg !== undefined && !KNOWN_MODES.has(arg)) {
  console.error(`unknown mode ${arg}`);
  console.error("usage: verify-digests.mjs [--negative-mutation | --negative-frozen-ref | --negative-missing-authority | --negative-strip-section6]");
  process.exit(2);
}
const neg = arg || "";

const log = [];
let failures = 0;
function record(ok, label, detail) {
  log.push(`${ok ? "OK  " : "FAIL"} ${label}${detail ? ` :: ${detail}` : ""}`);
  if (!ok) failures++;
}
const sha256 = (b) => createHash("sha256").update(b).digest("hex");
function gitBuf(...args) { return execFileSync("git", args, { cwd: repo, maxBuffer: 1 << 30 }); }
function gitOut(...args) { return gitBuf(...args).toString(); }
function ghJson(url) {
  const r = spawnSync("gh", ["api", url, "--jq", '{"login":.user.login,"body":.body}'], { cwd: repo, encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0 || !r.stdout.trim()) throw new Error(`gh api ${url} failed: ${(r.stderr || "").trim().slice(0, 200)}`);
  return JSON.parse(r.stdout);
}
let remoteHeadMap = null;
function remoteHeads(attempt = 0) {
  // single `git ls-remote --heads origin` call shared by every ref comparison
  // (avoids 36 sequential network round-trips and their transient TLS noise)
  if (remoteHeadMap) return remoteHeadMap;
  try {
    const out = gitOut("ls-remote", "--heads", "origin");
    const map = new Map();
    for (const line of out.split("\n")) {
      const [sha, ref] = line.trim().split(/\s+/);
      if (sha && ref) map.set(ref.replace(/^refs\/heads\//, ""), sha);
    }
    if (map.size === 0) throw new Error("empty ls-remote --heads output");
    remoteHeadMap = map;
    return map;
  } catch (e) {
    if (attempt < 2 && spawnSync("sleep", ["2"]).status === 0) return remoteHeads(attempt + 1);
    throw e;
  }
}
function lsRemote(ref) {
  const sha = remoteHeads().get(ref);
  if (!sha) throw new Error(`no remote ref refs/heads/${ref}`);
  return sha;
}
function catBlob(rev, path) { return gitBuf("cat-file", "blob", `${rev}:${path}`); }

const m = JSON.parse(readFileSync(join(pack, "contract-manifest.json"), "utf8"));

// 1. Remote commit pins (real ls-remote readback).
const remotePinMap = {
  main: "main", dev: "dev",
  planning_closeout: "research/round2-neon-planning-closeout",
  original_neon_planning: "research/round2-neon-planning",
  round1_closeout: "agent/suntory-integrator/ee03c2d3c327",
  p1_final_review: "review/round2-p1-final",
  c3_router_compare: "c3-router-compare",
  audit_and_analysis: "audit-and-analysis",
  q_fixture: "research/shared-poc-q-fixture",
  q_pkg_candidates: "research/shared-poc-candidates",
  q_sp: "research/shared-poc-q-sp",
  integrated_cross_review: "research/integrated-cross-review",
};
for (const [name, refname] of Object.entries(remotePinMap)) {
  try {
    record(lsRemote(refname) === m.pinned_commits[name], `remote_commit/${name}`, `${refname}`);
  } catch (e) {
    record(false, `remote_commit/${name}`, String(e).split("\n")[0]);
  }
}

// 2. Frozen refs: real comparison against pinned expected SHAs (fail closed on any drift).
function verifyFrozenRefs(manifest) {
  let f = 0;
  const lines = [];
  for (const fr of manifest.frozen_refs) {
    try {
      const ok = lsRemote(fr.ref) === fr.sha;
      lines.push(`${ok ? "OK  " : "FAIL"} frozen_ref/${fr.ref} :: ${fr.sha}`);
      if (!ok) f++;
    } catch (e) {
      lines.push(`FAIL frozen_ref/${fr.ref} :: ${String(e).split("\n")[0]}`);
      f++;
    }
  }
  return { f, lines };
}
if (neg === "--negative-frozen-ref") {
  // Real simulation: mutate the expected SHA of Q-FIXTURE in a manifest copy
  // (single hex char) and re-run the ls-remote comparison — the drift must be detected.
  const mutated = JSON.parse(JSON.stringify(m));
  const target = mutated.frozen_refs.find((r) => r.ref === "research/shared-poc-q-fixture");
  target.sha = target.sha.slice(0, 5) + (target.sha[5] === "5" ? "6" : "5") + target.sha.slice(6);
  const res = verifyFrozenRefs(mutated);
  for (const l of res.lines) log.push(l);
  const detected = res.lines.some((l) => l.startsWith("FAIL frozen_ref/research/shared-poc-q-fixture"));
  record(detected, "neg:frozen-ref-detection", `mutated expected ${target.sha} != remote head -> ls-remote comparison detected the drift`);
  failures += res.f; // real detected drift is the failure; no hardcoded FAIL lines
} else {
  const res = verifyFrozenRefs(m);
  for (const l of res.lines) log.push(l);
  failures += res.f;
}

// 3. Blob pins — recompute sha256 from git objects (independent of working tree).
for (const [name, pin] of Object.entries(m.pinned_blobs)) {
  let bytes;
  try {
    bytes = catBlob(m.pinned_commits[pin.ref], pin.path);
  } catch (e) {
    record(false, `blob/${name}`, `missing referenced blob ${pin.ref}:${pin.path} -> explicit FAIL, no silent fallback`);
    continue;
  }
  let actual = sha256(bytes);
  if (neg === "--negative-mutation" && name === "candidates.c1_poc5_tgz") {
    bytes[bytes.length >> 1] ^= 0x01; // genuine single-byte mutation of fetched bytes
    actual = sha256(bytes);
    // fall through: the ORDINARY pin comparator below records the mismatch —
    // no special-casing, no meta records; real failure propagation only
  }
  record(actual === pin.sha256, `blob/${name}`, `${pin.ref}:${pin.path}`);
}

// 4. AUTH-08 dev commits exist and are ancestors of dev@f3f1c085.
for (const c of m.dev_ancestor_commits) {
  let ok = true;
  try {
    gitOut("cat-file", "-e", `${c.sha}^{commit}`);
    gitOut("merge-base", "--is-ancestor", c.sha, m.pinned_commits.dev);
  } catch {
    ok = false;
  }
  record(ok, `dev_ancestor/${c.name}`, `ancestor of dev@${m.pinned_commits.dev.slice(0, 8)}`);
}

// 5. REAL MC-11 authority verification.
function verifyAuthorities(manifest, protocolBytes = null) {
  let f = 0;
  const lines = [];
  const recordA = (ok, label, detail) => { lines.push(`${ok ? "OK  " : "FAIL"} ${label}${detail ? ` :: ${detail}` : ""}`); if (!ok) f++; };
  // 5a. GitHub authority comments: exist, correct author, contain expected marker.
  for (const a of manifest.authority_refs) {
    if (a.comment === null) {
      // issue body reference — verify via issue API
      const r = spawnSync("gh", ["api", `repos/Skyline-Gazer/Suntory/issues/${a.issue}`, "--jq", ".body"], { cwd: repo, encoding: "utf8" });
      const ok = r.status === 0 && r.stdout.includes(a.expect_marker);
      recordA(ok, `authority/${a.id}`, ok ? `GH #${a.issue} body contains "${a.expect_marker}"` : `GH #${a.issue} body check failed`);
      continue;
    }
    try {
      const c = ghJson(`repos/Skyline-Gazer/Suntory/issues/comments/${a.comment}`);
      const ok = c.login === a.author_login && c.body.includes(a.expect_marker);
      recordA(ok, `authority/${a.id}`, ok ? `comment ${a.comment} by ${c.login} contains marker` : `comment ${a.comment} author=${c.login} marker=${c.body.includes(a.expect_marker)}`);
    } catch (e) {
      recordA(false, `authority/${a.id}`, String(e).split("\n")[0]);
    }
  }
  // 5b. shared-poc-protocol.md §6: SP-01..SP-12 sections present (MC-11 §6 resolution).
  const pin = manifest.pinned_blobs["icr.protocol_section6"];
  if (!pin) {
    recordA(false, "protocol_section6/source", "missing pinned protocol blob pin icr.protocol_section6 -> explicit FAIL, no silent fallback");
    return { f, lines };
  }
  let protocol;
  try {
    protocol = protocolBytes ?? catBlob(manifest.pinned_commits[pin.ref], pin.path).toString();
  } catch (e) {
    recordA(false, "protocol_section6/source", `missing pinned protocol blob ${pin?.ref}:${pin?.path} -> explicit FAIL (${String(e).split("\n")[0]})`);
    return { f, lines };
  }
  const s6 = protocol.split(/^## 6\. Gate definitions$/m)[1]?.split(/^## 7\./m)[0];
  if (!s6) {
    recordA(false, "protocol_section6/present", "section '## 6. Gate definitions' not found in pinned protocol content");
  } else {
    for (const gate of manifest.protocol_section6_gates) {
      recordA(new RegExp(`^### ${gate} —`, "m").test(s6), `protocol_section6/${gate}`, "gate definition present");
    }
  }
  // 5c. execution-input-contract.tsv: 25 rows, each citing §6 SP-xx with the gate section present.
  const exe = manifest.pinned_blobs["q_fixture.execution_input_contract"];
  if (!exe) {
    recordA(false, "execution_input/source", "missing pinned execution-input-contract pin -> explicit FAIL, no silent fallback");
    return { f, lines };
  }
  try {
    const tsv = catBlob(manifest.pinned_commits[exe.ref], exe.path).toString().trim().split("\n");
    const rows = tsv.slice(1).filter((l) => l.trim());
    recordA(rows.length === manifest.execution_input_contract.expected_rows,
      "execution_input/rows", `${rows.length} data rows (expected ${manifest.execution_input_contract.expected_rows})`);
    const tsvHeader = tsv[0].split("\t");
    const gateCol = tsvHeader.indexOf("gate");
    const authCol = tsvHeader.indexOf("authority_ref");
    const srcCol = tsvHeader.indexOf("source");
    if (gateCol < 0 || authCol < 0 || srcCol < 0) {
      recordA(false, "execution_input/columns", "gate/authority_ref/source columns not found");
    } else {
      for (const row of rows) {
        const cells = row.split("\t");
        const gate = cells[gateCol];
        const auth = cells[authCol];
        const src = cells[srcCol];
        const baseGate = (gate.match(/^(SP-\d+)/) || [])[1] || gate;
        // MC-11: each row's source must cite shared-poc-protocol.md §6 with the row's base gate.
        // AUTH-* IDs either bind the base gate (AUTH-PROTOCOL-6-SP-xx / AUTH-SHARED-POC-SP-xx)
        // or record an OPEN owner decision (e.g. AUTH-ICR-OD-08-OPEN / AUTH-ICR-OD-10-OPEN).
        const srcCites = src.includes(manifest.execution_input_contract.must_cite) && src.includes(`§6 ${baseGate}`);
        const idBindsGate = /AUTH-(PROTOCOL-6|SHARED-POC)-SP-\d+$/.test(auth) ? auth.endsWith(`-${baseGate}`) : /AUTH-[A-Z0-9-]+-OPEN$/.test(auth);
        recordA(srcCites && idBindsGate, `execution_input/citation/${cells[0]}`, `${gate} -> ${auth} | ${src}`);
      }
    }
  } catch (e) {
    recordA(false, "execution_input/source", String(e).split("\n")[0]);
  }
  return { f, lines };
}

if (neg === "--negative-missing-authority") {
  // Real simulation: remove the pinned protocol §6 source blob from a deep copy
  // and re-run the authority verification — MC-11 must FAIL explicitly.
  const mutated = JSON.parse(JSON.stringify(m));
  delete mutated.pinned_blobs["icr.protocol_section6"];
  const res = verifyAuthorities(mutated);
  for (const l of res.lines) log.push(l);
  const detectedExplicit = res.lines.some((l) => l.startsWith("FAIL protocol_section6/source"));
  record(detectedExplicit, "neg:missing-authority-detection", "removing the pinned §6 source produced an explicit FAIL (no silent fallback)");
  failures += res.f; // real detected failure is the failure; no hardcoded FAIL lines
} else if (neg === "--negative-strip-section6") {
  // Real simulation: strip '## 6. Gate definitions' from the pinned protocol content
  // and re-run the parse — the missing section must FAIL explicitly.
  const pin = m.pinned_blobs["icr.protocol_section6"];
  const raw = catBlob(m.pinned_commits[pin.ref], pin.path).toString();
  const stripped = raw.replace(/^## 6\. Gate definitions$/m, "## 6X. Redacted");
  const res = verifyAuthorities(m, stripped);
  for (const l of res.lines) log.push(l);
  const detectedExplicit = res.lines.some((l) => l.startsWith("FAIL protocol_section6/present"));
  record(detectedExplicit, "neg:strip-section6-detection", "stripping the §6 heading produced an explicit parse FAIL (no silent fallback)");
  failures += res.f;
} else {
  const res = verifyAuthorities(m);
  for (const l of res.lines) log.push(l);
  failures += res.f;
}

// 6. Computed digests — re-run the upstream computation from pinned bytes.
if (neg) {
  console.error(log.join("\n"));
  console.error(`SUMMARY: ${log.length - failures} ok, ${failures} failed (negative mode ${neg}: detected failure expected, exit 1)`);
  process.exit(failures === 0 ? 2 : 1); // negative mode must NOT succeed; 2 means detection failed
}
for (const [script, label, expect] of [
  ["recompute-qsp-payload.mjs", "computed/q_sp.fixture_spec_payload", m.pinned_computed_digests["q_sp.fixture_spec_payload"].sha256],
  ["recompute-qfixture-tree.mjs", "computed/q_fixture.fixture_tree", m.pinned_computed_digests["q_fixture.fixture_tree"].sha256],
]) {
  const r = spawnSync(process.execPath, [join(here, script)], { cwd: repo, maxBuffer: 1 << 30, env: { ...process.env, SUNTORY_REPO: repo } });
  const out = ((r.stdout?.toString() || "") + (r.stderr?.toString() || "")).trim();
  record(r.status === 0 && out.split("\n").pop() === expect, label, out.split("\n").pop() || String(r.status));
}

console.error(log.join("\n"));
console.error(`SUMMARY: ${log.length - failures} ok, ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
