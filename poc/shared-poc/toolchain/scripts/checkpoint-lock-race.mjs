#!/usr/bin/env node
import fs from "node:fs";
import { mintCoordinatorState } from "../lib/checkpoint.mjs";

const statePath = process.env.CP_STATE;
const leaseId = process.env.CP_LEASE ?? "lease-lockfix-race";
const epoch = Number(process.env.CP_EPOCH ?? 1);
const readyFile = process.env.CP_READY_FILE;
const goFile = process.env.CP_GO_FILE;

if (!statePath) {
  console.log(JSON.stringify({ decision: "REJECTED", reason: "missing_state" }));
  process.exit(2);
}

if (readyFile) {
  fs.appendFileSync(readyFile, `${process.pid}\n`);
  const deadline = Date.now() + 10_000;
  while (goFile && !fs.existsSync(goFile)) {
    if (Date.now() > deadline) break;
  }
}

const r = mintCoordinatorState({
  statePath,
  fenceEpoch: epoch,
  leaseId,
  wpId: "B2-W0-LOCKFIX",
});
console.log(JSON.stringify(r));
process.exit(r.decision === "ACCEPTED" ? 0 : 3);