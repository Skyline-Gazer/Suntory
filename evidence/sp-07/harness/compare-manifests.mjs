#!/usr/bin/env node
// Compare two dist manifests (path<TAB>sha256) and emit the L1/L2/L3 comparison.
//
// Usage: node compare-manifests.mjs --a TSV --b TSV --out JSON [--label-a A --label-b B]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const A = path.resolve(opt("--a"));
const B = path.resolve(opt("--b"));
const OUT = path.resolve(opt("--out"));
const LA = opt("--label-a", "a");
const LB = opt("--label-b", "b");

function load(p) {
  const lines = fs.readFileSync(p, "utf8").split("\n").filter(Boolean).slice(1);
  const map = new Map();
  for (const line of lines) {
    const [rel, digest] = line.split("\t");
    map.set(rel, digest);
  }
  return map;
}
const a = load(A);
const b = load(B);
const aKeys = [...a.keys()].sort();
const bKeys = [...b.keys()].sort();
const onlyA = aKeys.filter((k) => !b.has(k));
const onlyB = bKeys.filter((k) => !a.has(k));
const changed = aKeys.filter((k) => b.has(k) && a.get(k) !== b.get(k));
const l3 = (m) => crypto.createHash("sha256").update([...m.keys()].sort().map((k) => `${k}\t${m.get(k)}`).join("\n") + "\n").digest("hex");
const result = {
  label_a: LA,
  label_b: LB,
  files_a: a.size,
  files_b: b.size,
  l1_equal: onlyA.length === 0 && onlyB.length === 0,
  l2_equal: onlyA.length === 0 && onlyB.length === 0 && changed.length === 0,
  l3_a: l3(a),
  l3_b: l3(b),
  only_a: onlyA.slice(0, 50),
  only_b: onlyB.slice(0, 50),
  changed: changed.slice(0, 50),
};
result.l3_equal = result.l3_a === result.l3_b;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ l1: result.l1_equal, l2: result.l2_equal, l3: result.l3_equal, files: a.size }));
