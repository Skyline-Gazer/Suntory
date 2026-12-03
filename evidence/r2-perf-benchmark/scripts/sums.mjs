#!/usr/bin/env node
// Write SHA256SUMS over every committed evidence file (scratch/ and node_modules/ excluded).
import fs from "node:fs";
import path from "node:path";
import { ROOT, walk, sha256File } from "./lib.mjs";

const skip = new Set(["SHA256SUMS"]);
const files = walk(ROOT)
  .filter((f) => !path.relative(ROOT, f).startsWith("scratch/"))
  .filter((f) => !path.relative(ROOT, f).includes("node_modules/"))
  .filter((f) => !skip.has(path.relative(ROOT, f)))
  .sort();
const lines = files.map((f) => `${sha256File(f)}  ${path.relative(ROOT, f)}`);
fs.writeFileSync(path.join(ROOT, "SHA256SUMS"), `${lines.join("\n")}\n`);
console.log(`wrote SHA256SUMS (${lines.length} files)`);
