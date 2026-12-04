#!/usr/bin/env node
// Deterministic 3-contender lock schedule with barriers:
//   go.1 — phase A: all three acquire (winner holds flock)
//   go.2 — phase A winner releases (lock path persists, owner metadata cleared)
//   go.3 — phase B: all three single-attempt acquire (winner holds until go.4)
//   go.4 — phase B winner releases
// Results append to CP_RESULT_FILE; ready barrier via CP_READY_FILE.
import fs from "node:fs";
import { acquireCheckpointLock, releaseCheckpointLock } from "../lib/checkpoint.mjs";

const statePath = process.env.CP_STATE;
const readyFile = process.env.CP_READY_FILE;
const resultFile = process.env.CP_RESULT_FILE;
const goRoot = process.env.CP_GO_ROOT;

const append = (file, line) => fs.appendFileSync(file, `${line}\n`);
const waitBarrier = (file) => {
  const barrier = `${goRoot}/${file}`;
  const deadline = Date.now() + 30_000;
  while (!fs.existsSync(barrier)) {
    if (Date.now() > deadline) process.exit(7);
  }
};

if (!statePath || !goRoot) {
  if (resultFile) append(resultFile, "ERR missing_env");
  process.exit(2);
}

append(readyFile, `${process.pid}`);

waitBarrier("go.1");
const a = acquireCheckpointLock(statePath, { maxAttempts: 120, retryDelayMs: 25 });
append(resultFile, `A ${a.ok ? "ok" : "fail"} ${a.ok ? "" : (a.reason ?? "")}`);
if (a.ok) {
  waitBarrier("go.2");
  const rel = releaseCheckpointLock(statePath, { token: a.token });
  append(resultFile, `A release ${rel.released}`);
}

waitBarrier("go.3");
// Single attempt per contender: at the barrier only one can hold flock EX|NB; the winner
// holds until go.4 so a fast release can never let a second contender observe the lock free.
const b = acquireCheckpointLock(statePath, { maxAttempts: 1 });
append(resultFile, `B ${b.ok ? "ok" : "fail"} ${b.ok ? "" : (b.reason ?? "")}`);
if (b.ok) {
  waitBarrier("go.4");
  releaseCheckpointLock(statePath, { token: b.token });
}
process.exit(0);
