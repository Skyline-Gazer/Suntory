import { chromium } from "/home/ian/workspace/Suntory-verify-26/node_modules/@playwright/test/index.mjs";

const BASE = process.env.BASE || "http://127.0.0.1:4321";
const out = {};
const browser = await chromium.launch({ channel: "chrome", headless: true });

async function fresh(init) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => { (page.__errors ||= []).push(String(e)); });
  return { ctx, page };
}

// 1) masonry observer leak
try {
  const { ctx, page } = await fresh(() => {
    const O = window.ResizeObserver;
    window.__ro = { created: 0, disconnected: 0 };
    if (O) window.ResizeObserver = class extends O {
      constructor(cb) { super(cb); window.__ro.created++; }
      disconnect() { window.__ro.disconnected++; return super.disconnect(); }
    };
  });
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForTimeout(1200);
  const start = await page.evaluate(() => ({ ...window.__ro }));
  const steps = [];
  for (const path of ["/2/", "/", "/3/", "/"]) {
    const ok = await page.evaluate(async (p) => {
      if (!window.swup) return false;
      await window.swup.navigate(p);
      return true;
    }, path).catch(() => false);
    await page.waitForTimeout(900);
    steps.push({ path, ok, stats: await page.evaluate(() => ({ ...window.__ro })) });
  }
  out.masonry = { start, steps, after: await page.evaluate(() => ({ ...window.__ro })) };
  await ctx.close();
} catch (e) { out.masonry = { error: String(e) }; }

// 2) TOC fast-navigation double bind
try {
  const { ctx, page } = await fresh(() => {
    window.__push = 0;
    const p = history.pushState.bind(history);
    history.pushState = (...a) => { window.__push++; return p(...a); };
    window.__tocBind = { added: 0, removed: 0 };
    const add = EventTarget.prototype.addEventListener;
    const rem = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.addEventListener = function (t, h, o) {
      if (this instanceof Element && this.id === "toc" && t === "click") window.__tocBind.added++;
      return add.call(this, t, h, o);
    };
    EventTarget.prototype.removeEventListener = function (t, h, o) {
      if (this instanceof Element && this.id === "toc" && t === "click") window.__tocBind.removed++;
      return rem.call(this, t, h, o);
    };
  });
  await page.goto(BASE + "/posts/markdown/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(60);
  const nav = await page.evaluate(async () => {
    for (let i = 0; i < 20 && !window.swup; i++) await new Promise(r => setTimeout(r, 10));
    if (!window.swup) return false;
    await window.swup.navigate("/posts/markdown-extended/");
    return true;
  });
  await page.waitForTimeout(1500);
  const before = await page.evaluate(() => ({ push: window.__push, bind: window.__tocBind, href: location.href }));
  const link = page.locator("#toc a[href^='#']").first();
  let clicked = false;
  if (await link.count()) { await link.click(); clicked = true; }
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ push: window.__push, bind: window.__tocBind, href: location.href }));
  out.tocFastNav = { nav, clicked, before, after, pushDelta: after.push - before.push, errors: page.__errors || [] };
  await ctx.close();
} catch (e) { out.tocFastNav = { error: String(e) }; }

// 3) code tree modal survives swup navigation
try {
  const { ctx, page } = await fresh();
  await page.goto(BASE + "/posts/markdown-enhancements/", { waitUntil: "load" });
  await page.waitForTimeout(800);
  const expand = page.locator(".m3-code-tree__expand-btn").first();
  await expand.click();
  await page.locator("dialog.m3-code-tree-dialog").waitFor({ state: "visible" });
  const opened = await page.evaluate(() => ({
    dialogs: document.querySelectorAll("dialog.m3-code-tree-dialog").length,
    bodyOverflow: getComputedStyle(document.body).overflow,
    bodyStyle: document.body.getAttribute("style"),
  }));
  await page.evaluate(async () => { await window.swup.navigate("/"); });
  await page.waitForTimeout(1200);
  const afterNav = await page.evaluate(() => ({
    dialogs: document.querySelectorAll("dialog.m3-code-tree-dialog").length,
    bodyOverflow: getComputedStyle(document.body).overflow,
    bodyStyle: document.body.getAttribute("style"),
    heading: document.querySelector("dialog.m3-code-tree-dialog")?.textContent?.slice(0, 80),
    url: location.pathname,
  }));
  out.codeTreeCrossNav = { opened, afterNav, errors: page.__errors || [] };
  await ctx.close();
} catch (e) { out.codeTreeCrossNav = { error: String(e) }; }

