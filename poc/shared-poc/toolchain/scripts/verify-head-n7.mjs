#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyN7Promotion } from "../lib/promoter.mjs";
import { validateLockfixCheckpoint, validateToolchainCheckpoint } from "../lib/checkpoint.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(ROOT, "../../..");

const OWNER_RUN_ID = process.env.SUNTORY_RUN_ID ?? "01a239e3-93a0-7928-979c-e3defeda6de4";
const LEASE_ID = process.env.SUNTORY_LEASE_ID ?? "lease-e3-e3defeda6de4";
const FENCE_EPOCH = Number(process.env.SUNTORY_FENCE_EPOCH ?? 3);

const commitMessage = execFileSync("git", ["-C", REPO, "log", "-1", "--format=%B"], { encoding: "utf8" });
const actualAttemptBranch = execFileSync("git", ["-C", REPO, "rev-parse", "--abbrev-ref", "HEAD"], {
  encoding: "utf8",
}).trim();
const actualCanonicalBranch = process.env.SUNTORY_CANONICAL_BRANCH ?? "chore/r2-poc-toolchain";
const cpRel = process.env.SUNTORY_CHECKPOINT_PATH ?? "checkpoints/cp-selftest.json";
const cpPath = path.join(ROOT, cpRel);
const checkpoint = JSON.parse(fs.readFileSync(cpPath, "utf8"));
const checkpointText = JSON.stringify(checkpoint);

const validate =
  checkpoint.wp_id === "B2-W0-LOCKFIX" ? validateLockfixCheckpoint : validateToolchainCheckpoint;
const cpOk = validate(checkpoint);
if (!cpOk.ok) {
  console.error("CHECKPOINT_INVALID", cpOk.errors);
  process.exit(1);
}

const activeEpoch = Number(process.env.SUNTORY_FENCE_EPOCH ?? checkpoint.fencing?.fence_epoch);
const activeLease = process.env.SUNTORY_LEASE_ID ?? checkpoint.fencing?.lease_id;
const activeWpId = checkpoint.wp_id;
const activeRunId = process.env.SUNTORY_RUN_ID ?? checkpoint.fencing?.owner_run_id;

const promo = verifyN7Promotion({
  checkpointText,
  commitMessage,
  checkpoint,
  activeEpoch,
  activeLease,
  activeWpId,
  activeRunId,
  actualAttemptBranch,
  actualCanonicalBranch,
});

console.log(JSON.stringify({ decision: promo.decision, checks: promo.checks }, null, 2));
process.exit(promo.decision === "PROMOTED" ? 0 : 1);