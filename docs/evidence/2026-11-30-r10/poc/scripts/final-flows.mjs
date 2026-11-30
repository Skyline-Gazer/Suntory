import { chromium } from "@playwright/test";
import fs from "node:fs";
const VARIANTS = [["SWUP","http://127.0.0.1:4390"],["CRT","http://127.0.0.1:4391"],["MPA","http://127.0.0.1:4392"],["VT","http://127.0.0.1:4393"]];
const browser = await chromium.launch({ headless: true });
const out = {};
for (const [label, base] of VARIANTS) {
  const r = {};
  // -- scroll restore back/forward on archive list
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(base + "/archive/", { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(700);
    const y0 = await page.evaluate(() => window.scrollY);
    await page.evaluate(() => { const a = document.querySelector('a[href*="/about/"]'); if (a) a.click(); else location.href = "/about/"; });
    await page.waitForTimeout(1200);
    await page.goBack(); await page.waitForTimeout(1200);
    r.scroll_restore = { before: y0, after_back: await page.evaluate(() => window.scrollY) };
    await ctx.close();
  }
  // -- pagefind search flow
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.evaluate(() => { const b = document.querySelector("#search-switch"); if (b && b.offsetParent === null) b.click(); });
    await page.waitForTimeout(500);
    const input = await page.$("#search-input-desktop, #search-panel input");
    if (input && await input.isVisible().catch(() => false)) {
      await input.click({ force: true }).catch(() => {});
      await page.waitForTimeout(1500);
      await input.type("markdown", { delay: 20 });
      await page.waitForTimeout(2500);
      r.search = { found: true, has_results: await page.evaluate(() => !!document.querySelector(".search-result, [class*=search] a[href*=\"/\"]")) , pagefind_loaded: await page.evaluate(() => !!window.pagefind) };
    } else r.search = { found: !!input };
    await ctx.close();
  }
  // -- CPU-throttled navigation timing (4x)
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const t = [];
    for (let i = 0; i < 5; i++) {
      const t0 = Date.now();
      await page.evaluate(() => document.querySelector('a[href*="/archive/"]').click());
      await page.waitForTimeout(1100); t.push(Date.now() - t0);
      await page.goBack(); await page.waitForTimeout(900);
    }
    r.nav_timings_ms_4x = t;
    await ctx.close();
  }
  out[label] = r;
  console.log(label, JSON.stringify(r));
}
fs.writeFileSync("/tmp/r10-src/.r10-poc/final-flows.json", JSON.stringify(out, null, 2));
