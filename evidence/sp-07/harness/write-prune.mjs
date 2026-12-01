#!/usr/bin/env node
// Build the deploy-cache prune probes for FX-TRANS-V1/V2 from in-place rebuilds.
//
// Usage: node write-prune.mjs --out DIR --pair v1-v2|v2-v3 --build-exit N \
//          --before FILE --after FILE --stale-file FILE
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const OUT = path.resolve(opt("--out"));
const PAIR = opt("--pair");
const EXIT = Number(opt("--build-exit", "1"));
const BEFORE = opt("--before");
const AFTER = opt("--after");
const STALE = opt("--stale-file");

const read = (p) => fs.readFileSync(path.resolve(p), "utf8").split("\n").filter(Boolean);
const afterFiles = read(AFTER);
const stale = read(STALE);
const survivors = stale.filter((rel) => afterFiles.includes(rel));
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, `prune-${PAIR}.json`), JSON.stringify({
  build_ok: EXIT === 0,
  build_exit: EXIT,
  stale,
  survivors,
  after_files: afterFiles,
  evidence: `transitions/inplace-${PAIR.split("-")[0]}-files.txt,transitions/inplace-${PAIR.split("-")[1]}-files.txt`,
}, null, 2) + "\n");
console.log(JSON.stringify({ pair: PAIR, stale: stale.length, survivors: survivors.length }));
