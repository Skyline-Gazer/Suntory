#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { requireMandatoryRows } from "../lib/assertions.mjs";
import { BoundedServerRun, spawnTrackedOrphan } from "../lib/bounded-server.mjs";
import {
  acquireCheckpointLock,
  assertCheckpointRealPaths,
  CHECKPOINT_LOCK_INIT_GRACE_MS,
  checkpointLockPath,
  isPidAlive,
  mintCoordinatorState,
  readLockOwnerPid,
  readLockRecord,
  releaseCheckpointLock,
  resetCheckpointLockTestHooks,
  setCheckpointLockTestHooks,
  validateLockfixCheckpoint,
  validateToolchainCheckpoint,
} from "../lib/checkpoint.mjs";
import { flockUnlockExclusive } from "../lib/posix-flock.mjs";
import { runPackedConsumer, POC5_C1_SHA256 } from "../lib/consumer-runner.mjs";
import { userInventory, verifyFrozenDigest, verifyQspDualDigestLabels } from "../lib/digest.mjs";
import { assertFeedIdentity, extractAtomId, extractRssGuid } from "../lib/feed-assert.mjs";
import { buildUrn, normalizeDeclaredId, validateEntrySet } from "../lib/feed-urn.mjs";
import { preCommitGate, redactText } from "../lib/hygiene.mjs";
import { evaluateOut0488, weakExitOnly0488 } from "../lib/out-0488.mjs";
import { parseTrailers, verifyN7Promotion } from "../lib/promoter.mjs";
import {
  deriveNonLegacyMirrorFixture,
  evaluateOut0266,
  evaluateRc11,
  observeMirrorSurfaces,
} from "../lib/rc11-mirror-probe.mjs";
import { findUnlistedFiles, generateSha256Sums, verifySha256Sums } from "../lib/sha256sums.mjs";
import {
  assertTarballPath,
  toolchainOutsideThemeTarball,
  verifyThemeWhitelist,
} from "../lib/tarball-boundary.mjs";
import { runParityChecks } from "./run-parity.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(ROOT, "../../..");

const OWNER_RUN_ID = process.env.SUNTORY_RUN_ID ?? "01a239e3-93a0-7928-979c-e3defeda6de4";
const LEASE_ID = process.env.SUNTORY_LEASE_ID ?? "lease-e3-e3defeda6de4";
const FENCE_EPOCH = Number(process.env.SUNTORY_FENCE_EPOCH ?? 3);
const lines = [];
let passed = 0;
let failed = 0;

function log(line) {
  lines.push(line);
  console.log(line);
}

async function test(name, fn) {
  try {
    await fn();
    log(`PASS ${name}`);
    passed += 1;
  } catch (e) {
    log(`FAIL ${name}: ${e.message}`);
    failed += 1;
  }
}

function sampleCp(overrides = {}) {
  return {
    schema_version: "suntory.checkpoint/v2",
    task_id: "THEB-32",
    multica_issue_uuid: "01a2398a-50bb-78e7-bcb5-cf6c7555e6f2",
    wp_id: "B2-W0-TOOLCHAIN",
    authorization_level: "L1",
    authority_refs: ["GH #15 C66 (7332868258)", "B2-W0-TOOLCHAIN DAG"],
    baseline_sha: "921d3ec18709e9ecc53c74bd5ee7469ee08a3baa",
    fencing: {
      fence_epoch: FENCE_EPOCH,
      lease_id: LEASE_ID,
      owner_run_id: OWNER_RUN_ID,
      canonical_target_branch: "chore/r2-poc-toolchain",
      attempt_branch: "attempt/b2-w0-toolchain/e3-e3defeda",
      superseded_epochs: [1, 2],
      recovery_attempt_count: 2,
      max_recovery_attempts: 2,
    },
    disposition: {
      execution_disposition: "RUNNING",
      evidence_acceptance: "NOT_SUBMITTED",
      product_gate_verdict: "PENDING",
      recovery_state: "CHECKPOINTED",
    },
    last_verified_checkpoint: {
      stage: "library",
      commit_sha: "0000000000000000000000000000000000000000",
      pushed_to_origin: false,
      commit_trailers_verified: false,
    },
    runtime_hygiene: { secret_redaction_verified: true, contains_local_absolute_paths: false },
    exact_next_safe_action: "run-selftest",
    ...overrides,
  };
}

