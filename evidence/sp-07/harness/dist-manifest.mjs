#!/usr/bin/env node
// SP-07-BASE distribution manifest.
//
// L1 (semantic): file count, HTML route set, per-surface artifact presence.
// L2 (byte):     one sha256 per emitted file, sorted by path.
// L3 (manifest): sha256 over the sorted "path<TAB>sha256" lines.
//
// Usage: node dist-manifest.mjs --dist DIR --out TSV [--summary JSON]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const DIST = path.resolve(opt("--dist"));
const OUT = path.resolve(opt("--out"));
const SUMMARY = opt("--summary", "");

function walk(dir, base, out) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) walk(abs, base, out);
    else if (e.isFile()) out.push(path.relative(base, abs).replaceAll("\\", "/"));
  }
}
const files = [];
walk(DIST, DIST, files);
files.sort();

const sha = (rel) => crypto.createHash("sha256").update(fs.readFileSync(path.join(DIST, rel))).digest("hex");
const rows = files.map((rel) => [rel, sha(rel)]);
const manifest = rows.map(([rel, digest]) => `${rel}\t${digest}`).join("\n") + (rows.length ? "\n" : "");
const digest = crypto.createHash("sha256").update(manifest).digest("hex");

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, "path\tsha256\n" + manifest);

const html = files.filter((f) => f.endsWith(".html"));
const routes = html.map((f) => {
  const p = f.replace(/index\.html$/, "").replace(/\.html$/, "");
  return "/" + p.replace(/^\/+/, "");
}).sort();
const byExt = {};
for (const f of files) {
  const ext = path.extname(f) || "(none)";
  byExt[ext] = (byExt[ext] ?? 0) + 1;
}
const summary = {
  dist: DIST,
  exists: fs.existsSync(DIST),
  files: files.length,
  html_files: html.length,
  routes,
  by_extension: byExt,
  l3_manifest_sha256: digest,
};
if (SUMMARY) {
  fs.mkdirSync(path.dirname(SUMMARY), { recursive: true });
  fs.writeFileSync(SUMMARY, JSON.stringify(summary, null, 2) + "\n");
}
console.log(JSON.stringify({ files: files.length, html: html.length, l3: digest }));
