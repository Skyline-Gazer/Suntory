// R10 corrected probes: real pagefind search flow (mobile viewport) + honest nav timing
import { chromium } from "@playwright/test";
import fs from "node:fs";
const VARIANTS = [["SWUP", "http://127.0.0.1:4390"], ["CRT", "http://127.0.0.1:4391"], ["MPA", "http://127.0.0.1:4392"], ["VT", "http://127.0.0.1:4393"]];
const browser = await chromium.launch({ headless: true });
const out = {};

for (const [label, base] of VARIANTS) {
  const r = {};
  // --- search: mobile viewport, #search-switch -> panel -> pagefind chain
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(base + "/", { waitUntil: "networkidle" });
    const sw = await page.$("#search-switch");
    if (sw) {
      await sw.click();
      await page.waitForTimeout(600);
      const inp = await page.$("#search-panel input");
      if (inp) {
        await inp.type("markdown", { delay: 30 });
        await page.waitForTimeout(2500);
        r.search = {
          toggle: true, input: true,
          pagefind_loaded: await page.evaluate(() => !!window.pagefind),
          result_links: await page.evaluate(() => document.querySelectorAll("#search-panel a[href]").length),
        };
      } else r.search = { toggle: true, input: false };
    } else r.search = { toggle: false };
    await ctx.close();
  }
  // --- throttled navigation timing (4x CPU), predicate: title+container updated
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const t = [];
    for (let i = 0; i < 4; i++) {
      const t0 = Date.now();
      await page.evaluate(() => { window.__r10t0 = performance.now(); document.querySelector('a[href*="/archive/"]').click(); });
      await page.waitForFunction(() => document.title.startsWith("Archive") && document.getElementById("swup-container")?.dataset.currentPage === "archive", null, { timeout: 15000 });
      const inPage = await page.evaluate(() => Math.round(performance.now() - window.__r10t0));
      t.push({ wall_ms: Date.now() - t0, inpage_ms: inPage });
      await page.goBack(); await page.waitForTimeout(700);
    }
    r.nav_timings_4x = t;
    await ctx.close();
  }
  out[label] = r;
  console.log(label, JSON.stringify(r));
}
fs.writeFileSync("/tmp/r10-src/.r10-poc/final-flows2.json", JSON.stringify(out, null, 2));