async function main() {
  const scratchRoot = path.join(ROOT, "scratch", "selftest-runs");
  fs.mkdirSync(scratchRoot, { recursive: true });
  const outDir = process.env.SELFTEST_OUT_DIR ?? fs.mkdtempSync(path.join(scratchRoot, "run-"));
  fs.mkdirSync(outDir, { recursive: true });

  await test("OUT-0488 strict FAIL without key names (SP-08)", async () => {
    const r = evaluateOut0488({
      removedKeys: ["removed.music.enable", "removed.gallery.enable"],
      removedBuildExitC1: 1,
      removedBuildExitC2: 1,
      diagnosticC1: "[CONFIG_UNKNOWN_KEY] path=unrelated",
      diagnosticC2: "[CONFIG_UNKNOWN_KEY] path=unrelated",
    });
    assert.equal(r.verdict, "FAIL");
  });

  await test("OUT-0488 undefined exits fail closed", async () => {
    assert.equal(evaluateOut0488({ removedKeys: ["x"], diagnosticC1: "x", diagnosticC2: "x" }).verdict, "FAIL");
  });

  await test("OUT-0488 rejects weak exit-only", async () => {
    assert.equal(weakExitOnly0488(1).verdict, "PASS");
    assert.equal(
      evaluateOut0488({
        removedKeys: ["music.enable"],
        removedBuildExitC1: 1,
        removedBuildExitC2: 1,
        diagnosticC1: "err",
        diagnosticC2: "err",
      }).verdict,
      "FAIL",
    );
  });

  await test("requireMandatoryRows blocks FAIL rows", async () => {
    const tsv = "status\tid\tdetail\tevidence\nFAIL\trow-a\tx\ty\nNOT_VERIFIED\trow-b\ta\tb\n";
    assert.equal(requireMandatoryRows(tsv, ["row-a", "row-b"]).ok, false);
    assert.equal(requireMandatoryRows("status\tid\tdetail\tevidence\nPASS\trow-a\tx\ty\n", ["row-a"]).ok, true);
  });

  await test("feed urn + atom entry-level id", async () => {
    const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><id>https://example.com/</id><entry><id>urn:suntory:post:x:en</id></entry></feed>`;
    assert.equal(extractAtomId(atom, { entryIndex: 0 }), "urn:suntory:post:x:en");
    const rss = `<rss><channel><item><guid isPermaLink="false">urn:post:a:en</guid></item><item><guid isPermaLink="false">urn:post:b:en</guid></item></channel></rss>`;
    assert.equal(extractRssGuid(rss, { itemIndex: 1 }).value, "urn:post:b:en");
    assert.equal(buildUrn(undefined, "en").code, 2);
    const collision = validateEntrySet([
      { path: "a", declaredId: "%68ello", locale: "en" },
      { path: "b", declaredId: "hello", locale: "en" },
    ]);
    assert.ok(collision.errors.length > 0);
  });

  await test("N7 promoter PASS + full negative cases", async () => {
    const cp = sampleCp();
    const text = JSON.stringify(cp);
    const goodMsg = [
      "chore: checkpoint",
      "Suntory-WP-ID: B2-W0-TOOLCHAIN",
      `Suntory-Fence-Epoch: ${FENCE_EPOCH}`,
      `Suntory-Lease-ID: ${LEASE_ID}`,
      `Suntory-Run-ID: ${OWNER_RUN_ID}`,
    ].join("\n");
    const base = {
      checkpointText: text,
      checkpoint: cp,
      activeEpoch: FENCE_EPOCH,
      activeLease: LEASE_ID,
      activeWpId: "B2-W0-TOOLCHAIN",
      activeRunId: OWNER_RUN_ID,
    };
    assert.equal(verifyN7Promotion({ ...base, commitMessage: goodMsg }).decision, "PROMOTED");
    assert.equal(
      verifyN7Promotion({ ...base, commitMessage: `${goodMsg}\nghp_abcdefghijklmnopqrstuvwxyz123456` }).decision,
      "HYGIENE_REJECTED",
    );
    assert.equal(
      verifyN7Promotion({ ...base, commitMessage: goodMsg.replace(`Fence-Epoch: ${FENCE_EPOCH}`, "Fence-Epoch: 2") })
        .decision,
      "STALE_EPOCH_REJECTED",
    );
    assert.equal(
      verifyN7Promotion({ ...base, commitMessage: goodMsg.replace(LEASE_ID, "wrong-lease") }).decision,
      "LEASE_MISMATCH_REJECTED",
    );
    assert.equal(
      verifyN7Promotion({ ...base, commitMessage: goodMsg.replace("B2-W0-TOOLCHAIN", "OTHER-WP") }).decision,
      "WP_ID_MISMATCH",
    );
    assert.equal(
      verifyN7Promotion({ ...base, commitMessage: goodMsg.replace(OWNER_RUN_ID, "00000000-0000-0000-0000-000000000001") })
        .decision,
      "RUN_ID_MISMATCH",
    );
  const cpBadFence = sampleCp({ fencing: { ...sampleCp().fencing, fence_epoch: 2 } });
  assert.equal(
    verifyN7Promotion({
      ...base,
      commitMessage: goodMsg,
      checkpoint: cpBadFence,
      checkpointText: JSON.stringify(cpBadFence),
    }).decision,
    "CHECKPOINT_FENCE_MISMATCH",
  );
    assert.equal(
      verifyN7Promotion({
        ...base,
        commitMessage: goodMsg,
        canonical: { headSha: "abc", expectedOldSha: "def" },
      }).decision,
      "CANONICAL_CONFLICT_REJECTED",
    );
    const actualAttempt = cp.fencing.attempt_branch;
    const actualCanonical = cp.fencing.canonical_target_branch;
    const cpWrongAttempt = sampleCp({
      fencing: { ...cp.fencing, attempt_branch: "attempt/b2-w0-lockfix/e3-deadbeef" },
    });
    assert.equal(
      verifyN7Promotion({
        ...base,
        commitMessage: goodMsg,
        checkpoint: cpWrongAttempt,
        checkpointText: JSON.stringify(cpWrongAttempt),
        actualAttemptBranch: actualAttempt,
        actualCanonicalBranch: actualCanonical,
      }).decision,
      "ATTEMPT_BRANCH_MISMATCH_REJECTED",
    );
    const cpWrongCanonical = sampleCp({
      fencing: { ...cp.fencing, canonical_target_branch: "main" },
    });
    assert.equal(
      verifyN7Promotion({
        ...base,
        commitMessage: goodMsg,
        checkpoint: cpWrongCanonical,
        checkpointText: JSON.stringify(cpWrongCanonical),
        actualAttemptBranch: actualAttempt,
        actualCanonicalBranch: actualCanonical,
      }).decision,
      "CANONICAL_BRANCH_MISMATCH_REJECTED",
    );
    const secretCp = JSON.stringify({ ...cp, note: "ghp_abcdefghijklmnopqrstuvwxyz123456" });
    assert.equal(validateToolchainCheckpoint(JSON.parse(secretCp)).ok, false);
    assert.equal(parseTrailers("Suntory-Fence-Epoch: 3abc").fence_epoch, null);
    assert.equal(buildUrn("a:b", "en").code, 3);
  });

  await test("checkpoint schema strict", async () => {
    const bad = sampleCp({ fencing: { ...sampleCp().fencing, max_recovery_attempts: 3 } });
    assert.equal(validateToolchainCheckpoint(bad).ok, false);
    const badRun = sampleCp({ fencing: { ...sampleCp().fencing, owner_run_id: "01a2398a-50bb-78e7-bcb5-cf6c7555e6f2" } });
    assert.equal(validateToolchainCheckpoint(badRun).ok, false);
    assert.ok(validateToolchainCheckpoint(sampleCp()).ok);
  });

  await test("checkpoint lock D1 stale recovery allows only one flock holder", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-lock-d1-"));
    const statePath = path.join(dir, "coord.json");
    const lockFile = checkpointLockPath(statePath);
    fs.writeFileSync(
      lockFile,
      JSON.stringify({
        schema: "suntory.checkpoint-lock/v1",
        pid: 999_999,
        token: "stale-token",
        acquired_at: new Date(0).toISOString(),
      }),
    );
    assert.equal(isPidAlive(999_999), false);
    const ready = path.join(dir, "ready.txt");
    const go = path.join(dir, "go.txt");
    const held = path.join(dir, "held.txt");
    const worker = path.join(ROOT, "scripts/checkpoint-lock-d1.mjs");
    const run = () =>
      new Promise((resolve) => {
        const child = spawn(process.execPath, [worker], {
          env: {
            ...process.env,
            CP_STATE: statePath,
            CP_READY_FILE: ready,
            CP_GO_FILE: go,
            CP_HELD_FILE: held,
            CP_HOLD_MS: "900",
          },
          stdio: ["ignore", "pipe", "pipe"],
        });
        let out = "";
        child.stdout?.on("data", (c) => {
          out += c;
        });
        child.on("close", (code) => resolve({ code, out }));
      });
    const p1 = run();
    const p2 = run();
    const start = Date.now();
    while (!fs.existsSync(ready) || fs.readFileSync(ready, "utf8").trim().split("\n").filter(Boolean).length < 2) {
      if (Date.now() - start > 5000) break;
      await new Promise((r) => setTimeout(r, 15));
    }
    fs.writeFileSync(go, "1\n");
    await new Promise((r) => setTimeout(r, 120));
    let heldCount = 0;
    if (fs.existsSync(held)) {
      heldCount = fs.readFileSync(held, "utf8").trim().split("\n").filter(Boolean).length;
    }
    const liveOwner = readLockRecord(lockFile);
    assert.equal(heldCount, 1, `expected single holder, got ${heldCount}`);
    assert.equal(liveOwner.kind, "ok");
    assert.equal(isPidAlive(liveOwner.pid), true);
    const [a, b] = await Promise.all([p1, p2]);
    assert.equal([a.code, b.code].filter((c) => c === 0).length, 2, JSON.stringify({ a, b }));
  });

  await test("checkpoint lock D2 slow init under flock not stolen past grace", async () => {
    resetCheckpointLockTestHooks();
    const dir = fs.mkdtempSync(path.join(outDir, "cp-lock-d2-"));
    const statePath = path.join(dir, "coord.json");
    const slow = path.join(ROOT, "scripts/checkpoint-lock-d2.mjs");
    const slowReady = path.join(dir, "slow-ready.txt");
    const holder = spawn(process.execPath, [slow], {
      env: {
        ...process.env,
        CP_STATE: statePath,
        CP_SLOW_MS: String(CHECKPOINT_LOCK_INIT_GRACE_MS + 200),
        CP_READY_FILE: slowReady,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const slowStart = Date.now();
    while (!fs.existsSync(slowReady)) {
      if (Date.now() - slowStart > 5000) break;
      await new Promise((r) => setTimeout(r, 15));
    }
    assert.ok(fs.existsSync(slowReady));
    const intruder = acquireCheckpointLock(statePath);
    assert.equal(intruder.ok, false);
    assert.ok(
      intruder.reason === "lock_held_by_live_writer" || intruder.reason === "lock_contended",
      JSON.stringify(intruder),
    );
    const err = await new Promise((resolve) => {
      holder.on("close", (code) => resolve(code));
    });
    assert.equal(err, 0);
    resetCheckpointLockTestHooks();
  });

  await test("checkpoint lock R1 malformed stored epoch rejected", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-r1-"));
    const statePath = path.join(dir, "coord.json");
    fs.writeFileSync(
      statePath,
      JSON.stringify({ active_lease_id: "lease-a", active_fence_epoch: "3abc", marker: 1 }, null, 2),
    );
    const r = mintCoordinatorState({
      statePath,
      fenceEpoch: 4,
      leaseId: "lease-b",
      requiredLease: "lease-a",
      wpId: "B2-W0-LOCKFIX",
    });
    assert.equal(r.reason, "invalid_stored_fence_epoch");
    const r2 = mintCoordinatorState({
      statePath,
      fenceEpoch: "4abc",
      leaseId: "lease-b",
      requiredLease: "lease-a",
      wpId: "B2-W0-LOCKFIX",
    });
    assert.equal(r2.reason, "invalid_fence_epoch");
  });

  await test("checkpoint lock R2 governance reject output is hygiene-safe", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-r2-"));
    const statePath = path.join(dir, "gm-state.json");
    const gov = path.resolve(REPO, "evidence/r2-q-gm-poc/governance/checkpoint.mjs");
    const payload = JSON.stringify({ api_key: "ghp_abcdefghijklmnopqrstuvwxyz123456" });
    const run = spawnSync(
      process.execPath,
      [gov, "mint", payload],
      {
        env: {
          ...process.env,
          CKPT_STATE: statePath,
          LEASE_ID: "lease-r2-test",
          FENCE_EPOCH: "1",
          WP_ID: "B2-W0-GM-POC",
        },
        encoding: "utf8",
      },
    );
    const out = `${run.stdout || ""}${run.stderr || ""}`;
    assert.match(out, /payload_contains_secret_pattern/);
    assert.equal(/\bghp_[A-Za-z0-9]{20,}\b/.test(out), false);
    assert.equal(/api_key/.test(out), false);
  });

  await test("checkpoint lock concurrent mint exactly one winner", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-lock-race-"));
    const statePath = path.join(dir, "coord.json");
    const ready = path.join(dir, "ready.txt");
    const go = path.join(dir, "go.txt");
    const worker = path.join(ROOT, "scripts/checkpoint-lock-race.mjs");
    const envBase = {
      ...process.env,
      CP_STATE: statePath,
      CP_LEASE: "lease-lockfix-race",
      CP_EPOCH: "1",
      CP_READY_FILE: ready,
      CP_GO_FILE: go,
    };
    const runWorker = () =>
      new Promise((resolve) => {
        const child = spawn(process.execPath, [worker], { env: envBase, stdio: ["ignore", "pipe", "pipe"] });
        let out = "";
        child.stdout?.on("data", (c) => {
          out += c;
        });
        child.stderr?.on("data", (c) => {
          out += c;
        });
        child.on("close", (code) => resolve({ code, out }));
      });
    const parse = (payload) => {
      try {
        return JSON.parse(payload.out.trim().split("\n").pop());
      } catch {
        return { decision: "PARSE_FAIL", raw: payload.out, code: payload.code };
      }
    };
    const children = [runWorker(), runWorker(), runWorker()];
    const start = Date.now();
    while (!fs.existsSync(ready) || fs.readFileSync(ready, "utf8").trim().split("\n").filter(Boolean).length < 3) {
      if (Date.now() - start > 5000) break;
      await new Promise((r) => setTimeout(r, 20));
    }
    fs.writeFileSync(go, "1\n");
    const [pa, pb, pc] = await Promise.all(children);
    const ra = parse(pa);
    const rb = parse(pb);
    const rc = parse(pc);
    const accepted = [ra, rb, rc].filter((r) => r.decision === "ACCEPTED");
    const rejected = [ra, rb, rc].filter((r) => r.decision === "REJECTED");
    assert.equal(accepted.length, 1, JSON.stringify({ ra, rb, rc, pa, pb, pc }));
    assert.equal(rejected.length, 2);
    assert.ok(
      rejected.every((r) => ["already_minted", "lock_contended", "stale_lease_rejected"].includes(r.reason)),
      JSON.stringify(rejected),
    );
    assert.ok(fs.existsSync(statePath));
  });

  await test("checkpoint lock stale lease rejected without mutating state", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-stale-lease-"));
    const statePath = path.join(dir, "coord.json");
    const initial = mintCoordinatorState({
      statePath,
      fenceEpoch: 1,
      leaseId: "lease-active",
      wpId: "B2-W0-LOCKFIX",
    });
    assert.equal(initial.decision, "ACCEPTED");
    const before = fs.readFileSync(statePath, "utf8");
    const stale = mintCoordinatorState({
      statePath,
      fenceEpoch: 2,
      leaseId: "lease-wrong",
      wpId: "B2-W0-LOCKFIX",
    });
    assert.equal(stale.reason, "stale_lease_rejected");
    assert.equal(fs.readFileSync(statePath, "utf8"), before);
  });

  await test("checkpoint lock non-owner release does not drop live lock", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-release-"));
    const statePath = path.join(dir, "coord.json");
    const mod = path.join(ROOT, "lib/checkpoint.mjs");
    const heldMarker = path.join(dir, "holder-ready.txt");
    const holder = spawn(
      process.execPath,
      [
        "-e",
        `import fs from "node:fs"; import { acquireCheckpointLock } from ${JSON.stringify(mod)}; const r=acquireCheckpointLock(process.env.S); if(!r.ok)process.exit(4); fs.writeFileSync(process.env.H, "1"); setInterval(()=>{},1e9);`,
      ],
      { env: { ...process.env, S: statePath, H: heldMarker }, detached: true, stdio: "ignore" },
    );
    holder.unref();
    const waitStart = Date.now();
    while (!fs.existsSync(heldMarker)) {
      if (Date.now() - waitStart > 5000) break;
      await new Promise((r) => setTimeout(r, 15));
    }
    assert.ok(fs.existsSync(heldMarker), "holder readiness handshake");
    const rel = releaseCheckpointLock(statePath);
    assert.equal(rel.released, false);
    assert.ok(rel.reason === "no_lock_held_in_process" || rel.reason === "not_lock_owner");
    assert.ok(fs.existsSync(checkpointLockPath(statePath)));
    try {
      process.kill(holder.pid, "SIGTERM");
    } catch {
      /* */
    }
    await new Promise((r) => setTimeout(r, 150));
  });

  await test("checkpoint lock stale pid takeover after owner death", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-takeover-"));
    const statePath = path.join(dir, "coord.json");
    const mod = path.join(ROOT, "lib/checkpoint.mjs");
    const child = spawnSync(
      process.execPath,
      [
        "-e",
        `import { acquireCheckpointLock } from ${JSON.stringify(mod)}; const r=acquireCheckpointLock(process.env.S); process.exit(r.ok?0:5);`,
      ],
      { env: { ...process.env, S: statePath },
        encoding: "utf8",
      },
    );
    assert.equal(child.status, 0);
    await new Promise((r) => setTimeout(r, 80));
    const lockFile = checkpointLockPath(statePath);
    const deadPid = readLockOwnerPid(lockFile);
    assert.ok(deadPid);
    assert.equal(isPidAlive(deadPid), false);
    const next = acquireCheckpointLock(statePath);
    assert.equal(next.ok, true);
    assert.equal(readLockRecord(lockFile).token, next.token);
    releaseCheckpointLock(statePath, { token: next.token });
  });

  await test("checkpoint lock PID-reused stale record is non-authoritative on unlocked inode", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-pidreuse-"));
    const statePath = path.join(dir, "coord.json");
    const lockFile = checkpointLockPath(statePath);
    // Record claims our own (live) pid but no one holds flock — flock decides, record is diagnostic.
    fs.writeFileSync(
      lockFile,
      JSON.stringify({ schema: "suntory.checkpoint-lock/v1", pid: process.pid, token: "tok-stale", acquired_at: new Date().toISOString() }),
    );
    const got = acquireCheckpointLock(statePath);
    assert.equal(got.ok, true);
    assert.equal(readLockRecord(lockFile).token, got.token);
    releaseCheckpointLock(statePath, { token: got.token });
    const raw = JSON.parse(fs.readFileSync(lockFile, "utf8"));
    assert.equal(raw.released, true);
    assert.equal(raw.pid, undefined);
  });

  await test("checkpoint lock SIGKILL recovery takes over persistent inode", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-sigkill-"));
    const statePath = path.join(dir, "coord.json");
    const lockFile = checkpointLockPath(statePath);
    const mod = path.join(ROOT, "lib/checkpoint.mjs");
    const holder = spawn(
      process.execPath,
      [
        "-e",
        `import { acquireCheckpointLock } from ${JSON.stringify(mod)}; const r=acquireCheckpointLock(process.env.S); if(!r.ok)process.exit(4); fs.writeFileSync(process.env.H, String(process.pid)); setInterval(()=>{},1e9);`,
      ],
      { env: { ...process.env, S: statePath, H: path.join(dir, "held.txt") }, detached: true, stdio: "ignore" },
    );
    holder.unref();
    const start = Date.now();
    while (!fs.existsSync(path.join(dir, "held.txt"))) {
      if (Date.now() - start > 5000) break;
      await new Promise((r) => setTimeout(r, 15));
    }
    assert.ok(fs.existsSync(path.join(dir, "held.txt")));
    const inoBefore = fs.statSync(lockFile).ino;
    process.kill(holder.pid, "SIGKILL");
    await new Promise((r) => setTimeout(r, 200));
    const next = acquireCheckpointLock(statePath, { maxAttempts: 40 });
    assert.equal(next.ok, true);
    assert.equal(fs.statSync(lockFile).ino, inoBefore, "lock inode replaced after SIGKILL recovery");
    assert.equal(readLockRecord(lockFile).token, next.token);
    releaseCheckpointLock(statePath, { token: next.token });
  });
  await test("checkpoint lock 3-contender deterministic schedule: single holder, stable inode", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-3cont-"));
    const statePath = path.join(dir, "coord.json");
    const lockFile = checkpointLockPath(statePath);
    const ready = path.join(dir, "ready.txt");
    const result = path.join(dir, "result.txt");
    const worker = path.join(ROOT, "scripts/checkpoint-lock-3contender.mjs");
    const env = { ...process.env, CP_STATE: statePath, CP_READY_FILE: ready, CP_RESULT_FILE: result, CP_GO_ROOT: dir };
    const children = [0, 1, 2].map(() => {
      const child = spawn(process.execPath, [worker], { env, stdio: ["ignore", "pipe", "pipe"] });
      let out = "";
      child.stdout?.on("data", (c) => {
        out += c;
      });
      child.stderr?.on("data", (c) => {
        out += c;
      });
      const done = new Promise((res) => child.on("close", (code) => res({ code, out })));
      return { done };
    });
    const waitFor = async (pred, ms = 20000) => {
      const start = Date.now();
      for (;;) {
        const lines = fs.existsSync(result) ? fs.readFileSync(result, "utf8").split("\n").filter(Boolean) : [];
        if (pred(lines)) return lines;
        if (Date.now() - start > ms) throw new Error(`timeout waiting result: ${fs.existsSync(result) ? fs.readFileSync(result, "utf8") : "none"}`);
        await new Promise((r) => setTimeout(r, 15));
      }
    };
    const start = Date.now();
    while (!fs.existsSync(ready) || fs.readFileSync(ready, "utf8").trim().split("\n").filter(Boolean).length < 3) {
      if (Date.now() - start > 8000) break;
      await new Promise((r) => setTimeout(r, 15));
    }
    // Barrier 1: release all three; exactly one exclusive holder.
    fs.writeFileSync(path.join(dir, "go.1"), "1\n");
    const phaseA = await waitFor((lines) => lines.filter((l) => l.startsWith("A ")).length === 3);
    const aOk = phaseA.filter((l) => /^A ok/.test(l));
    assert.equal(aOk.length, 1, JSON.stringify(phaseA));
    assert.ok(fs.existsSync(lockFile));
    const ino1 = fs.statSync(lockFile).ino;
    // Barrier 2: winner releases; lock path persists with cleared owner metadata.
    fs.writeFileSync(path.join(dir, "go.2"), "1\n");
    await waitFor((lines) => lines.some((l) => l.startsWith("A release true")));
    assert.equal(fs.statSync(lockFile).ino, ino1, "lock path replaced on release");
    const rawAfterRelease = JSON.parse(fs.readFileSync(lockFile, "utf8"));
    assert.equal(rawAfterRelease.released, true);
    assert.equal(rawAfterRelease.pid, undefined);
    // Barrier 3: all three attempt successor acquisition; still exactly one holder.
    fs.writeFileSync(path.join(dir, "go.3"), "1\n");
    const phaseB = await waitFor((lines) => lines.filter((l) => l.startsWith("B ")).length === 3);
    assert.equal(phaseB.filter((l) => /^B ok/.test(l)).length, 1, JSON.stringify(phaseB));
    assert.equal(fs.statSync(lockFile).ino, ino1, "lock path replaced during re-acquire");
    fs.writeFileSync(path.join(dir, "go.4"), "1\n");
    const settled = await Promise.all(children.map((c) => c.done));
    assert.equal(settled.filter((s) => s.code === 0).length, 3, JSON.stringify(settled));
  });
  await test("toolchain SHA256SUMS lists only git-tracked files", async () => {
    const sums = fs.readFileSync(path.join(ROOT, "evidence/SHA256SUMS"), "utf8");
    const tracked = new Set(
      execFileSync("git", ["-C", REPO, "ls-files", "poc/shared-poc/toolchain"], { encoding: "utf8" })
        .trim()
        .split("\n"),
    );
    for (const line of sums.split("\n")) {
      if (!line.trim()) continue;
      const rel = line.split(/\s{2}/)[1].replace(/^\.\//, "");
      if (rel.startsWith("../../../")) continue;
      const repoPath = `poc/shared-poc/toolchain/${rel}`;
      assert.ok(tracked.has(repoPath), `manifest lists untracked/ignored file: ${rel}`);
    }
  });

  await test("checkpoint lock same-process double acquire rejected", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-reentry-"));
    const statePath = path.join(dir, "coord.json");
    const first = acquireCheckpointLock(statePath);
    assert.equal(first.ok, true);
    const second = acquireCheckpointLock(statePath);
    assert.equal(second.ok, false);
    assert.equal(second.reason, "lock_already_held_in_process");
    releaseCheckpointLock(statePath, { token: first.token });
  });

  await test("checkpoint lock release requires acquisition token", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-token-req-"));
    const statePath = path.join(dir, "coord.json");
    const got = acquireCheckpointLock(statePath);
    assert.equal(got.ok, true);
    const missing = releaseCheckpointLock(statePath);
    assert.equal(missing.released, false);
    assert.equal(missing.reason, "missing_release_token");
    const wrong = releaseCheckpointLock(statePath, { token: "not-the-token" });
    assert.equal(wrong.released, false);
    assert.equal(wrong.reason, "not_lock_owner");
    const ok = releaseCheckpointLock(statePath, { token: got.token });
    assert.equal(ok.released, true);
  });

  await test("checkpoint lock release metadata ENOSPC still frees flock for next writer", async () => {
    resetCheckpointLockTestHooks();
    const dir = fs.mkdtempSync(path.join(outDir, "cp-rel-enospc-"));
    const statePath = path.join(dir, "coord.json");
    setCheckpointLockTestHooks({ releaseMetadataFail: true });
    const minted = mintCoordinatorState({
      statePath,
      fenceEpoch: 1,
      leaseId: "lease-enospc-a",
      wpId: "B2-W0-LOCKFIX",
    });
    resetCheckpointLockTestHooks();
    assert.equal(minted.decision, "ACCEPTED");
    assert.equal(minted.release?.released, true);
    assert.equal(minted.release?.metadata_cleared, false);
    const next = acquireCheckpointLock(statePath);
    assert.equal(next.ok, true);
    releaseCheckpointLock(statePath, { token: next.token });
  });

  await test("checkpoint lock and state files stay mode 0600 under umask 022", async () => {
    const prior = process.umask(0o022);
    try {
      const dir = fs.mkdtempSync(path.join(outDir, "cp-mode-"));
      const statePath = path.join(dir, "coord.json");
      const lockFile = checkpointLockPath(statePath);
      const got = acquireCheckpointLock(statePath);
      assert.equal(got.ok, true);
      assert.equal(fs.statSync(lockFile).mode & 0o777, 0o600);
      releaseCheckpointLock(statePath, { token: got.token });
      mintCoordinatorState({
        statePath,
        fenceEpoch: 1,
        leaseId: "lease-mode-a",
        wpId: "B2-W0-LOCKFIX",
      });
      assert.equal(fs.statSync(statePath).mode & 0o777, 0o600);
      mintCoordinatorState({
        statePath,
        fenceEpoch: 2,
        leaseId: "lease-mode-b",
        requiredLease: "lease-mode-a",
        wpId: "B2-W0-LOCKFIX",
      });
      assert.equal(fs.statSync(statePath).mode & 0o777, 0o600);
    } finally {
      process.umask(prior);
    }
  });

  await test("checkpoint lock missing lease rejected before write", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-no-lease-"));
    const statePath = path.join(dir, "coord.json");
    const r = mintCoordinatorState({ statePath, fenceEpoch: 1, leaseId: "  ", wpId: "B2-W0-LOCKFIX" });
    assert.equal(r.reason, "missing_lease_id");
    assert.equal(fs.existsSync(statePath), false);
  });

  await test("checkpoint lock rename failure rolls back state bytes", async () => {
    resetCheckpointLockTestHooks();
    const dir = fs.mkdtempSync(path.join(outDir, "cp-rename-fail-"));
    const statePath = path.join(dir, "coord.json");
    fs.writeFileSync(
      statePath,
      '{"active_lease_id":"lease-a","active_fence_epoch":1,"marker":9}\n',
    );
    const before = fs.readFileSync(statePath);
    setCheckpointLockTestHooks({ renameFail: true });
    const bad = mintCoordinatorState({
      statePath,
      fenceEpoch: 2,
      leaseId: "lease-b",
      requiredLease: "lease-a",
      wpId: "B2-W0-LOCKFIX",
    });
    resetCheckpointLockTestHooks();
    assert.equal(bad.decision, "REJECTED");
    assert.equal(bad.reason, "mint_failed");
    assert.ok(String(bad.detail).includes("rename_injected"), "hook must fire at the real rename boundary, after temp bytes are written");
    assert.deepEqual(fs.readFileSync(statePath), before);
    const tmpLeft = fs.readdirSync(dir).some((f) => f.includes(".tmp."));
    assert.equal(tmpLeft, false);
    const lockRaw = JSON.parse(fs.readFileSync(checkpointLockPath(statePath), "utf8"));
    assert.equal(lockRaw.released, true, "no leaked lock after injected rename failure");
  });

  await test("checkpoint lock mint failure leaves prior state bytes intact", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-mint-fail-"));
    const statePath = path.join(dir, "coord.json");
    fs.writeFileSync(statePath, '{"active_lease_id":"lease-a","marker":1}\n');
    const before = fs.readFileSync(statePath);
    const bad = mintCoordinatorState({
      statePath,
      fenceEpoch: Number.NaN,
      leaseId: "lease-a",
      wpId: "B2-W0-LOCKFIX",
    });
    assert.equal(bad.decision, "REJECTED");
    assert.deepEqual(fs.readFileSync(statePath), before);
  });

  await test("R6 symlink lock/state paths rejected", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-symlink-"));
    const realState = path.join(dir, "real.json");
    const linkState = path.join(dir, "link.json");
    fs.symlinkSync(realState, linkState);
    const r = assertCheckpointRealPaths(linkState);
    assert.equal(r.ok, false);
    assert.equal(r.reason, "symlink_path_rejected");
    assert.equal(acquireCheckpointLock(linkState).ok, false);
  });

  await test("R6 legacy 0444 state replaced stays mode 0600", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-legacy-mode-"));
    const statePath = path.join(dir, "coord.json");
    fs.writeFileSync(statePath, '{"active_lease_id":"lease-a","active_fence_epoch":1}\n', { mode: 0o444 });
    const r = mintCoordinatorState({
      statePath,
      fenceEpoch: 2,
      leaseId: "lease-b",
      requiredLease: "lease-a",
      wpId: "B2-W0-LOCKFIX",
    });
    assert.equal(r.decision, "ACCEPTED");
    assert.equal(fs.statSync(statePath).mode & 0o777, 0o600);
  });

  await test("R6 missing active lease blocks rotation on existing state", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "cp-no-active-lease-"));
    const statePath = path.join(dir, "coord.json");
    fs.writeFileSync(statePath, '{"active_fence_epoch":1,"events":[]}\n');
    const r = mintCoordinatorState({
      statePath,
      fenceEpoch: 2,
      leaseId: "lease-b",
      wpId: "B2-W0-LOCKFIX",
    });
    assert.equal(r.decision, "REJECTED");
    assert.equal(r.reason, "missing_active_lease");
  });

  await test("R6 atomic write durability unknown still reports committed mint", async () => {
    resetCheckpointLockTestHooks();
    const dir = fs.mkdtempSync(path.join(outDir, "cp-dur-unk-"));
    const statePath = path.join(dir, "coord.json");
    setCheckpointLockTestHooks({ parentFsyncFail: true });
    const r = mintCoordinatorState({
      statePath,
      fenceEpoch: 1,
      leaseId: "lease-dur-a",
      wpId: "B2-W0-LOCKFIX",
    });
    resetCheckpointLockTestHooks();
    assert.equal(r.decision, "ACCEPTED");
    assert.equal(r.write?.committed, true);
    assert.equal(r.write?.durability, "unknown");
    const parsed = JSON.parse(fs.readFileSync(statePath, "utf8"));
    assert.equal(parsed.active_fence_epoch, 1);
  });

  await test("R6 flock unlock propagates native errno", async () => {
    const r = flockUnlockExclusive(-1);
    assert.equal(r.ok, false);
    assert.ok(typeof r.errno === "number");
  });

  await test("gm-poc governance writer uses hardened lock", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "gm-poc-"));
    const statePath = path.join(dir, "gm-state.json");
    const gov = path.resolve(REPO, "evidence/r2-q-gm-poc/governance/checkpoint.mjs");
    assert.ok(fs.existsSync(gov));
    const run = spawnSync(
      process.execPath,
      [gov, "mint", "{}"],
      {
        env: {
          ...process.env,
          CKPT_STATE: statePath,
          LEASE_ID: "lease-gm-lockfix-smoke",
          FENCE_EPOCH: "1",
          WP_ID: "B2-W0-GM-POC",
        },
        encoding: "utf8",
      },
    );
    const line = (run.stdout || "").trim().split("\n").pop();
    const parsed = JSON.parse(line);
    assert.equal(parsed.decision, "ACCEPTED");
    assert.ok(fs.existsSync(statePath));
    assert.equal(fs.existsSync(checkpointLockPath(statePath)), true);
    const lockRaw = JSON.parse(fs.readFileSync(checkpointLockPath(statePath), "utf8"));
    assert.equal(lockRaw.released, true);
    assert.equal(lockRaw.pid, undefined);
  });

  await test("lockfix checkpoint schema valid", async () => {
    const cpPath = path.join(ROOT, "checkpoints/cp-lockfix.json");
    const cp = JSON.parse(fs.readFileSync(cpPath, "utf8"));
    assert.ok(validateLockfixCheckpoint(cp).ok, validateLockfixCheckpoint(cp).errors);
  });

  await test("bounded server start/stop without pgrep -f", async () => {
    const src = fs.readFileSync(path.join(ROOT, "lib/bounded-server.mjs"), "utf8");
    assert.equal(/\bpgrep\s+-[fp]/.test(src), false);
    const run = new BoundedServerRun();
    const logPath = path.join(outDir, "server.log");
    await run.start({
      cwd: os.tmpdir(),
      command: process.execPath,
      args: ["-e", "setInterval(()=>{}, 2000)"],
      logPath,
    });
    assert.ok(run.pid);
    const stop = await run.stop();
    assert.equal(stop.orphans.length, 0);
  });

  await test("orphan child PID/PGID cleanup", async () => {
    const orphan = spawnTrackedOrphan();
    assert.equal(orphan.isAlive(), true);
    await orphan.cleanup();
    assert.equal(orphan.isAlive(), false);
  });

  await test("Q-FIXTURE legacy strip (RC-11)", async () => {
    const paths = [
      "docs/evidence/2026-12-01-shared-poc-q-fixture/fixtures/sites/state-combos/content/posts/expired-protected.md",
      "docs/evidence/2026-12-01-shared-poc-q-fixture/fixtures/sites/state-combos/content/posts/draft-protected.md",
      "docs/evidence/2026-12-01-shared-poc-q-fixture/fixtures/sites/legacy-protected/content/posts/legacy-encrypted.md",
    ];
    for (const p of paths) {
      const raw = execFileSync("git", ["-C", REPO, "show", `origin/research/shared-poc-q-fixture:${p}`], {
        encoding: "utf8",
      });
      const derived = deriveNonLegacyMirrorFixture(raw);
      assert.equal(derived.nonLegacy, true, p);
      assert.equal(/\bencrypted:\s*true/.test(derived.content), false, p);
    }
    const emptyDist = fs.mkdtempSync(path.join(outDir, "empty-dist-"));
    assert.equal(evaluateRc11({
      legacyBuild: { exitCode: 1, log: "[LEGACY_ENCRYPTED_FAIL_CLOSED]" },
      nonLegacyBuild: { exitCode: 0, log: "" },
      distDir: emptyDist,
    }).rc11, "NON_LEGACY_BUILD_OR_MIRROR_FAILED");
  });

  await test("feed path fail-closed for missing ja feed", async () => {
    const dist = fs.mkdtempSync(path.join(outDir, "feed-"));
    fs.writeFileSync(
      path.join(dist, "rss.xml"),
      '<rss><channel><item><guid isPermaLink="false">urn:post:x:en</guid></item></channel></rss>',
    );
    const r = assertFeedIdentity({ distDir: dist, declaredId: "x", locale: "ja", defaultLocale: "en" });
    assert.equal(r.ok, false);
    assert.equal(r.code, "MISSING_FEED");
  });

  await test("RC-11 legacy fail-closed + non-legacy mirror", async () => {
    const legacy = evaluateOut0266({
      buildExit: 1,
      buildLog: "[LEGACY_ENCRYPTED_FAIL_CLOSED] metadata:password",
    });
    assert.equal(legacy.verdict, "PASS");
    const md = "---\ntitle: X\npassword: secret\n---\n";
    const derived = deriveNonLegacyMirrorFixture(md);
    assert.equal(derived.nonLegacy, true);
    const dist = fs.mkdtempSync(path.join(outDir, "dist-"));
    fs.mkdirSync(path.join(dist, "posts"), { recursive: true });
    fs.writeFileSync(path.join(dist, "posts", "expired-protected.md"), "# expired-protected\n");
    const rc = evaluateRc11({
      legacyBuild: { exitCode: 1, log: "[LEGACY_ENCRYPTED_FAIL_CLOSED]" },
      nonLegacyBuild: { exitCode: 0, log: "" },
      distDir: dist,
    });
    assert.equal(rc.rc11, "NON_LEGACY_MIRROR_OK");
    assert.equal(observeMirrorSurfaces(dist, { slug: "expired-protected" }).out0360Observed, true);
  });

  await test("C1 mutated byte fails digest gate before consumer", async () => {
    const tgz = path.join(REPO, "poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.5.tgz");
    const work = fs.mkdtempSync(path.join(outDir, "mut-"));
    const bad = path.join(work, "bad.tgz");
    const bytes = fs.readFileSync(tgz);
    bytes[64] ^= 0xff;
    fs.writeFileSync(bad, bytes);
    const r = runPackedConsumer({ workDir: path.join(work, "w"), tarballPath: bad, manager: "npm" });
    assert.equal(r.ok, false);
    assert.equal(r.stage, "digest_gate");
  });

  await test("digest + sha256sums + q-sp labels", async () => {
    const tgz = path.join(REPO, "poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.5.tgz");
    assert.ok(verifyFrozenDigest(tgz, POC5_C1_SHA256).ok);
    assert.ok(verifyQspDualDigestLabels({ specPayloadDigest: "68eee1ecb9569a981e1283e19dab4d0f06b330072a25130226de4414b8aeb45a", fileSha256: "9d8975bfc47800093de6003bef91f66e60926d728d230b35324c7a270105008f" }).ok);
    const dir = fs.mkdtempSync(path.join(outDir, "sums-"));
    fs.writeFileSync(path.join(dir, "a.txt"), "a");
    const sums = generateSha256Sums(dir);
    assert.ok(verifySha256Sums(dir, sums).ok);
    fs.writeFileSync(path.join(dir, "extra.txt"), "b");
    assert.ok(findUnlistedFiles(dir, sums).includes("extra.txt"));
    assert.equal(verifySha256Sums(dir, "").ok, false);
  });

  await test("tarball boundary on real poc.5", async () => {
    const tgz = path.join(REPO, "poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.5.tgz");
    assert.ok(assertTarballPath(tgz).ok);
    assert.ok(toolchainOutsideThemeTarball(tgz).ok);
    assert.ok(verifyThemeWhitelist(tgz).ok);
  });

  await test("packed npm and pnpm consumer install", async () => {
    const tgz = path.join(REPO, "poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.5.tgz");
    const npmWork = fs.mkdtempSync(path.join(outDir, "consumer-npm-"));
    const pnpmWork = fs.mkdtempSync(path.join(outDir, "consumer-pnpm-"));
    assert.equal(runPackedConsumer({ workDir: npmWork, tarballPath: tgz, manager: "npm" }).ok, true);
    assert.equal(runPackedConsumer({ workDir: pnpmWork, tarballPath: tgz, manager: "pnpm" }).ok, true);
  });

  await test("Round 1 SP-01/05/08 parity", async () => {
    const parity = runParityChecks();
    assert.equal(parity.ok, true, JSON.stringify(parity.results));
  });

  await test("deterministic user inventory", async () => {
    const dir = fs.mkdtempSync(path.join(outDir, "inv-"));
    fs.mkdirSync(path.join(dir, "content/posts"), { recursive: true });
    fs.writeFileSync(path.join(dir, "content/posts/a.md"), "x");
    assert.equal(userInventory(dir), userInventory(dir));
  });

  const logPath = path.join(outDir, "selftest.log");
  fs.writeFileSync(logPath, `${lines.join("\n")}\nSUMMARY passed=${passed} failed=${failed}\n`);
  log(`\nSUMMARY passed=${passed} failed=${failed}`);
  log(`LOG ${logPath}`);

  if (failed === 0 && process.env.SELFTEST_EVIDENCE_COPY) {
    const evidenceDir = path.join(ROOT, "evidence/selftest");
    fs.mkdirSync(evidenceDir, { recursive: true });
    fs.copyFileSync(logPath, path.join(evidenceDir, "latest-stdout.log"));
  }

  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});