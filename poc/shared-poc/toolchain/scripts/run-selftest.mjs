#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateOut0488, weakExitOnly0488 } from "../lib/out-0488.mjs";
import { buildUrn, normalizeUrn } from "../lib/feed-urn.mjs";
import { assertFeedIdentity } from "../lib/feed-assert.mjs";
import { verifyFrozenDigest, userInventory } from "../lib/digest.mjs";
import { generateSha256Sums, verifySha256Sums } from "../lib/sha256sums.mjs";
import { requireMandatoryRows } from "../lib/assertions.mjs";
import { scanText, preCommitGate } from "../lib/hygiene.mjs";
import { validateToolchainCheckpoint } from "../lib/checkpoint.mjs";
import { verifyN7Promotion, parseTrailers } from "../lib/promoter.mjs";
import { evaluateRc11, evaluateOut0266 } from "../lib/rc11-mirror-probe.mjs";
import { BoundedServerRun } from "../lib/bounded-server.mjs";
import { toolchainOutsideThemeWhitelist } from "../lib/tarball-boundary.mjs";
import { POC5_C1_SHA256 } from "../lib/consumer-runner.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(ROOT, "../../..");

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
    passed += 1;
  } catch (e) {
    console.error(`FAIL ${name}: ${e.message}`);
    failed += 1;
  }
}

test("OUT-0488 strict fails without naming removed key (SP-08 parity)", () => {
  const r = evaluateOut0488({
    removedKeys: ["music.enable"],
    removedBuildExitC1: 1,
    removedBuildExitC2: 1,
    diagnosticC1: "[CONFIG_UNKNOWN_KEY] path=removed.feature.flag fix=remove\n",
    diagnosticC2: "[CONFIG_UNKNOWN_KEY] path=removed.feature.flag fix=remove\n",
  });
  assert.equal(r.verdict, "FAIL");
  assert.equal(r.weakExitOnlyPassRejected, true);
});

test("OUT-0488 rejects SP-12 weak exit-only PASS", () => {
  const weak = weakExitOnly0488(1);
  const strict = evaluateOut0488({
    removedKeys: ["music.enable"],
    removedBuildExitC1: 1,
    removedBuildExitC2: 1,
    diagnosticC1: "generic failure",
    diagnosticC2: "generic failure",
  });
  assert.equal(weak.verdict, "PASS");
  assert.equal(strict.verdict, "FAIL");
});

test("OUT-0488 strict PASS when key named", () => {
  const r = evaluateOut0488({
    removedKeys: ["music.enable"],
    removedBuildExitC1: 1,
    removedBuildExitC2: 1,
    diagnosticC1: "removed music.enable key",
    diagnosticC2: "removed music.enable key",
  });
  assert.equal(r.verdict, "PASS");
});

test("BLK-02 feed URN default and ja locale", () => {
  assert.equal(buildUrn("hello-world", "en").urn, "urn:post:hello-world:en");
  assert.equal(buildUrn("hello-world", "ja").urn, "urn:post:hello-world:ja");
  assert.equal(buildUrn("x", "zh-CN").urn, "urn:post:x:zh-cn");
});

