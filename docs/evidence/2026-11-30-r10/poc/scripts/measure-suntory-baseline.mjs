// R10 runtime measurement — Suntory baseline (Swup @swup/astro 1.8.0)
// Isolated: preview on 127.0.0.1:4390, throwaway profile, headless Chromium.
import { chromium } from "@playwright/test";
import fs from "node:fs";

const BASE = "http://127.0.0.1:4390";
const OUT = "/tmp/r10-src/.r10-poc/results-suntory-baseline.json";
const results = { target: "suntory-baseline 923da07e swup", checks: {} };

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
  for (const expr of ["window", "document", "document.body"]) {
    const { result } = await session.send("Runtime.evaluate", { expression: expr });
    const { listeners } = await session.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
    counts[expr] = { total: listeners.length };
    const byType = {};
    for (const l of listeners) byType[l.type] = (byType[l.type] || 0) + 1;
    counts[expr].byType = byType;
  }
  // document-level listeners live on document; also check documentElement
  const { result: de } = await session.send("Runtime.evaluate", { expression: "document.documentElement" });
  const { listeners: dlisten } = await session.send("DOMDebugger.getEventListeners", { objectId: de.objectId });
  counts["documentElement"] = { total: dlisten.length };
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

const browser = await chromium.launch({ headless: true });
try {
  // ---------- F1 initial load payload ----------
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const t0 = Date.now();
    const reqs = await track(page, async () => { await page.goto(BASE + "/", { waitUntil: "networkidle" }); });
    const js = reqs.filter(r => r.type === "Script");
    const css = reqs.filter(r => r.type === "Stylesheet");
    results.checks.f1_initial_load = {
      load_ms: Date.now() - t0,
      requests_total: reqs.length,
      js_count: js.length, js_bytes: js.reduce((a, r) => a + r.bytes, 0),
      css_count: css.length, css_bytes: css.reduce((a, r) => a + r.bytes, 0),
      byType: summarizeRequests(reqs),
      listeners_initial: await cdpCountListeners(page),
    };
    await ctx.close();
  }

  // ---------- F2/F3 swup navigation payload ----------
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const nav1 = await track(page, async () => {
      await page.click('a[data-current-page], nav a:has-text("归档"), a[href*="/archive/"]');
      await page.waitForTimeout(1500);
    });
    const url1 = page.url();
    const nav2 = await track(page, async () => {
      await page.click('a[href*="/posts/admonitions/"]');
      await page.waitForTimeout(2000);
    });
    results.checks.f2_swup_nav = {
      landed_url: url1,
      nav1_requests: summarizeRequests(nav1), nav1_urls: nav1.map(r => r.url).slice(0, 12),
      nav2_requests: summarizeRequests(nav2), nav2_urls: nav2.map(r => r.url).slice(0, 14),
      final_url: page.url(),
    };
    // ---------- F5 repeated navigation leak probe ----------
    const before = await cdpCountListeners(page);
    const heapBefore = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null);
    for (let i = 0; i < 8; i++) {
      await page.click('a[href*="/archive/"]').catch(() => page.goto(BASE + "/archive/", { waitUntil: "load" }));
      await page.waitForTimeout(400);
      await page.goBack().catch(() => {});
      await page.waitForTimeout(400);
    }
    await page.waitForTimeout(1000);
    const after = await cdpCountListeners(page);
    const heapAfter = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null);
    results.checks.f5_leak_probe = {
      listeners_before_8cycles: before,
      listeners_after_8cycles: after,
      heap_bytes_before: heapBefore, heap_bytes_after: heapAfter,
      final_url: page.url(),
    };
    await ctx.close();
  }

  // ---------- F6 hash link behavior ----------
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/posts/admonitions/", { waitUntil: "networkidle" });
    const heading = await page.$("h2[id], h3[id], .head[href^='#']");
    let hashReqs = null;
    if (heading) {
      const id = await heading.getAttribute("id");
      const link = await page.$(`a[href="#${id}"]`);
      if (link) {
        hashReqs = await track(page, async () => {
          await link.click();
          await page.waitForTimeout(800);
        });
        // then back/forward across hash
        await page.goBack(); await page.waitForTimeout(600);
        await page.goForward(); await page.waitForTimeout(600);
      }
    }
    results.checks.f6_hash_links = {
      toc_anchor_present: !!heading,
      requests_on_hash_click: hashReqs ? hashReqs.map(r => ({ url: r.url, type: r.type })) : "no-anchor-link-found",
      url_after_backforward: page.url(),
    };
    await ctx.close();
  }

  // ---------- F7 theme persistence across swup ----------
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const btn = await page.$("#light-dark-switch, button[aria-label*='theme' i], [data-switch]");
    const before = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    if (btn) { await btn.click(); await page.waitForTimeout(300); }
    const mid = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    await page.click('a[href*="/archive/"]').catch(() => page.goto(BASE + "/archive/"));
    await page.waitForTimeout(1200);
    const afterNav = await page.evaluate(() => ({
      dark: document.documentElement.classList.contains("dark"),
      theme: localStorage.getItem("theme"),
      hue: document.documentElement.style.getPropertyValue("--hue"),
    }));
    results.checks.f7_theme = { btn_found: !!btn, dark_before: before, dark_after_toggle: mid, dark_after_swup_nav: afterNav };
    await ctx.close();
  }

  // ---------- F8 no-JS ----------
  {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "load" });
    const text = await page.evaluate(() => document.body.innerText.slice(0, 400));
    const hasMain = await page.evaluate(() => !!document.querySelector("main") && document.querySelector("main").innerText.length > 50);
    const postPage = await ctx.newPage();
    await postPage.goto(BASE + "/posts/admonitions/", { waitUntil: "load" });
    const postHasContent = await postPage.evaluate(() => (document.querySelector("main") || document.body).innerText.length > 200);
    results.checks.f8_nojs = { home_text_len: text.length, home_text_head: text.slice(0, 120), home_main_readable: hasMain, post_readable: postHasContent };
    await ctx.close();
  }

  // ---------- F9 reduced motion ----------
  {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const r = await page.evaluate(() => ({
      motion_reduced_class: document.documentElement.classList.contains("motion-reduced"),
      media: matchMedia("(prefers-reduced-motion: reduce)").matches,
      content_transition: getComputedStyle(document.querySelector("#swup-container") || document.body).transitionDuration,
    }));
    results.checks.f9_reduced_motion = r;
    await ctx.close();
  }

  // ---------- F11 mobile viewport ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    const reqs = await track(page, async () => { await page.goto(BASE + "/", { waitUntil: "networkidle" }); });
    const drawerBtn = await page.$("button[aria-controls*='drawer' i], #drawer-switch, [data-drawer-toggle]");
    results.checks.f11_mobile = {
      js_bytes: reqs.filter(r => r.type === "Script").reduce((a, r) => a + r.bytes, 0),
      js_count: reqs.filter(r => r.type === "Script").length,
      drawer_toggle_found: !!drawerBtn,
      horizontal_overflow_px: await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    };
    await ctx.close();
  }

  // ---------- F12 keyboard & focus after swup ----------
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const firstFocus = await page.evaluate(() => ({ tag: document.activeElement.tagName, text: (document.activeElement.innerText || "").slice(0, 40), href: document.activeElement.getAttribute?.("href") }));
    // keyboard-trigger swup navigation: focus a nav link and press Enter
    await page.focus('a[href*="/archive/"]');
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1500);
    const afterNav = await page.evaluate(() => ({ active: document.activeElement.tagName + ":" + (document.activeElement.id || document.activeElement.innerText || "").slice(0, 40), url: location.pathname, title: document.title }));
    results.checks.f12_keyboard_focus = { first_tab_focus: firstFocus, focus_after_keyboard_swup_nav: afterNav };
    await ctx.close();
  }

  // ---------- F10 axe a11y scan ----------
  {
    const { AxeBuilder } = await import("@axe-core/playwright");
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const homeAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
    await page.goto(BASE + "/posts/admonitions/", { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const postAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
    const fmt = (axe) => axe.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, wcag: v.tags.filter(t => t.startsWith("wcag")) }));
    results.checks.f10_axe = { home: fmt(homeAxe), post: fmt(postAxe), home_passes: homeAxe.passes.length, post_passes: postAxe.passes.length };
    await ctx.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
console.log("WROTE", OUT);
for (const [k, v] of Object.entries(results.checks)) console.log(k, "→", Object.keys(v).join(","));
