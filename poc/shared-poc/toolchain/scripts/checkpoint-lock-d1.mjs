#!/usr/bin/env node
import fs from "node:fs";
import { acquireCheckpointLock, releaseCheckpointLock } from "../lib/checkpoint.mjs";

const statePath = process.env.CP_STATE;
const readyFile = process.env.CP_READY_FILE;
const goFile = process.env.CP_GO_FILE;
const heldFile = process.env.CP_HELD_FILE;
const holdMs = Number(process.env.CP_HOLD_MS ?? 2000);

if (!statePath) {
  console.log(JSON.stringify({ ok: false, reason: "missing_state" }));
  process.exit(2);
}

if (readyFile) {
  fs.appendFileSync(readyFile, `${process.pid}\n`);
  const deadline = Date.now() + 10_000;
  while (goFile && !fs.existsSync(goFile)) {
    if (Date.now() > deadline) break;
  }
}

const got = acquireCheckpointLock(statePath, { maxAttempts: 240, retryDelayMs: 25 });
console.log(JSON.stringify(got));
if (!got.ok) process.exit(5);
if (heldFile) fs.appendFileSync(heldFile, `${process.pid}\n`);
const end = Date.now() + holdMs;
while (Date.now() < end) {
  /* exclusive hold */
}
releaseCheckpointLock(statePath, { token: got.token });
process.exit(0);