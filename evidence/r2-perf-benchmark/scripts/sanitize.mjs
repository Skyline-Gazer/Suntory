#!/usr/bin/env node
// Replace host-local absolute paths in captured logs/records with stable placeholders,
// so committed evidence does not leak the machine layout.
import fs from "node:fs";
import path from "node:path";
import { ROOT, walk } from "./lib.mjs";

const repo = path.resolve(ROOT, "../..");
const workdir = path.resolve(repo, "..");
const replacements = [
  [ROOT, "<EVIDENCE>"],
  [repo, "<REPO>"],
  [workdir, "<WORKDIR>"],
];

const scope = ["logs", "results", "machine", "checkpoints", "corpus"].map((d) => path.join(ROOT, d));
const files = scope.flatMap((d) => walk(d)).filter((f) => /\.(log|json|tsv|txt|time)$/.test(f));
let changed = 0;
for (const file of files) {
  let text = fs.readFileSync(file, "utf8");
  const before = text;
  for (const [from, to] of replacements) text = text.split(from).join(to);
  if (text !== before) {
    fs.writeFileSync(file, text);
    changed += 1;
  }
}
console.log(`sanitized ${changed}/${files.length} files`);
