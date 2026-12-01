// SP-09 retained-navigation browser probe.
// Serves a built consumer dist directory and exercises the frozen C1 candidate
// with Chromium. Observations only; verdicts live in assertions.tsv.
//
// Usage: node nav-probe.mjs --dist=DIR --plan=JSON --out=JSON --shots=DIR --port=N
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.join("=")];
  }),
);
const DIST = path.resolve(args.dist);
const PLAN = JSON.parse(fs.readFileSync(path.resolve(args.plan), "utf8"));
const OUT = path.resolve(args.out);
const SHOTS = path.resolve(args.shots);
const PORT = Number(args.port ?? 4789);
const VIEWPORT = PLAN.viewport ?? { width: 400, height: 240 };

fs.mkdirSync(SHOTS, { recursive: true });
const requestLog = [];
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  if (clean.includes("..")) return null;
  let p = path.join(DIST, clean);
  if (clean.endsWith("/")) p = path.join(p, "index.html");
  else if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
  return p;
}

const server = http.createServer((req, res) => {
  const file = resolveFile(req.url);
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    requestLog.push({ path: req.url, status: 404 });
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found\n");
    return;
  }
  requestLog.push({ path: req.url, status: 200 });
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  res.end(fs.readFileSync(file));
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = { plan: PLAN.name, dist: DIST, viewport: VIEWPORT, phases: {}, controls: {}, errors: [] };
const navCounts = { load: 0, domcontentloaded: 0, framenavigated: 0 };

function attachCounters(page) {
  page.on("load", () => navCounts.load++);
  page.on("domcontentloaded", () => navCounts.domcontentloaded++);
  page.on("framenavigated", (f) => {
    if (f === page.mainFrame()) navCounts.framenavigated++;
  });
}

async function snap(page, name) {
  await page.screenshot({ path: path.join(SHOTS, name), fullPage: false });
}

async function pageInfo(page) {
  return page.evaluate(() => ({
    url: location.href,
    title: document.title,
    h1: document.querySelector("h1")?.textContent ?? null,
    htmlLang: document.documentElement.lang,
    htmlDir: document.documentElement.dir,
    navType: performance.getEntriesByType("navigation")[0]?.type ?? null,
    activeElement: document.activeElement?.tagName ?? null,
    bodyText: document.body.innerText,
    scriptSrcCount: document.querySelectorAll("script[src]").length,
    inlineNonLdScripts: [...document.querySelectorAll("script")].filter((s) => s.type !== "application/ld+json").length,
    jsLdCount: document.querySelectorAll('script[type="application/ld+json"]').length,
    styleSheets: document.styleSheets.length,
    swup: typeof window.swup !== "undefined" || typeof window.Swup !== "undefined",
    localStorageKeys: Object.keys(localStorage),
    documentHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
    scrollRestoration: history.scrollRestoration,
    links: [...document.querySelectorAll("body a[href]")].map((a) => ({ text: a.textContent.trim(), href: a.getAttribute("href") })),
    headAlternates: [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => ({
      hreflang: l.getAttribute("hreflang"),
      href: l.getAttribute("href"),
    })),
  }));
}

async function waitH1(page, expected) {
  await page.waitForFunction((t) => document.querySelector("h1")?.textContent === t, expected, { timeout: 10000 });
}

async function main() {
  await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
  const base = `http://127.0.0.1:${PORT}`;
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: VIEWPORT });
  const page = await ctx.newPage();
  attachCounters(page);
  const nav = [];

  const startPath = PLAN.start ?? "/";
  await page.goto(`${base}${startPath}`, { waitUntil: "load" });
  nav.push({ step: 0, action: `goto ${startPath}`, expectedPath: startPath, ...(await pageInfo(page)), reloaded: null });
  await snap(page, "01-start.png");

  for (let i = 0; i < PLAN.cycle.length; i++) {
    const c = PLAN.cycle[i];
    const beforeLoads = navCounts.load;
    await page.evaluate(() => {
      window.__sp09_probe = "persist-marker";
    });
    const link = page.locator(`body a[href="${c.href}"]`).first();
    await link.click();
    await page.waitForLoadState("load");
    if (c.h1) await waitH1(page, c.h1);
    const survived = await page.evaluate(() => window.__sp09_probe ?? null);
    nav.push({
      step: i + 1,
      action: `click a[href="${c.href}"]`,
      clickedHref: c.href,
      expectedPath: c.path,
      expectedH1: c.h1 ?? null,
      loadEventsDuringStep: navCounts.load - beforeLoads,
      probeSurvived: survived === "persist-marker",
      reloaded: survived !== "persist-marker",
      ...(await pageInfo(page)),
    });
    if (c.shot) await snap(page, c.shot);
  }
  results.phases.cycle8 = nav;
  results.phases.historyLength = await page.evaluate(() => history.length);

  const backSteps = [];
  for (let i = 0; i < PLAN.backCount; i++) {
    await page.goBack({ waitUntil: "load" });
    await sleep(120);
    backSteps.push({ dir: "back", ...(await pageInfo(page)) });
  }
  const forwardSteps = [];
  for (let i = 0; i < PLAN.backCount; i++) {
    await page.goForward({ waitUntil: "load" });
    await sleep(120);
    forwardSteps.push({ dir: "forward", ...(await pageInfo(page)) });
  }
  results.phases.back = backSteps;
  results.phases.forward = forwardSteps;

  // Scroll restoration across history navigation, measured at a short viewport
  // so the document is genuinely scrollable.
  const scrollPage = PLAN.scroll?.page ?? startPath;
  const scrollHref = PLAN.scroll?.href;
  const small = await browser.newContext({ viewport: { width: 360, height: 90 } });
  const sp = await small.newPage();
  await sp.goto(`${base}${scrollPage}`, { waitUntil: "load" });
  const scrollableBy = await sp.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  await sp.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await sleep(200);
  const scrollBefore = await sp.evaluate(() => window.scrollY);
  if (scrollHref) {
    await sp.locator(`body a[href="${scrollHref}"]`).first().click();
    await sp.waitForLoadState("load");
    await sp.goBack({ waitUntil: "load" });
    await sleep(400);
  }
  const scrollAfter = await sp.evaluate(() => window.scrollY);
  results.phases.scroll = {
    page: scrollPage,
    viewport: { width: 360, height: 90 },
    scrollableBy,
    scrollBefore,
    scrollAfter,
    restored: scrollableBy > 0 ? Math.abs(scrollAfter - scrollBefore) <= 2 : null,
    scrollRestorationMode: await sp.evaluate(() => history.scrollRestoration),
  };
  await small.close();

  // Focus / keyboard
  await page.goto(`${base}${startPath}`, { waitUntil: "load" });
  const focusOnLoad = await page.evaluate(() => ({
    activeElement: document.activeElement?.tagName,
    hasFocus: document.hasFocus(),
    mainExists: !!document.querySelector("main"),
    h1: document.querySelector("h1")?.textContent,
  }));
  await page.keyboard.press("Tab");
  const afterTab = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    text: document.activeElement?.textContent?.trim(),
    href: document.activeElement?.getAttribute?.("href"),
  }));
  const first = PLAN.cycle[0];
  await page.locator(`body a[href="${first.href}"]`).first().click();
  await page.waitForLoadState("load");
  if (first.h1) await waitH1(page, first.h1);
  const focusAfterNav = await page.evaluate(() => ({
    activeElement: document.activeElement?.tagName,
    mainFocus: document.querySelector("main")?.contains(document.activeElement) ?? false,
    h1Focused: document.activeElement === document.querySelector("h1"),
  }));
  results.phases.focus = { focusOnLoad, afterTab, focusAfterNav };

  // Theme surface
  results.phases.theme = await page.evaluate(() => ({
    controls: [...document.querySelectorAll("button, [role=switch], [data-theme], [data-theme-toggle], input[type=checkbox]")].map((e) => ({
      tag: e.tagName,
      text: e.textContent.trim().slice(0, 40),
      attrs: [...e.attributes].map((a) => `${a.name}=${a.value}`),
    })),
    htmlDataset: { ...document.documentElement.dataset },
    bodyClasses: document.body.className,
    localStorageKeys: Object.keys(localStorage),
    prefersDark: matchMedia("(prefers-color-scheme: dark)").matches,
    colorSchemeMeta: document.querySelector('meta[name="color-scheme"]')?.content ?? null,
  }));

  // Reduced motion
  const rmCtx = await browser.newContext({ viewport: VIEWPORT, reducedMotion: "reduce" });
  const rm = await rmCtx.newPage();
  await rm.goto(`${base}${startPath}`, { waitUntil: "load" });
  if (PLAN.cycle[0]?.h1) await rm.locator(`body a[href="${PLAN.cycle[0].href}"]`).first().click();
  else await rm.reload({ waitUntil: "load" });
  await rm.waitForLoadState("load");
  results.phases.reducedMotion = await rm.evaluate(() => {
    const els = [...document.querySelectorAll("*")];
    let transitioned = 0;
    let animated = 0;
    for (const el of els) {
      const cs = getComputedStyle(el);
      if (cs.transitionDuration.split(",").some((d) => parseFloat(d) > 0)) transitioned++;
      if (cs.animationName !== "none" && cs.animationDuration.split(",").some((d) => parseFloat(d) > 0)) animated++;
    }
    return {
      prefersReducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      elements: els.length,
      transitioned,
      animated,
      styleSheets: document.styleSheets.length,
      reducedMotionMediaRule: [...document.styleSheets]
        .flatMap((s) => {
          try {
            return [...s.cssRules];
          } catch {
            return [];
          }
        })
        .some((r) => r.conditionText?.includes("prefers-reduced-motion")),
    };
  });
  await snap(rm, "90-reduced-motion.png");
  await rmCtx.close();

  // No-JS navigation
  const noJsCtx = await browser.newContext({ viewport: VIEWPORT, javaScriptEnabled: false });
  const nj = await noJsCtx.newPage();
  const noJsNav = [];
  await nj.goto(`${base}${startPath}`, { waitUntil: "load" });
  for (let i = 0; i < PLAN.cycle.length; i++) {
    const c = PLAN.cycle[i];
    await nj.locator(`body a[href="${c.href}"]`).first().click();
    await nj.waitForLoadState("load");
    const h1 = await nj.textContent("h1");
    noJsNav.push({ step: i + 1, href: c.href, expectedPath: c.path, url: nj.url(), h1, ok: c.h1 ? h1 === c.h1 : true });
  }
  await snap(nj, "91-nojs.png");
  results.phases.noJs = { navigations: noJsNav, allOk: noJsNav.every((n) => n.ok) };
  await noJsCtx.close();

  // Language switch / html lang / isolation
  const L = PLAN.language;
  const lang = {};
  const visit = async (u) => {
    await page.goto(`${base}${u}`, { waitUntil: "load" });
    return pageInfo(page);
  };
  lang.pages = {
    enHome: await visit(L.enHome),
    jaHome: await visit(L.jaHome),
    enPost: await visit(L.enPost),
    jaPost: await visit(L.jaPost),
    jaOnly: await visit(L.jaOnly),
    enOnly: await visit(L.enOnly),
  };
  await page.goto(`${base}${L.jaHome}`, { waitUntil: "load" });
  await snap(page, "07-ja-home.png");
  await page.goto(`${base}${L.jaPost}`, { waitUntil: "load" });
  await snap(page, "08-ja-post.png");

  const probe = async (u) => {
    const r = await page.goto(`${base}${u}`, { waitUntil: "load" });
    return { path: u, status: r.status(), h1: await page.textContent("h1").catch(() => null) };
  };
  lang.isolation = {
    jaOfEnOnly: await probe(L.crossJaFromEn),
    enOfJaOnly: await probe(L.crossEnFromJa),
    jaOwn: await probe(L.jaOnly),
    enOwn: await probe(L.enOnly),
  };
  const fetchText = async (u) => (await fetch(`${base}${u}`)).text();
  const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const enSitemap = await fetchText("/sitemap.xml");
  const jaSitemap = await fetchText("/ja/sitemap.xml");
  const pathOf = (u) => {
    try {
      return new URL(u).pathname;
    } catch {
      return u;
    }
  };
  lang.sitemaps = {
    enUrls: locs(enSitemap),
    jaUrls: locs(jaSitemap),
    enHasJaLoc: locs(enSitemap).some((u) => pathOf(u).startsWith("/ja/")),
    jaHasUnprefixedLoc: locs(jaSitemap).some((u) => !pathOf(u).startsWith("/ja/")),
  };
  results.phases.language = lang;

  // Controls prove the detectors are not trivially true
  const controls = {};
  await page.goto(`${base}${startPath}`, { waitUntil: "load" });
  await page.evaluate(() => {
    window.__ctl_probe = "ctl";
  });
  controls.probeBeforeReload = await page.evaluate(() => window.__ctl_probe ?? null);
  await page.reload({ waitUntil: "load" });
  controls.probeAfterReload = await page.evaluate(() => window.__ctl_probe ?? null);
  await page.evaluate((p) => {
    window.__ctl_probe = "ctl2";
    history.pushState({}, "", p);
  }, PLAN.cycle[0].path);
  controls.probeAfterPushState = await page.evaluate(() => window.__ctl_probe ?? null);
  await page.goto(`${base}${L.jaHome}`, { waitUntil: "load" });
  controls.langPredicateJaPage = await page.evaluate(() => document.documentElement.lang === "ja");
  await page.goto(`${base}${L.enHome}`, { waitUntil: "load" });
  controls.langPredicateEnPage = await page.evaluate(() => document.documentElement.lang === "ja");
  await page.evaluate(() => localStorage.setItem("sp09_ctl", "1"));
  await page.reload({ waitUntil: "load" });
  controls.localStorageRoundTrip = await page.evaluate(() => localStorage.getItem("sp09_ctl"));
  await page.evaluate(() => localStorage.removeItem("sp09_ctl"));
  results.controls = controls;

  results.navCounts = navCounts;
  results.requestLog = requestLog;
  await ctx.close();
  await browser.close();
  server.close();

  fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
  console.log("WROTE", OUT);
  console.log("plan:", PLAN.name, "loadEvents:", navCounts.load, "cycle:", results.phases.cycle8.length - 1);
  console.log("back:", results.phases.back.map((b) => new URL(b.url).pathname).join(" "));
  console.log("forward:", results.phases.forward.map((b) => new URL(b.url).pathname).join(" "));
  console.log("scroll:", JSON.stringify(results.phases.scroll));
  console.log("focus:", JSON.stringify(results.phases.focus.focusAfterNav));
  console.log("themeControls:", results.phases.theme.controls.length, "lsKeys:", results.phases.theme.localStorageKeys.join(","));
  console.log("reducedMotion:", JSON.stringify(results.phases.reducedMotion));
  console.log("noJsAllOk:", results.phases.noJs.allOk);
  console.log("lang:", JSON.stringify({ en: results.phases.language.pages.enHome.htmlLang, ja: results.phases.language.pages.jaHome.htmlLang, dir: results.phases.language.pages.jaHome.htmlDir }));
  console.log("isolation:", JSON.stringify(results.phases.language.isolation));
  console.log("sitemap:", JSON.stringify({ enHasJa: results.phases.language.sitemaps.enHasJaLoc, jaHasUnprefixed: results.phases.language.sitemaps.jaHasUnprefixedLoc }));
  console.log("controls:", JSON.stringify(results.controls));
  console.log("non200:", results.requestLog.filter((r) => r.status !== 200).map((r) => r.path).join(" "));
}

main().catch((e) => {
  results.errors.push(String(e.stack ?? e));
  try {
    fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
  } catch {}
  server.close();
  console.error("PROBE_ERROR", e);
  process.exit(1);
});
