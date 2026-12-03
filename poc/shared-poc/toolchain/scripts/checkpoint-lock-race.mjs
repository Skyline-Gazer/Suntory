#!/usr/bin/env node
import { mintCoordinatorState } from "../lib/checkpoint.mjs";

const statePath = process.env.CP_STATE;
const leaseId = process.env.CP_LEASE ?? "lease-lockfix-race";
const epoch = Number(process.env.CP_EPOCH ?? 1);
if (!statePath) {
  console.log(JSON.stringify({ decision: "REJECTED", reason: "missing_state" }));
  process.exit(2);
}

const r = mintCoordinatorState({
  statePath,
  fenceEpoch: epoch,
  leaseId,
  wpId: "B2-W0-LOCKFIX",
});
console.log(JSON.stringify(r));
process.exit(r.decision === "ACCEPTED" ? 0 : 3);