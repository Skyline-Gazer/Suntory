#!/usr/bin/env node
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateSha256Sums, verifySha256Sums } from "../lib/sha256sums.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(ROOT, "../../..");
const exclude = new Set(["scratch", "node_modules"]);
// package-lock.json is git-ignored (repo-wide): a pristine checkout cannot reproduce it,
// so reproducible input scope must never list it. Dependency install/test evidence stays separate.
const excludeBasename = new Set(["package-lock.json"]);
const include = (rel) => {
  const parts = rel.split("/");
  if (parts.some((p) => exclude.has(p))) return false;
  if (parts.some((p) => excludeBasename.has(p))) return false;
  if (rel === "evidence/SHA256SUMS") return false;
  return true;
};

let sums = generateSha256Sums(ROOT, { include });
const inv = path.join(REPO, "docs/analysis/r2-harness-inventory.tsv");
const hash = crypto.createHash("sha256").update(fs.readFileSync(inv)).digest("hex");
sums += `${hash}  ../../../docs/analysis/r2-harness-inventory.tsv\n`;
const out = path.join(ROOT, "evidence/SHA256SUMS");
fs.writeFileSync(out, sums);
const localLines = sums
  .split("\n")
  .filter((l) => l.trim() && !l.includes("docs/analysis"))
  .join("\n");
const v = verifySha256Sums(ROOT, localLines + "\n");
if (!v.ok) {
  console.error(v.errors);
  process.exit(1);
}
console.log(`Wrote ${out} (${sums.trim().split("\n").length} entries)`);