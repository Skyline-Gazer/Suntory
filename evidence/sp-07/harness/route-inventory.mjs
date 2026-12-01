#!/usr/bin/env node
// SP-04 route inventory for a built dist. Records every emitted HTML route with
// its title, canonical, robots directive, and membership in sitemap / rss / atom
// / llms / mirror, so transition continuity can be compared across snapshots.
//
// Usage: node route-inventory.mjs --dist DIR [--base /blog/] --out TSV
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const DIST = path.resolve(opt("--dist"));
const BASE = opt("--base", "/");
const OUT = path.resolve(opt("--out"));

function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, e.name);
      if (e.isDirectory()) walk(abs); else if (e.isFile()) out.push(path.relative(dir, abs).replaceAll("\\", "/"));
    }
  };
  walk(dir);
  return out.sort();
}
const files = listFiles(DIST);
const read = (rel) => fs.readFileSync(path.join(DIST, rel), "utf8");
const unescape = (s) => s.replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&apos;", "'");

function routeOf(rel) {
  let p = rel.replace(/index\.html$/, "").replace(/\.html$/, "");
  if (!p.startsWith("/")) p = "/" + p;
  if (p === "") p = "/";
  return p;
}
const basePrefix = BASE === "/" ? "" : BASE.replace(/\/$/, "");
function stripBase(p) {
  if (basePrefix && (p === basePrefix || p.startsWith(basePrefix + "/"))) return p.slice(basePrefix.length) || "/";
  return p;
}

const sitemapFiles = files.filter((f) => f.endsWith("sitemap.xml"));
const rssFiles = files.filter((f) => f.endsWith("rss.xml"));
const atomFiles = files.filter((f) => f.endsWith("atom.xml"));
const llmsFiles = files.filter((f) => f.endsWith("llms.txt"));
const sitemapUrls = new Set();
const sitemapNoindex = [];
for (const f of sitemapFiles) {
  const text = read(f);
  for (const m of text.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const u = new URL(unescape(m[1]));
    sitemapUrls.add(stripBase(u.pathname));
  }
  if (/noindex/i.test(text)) sitemapNoindex.push(f);
}
const rssGuids = [];
const rssLinks = new Set();
for (const f of rssFiles) {
  const text = read(f);
  for (const m of text.matchAll(/<guid[^>]*>([^<]+)<\/guid>/g)) rssGuids.push({ feed: f, guid: unescape(m[1]) });
  for (const m of text.matchAll(/<link>([^<]+)<\/link>/g)) {
    try { rssLinks.add(stripBase(new URL(unescape(m[1])).pathname)); } catch { /* ignore */ }
  }
}
const atomIds = [];
for (const f of atomFiles) {
  const text = read(f);
  for (const m of text.matchAll(/<id>([^<]+)<\/id>/g)) atomIds.push({ feed: f, id: unescape(m[1]) });
}
const llmsLinks = new Set();
for (const f of llmsFiles) {
  const text = read(f);
  for (const m of text.matchAll(/\]\(([^)]+)\)/g)) {
    try { llmsLinks.add(stripBase(new URL(unescape(m[1])).pathname)); } catch { /* ignore */ }
  }
}
const mirrorRoutes = new Set(
  files.filter((f) => /\.md$/.test(f) && f.startsWith("posts/") === false && f.includes("posts/")).map((f) => routeOf(f.replace(/\.md$/, "/"))),
);

const rows = [];
for (const f of files.filter((x) => x.endsWith(".html"))) {
  const html = read(f);
  const title = unescape(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "");
  const canonical = unescape(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/.exec(html)?.[1] ?? "");
  const robots = /<meta[^>]+name="robots"[^>]+content="([^"]*)"/.exec(html)?.[1] ?? "";
  const route = stripBase(routeOf(f));
  rows.push({
    route,
    file: f,
    title,
    canonical,
    robots,
    in_sitemap: sitemapUrls.has(route) ? "YES" : "NO",
    in_rss: rssLinks.has(route) ? "YES" : "NO",
    in_llms: llmsLinks.has(route) ? "YES" : "NO",
  });
}
rows.sort((a, b) => a.route.localeCompare(b.route));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const header = "route\tfile\ttitle\tcanonical\trobots\tin_sitemap\tin_rss\tin_llms\n";
fs.writeFileSync(OUT, header + rows.map((r) => [r.route, r.file, r.title, r.canonical, r.robots, r.in_sitemap, r.in_rss, r.in_llms].join("\t")).join("\n") + "\n");
fs.writeFileSync(OUT.replace(/\.tsv$/, "-feeds.json"), JSON.stringify({ sitemapFiles, sitemapUrls: [...sitemapUrls].sort(), rssGuids, atomIds, mirrorRoutes: [...mirrorRoutes].sort(), sitemapNoindex }, null, 2));
console.log(JSON.stringify({ routes: rows.length, sitemap: sitemapUrls.size, rssGuids: rssGuids.length, atomIds: atomIds.length }, null, 2));
