#!/usr/bin/env node
// Derived-probe helper: remove the `tags:` block from every mapped post so the
// single blocking variable (C1 rejects unregistered terms) is removed. This is
// ONLY used on disposable copies for failure attribution; it never touches the
// frozen fixture and its result is never a binding PASS.
//
// Usage: node strip-tags.mjs --content DIR [--report TSV]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const CONTENT = path.resolve(opt("--content"));
const REPORT = opt("--report", "");

const rows = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) { walk(abs); continue; }
    if (!/\.(md|mdx|markdown)$/i.test(e.name)) continue;
    const text = fs.readFileSync(abs, "utf8");
    const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    if (!match) continue;
    const lines = match[1].split(/\r?\n/);
    const out = [];
    let inTags = false;
    let removed = 0;
    for (const line of lines) {
      if (/^tags:\s*$/.test(line)) { inTags = true; removed += 1; continue; }
      if (inTags && /^\s*-\s+/.test(line)) { removed += 1; continue; }
      inTags = false;
      out.push(line);
    }
    if (!removed) continue;
    fs.writeFileSync(abs, `---\n${out.join("\n")}\n---${text.slice(match[0].length)}`);
    rows.push([path.relative(CONTENT, abs), removed]);
  }
}
walk(CONTENT);
if (REPORT) {
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, "path\tlines_removed\n" + rows.map((r) => r.join("\t")).join("\n") + (rows.length ? "\n" : ""));
}
console.log(JSON.stringify({ files_changed: rows.length }));
