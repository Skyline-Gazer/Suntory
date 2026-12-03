#!/usr/bin/env node
import fs from "node:fs";
import {
  acquireCheckpointLock,
  releaseCheckpointLock,
  setCheckpointLockTestHooks,
} from "../lib/checkpoint.mjs";

const statePath = process.env.CP_STATE;
const delayMs = Number(process.env.CP_SLOW_MS ?? 800);
const readyFile = process.env.CP_READY_FILE;

if (!statePath) {
  console.log(JSON.stringify({ ok: false, reason: "missing_state" }));
  process.exit(2);
}

setCheckpointLockTestHooks({
  afterFlockAcquired: () => {
    if (readyFile) fs.writeFileSync(readyFile, `${process.pid}\n`);
    const end = Date.now() + delayMs;
    while (Date.now() < end) {
      /* hold flock across slow init */
    }
  },
});

const got = acquireCheckpointLock(statePath);
console.log(JSON.stringify(got));
if (got.ok) releaseCheckpointLock(statePath, { token: got.token });
process.exit(got.ok ? 0 : 6);