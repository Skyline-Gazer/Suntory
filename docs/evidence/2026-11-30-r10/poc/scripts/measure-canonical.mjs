// R10 closeout — canonical product baseline 9df2a1a (Firefly lineage) Swup probes.
// Isolated: static server 127.0.0.1:4394, throwaway browser context, headless Chromium.
// Fixtures: / (home), /archive/, /posts/code-examples/.
// Note: the closed navbar dropdown link is not hit-testable; navigation clicks use the
// visible CategoryBar link a.category-pill[href="/archive/"] (synthetic .click() still
// bubbles to Swup's document click handler; verified before the run).
import { chromium } from "@playwright/test";
import fs from "node:fs";

const BASE = "http://127.0.0.1:4394";
const OUT = process.argv[2] || "results-canonical-9df2a1a.json";
const POST = "/posts/code-examples/";
const ARCHIVE_SEL = 'a.category-pill[href="/archive/"]';
const results = { target: "canonical 9df2a1a (Firefly lineage) — Swup baseline", checks: {}, errors: {} };

function summarizeRequests(list) {
  const byType = {};
  for (const r of list) {
    byType[r.type] = byType[r.type] || { count: 0, bytes: 0 };
    byType[r.type].count++;
    byType[r.type].bytes += r.bytes;
  }
  return byType;
}

async function cdpCountListeners(page) {
  const session = await page.context().newCDPSession(page);
  const counts = {};
  for (const expr of ["window", "document", "document.body", "document.documentElement"]) {
    const { result } = await session.send("Runtime.evaluate", { expression: expr });
    const { listeners } = await session.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
    counts[expr] = { total: listeners.length, byType: {} };
    for (const l of listeners) counts[expr].byType[l.type] = (counts[expr].byType[l.type] || 0) + 1;
  }
  await session.detach();
  return counts;
}

async function track(page, fn) {
  const reqs = [];
  const handler = async (resp) => {
    try {
      const req = resp.request();
      let bytes = 0;
      try { const b = await resp.body(); bytes = b.length; } catch {}
      reqs.push({ url: resp.url().replace(BASE, ""), type: req.resourceType(), bytes, status: resp.status() });
    } catch {}
  };
  page.on("response", handler);
  await fn();
  page.off("response", handler);
  return reqs;
}

const nav = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);
const wait = (page, ms = 1200) => page.waitForTimeout(ms);

async function check(name, fn) {
  try { results.checks[name] = await fn(); }
  catch (e) { results.errors[name] = String(e).slice(0, 400); }
}

