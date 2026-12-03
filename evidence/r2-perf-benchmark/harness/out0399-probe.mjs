#!/usr/bin/env node
// OUT-0399 expanded runtime network probe + headless Chromium lab CWV capture.
//
// Serves a built `dist` directory on an ephemeral loopback port, loads the home page
// and one post page in headless Chromium, and records:
//   - every request whose origin is not the local server (external network requests)
//   - LCP / CLS / FCP / TTFB / TBT (long-task based) and navigation timings
//   - resource count and encoded/transfer bytes
//
// External requests are aborted (route interception) so the probe never depends on
// the public internet; the attempted URL is still counted. This is what makes the
// injected-external-asset negative test deterministic.
//
// Usage:
//   node out0399-probe.mjs --dist <dir> --label <name> --out <json> [--inject-external]
import { createRequire } from "node:module";
import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_PATH,
    path.resolve(process.cwd(), "node_modules/playwright"),
    path.resolve(process.cwd(), "node_modules/.pnpm/playwright@1.65.1/node_modules/playwright"),
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      /* try next */
    }
  }
  try {
    return require("playwright");
  } catch {
    throw new Error("playwright not resolvable; set PLAYWRIGHT_PATH");
  }
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function serve(root) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    let rel = decodeURIComponent(url.pathname);
    let file = path.join(root, rel);
    if (!file.startsWith(root)) {
      res.writeHead(403).end("forbidden");
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) {
      const alt = path.join(root, `${rel.replace(/\/$/, "")}.html`);
      if (fs.existsSync(alt)) file = alt;
      else {
        res.writeHead(404, { "Content-Type": "text/plain" }).end("not found");
        return;
      }
    }
    const body = fs.readFileSync(file);
    res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream", "Content-Length": body.length });
    res.end(body);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

const INIT_SCRIPT = () => {
  const state = { lcp: 0, cls: 0, fcp: 0, ttfb: 0, longTaskMs: 0, longTasks: 0, shifts: 0 };
  window.__cwv = state;
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) state.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  } catch {}
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          state.cls += entry.value;
          state.shifts += 1;
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch {}
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) state.longTaskMs += Math.max(0, entry.duration - 50);
      state.longTasks += list.getEntries().length;
    }).observe({ type: "longtask", buffered: true });
  } catch {}
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (entry.name === "first-contentful-paint") state.fcp = entry.startTime;
    }).observe({ type: "paint", buffered: true });
  } catch {}
  addEventListener("load", () => {
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav) state.ttfb = nav.responseStart;
  });
};

async function measurePage(context, baseUrl, routePath, record) {
  const page = await context.newPage();
  await page.addInitScript(INIT_SCRIPT);
  const external = [];
  const requests = [];
  page.on("request", (req) => {
    const url = req.url();
    if (url.startsWith("data:") || url.startsWith("blob:")) return;
    const isExternal = !url.startsWith(baseUrl);
    requests.push({ url, external: isExternal, type: req.resourceType() });
    if (isExternal) external.push({ url, type: req.resourceType() });
  });
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.startsWith("data:") || url.startsWith("blob:") || url.startsWith(baseUrl)) await route.continue();
    else await route.abort();
  });
  const consoleErrors = [];
  const failedResponses = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 300));
  });
  page.on("response", (res) => {
    if (res.status() >= 400) failedResponses.push({ url: res.url(), status: res.status() });
  });
  page.on("requestfailed", (req) => {
    if (req.url().startsWith(baseUrl)) failedResponses.push({ url: req.url(), status: null, failure: req.failure()?.errorText ?? "failed" });
  });

  const started = Date.now();
  await page.goto(`${baseUrl}${routePath}`, { waitUntil: "load", timeout: 45000 });
  await page.evaluate(() => document.fonts?.ready ?? null).catch(() => {});
  await page.waitForTimeout(1500);
  const cwv = await page.evaluate(() => {
    const s = window.__cwv ?? {};
    const nav = performance.getEntriesByType("navigation")[0] ?? {};
    const resources = performance.getEntriesByType("resource");
    const encoded = resources.reduce((sum, r) => sum + (r.encodedBodySize || 0), 0);
    const transfer = resources.reduce((sum, r) => sum + (r.transferSize || 0), 0);
    return {
      lcp_ms: Math.round(s.lcp || 0),
      cls: Math.round((s.cls || 0) * 10000) / 10000,
      fcp_ms: Math.round(s.fcp || 0),
      ttfb_ms: Math.round((s.ttfb || nav.responseStart || 0) * 10) / 10,
      tbt_ms: Math.round(s.longTaskMs || 0),
      long_task_count: s.longTasks || 0,
      layout_shift_count: s.shifts || 0,
      dom_content_loaded_ms: Math.round(nav.domContentLoadedEventEnd || 0),
      load_ms: Math.round(nav.loadEventEnd || 0),
      resource_count: resources.length,
      resource_encoded_bytes: encoded,
      resource_transfer_bytes: transfer,
    };
  });
  record.pages.push({
    path: routePath,
    measured_at_utc: new Date().toISOString(),
    wall_ms: Date.now() - started,
    ...cwv,
    request_count: requests.length,
    external_request_count: external.length,
    external_requests: external,
    console_errors: consoleErrors.slice(0, 10),
    failed_responses: failedResponses.slice(0, 20),
  });
  await page.close();
}

