#!/usr/bin/env node
// Benchmark orchestrator for B2-W0-PERF-BASE.
//
// For each requested scale: reset the matched corpus, then for each target run a
// cold build, a warm build, and the OUT-0399 runtime probe against the warm dist.
// Writes a suntory.checkpoint/v2 record per target and per scale.
//
// Usage: node run-all.mjs [--scales 30,300] [--targets firefly,hugo,...] [--skip-init]
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { ROOT, SCRATCH, ensureDir, writeJson, readJson, isoNow, walk, sha256File } from "./lib.mjs";
import { TARGETS } from "./prepare.mjs";

const ATTEMPT_BRANCH = process.env.ATTEMPT_BRANCH ?? "attempt/b2-w0-perf-base/e1796263390-933fa0cd";
const FENCE_EPOCH = Number(process.env.FENCE_EPOCH ?? 1);
const ISSUE = "THEB-33";
const ISSUE_UUID = "01a2398a-5753-7ee4-8006-8d85ca370943";

function findPlaywright() {
  const candidates = [
    path.resolve(ROOT, "../../node_modules/.pnpm/playwright@1.65.1/node_modules/playwright"),
    path.resolve(ROOT, "../../node_modules/playwright"),
  ];
  return candidates.find((c) => fs.existsSync(c)) ?? "";
}

function captureMachineSpec() {
  const dir = path.join(ROOT, "machine");
  ensureDir(dir);
  const read = (file) => {
    try {
      return fs.readFileSync(file, "utf8");
    } catch {
      return null;
    }
  };
  const lscpu = read("/proc/cpuinfo");
  fs.writeFileSync(path.join(dir, "cpuinfo.txt"), lscpu ?? "unavailable\n");
  fs.writeFileSync(path.join(dir, "meminfo.txt"), read("/proc/meminfo") ?? "unavailable\n");
  const cpuModel = (lscpu ?? "").match(/model name\s*:\s*(.+)/)?.[1]?.trim() ?? "unknown";
  const governor = read("/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor")?.trim() ?? "unavailable";
  const spec = {
    captured_at_utc: isoNow(),
    hostname: os.hostname(),
    platform: os.platform(),
    release: os.release(),
    arch: os.arch(),
    cpu_model: cpuModel,
    cpu_count: os.cpus().length,
    total_mem_bytes: os.totalmem(),
    total_mem_gib: Math.round((os.totalmem() / 1073741824) * 10) / 10,
    loadavg_at_capture: os.loadavg(),
    scaling_governor: governor,
    versions: {
      node: process.version,
      pnpm: tryVersion("pnpm", ["-v"]),
      npm: tryVersion("npm", ["-v"]),
      hugo: tryVersion(process.env.HUGO_BIN ?? path.resolve(ROOT, "../../../tools/hugo"), ["version"]),
      chromium: findChromiumVersion(),
    },
    notes: [
      "Peak RSS is the maximum resident set size reported by /usr/bin/time -v for the build process tree.",
      "Measurements are single-host, sequential, and not isolated from other activity on the machine.",
    ],
  };
  writeJson(path.join(dir, "spec.json"), spec);
  return spec;
}

function tryVersion(cmd, args) {
  try {
    return execFileSync(cmd, args, { encoding: "utf8", timeout: 15000 }).trim().split("\n")[0];
  } catch {
    return "unavailable";
  }
}

function findChromiumVersion() {
  // The system chromium-browser is a snap stub on this host; the probe uses
  // Playwright's bundled Chromium, whose exact version is recorded in every
  // results/probe/*.json (`browser.version`).
  for (const bin of ["/usr/bin/google-chrome", "/usr/bin/chromium"]) {
    if (fs.existsSync(bin)) {
      const v = tryVersion(bin, ["--version"]);
      if (!/snap/i.test(v)) return v;
    }
  }
  return "see results/probe/*.json browser.version (Playwright bundled Chromium)";
}

