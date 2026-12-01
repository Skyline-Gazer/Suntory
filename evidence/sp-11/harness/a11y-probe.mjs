#!/usr/bin/env node
// SP-11 accessibility / runtime probe.
//
// Serves a built `dist/` tree over loopback and runs axe-core in Chromium,
// Firefox and WebKit against representative pages. Automated axe is NOT WCAG
// conformance: this script records what an engine can observe automatically and
// labels everything it cannot (screen readers, real devices, manual keyboard
// traversal, field CWV, long-run memory) as NOT_VERIFIED elsewhere.
//
// It also records, in Chromium only, a lab LCP/CLS observation via the
// PerformanceObserver API, and structural facts (html lang, title, focusable
// element count) from the DOM.
//
// Usage:
//   node a11y-probe.mjs --dist DIR --pages rel1,rel2 --engines chromium,firefox,webkit \
//        --axe PATH_TO_axe.min.js --out JSON
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const DIST = path.resolve(opt("--dist"));
const PAGES = opt("--pages", "").split(",").map((s) => s.trim()).filter(Boolean);
const ENGINES = opt("--engines", "chromium").split(",").map((s) => s.trim()).filter(Boolean);
const AXE = path.resolve(opt("--axe"));
const OUT = path.resolve(opt("--out"));
const PLAYWRIGHT = opt("--playwright", "playwright");

const require = createRequire(import.meta.url);
const pw = require(PLAYWRIGHT);
const axeSource = fs.readFileSync(AXE, "utf8");

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8", ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".ico": "image/x-icon", ".pdf": "application/pdf",
};

function serve(root) {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let rel = urlPath.replace(/^\/+/, "");
    if (rel === "" || rel.endsWith("/")) rel += "index.html";
    const abs = path.join(root, rel);
    if (!abs.startsWith(root) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": MIME[path.extname(abs)] ?? "application/octet-stream" });
    fs.createReadStream(abs).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runEngine(name, base, pages) {
  const browser = await pw[name].launch();
  const results = [];
  for (const rel of pages) {
    const url = `${base}/${rel}`;
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const consoleErrors = [];
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    let navOk = false;
    try {
      const resp = await page.goto(url, { waitUntil: "load", timeout: 30000 });
      navOk = !!resp && resp.status() === 200;
    } catch (e) {
      results.push({ engine: name, page: rel, error: String(e.message).split("\n")[0] });
      await context.close();
      continue;
    }
    await sleep(150);
    await page.addScriptTag({ content: axeSource });
    const axe = await page.evaluate(async () => {
      // eslint-disable-next-line no-undef
      const r = await axe.run(document, { resultTypes: ["violations", "incomplete"] });
      return {
        violations: r.violations.map((v) => ({
          id: v.id, impact: v.impact, help: v.help,
          nodes: v.nodes.length,
          targets: v.nodes.slice(0, 5).map((n) => n.target.join(" ")),
        })),
        incomplete: r.incomplete.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
        passes: r.passes.length,
      };
    });
    const struct = await page.evaluate(() => {
      const focusables = Array.from(document.querySelectorAll(
        'a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])'
      ));
      return {
        htmlLang: document.documentElement.getAttribute("lang"),
        title: document.title,
        headings: Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((h) => h.tagName),
        focusableCount: focusables.length,
        images: Array.from(document.images).map((i) => ({ src: i.getAttribute("src"), alt: i.getAttribute("alt") })),
        reducedMotionCss: Array.from(document.styleSheets).some((s) => {
          try { return Array.from(s.cssRules).some((r) => String(r.cssText).includes("prefers-reduced-motion")); }
          catch { return false; }
        }),
      };
    });
    let cwv = null;
    if (name === "chromium") {
      cwv = await page.evaluate(async () => {
        return await new Promise((resolve) => {
          const out = { lcp: null, cls: null, ttfb: null, domContentLoaded: null };
          try {
            const nav = performance.getEntriesByType("navigation")[0];
            if (nav) { out.ttfb = nav.responseStart; out.domContentLoaded = nav.domContentLoadedEventEnd; }
            new PerformanceObserver((list) => {
              for (const e of list.getEntries()) out.lcp = e.startTime;
            }).observe({ type: "largest-contentful-paint", buffered: true });
            new PerformanceObserver((list) => {
              for (const e of list.getEntries()) {
                if (!e.hadRecentInput) out.cls = (out.cls ?? 0) + e.value;
              }
            }).observe({ type: "layout-shift", buffered: true });
          } catch { /* older engine */ }
          setTimeout(() => resolve(out), 800);
        });
      });
    }
    results.push({
      engine: name, page: rel, navOk, url: rel,
      axe, struct, cwv, consoleErrors, requestCount: requests.length,
    });
    await context.close();
  }
  await browser.close();
  return results;
}

const { server, port } = await serve(DIST);
const base = `http://127.0.0.1:${port}`;
const all = [];
for (const engine of ENGINES) {
  try {
    all.push(...await runEngine(engine, base, PAGES));
  } catch (e) {
    all.push({ engine, error: String(e.message).split("\n")[0] });
  }
}
server.close();

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ dist: path.basename(DIST), pages: PAGES, engines: ENGINES, results: all }, null, 2) + "\n");

const summary = {};
for (const r of all) {
  if (r.error) { summary[r.engine] = { error: r.error }; continue; }
  summary[r.engine] ??= { pages: 0, violations: 0, byRule: {} };
  summary[r.engine].pages += 1;
  for (const v of r.axe.violations) {
    summary[r.engine].violations += 1;
    summary[r.engine].byRule[v.id] = (summary[r.engine].byRule[v.id] ?? 0) + v.nodes;
  }
}
console.log(JSON.stringify(summary, null, 2));
