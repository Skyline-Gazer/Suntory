#!/usr/bin/env node
// Translation-identity observation probe over the diagnostic multi-en-ja build.
// It reads only emitted HTML (hreflang alternates) and records, per page, which
// counterpart the candidate links. Binding acceptance is decided by
// check-outcomes.mjs; this probe is the human-readable identity record.
//
// Usage: node identity-probe.mjs --dist DIR --out TSV
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i === -1 ? null : args[i + 1]; };
const DIST = path.resolve(opt("--dist"));
const OUT = path.resolve(opt("--out"));

const PAGES = [
  ["en/hello-world", "hello-world (en)", "posts/hello-world/index.html"],
  ["ja/hello-world", "hello-world (ja)", "ja/posts/hello-world/index.html"],
  ["en/en-only", "en-only (partial pair)", "posts/en-only/index.html"],
  ["ja/ja-orphan", "ja-orphan (orphan translationKey)", "ja/posts/ja-orphan/index.html"],
  ["en/shared", "shared slug (en)", "posts/shared/index.html"],
  ["ja/shared", "shared slug (ja)", "ja/posts/shared/index.html"],
];

const rows = [["page", "path", "html_lang", "hreflang", "counterpart_present", "note"]];
for (const [id, label, rel] of PAGES) {
  let html = "";
  try { html = fs.readFileSync(path.join(DIST, rel), "utf8"); } catch { /* absent */ }
  const lang = /<html[^>]*\blang="([^"]*)"/i.exec(html)?.[1] ?? "(absent)";
  const alts = [...html.matchAll(/<link[^>]*rel="alternate"[^>]*hreflang="([^"]*)"[^>]*href="([^"]*)"/gi)]
    .filter((m) => !["rss", "atom"].includes(m[1]));
  if (alts.length === 0) {
    rows.push([label, rel, lang, "(none)", "no", "page absent or no alternates"]);
    continue;
  }
  for (const [, hreflang, href] of alts) {
    const counterpart = /\/ja\//.test(href) ? "ja" : /\/en\//.test(href) ? "en" : "default";
    rows.push([label, rel, lang, hreflang, counterpart, href]);
  }
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log(`${rows.length - 1} identity rows -> ${OUT}`);
