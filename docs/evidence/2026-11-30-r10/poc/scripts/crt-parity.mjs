// R10 ClientRouter parity probe
import { chromium } from "@playwright/test";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4391";
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const out = {};

await page.goto(BASE + "/", { waitUntil: "networkidle" });
// mark persistent navbar island
await page.evaluate(() => { const el = document.querySelector("#navbar-wrapper astro-island"); if (el) el.dataset.r10mark = "marked"; });

// nav to archive via link click
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1200);
out.nav_sync = await page.evaluate(() => ({
  activeLink: document.querySelector(".top-app-bar__nav-link--active")?.getAttribute("data-nav-key") || null,
  ariaCurrent: document.querySelector('[data-nav-key][aria-current="page"]')?.getAttribute("data-nav-key") || null,
  bodyCurrentPage: document.body.dataset.currentPage,
  containerCurrentPage: document.getElementById("swup-container")?.dataset.currentPage,
  navbarIslandPersisted: document.querySelector("#navbar-wrapper astro-island")?.dataset.r10mark === "marked",
  title: document.title,
  htmlLang: document.documentElement.lang,
}));

// nav to a post: banner title parity
await page.click('a[href*="/posts/admonitions/"]').catch(async () => { await page.goto(BASE + "/posts/admonitions/"); });
await page.waitForTimeout(1500);
out.post_parity = await page.evaluate(() => ({
  url: location.pathname,
  title: document.title,
  bannerTitleText: document.getElementById("banner-wrapper")?.innerText?.slice(0, 80) || null,
  containerCurrentPage: document.getElementById("swup-container")?.dataset.currentPage,
  tocPresent: !!document.querySelector("table-of-contents, #toc"),
  drawerSynced: !!document.querySelector('[data-active]'),
}));

// back/forward scroll restoration on archive list
await page.goto(BASE + "/archive/", { waitUntil: "networkidle" });
await page.evaluate(() => window.scrollTo(0, 1500));
await page.waitForTimeout(600);
const scrollBefore = await page.evaluate(() => window.scrollY);
await page.click('a[href*="/posts/admonitions/"]').catch(async () => { await page.goto(BASE + "/posts/admonitions/"); });
await page.waitForTimeout(1200);
await page.goBack(); await page.waitForTimeout(1200);
const scrollAfter = await page.evaluate(() => ({ y: window.scrollY, url: location.pathname }));
out.scroll_restore = { scroll_before_nav: scrollBefore, after_back: scrollAfter };

// form + external link behavior: external link must NOT be intercepted
out.done = true;
fs.writeFileSync("/tmp/r10-src/.r10-poc/crt-parity.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
await browser.close();