test("feed assert rejects legacy suntory namespace", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "feed-"));
  fs.writeFileSync(
    path.join(dir, "rss.xml"),
    '<rss><channel><item><guid isPermaLink="false">urn:suntory:post:feed-stable-en:en</guid></item></channel></rss>',
  );
  const r = assertFeedIdentity({ distDir: dir, declaredId: "feed-stable-en", locale: "en" });
  assert.equal(r.ok, false);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("frozen C1 digest gate blocks mutated byte before consumer", () => {
  const tgz = path.join(REPO, "poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.5.tgz");
  assert.ok(fs.existsSync(tgz));
  const good = verifyFrozenDigest(tgz, POC5_C1_SHA256);
  assert.ok(good.ok);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mut-"));
  const badPath = path.join(tmp, "mut.tgz");
  const bytes = fs.readFileSync(tgz);
  bytes[100] ^= 0xff;
  fs.writeFileSync(badPath, bytes);
  const bad = verifyFrozenDigest(badPath, POC5_C1_SHA256);
  assert.equal(bad.ok, false);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("mandatory assertion rows fail closed", () => {
  const tsv = "status\tid\tdetail\tevidence\nPASS\trow-a\tx\ty\n";
  assert.equal(requireMandatoryRows(tsv, ["row-a", "row-b"]).ok, false);
});

test("hygiene redacts secrets in checkpoint JSON", () => {
  const bad = scanText('{"token":"ghp_abcdefghijklmnopqrstuvwxyz123456"}');
  assert.equal(bad.ok, false);
  const good = scanText('{"schema_version":"suntory.checkpoint/v2"}');
  assert.equal(good.ok, true);
});

test("checkpoint validator + N7 promoter gate", () => {
  const cp = {
    schema_version: "suntory.checkpoint/v2",
    task_id: "THEB-32",
    wp_id: "B2-W0-TOOLCHAIN",
    baseline_sha: "921d3ec18709e9ecc53c74bd5ee7469ee08a3baa",
    fencing: {
      fence_epoch: 1764729031,
      lease_id: "lease-test",
      owner_run_id: "run-test",
      canonical_target_branch: "chore/r2-poc-toolchain",
      attempt_branch: "attempt/b2-w0-toolchain/e1764729031-aed6e11d",
      superseded_epochs: [],
      recovery_attempt_count: 0,
      max_recovery_attempts: 3,
    },
    disposition: {
      execution_disposition: "RUNNING",
      evidence_acceptance: "NOT_SUBMITTED",
      product_gate_verdict: "PENDING",
      recovery_state: "CHECKPOINTED",
    },
    last_verified_checkpoint: {
      stage: "inventory",
      commit_sha: "0000000000000000000000000000000000000000",
      pushed_to_origin: true,
      commit_trailers_verified: true,
    },
    runtime_hygiene: { secret_redaction_verified: true, contains_local_absolute_paths: false },
    exact_next_safe_action: "implement-library",
  };
  const text = JSON.stringify(cp);
  assert.ok(validateToolchainCheckpoint(cp).ok);
  const msg = [
    "checkpoint: inventory complete",
    "Suntory-WP-ID: B2-W0-TOOLCHAIN",
    "Suntory-Fence-Epoch: 1764729031",
    "Suntory-Lease-ID: lease-test",
    "Suntory-Run-ID: run-test",
  ].join("\n");
  const promo = verifyN7Promotion({
    checkpointText: text,
    commitMessage: msg,
    checkpoint: cp,
    activeEpoch: 1764729031,
    activeLease: "lease-test",
  });
  assert.equal(promo.decision, "PROMOTED");
  assert.equal(parseTrailers(msg).fence_epoch, 1764729031);
});

test("RC-11 preserves OUT-0266 and probes non-legacy mirror", () => {
  const legacy = evaluateOut0266({
    buildExit: 1,
    buildLog: "[LEGACY_ENCRYPTED_FAIL_CLOSED] path=content/posts/draft-protected.md",
  });
  assert.equal(legacy.verdict, "PASS");
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "mirror-"));
  fs.mkdirSync(path.join(dist, "posts"), { recursive: true });
  fs.writeFileSync(path.join(dist, "posts", "ok.md"), "# title\n\nbody\n");
  const ok = evaluateRc11({ buildExit: 0, buildLog: "", distDir: dist });
  assert.equal(ok.rc11, "NON_LEGACY_MIRROR_OK");
  fs.writeFileSync(path.join(dist, "posts", "bad.md"), "::: container\n");
  const bad = evaluateRc11({ buildExit: 0, buildLog: "", distDir: dist });
  assert.equal(bad.rc11, "LEGACY_MIRROR_MARKERS_FOUND");
  fs.rmSync(dist, { recursive: true, force: true });
});

test("bounded server uses pgid not unanchored pgrep", async () => {
  const run = new BoundedServerRun();
  const log = path.join(os.tmpdir(), `toolchain-srv-${Date.now()}.log`);
  await run.start({
    cwd: os.tmpdir(),
    command: process.execPath,
    args: ["-e", "setInterval(()=>{}, 2000)"],
    logPath: log,
  });
  assert.ok(run.pid);
  assert.ok(run.pgid);
  const stop = run.stop();
  assert.equal(stop.orphans.length, 0);
});

test("MC-07: bounded server never uses unanchored pgrep", () => {
  const src = fs.readFileSync(path.join(ROOT, "lib/bounded-server.mjs"), "utf8");
  assert.equal(/\bpgrep\s+-[fp]/.test(src), false);
  const run = new BoundedServerRun();
  assert.ok(run.listPgidPids().length === 0);
});

test("toolchain outside theme npm files whitelist", () => {
  const themePkg = JSON.parse(
    fs.readFileSync(path.join(REPO, "poc/shared-poc/theme/package.json"), "utf8"),
  );
  const boundary = toolchainOutsideThemeWhitelist(themePkg, [
    "poc/shared-poc/toolchain/lib/out-0488.mjs",
  ]);
  assert.equal(boundary.ok, true);
});

test("SHA256SUMS roundtrip", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sums-"));
  fs.writeFileSync(path.join(dir, "a.txt"), "alpha\n");
  const sums = generateSha256Sums(dir);
  assert.ok(verifySha256Sums(dir, sums).ok);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("deterministic user inventory", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "inv-"));
  fs.mkdirSync(path.join(dir, "content/posts"), { recursive: true });
  fs.writeFileSync(path.join(dir, "content/posts/a.md"), "---\ntitle: A\n---\n");
  const a = userInventory(dir);
  const b = userInventory(dir);
  assert.equal(a, b);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("CONFIG_UNKNOWN_KEY negative control for OUT-0488", () => {
  const r = evaluateOut0488({
    removedKeys: ["music.enable"],
    removedBuildExitC1: 1,
    removedBuildExitC2: 1,
    diagnosticC1: "[CONFIG_UNKNOWN_KEY] path=unrelated.field",
    diagnosticC2: "[CONFIG_UNKNOWN_KEY] path=unrelated.field",
  });
  assert.equal(r.verdict, "FAIL");
});

const logsDir = path.join(ROOT, "evidence/selftest");
fs.mkdirSync(logsDir, { recursive: true });
const logPath = path.join(logsDir, `selftest-${new Date().toISOString().replace(/[:.]/g, "-")}.log`);
fs.writeFileSync(logPath, `passed=${passed}\nfailed=${failed}\n`);
console.log(`\nSUMMARY passed=${passed} failed=${failed}`);
process.exit(failed ? 1 : 0);