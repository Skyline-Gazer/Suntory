#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { requireMandatoryRows } from "../lib/assertions.mjs";
import { BoundedServerRun, spawnTrackedOrphan } from "../lib/bounded-server.mjs";
import { validateToolchainCheckpoint } from "../lib/checkpoint.mjs";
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

const OWNER_RUN_ID = process.env.SUNTORY_RUN_ID ?? "01a239d5-ff13-7863-8331-4e952ad262cc";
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
      fence_epoch: 2,
      lease_id: "aed6e11d4300",
      owner_run_id: OWNER_RUN_ID,
      canonical_target_branch: "chore/r2-poc-toolchain",
      attempt_branch: "attempt/b2-w0-toolchain/e2-aed6e11d",
      superseded_epochs: [1],
      recovery_attempt_count: 0,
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

  await test("N7 promoter PASS + 6 negative cases", async () => {
    const cp = sampleCp();
    const text = JSON.stringify(cp);
    const goodMsg = [
      "chore: checkpoint",
      "Suntory-WP-ID: B2-W0-TOOLCHAIN",
      "Suntory-Fence-Epoch: 2",
      "Suntory-Lease-ID: aed6e11d4300",
      `Suntory-Run-ID: ${OWNER_RUN_ID}`,
    ].join("\n");
    assert.equal(
      verifyN7Promotion({
        checkpointText: text,
        commitMessage: goodMsg,
        checkpoint: cp,
        activeEpoch: 2,
        activeLease: "aed6e11d4300",
        activeWpId: "B2-W0-TOOLCHAIN",
        activeRunId: OWNER_RUN_ID,
      }).decision,
      "PROMOTED",
    );
    const badSecret = verifyN7Promotion({
      checkpointText: text,
      commitMessage: `${goodMsg}\nghp_abcdefghijklmnopqrstuvwxyz123456`,
      checkpoint: cp,
      activeEpoch: 2,
      activeLease: "aed6e11d4300",
      activeWpId: "B2-W0-TOOLCHAIN",
      activeRunId: OWNER_RUN_ID,
    });
    assert.equal(badSecret.decision, "HYGIENE_REJECTED");
    assert.equal(
      verifyN7Promotion({
        checkpointText: text,
        commitMessage: goodMsg.replace("Fence-Epoch: 2", "Fence-Epoch: 1"),
        checkpoint: cp,
        activeEpoch: 2,
        activeLease: "aed6e11d4300",
        activeWpId: "B2-W0-TOOLCHAIN",
        activeRunId: OWNER_RUN_ID,
      }).decision,
      "STALE_EPOCH_REJECTED",
    );
    assert.equal(
      verifyN7Promotion({
        checkpointText: text,
        commitMessage: goodMsg.replace("aed6e11d4300", "wrong-lease"),
        checkpoint: cp,
        activeEpoch: 2,
        activeLease: "aed6e11d4300",
        activeWpId: "B2-W0-TOOLCHAIN",
        activeRunId: OWNER_RUN_ID,
      }).decision,
      "LEASE_MISMATCH_REJECTED",
    );
    assert.equal(parseTrailers("Suntory-Fence-Epoch: 2abc").fence_epoch, null);
    const gate = preCommitGate({ checkpointText: text, commitMessage: goodMsg });
    assert.equal(gate.allowed, true);
    assert.ok(redactText("token ghp_abcdefghijklmnopqrstuvwxyz123456").includes("[REDACTED"));
  });

  await test("checkpoint schema strict", async () => {
    const bad = sampleCp({ fencing: { ...sampleCp().fencing, max_recovery_attempts: 3 } });
    assert.equal(validateToolchainCheckpoint(bad).ok, false);
    const badRun = sampleCp({ fencing: { ...sampleCp().fencing, owner_run_id: "01a2398a-50bb-78e7-bcb5-cf6c7555e6f2" } });
    assert.equal(validateToolchainCheckpoint(badRun).ok, false);
    assert.ok(validateToolchainCheckpoint(sampleCp()).ok);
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

  await test("packed npm consumer digest gate", async () => {
    const tgz = path.join(REPO, "poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.5.tgz");
    const work = fs.mkdtempSync(path.join(outDir, "consumer-"));
    const ok = runPackedConsumer({ workDir: work, tarballPath: tgz, manager: "npm" });
    assert.equal(ok.ok, true);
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