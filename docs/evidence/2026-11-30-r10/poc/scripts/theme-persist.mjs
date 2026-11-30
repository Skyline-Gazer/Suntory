import { chromium } from "@playwright/test";
const browser = await chromium.launch({ headless: true });
for (const [label, base] of [["SWUP","http://127.0.0.1:4390"],["CRT","http://127.0.0.1:4391"],["MPA","http://127.0.0.1:4392"],["VT","http://127.0.0.1:4393"]]) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(base + "/", { waitUntil: "networkidle" });
  // toggle to dark via the theme switch menu (#scheme-switch opens menu; dark item is 2nd button)
  await page.click("#scheme-switch");
  await page.waitForTimeout(300);
  const menuBtns = await page.$$(".m3-menu-item");
  let clicked = false;
  for (const b of menuBtns) { const t = await b.innerText().catch(()=> ""); if (/深色|Dark/i.test(t)) { await b.click(); clicked = true; break; } }
  await page.waitForTimeout(500);
  const afterToggle = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), theme: localStorage.getItem("theme"), hue: document.documentElement.style.getPropertyValue("--hue") }));
  // navigate via link click
  await page.click('a[href*="/archive/"]').catch(async () => { await page.goto(base + "/archive/"); });
  await page.waitForTimeout(1400);
  const afterNav = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), theme: localStorage.getItem("theme"), hue: document.documentElement.style.getPropertyValue("--hue"), dataTheme: document.documentElement.dataset.theme }));
  // full reload persistence
  await page.goto(base + "/about/", { waitUntil: "networkidle" });
  const afterFullLoad = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), dataTheme: document.documentElement.dataset.theme }));
  console.log(label, JSON.stringify({ clicked, afterToggle, afterNav, afterFullLoad }));
  await ctx.close();
}
await browser.close();
