#!/usr/bin/env node
// SP-11 dist inventory: output size, per-surface byte cost, locale route shape,
// fallback-stub and duplicate-body detection (RH-01 "no redundant locale routes,
// fallback stubs or runtime JS; compared by output paths/bytes/hashes and JS cost").
//
// Usage: node dist-stats.mjs --dist DIR --out JSON [--label NAME]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const DIST = path.resolve(opt("--dist"));
const OUT = path.resolve(opt("--out"));
const LABEL = opt("--label", path.basename(path.dirname(DIST)));

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) walk(abs, out);
    else if (e.isFile()) out.push(path.relative(DIST, abs).replaceAll("\\", "/"));
  }
  return out.sort();
}

const files = walk(DIST);
const extOf = (f) => path.extname(f).toLowerCase();
const bytes = {};
let total = 0;
for (const f of files) {
  const s = fs.statSync(path.join(DIST, f)).size;
  total += s;
  const e = extOf(f) || "(none)";
  bytes[e] = (bytes[e] ?? 0) + s;
}

const htmlFiles = files.filter((f) => f.endsWith(".html"));
const jsFiles = files.filter((f) => f.endsWith(".js") || f.endsWith(".mjs"));
const cssFiles = files.filter((f) => f.endsWith(".css"));

// Locale route shape: a page path is locale-prefixed when its first segment is a
// short lowercase locale-like token and not a known default surface.
const KNOWN_TOP = new Set(["posts", "archive", "tags", "categories", "pages", "index.html"]);
const localePrefixes = new Set();
const pageRoutes = [];
const stubPages = [];
const bodyHashes = new Map(); // content hash -> [files] (for duplicate-body detection)
for (const f of htmlFiles) {
  const segs = f.split("/");
  if (segs.length > 1 && /^[a-z]{2}(-[a-z]{2,4})?$/.test(segs[0]) && !KNOWN_TOP.has(segs[0])) localePrefixes.add(segs[0]);
  const text = fs.readFileSync(path.join(DIST, f), "utf8");
  pageRoutes.push(f);
  if (/<meta[^>]+http-equiv=["']refresh["']/i.test(text)) stubPages.push(f);
  // body-only hash: strip tags to compare rendered content across locale copies
  const body = (text.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? text).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const h = crypto.createHash("sha256").update(body).digest("hex").slice(0, 16);
  if (!bodyHashes.has(h)) bodyHashes.set(h, []);
  bodyHashes.get(h).push(f);
}
const duplicateBodies = [...bodyHashes.values()].filter((arr) => arr.length > 1);

// post pages = html files under posts/ or <locale>/posts/
const postPages = htmlFiles.filter((f) => /(^|\/)posts\//.test(f));

const stats = {
  label: LABEL,
  dist: DIST,
  files: files.length,
  total_bytes: total,
  bytes_by_ext: bytes,
  html_pages: htmlFiles.length,
  post_pages: postPages.length,
  js_files: jsFiles.length,
  js_bytes: jsFiles.reduce((n, f) => n + fs.statSync(path.join(DIST, f)).size, 0),
  css_files: cssFiles.length,
  css_bytes: cssFiles.reduce((n, f) => n + fs.statSync(path.join(DIST, f)).size, 0),
  pagefind_present: files.some((f) => /(^|\/)_?pagefind(\/|\.|$)/i.test(f)),
  locale_prefixes: [...localePrefixes].sort(),
  fallback_stubs: stubPages,
  duplicate_bodies: duplicateBodies,
  routes: pageRoutes,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(stats, null, 2) + "\n");
console.log(JSON.stringify({
  label: LABEL, files: stats.files, total_bytes: stats.total_bytes,
  html_pages: stats.html_pages, js_bytes: stats.js_bytes, css_bytes: stats.css_bytes,
  locale_prefixes: stats.locale_prefixes, fallback_stubs: stats.fallback_stubs.length,
  duplicate_bodies: stats.duplicate_bodies.length, pagefind_present: stats.pagefind_present,
}, null, 2));
