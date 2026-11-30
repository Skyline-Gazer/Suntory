import { chromium } from "@playwright/test";
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const events = [];
await page.exposeFunction("logEv", (n) => events.push(n));
await page.addInitScript(() => {
  new MutationObserver(() => window.logEv("html:attr")).observe(document.documentElement, { attributes: true });
});
await page.goto("http://127.0.0.1:4391/", { waitUntil: "networkidle" });
events.length = 0;
await page.click("#scheme-switch"); await page.waitForTimeout(200);
for (const b of await page.$$(".m3-menu-item")) { const t = await b.innerText().catch(()=> ""); if (/深色|Dark/i.test(t)) { await b.click(); break; } }
await page.waitForTimeout(400);
const attrCountDuringToggle = events.length;
events.length = 0;
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1000);
console.log("attr mutations during toggle:", attrCountDuringToggle, "| during nav:", events.length);
console.log("post-nav:", await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), theme: localStorage.getItem("theme"), inlineThemeScriptRan: document.documentElement.dataset.theme })));
await browser.close();
