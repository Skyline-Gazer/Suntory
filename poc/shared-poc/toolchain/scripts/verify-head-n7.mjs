#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyN7Promotion } from "../lib/promoter.mjs";
import { validateToolchainCheckpoint } from "../lib/checkpoint.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(ROOT, "../../..");

const OWNER_RUN_ID = process.env.SUNTORY_RUN_ID ?? "01a239e3-93a0-7928-979c-e3defeda6de4";
const LEASE_ID = process.env.SUNTORY_LEASE_ID ?? "lease-e3-e3defeda6de4";
const FENCE_EPOCH = Number(process.env.SUNTORY_FENCE_EPOCH ?? 3);

const commitMessage = execFileSync("git", ["-C", REPO, "log", "-1", "--format=%B"], { encoding: "utf8" });
const cpPath = path.join(ROOT, "checkpoints/cp-selftest.json");
const checkpoint = JSON.parse(fs.readFileSync(cpPath, "utf8"));
const checkpointText = JSON.stringify(checkpoint);

const cpOk = validateToolchainCheckpoint(checkpoint);
if (!cpOk.ok) {
  console.error("CHECKPOINT_INVALID", cpOk.errors);
  process.exit(1);
}

const promo = verifyN7Promotion({
  checkpointText,
  commitMessage,
  checkpoint,
  activeEpoch: FENCE_EPOCH,
  activeLease: LEASE_ID,
  activeWpId: "B2-W0-TOOLCHAIN",
  activeRunId: OWNER_RUN_ID,
});

console.log(JSON.stringify({ decision: promo.decision, checks: promo.checks }, null, 2));
process.exit(promo.decision === "PROMOTED" ? 0 : 1);