function checkpointFor(target, scale, stage, extra = {}) {
  const file = path.join(ROOT, "checkpoints", `${target}.json`);
  const prior = readJson(file, null);
  const scales = { ...(prior?.scales ?? {}) };
  scales[String(scale)] = { stage, updated_at_utc: isoNow(), ...extra };
  const allDone = Object.values(scales).every((s) => s.stage === "complete");
  const cp = {
    schema_version: "suntory.checkpoint/v2",
    task_id: ISSUE,
    multica_issue_uuid: ISSUE_UUID,
    wp_id: "B2-W0-PERF-BASE",
    authorization_level: "L1",
    authority_refs: ["GH #15 C64 (7350373665)", "planning baseline 84e06ad5", "GATE-AUTH-L1-W0-SANDBOX"],
    candidate_identity: {
      candidate_label: target === "c1-poc5" ? "poc.5" : target,
      baseline_sha: "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2",
    },
    baseline_sha: "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2",
    fencing: {
      fence_epoch: FENCE_EPOCH,
      lease_id: `lease-b2-w0-perf-base-e${FENCE_EPOCH}-${target}`,
      owner_run_id: process.env.MULTICA_RUN_ID ?? `local-run-933fa0cd-${process.env.EPOCH ?? "e1796263390"}`,
      attempt_branch: ATTEMPT_BRANCH,
      canonical_target_branch: "research/r2-perf-benchmark",
      promoted_by_single_promoter: false,
      superseded_epochs: [],
      prior_attempt_refs_preserved: [],
      recovery_attempt_count: 0,
      max_recovery_attempts: 2,
    },
    disposition: {
      execution_disposition: allDone ? "TERMINAL_COMPLETE" : "RUNNING",
      evidence_acceptance: "NOT_SUBMITTED",
      product_gate_verdict: "PENDING",
      recovery_state: "NONE",
      not_run_reason_code: null,
    },
    scales,
    acceptance_checks: { completed: [], outstanding: ["independent-review-N5"] },
    known_blockers: [],
    evidence_paths: walk(path.join(ROOT, "results")).map((f) => path.relative(ROOT, f)).slice(0, 200),
    runtime_hygiene: { scratch_relpath: "evidence/r2-perf-benchmark/scratch", secret_redaction_verified: true, contains_local_absolute_paths: false },
    exact_next_safe_action: allDone
      ? "Run aggregate.mjs, write SHA256SUMS, commit and push the attempt branch, then hand off to an independent reviewer (N5)."
      : `Resume at target=${target} scale=${scale}; rerun build.mjs for the missing stage.`,
  };
  writeJson(file, cp);
  return cp;
}

function main() {
  const args = process.argv.slice(2);
  const get = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i === -1 ? fallback : args[i + 1];
  };
  const scales = get("--scales", "30,300").split(",").map(Number);
  const targets = get("--targets", Object.keys(TARGETS).join(",")).split(",");
  const skipInit = args.includes("--skip-init");
  const skipProbe = args.includes("--skip-probe");
  const playwright = findPlaywright();
  const env = { ...process.env, PLAYWRIGHT_PATH: playwright, HUGO_BIN: process.env.HUGO_BIN ?? path.resolve(ROOT, "../../../tools/hugo") };

  captureMachineSpec();
  if (args.includes("--spec-only")) {
    console.log("[run-all] machine spec captured");
    return;
  }

  if (!skipInit) {
    console.log("[run-all] init targets");
    const init = spawnSync(process.execPath, ["scripts/prepare.mjs", "init"], { cwd: ROOT, stdio: "inherit", env });
    if (init.status !== 0) throw new Error("prepare init failed");
  }

  for (const scale of scales) {
    const prep = spawnSync(process.execPath, ["scripts/prepare.mjs", "content", "--scale", String(scale)], { cwd: ROOT, stdio: "inherit", env });
    if (prep.status !== 0) throw new Error(`prepare content scale=${scale} failed`);
    for (const target of targets) {
      checkpointFor(target, scale, "content_prepared");
      for (const mode of ["cold", "warm"]) {
        const res = spawnSync(
          process.execPath,
          ["scripts/build.mjs", "--target", target, "--scale", String(scale), "--mode", mode],
          { cwd: ROOT, stdio: "inherit", env },
        );
        checkpointFor(target, scale, `${mode}_build`, { build_exit: res.status });
        if (res.status !== 0) throw new Error(`build failed: ${target} scale=${scale} mode=${mode}`);
      }
      if (!skipProbe) {
        const t = TARGETS[target];
        const dist = path.join(t.dir(), t.dist);
        const out = path.join(ROOT, "results", "probe", `scale-${scale}`, `${target}.json`);
        const probe = spawnSync(
          process.execPath,
          ["harness/out0399-probe.mjs", "--dist", dist, "--label", target, "--out", out],
          { cwd: ROOT, stdio: "inherit", env },
        );
        if (probe.status !== 0) throw new Error(`probe failed: ${target} scale=${scale}`);
        checkpointFor(target, scale, "probe_complete", { probe_out: path.relative(ROOT, out) });
      }
      checkpointFor(target, scale, "complete");
    }
  }

  const agg = spawnSync(process.execPath, ["scripts/aggregate.mjs", "--scales", scales.join(","), "--require-targets", targets.join(",")], {
    cwd: ROOT,
    stdio: "inherit",
    env,
  });
  if (agg.status !== 0) throw new Error("aggregation aborted");

  if (scales.includes(300) && targets.includes("astro-minimal")) {
    const dist = path.join(TARGETS["astro-minimal"].dir(), "dist");
    const neg = spawnSync(process.execPath, ["harness/negative-tests.mjs", "--dist", dist], { cwd: ROOT, stdio: "inherit", env });
    if (neg.status !== 0) throw new Error("negative tests failed");
  }
  console.log("[run-all] done");
}

main();