const browser = await chromium.launch({ headless: true });
try {
  // F1 initial load payload (home)
  await check("f1_initial_load", async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const t0 = Date.now();
    const reqs = await track(page, async () => { await page.goto(BASE + "/", { waitUntil: "networkidle" }); });
    const js = reqs.filter(r => r.type.toLowerCase() === "script");
    const css = reqs.filter(r => r.type.toLowerCase() === "stylesheet");
    const out = {
      load_ms: Date.now() - t0,
      requests_total: reqs.length,
      js_count: js.length, js_bytes: js.reduce((a, r) => a + r.bytes, 0),
      css_count: css.length, css_bytes: css.reduce((a, r) => a + r.bytes, 0),
      byType: summarizeRequests(reqs),
    };
    await ctx.close();
    return out;
  });

  // F2 hover + click navigation payload (double HTML fetch check)
  await check("f2_nav_payload", async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const link = page.locator(ARCHIVE_SEL).first();
    const hoverReqs = await track(page, async () => { await link.hover(); await page.waitForTimeout(800); });
    const clickReqs = await track(page, async () => { await link.click(); await page.waitForTimeout(1500); });
    const out = {
      hover_requests: hoverReqs.map(r => ({ url: r.url, type: r.type, bytes: r.bytes })),
      click_requests: clickReqs.map(r => ({ url: r.url, type: r.type, bytes: r.bytes })),
      html_fetches_total: [...hoverReqs, ...clickReqs].filter(r => r.url === "/archive/" && (r.type.toLowerCase() === "fetch" || r.type.toLowerCase() === "document")).length,
      landed_url: page.url(),
    };
    await ctx.close();
    return out;
  });

  // F5a post <-> archive leak probe (8 cycles)
  await check("f5a_leak_post_archive", async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + POST, { waitUntil: "networkidle" });
    const before = await cdpCountListeners(page);
    for (let i = 0; i < 8; i++) {
      await nav(page, ARCHIVE_SEL);
      await wait(page, 500);
      await page.goBack().catch(() => {});
      await wait(page, 500);
    }
    await wait(page, 800);
    const out = { listeners_before_8cycles: before, listeners_after_8cycles: await cdpCountListeners(page), final_url: page.url() };
    await ctx.close();
    return out;
  });

  // F5b home <-> archive leak probe (8 cycles)
  await check("f5b_leak_home_archive", async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const before = await cdpCountListeners(page);
    for (let i = 0; i < 8; i++) {
      await nav(page, ARCHIVE_SEL);
      await wait(page, 500);
      await page.goBack().catch(() => {});
      await wait(page, 500);
    }
    await wait(page, 800);
    const out = { listeners_before_8cycles: before, listeners_after_8cycles: await cdpCountListeners(page), final_url: page.url() };
    await ctx.close();
    return out;
  });

  // F6 scroll restoration (list -> post -> back)
  await check("f6_scroll_restore", async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/archive/", { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 1000));
    await page.waitForTimeout(400);
    const archiveScrolled = await page.evaluate(() => Math.round(window.scrollY));
    await page.locator('#swup-container a[href="/posts/code-examples/"]').first().click();
    await wait(page, 1500);
    const postUrl = page.url();
    await page.goBack();
    await wait(page, 1500);
    const archiveBack = await page.evaluate(() => Math.round(window.scrollY));
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 1000));
    await page.waitForTimeout(400);
    const homeScrolled = await page.evaluate(() => Math.round(window.scrollY));
    await page.locator('a[href="/posts/code-examples/"]').first().click();
    await wait(page, 1500);
    await page.goBack();
    await wait(page, 1500);
    const homeBack = await page.evaluate(() => Math.round(window.scrollY));
    const out = { archive_scrolled_to: archiveScrolled, archive_back_scroll: archiveBack, post_url: postUrl, home_scrolled_to: homeScrolled, home_back_scroll: homeBack, url_after_back: page.url() };
    await ctx.close();
    return out;
  });

  // F7 theme persistence across swup navigation
  await check("f7_theme", async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const before = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), theme: localStorage.getItem("theme") }));
    await page.locator("#scheme-switch").click();
    await page.waitForTimeout(400);
    await page.locator('#theme-mode-panel [role="menuitem"]').nth(1).click();
    await page.waitForTimeout(500);
    const toggled = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), theme: localStorage.getItem("theme") }));
    await nav(page, ARCHIVE_SEL);
    await wait(page, 1500);
    const afterNav = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), theme: localStorage.getItem("theme"), hue: document.documentElement.style.getPropertyValue("--hue") }));
    const out = { before, toggled, after_swup_nav: afterNav };
    await ctx.close();
    return out;
  });

  // F8 no-JS readability
  await check("f8_nojs", async () => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "load" });
    const home = await page.evaluate(() => ({ text_len: document.body.innerText.length, main_readable: !!document.querySelector("main") && document.querySelector("main").innerText.length > 50 }));
    const postPage = await ctx.newPage();
    await postPage.goto(BASE + POST, { waitUntil: "load" });
    const post = await postPage.evaluate(() => ({ text_len: (document.querySelector("main") || document.body).innerText.length }));
    await ctx.close();
    return { home, post };
  });

  // F9 reduced motion
  await check("f9_reduced_motion", async () => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const out = await page.evaluate(() => ({
      media: matchMedia("(prefers-reduced-motion: reduce)").matches,
      container_transition: getComputedStyle(document.querySelector("#swup-container") || document.body).transitionDuration,
      scroll_behavior: getComputedStyle(document.documentElement).scrollBehavior,
    }));
    await ctx.close();
    return out;
  });

  // F10 axe WCAG 2 A/AA + 2.2 AA
  await check("f10_axe", async () => {
    const { AxeBuilder } = await import("@axe-core/playwright");
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const homeAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
    await page.goto(BASE + POST, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const postAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
    const fmt = (axe) => axe.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
    const out = { home: fmt(homeAxe), post: fmt(postAxe), home_passes: homeAxe.passes.length, post_passes: postAxe.passes.length };
    await ctx.close();
    return out;
  });

  // F11 mobile viewport
  await check("f11_mobile", async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    const reqs = await track(page, async () => { await page.goto(BASE + "/", { waitUntil: "networkidle" }); });
    const out = {
      js_bytes: reqs.filter(r => r.type.toLowerCase() === "script").reduce((a, r) => a + r.bytes, 0),
      js_count: reqs.filter(r => r.type.toLowerCase() === "script").length,
      horizontal_overflow_px: await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    };
    await ctx.close();
    return out;
  });

  // F12 keyboard focus after swup nav
  await check("f12_keyboard_focus", async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const first = await page.evaluate(() => ({ tag: document.activeElement.tagName, text: (document.activeElement.innerText || "").slice(0, 40), href: document.activeElement.getAttribute?.("href") }));
    await page.locator(ARCHIVE_SEL).first().focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1500);
    const after = await page.evaluate(() => ({ active: document.activeElement.tagName, url: location.pathname, title: document.title }));
    await ctx.close();
    return { first_tab: first, after_enter_nav: after };
  });

  // F13 4x CPU throttled nav timing
  await check("f13_nav_timing_4x", async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const t = [];
    for (let i = 0; i < 4; i++) {
      const t0 = Date.now();
      await page.evaluate((s) => { window.__r10t0 = performance.now(); document.querySelector(s).click(); }, ARCHIVE_SEL);
      await page.waitForFunction(() => document.title.includes("归档"), null, { timeout: 20000 });
      t.push({ wall_ms: Date.now() - t0, inpage_ms: await page.evaluate(() => Math.round(performance.now() - window.__r10t0)) });
      await page.goBack(); await page.waitForTimeout(700);
    }
    await ctx.close();
    return t;
  });
} finally {
  await browser.close();
}
fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
console.log("WROTE", OUT);
for (const [k, v] of Object.entries(results.checks)) console.log(k, "→", Object.keys(v).join(","));
console.log("ERRORS:", JSON.stringify(results.errors));
