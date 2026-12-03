#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "../../../..");
const OUT = path.join(REPO, "docs/analysis/r2-harness-inventory.tsv");

const BRANCH_RE = /^(sp-\d+-(poc|evid)|c3-router-compare)$/;

function listBranches() {
  return execFileSync("git", ["branch", "-a"], { cwd: REPO, encoding: "utf8" })
    .split("\n")
    .map((b) => b.trim().replace(/^\+\s*/, "").replace(/^remotes\/origin\//, ""))
    .filter((b) => BRANCH_RE.test(b));
}

function classify(file, content) {
  const base = path.basename(file);
  if (base === "lib.sh" && content.includes("ok()")) return { disposition: "REUSE_AS_IS", rationale: "Frozen lib.sh assertion primitives" };
  if (["check-outcomes.mjs", "tree-digest.mjs", "report.mjs", "aggregate.mjs"].includes(base)) {
    return { disposition: "EXTRACT_COMMON", rationale: "Shared outcome/digest primitive" };
  }
  if (base === "run.sh" && content.includes("pgrep -f")) {
    return { disposition: "RETIRE_WITH_PROVENANCE", rationale: "MC-07 unanchored pgrep; superseded by toolchain bounded-server" };
  }
  if (file.includes("c3-router-comparison") && base === "reproduce.sh") {
    return { disposition: "KEEP_TASK_SPECIFIC", rationale: "C3 router comparison one-off harness" };
  }
  return { disposition: "KEEP_TASK_SPECIFIC", rationale: "Task-specific fixture mapping" };
}

const rows = ["branch\tpath\tlines\tdisposition\trationale\n"];
let totalLines = 0;
let totalFiles = 0;
for (const branch of [...new Set(listBranches())].sort()) {
  const ref = `origin/${branch}`;
  try {
    execFileSync("git", ["rev-parse", ref], { cwd: REPO, stdio: "ignore" });
  } catch {
    continue;
  }
  const files = execFileSync("git", ["-C", REPO, "ls-tree", "-r", "--name-only", ref], { encoding: "utf8" })
    .split("\n")
    .filter((f) => f.includes("/harness/") || f.endsWith("/harness/run.sh") || f.includes("harness/"));
  for (const f of files) {
    const content = execFileSync("git", ["-C", REPO, "show", `${ref}:${f}`], { encoding: "utf8" });
    const lines = content.split("\n").length - (content.endsWith("\n") ? 1 : 0);
    totalLines += lines;
    totalFiles += 1;
    const { disposition, rationale } = classify(f, content);
    rows.push(`${branch}\t${f}\t${lines}\t${disposition}\t${rationale}\n`);
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, rows.join(""));
console.log(`Wrote ${OUT} (${totalFiles} rows, ${totalLines} lines)`);