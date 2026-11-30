import { chromium } from "@playwright/test";
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const events = [];
await page.exposeFunction("logEv", (t) => events.push(t));
await page.addInitScript(() => {
  const evs = ["astro:after-swap","astro:page-load","swup:content:replace"];
  for (const e of evs) document.addEventListener(e, () => window.logEv(e));
});
await page.goto("http://127.0.0.1:4391/", { waitUntil: "networkidle" });
events.length = 0;
await page.click("#scheme-switch"); await page.waitForTimeout(200);
const darkBtns = await page.$$(".m3-menu-item");
for (const b of darkBtns) { const t = await b.innerText().catch(()=> ""); if (/深色|Dark/i.test(t)) { await b.click(); break; } }
await page.waitForTimeout(500);
console.log("events during toggle:", JSON.stringify(events));
events.length = 0;
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1200);
console.log("events during nav:", JSON.stringify(events), "url:", page.url());
console.log("post-nav dark:", await page.evaluate(() => document.documentElement.classList.contains("dark")));
await browser.close();
