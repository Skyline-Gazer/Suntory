#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "../../../..");
const OUT = path.join(REPO, "docs/analysis/r2-harness-inventory.tsv");

const branches = execFileSync("git", ["branch", "-a"], { cwd: REPO, encoding: "utf8" })
  .split("\n")
  .map((b) => b.trim().replace(/^\+\s*/, "").replace(/^remotes\/origin\//, ""))
  .filter((b) => /^sp-\d+-(poc|evid)$/.test(b));

const classify = (file) => {
  const base = path.basename(file);
  if (base === "lib.sh" || base === "run.sh") return "EXTRACT_COMMON";
  if (["check-outcomes.mjs", "tree-digest.mjs", "report.mjs", "aggregate.mjs"].includes(base)) return "EXTRACT_COMMON";
  if (base.includes("map-") || base.includes("detect")) return "KEEP_TASK_SPECIFIC";
  return "KEEP_TASK_SPECIFIC";
};

const rows = ["branch\tpath\tlines\tdisposition\trationale\n"];
let totalLines = 0;
for (const branch of [...new Set(branches)].sort()) {
  const ref = `origin/${branch}`;
  try {
    execFileSync("git", ["rev-parse", ref], { cwd: REPO, stdio: "ignore" });
  } catch {
    continue;
  }
  const files = execFileSync("git", ["-C", REPO, "ls-tree", "-r", "--name-only", ref], { encoding: "utf8" })
    .split("\n")
    .filter((f) => f.includes("/harness/") || f.endsWith("/harness/run.sh"));
  for (const f of files) {
    const content = execFileSync("git", ["-C", REPO, "show", `${ref}:${f}`], { encoding: "utf8" });
    const lines = content.split("\n").length;
    totalLines += lines;
    const disp = classify(f);
    const rationale =
      disp === "EXTRACT_COMMON"
        ? "Shared assertion/digest/outcome primitive"
        : "Task-specific fixture mapping";
    rows.push(`${branch}\t${f}\t${lines}\t${disp}\t${rationale}\n`);
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, rows.join(""));
console.log(`Wrote ${OUT} (${rows.length - 1} rows, ${totalLines} lines scanned)`);