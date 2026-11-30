// R10: native cross-document VT detection (pagereveal via addInitScript)
import { chromium } from "@playwright/test";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4393";
const browser = await chromium.launch({ headless: true });
const out = {};

// normal motion
{
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => {
    addEventListener("pagereveal", (e) => { window.__r10vtReveal = !!e.viewTransition; });
    addEventListener("pageswap", (e) => { window.__r10vtSwap = !!e.viewTransition; });
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1500);
  out.forward_nav = await page.evaluate(() => ({ reveal_vt: window.__r10vtReveal, url: location.pathname }));
  await page.goBack(); await page.waitForTimeout(1500);
  out.back_nav = await page.evaluate(() => ({ reveal_vt: window.__r10vtReveal }));
  await ctx.close();
}
// reduced motion
{
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  await ctx.addInitScript(() => {
    addEventListener("pagereveal", (e) => { window.__r10vtReveal = !!e.viewTransition; });
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1500);
  out.reduced_motion_nav = await page.evaluate(() => ({ reveal_vt: window.__r10vtReveal }));
  await ctx.close();
}
fs.writeFileSync("/tmp/r10-src/.r10-poc/vt-detect.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
await browser.close();
