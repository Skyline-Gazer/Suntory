#!/usr/bin/env node
// Recompute the Q-FIXTURE canonical tree digest with the exact algorithm frozen in
// validate_fixtures.py (tree_inventory + tree_digest), read-only.
//
// Usage: node tree-digest.mjs --root <q-fixture evidence dir>
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const args = process.argv.slice(2);
const i = args.indexOf("--root");
if (i < 0) throw new Error("--root required");
const ROOT = path.resolve(args[i + 1]);
const BASE = path.join(ROOT, "fixtures");

const sha256File = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");

function walk(dir, out) {
  for (const name of fs.readdirSync(dir).sort()) {
    const abs = path.join(dir, name);
    const st = fs.lstatSync(abs);
    if (st.isSymbolicLink()) {
      const type = fs.statSync(abs).isDirectory() ? "dir" : "file";
      out.push([path.relative(BASE, abs).split(path.sep).join("/"), `link:${type}:${fs.readlinkSync(abs)}`, 0]);
    } else if (st.isDirectory()) {
      walk(abs, out);
    } else if (st.isFile()) {
      out.push([path.relative(BASE, abs).split(path.sep).join("/"), sha256File(abs), st.size]);
    }
  }
}

const entries = [];
walk(BASE, entries);
// Python pathlib sorts Path objects by their parts tuple; reproduce that ordering.
const parts = (rel) => rel.split("/");
entries.sort((a, b) => {
  const pa = parts(a[0]); const pb = parts(b[0]);
  for (let n = 0; n < Math.min(pa.length, pb.length); n += 1) {
    if (pa[n] < pb[n]) return -1;
    if (pa[n] > pb[n]) return 1;
  }
  return pa.length - pb.length;
});
const digest = crypto.createHash("sha256");
for (const [rel, value, size] of entries) digest.update(`${rel}\t${value}\t${size}\n`);
console.log(`digest ${digest.digest("hex")}`);
console.log(`files ${entries.filter((e) => !e[1].startsWith("link:")).length}`);
console.log(`symlinks ${entries.filter((e) => e[1].startsWith("link:")).length}`);