// 4) code tree reopen during close animation
try {
  const { ctx, page } = await fresh();
  await page.goto(BASE + "/posts/markdown-enhancements/", { waitUntil: "load" });
  await page.waitForTimeout(800);
  const expand = page.locator(".m3-code-tree__expand-btn").first();
  await expand.click();
  await page.locator("dialog.m3-code-tree-dialog").waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(60);
  const second = page.locator("dialog.m3-code-tree-dialog .m3-code-tree__expand-btn").first();
  let secondClicked = false;
  if (await second.count()) { await second.click({ force: true }).catch(() => {}); secondClicked = true; }
  await page.waitForTimeout(1000);
  const mid = await page.evaluate(() => ({
    dialogs: document.querySelectorAll("dialog.m3-code-tree-dialog").length,
    bodyOverflow: getComputedStyle(document.body).overflow,
    openDialogs: [...document.querySelectorAll("dialog.m3-code-tree-dialog")].map(d => d.open),
  }));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  const afterEsc = await page.evaluate(() => ({
    dialogs: document.querySelectorAll("dialog.m3-code-tree-dialog").length,
    bodyOverflow: getComputedStyle(document.body).overflow,
  }));
  out.codeTreeReopen = { secondClicked, mid, afterEsc, errors: page.__errors || [] };
  await ctx.close();
} catch (e) { out.codeTreeReopen = { error: String(e) }; }

// 5) storage denied: bootstrap theme
try {
  const { ctx, page } = await fresh(() => {
    const thrower = () => { throw new DOMException("denied", "SecurityError"); };
    Object.defineProperty(window, "localStorage", { configurable: true, get: thrower });
  });
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForTimeout(800);
  out.storageDenied = await page.evaluate(() => ({
    htmlClass: document.documentElement.className,
    hue: getComputedStyle(document.documentElement).getPropertyValue("--hue").trim(),
    bannerExtend: getComputedStyle(document.documentElement).getPropertyValue("--banner-height-extend").trim(),
    theme: document.documentElement.getAttribute("data-theme"),
    errors: window.__errors || [],
  }));
  out.storageDenied.pageErrors = page.__errors || [];
  await ctx.close();
} catch (e) { out.storageDenied = { error: String(e) }; }

// 6) default network / optional feature footprint
try {
  const { ctx, page } = await fresh();
  const reqs = [];
  page.on("request", r => reqs.push(r.url()));
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForTimeout(3000);
  out.network = await page.evaluate(() => ({
    resources: performance.getEntriesByType("resource").map(r => r.name).filter(u => /meting|music|umami|waline|giscus|twikoo|pagefind/i.test(u)),
    umamiScript: !!document.querySelector('script[data-website-id]'),
    commentMount: document.querySelectorAll('[id*=comment],.comment-container,.waline,.giscus,.twikoo').length,
    musicWidget: document.querySelectorAll('[class*=music],#music-sidebar,audio').length,
    musicHtml: !!document.querySelector('#music-sidebar, .music-sidebar, [data-music-sidebar]'),
  }));
  out.network.requests = reqs.filter(u => /meting|music|umami|waline|giscus|twikoo|pagefind/i.test(u));
  out.network.errors = page.__errors || [];
  await ctx.close();
} catch (e) { out.network = { error: String(e) }; }

// 7) search race (dev returns fake data; only meaningful in prod)
try {
  const { ctx, page } = await fresh();
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  out.searchDev = await page.evaluate(() => ({
    input: !!document.getElementById("search-input"),
    panelText: document.getElementById("search-panel")?.textContent?.slice(0, 120) || null,
  }));
  await ctx.close();
} catch (e) { out.searchDev = { error: String(e) }; }

await browser.close();
console.log(JSON.stringify(out, null, 2));
