import { chromium } from "@playwright/test";
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto("http://127.0.0.1:4391/", { waitUntil: "networkidle" });
// set dark directly like the app does, then navigate and watch dark class transitions
await page.evaluate(async () => {
  localStorage.setItem("theme", "dark");
  document.documentElement.classList.add("dark");
  document.documentElement.style.setProperty("--hue", "315");
  document.documentElement.dataset.theme = "github-dark";
});
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(900);
const states = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), dataTheme: document.documentElement.dataset.theme || null, hue: document.documentElement.style.getPropertyValue("--hue") || null }));
console.log("after nav:", JSON.stringify(states));
// now wait 3s more — does anything re-apply?
await page.waitForTimeout(3000);
console.log("after 3s:", JSON.stringify(await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), dataTheme: document.documentElement.dataset.theme || null }))));
// navigate again: does dark apply then vanish?
await page.click('a[href="/"]'); await page.waitForTimeout(900);
console.log("home nav:", JSON.stringify(await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark") }))));
await page.waitForTimeout(2500);
console.log("home 2.5s:", JSON.stringify(await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark") }))));
await browser.close();