function findPostPath(html) {
  // Attribute values may be quoted or unquoted (Hugo --minify strips quotes).
  const matches = [...html.matchAll(/href=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/g)].map((m) => m[1] ?? m[2] ?? m[3]);
  return matches.find((h) => /^\/posts\/[^"#?]+/.test(h) && !/\.(md|xml|txt)$/.test(h)) ?? "/";
}

function main() {
  const args = process.argv.slice(2);
  const get = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i === -1 ? fallback : args[i + 1];
  };
  const dist = path.resolve(get("--dist"));
  const label = get("--label", "target");
  const out = path.resolve(get("--out"));
  const injectExternal = args.includes("--inject-external");

  if (!fs.existsSync(dist)) throw new Error(`dist not found: ${dist}`);
  if (injectExternal) {
    // Mutate a throwaway copy, never the measured dist.
    const target = path.join(path.dirname(out), "injected-dist");
    fs.rmSync(target, { recursive: true, force: true });
    fs.cpSync(dist, target, { recursive: true });
    const index = path.join(target, "index.html");
    const html = fs.readFileSync(index, "utf8");
    const injected = html.replace(
      "</head>",
      `<script src="https://cdn.invalid.example/out0399-tracker.js"></script><style>@font-face{font-family:x;src:url(https://fonts.invalid.example/x.woff2)}body{font-family:x,system-ui}</style></head>`,
    );
    fs.writeFileSync(index, injected);
    return run({ dist: target, label, out, injected: true });
  }
  return run({ dist, label, out, injected: false });
}

async function run({ dist, label, out, injected }) {
  const { chromium } = loadPlaywright();
  const { server, port } = await serve(dist);
  const baseUrl = `http://127.0.0.1:${port}`;
  const record = {
    probe: "OUT-0399-runtime-network",
    label,
    injected_external_assets: injected,
    base_url: baseUrl,
    browser: null,
    pages: [],
  };
  let browser;
  try {
    browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    record.browser = { version: browser.version() };
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await measurePage(context, baseUrl, "/", record);
    const homeHtml = fs.readFileSync(path.join(dist, "index.html"), "utf8");
    const postPath = findPostPath(homeHtml);
    if (postPath !== "/") await measurePage(context, baseUrl, postPath, record);
    await context.close();
  } finally {
    if (browser) await browser.close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));
  }
  record.total_external_request_count = record.pages.reduce((s, p) => s + p.external_request_count, 0);
  record.external_requests = record.pages.flatMap((p) => p.external_requests);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(record, null, 2)}\n`);
  console.log(`${label}: pages=${record.pages.length} external=${record.total_external_request_count}`);
}

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exit(1);
});
