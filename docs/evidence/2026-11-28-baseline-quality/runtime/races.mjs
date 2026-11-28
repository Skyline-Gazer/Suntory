import { chromium } from "/home/ian/workspace/Suntory-verify-26/node_modules/@playwright/test/index.mjs";
const BASE = "http://127.0.0.1:4321";
const b = await chromium.launch({ channel: "chrome", headless: true });
const out = {};

// code tree: second distinct tree opened while first closes
{
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.goto(BASE + "/posts/markdown-enhancements/", { waitUntil: "load" });
  await p.waitForTimeout(800);
  const trees = p.locator(".custom-md .m3-code-tree");
  const n = await trees.count();
  await trees.nth(0).locator(".m3-code-tree__expand-btn").click();
  await p.locator("dialog.m3-code-tree-dialog").waitFor({ state: "visible" });
  await p.keyboard.press("Escape");
  await p.waitForTimeout(50);
  let clicked2 = false;
  if (n > 1) { await trees.nth(1).locator(".m3-code-tree__expand-btn").click({ force: true }).catch(()=>{}); clicked2 = true; }
  await p.waitForTimeout(1200);
  const mid = await p.evaluate(() => ({
    dialogs: document.querySelectorAll("dialog.m3-code-tree-dialog").length,
    open: [...document.querySelectorAll("dialog.m3-code-tree-dialog")].map(d => d.open),
    overflow: getComputedStyle(document.body).overflow,
    treesInDialog: document.querySelectorAll("dialog.m3-code-tree-dialog .m3-code-tree").length,
  }));
  await p.keyboard.press("Escape");
  await p.waitForTimeout(600);
  const after = await p.evaluate(() => ({
    dialogs: document.querySelectorAll("dialog.m3-code-tree-dialog").length,
    open: [...document.querySelectorAll("dialog.m3-code-tree-dialog")].map(d => d.open),
    overflow: getComputedStyle(document.body).overflow,
  }));
  out.codeTreeSecond = { n, clicked2, mid, after };
  await p.close();
}

// TOC: B loaded, navigate C before B's 300ms timer fires
{
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.addInitScript(() => {
    window.__push = 0;
    const push = history.pushState.bind(history);
    history.pushState = (...a) => { window.__push++; return push(...a); };
    window.__bound = 0;
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (t, h, o) {
      if (this instanceof Element && this.id === "toc" && t === "click") window.__bound++;
      return add.call(this, t, h, o);
    };
  });
  await p.goto(BASE + "/posts/markdown/", { waitUntil: "load" });
  await p.waitForFunction(() => !!window.swup);
  const B = "/posts/markdown-extended/";
  const C = "/posts/markdown-enhancements/";
  await p.evaluate(({ B, C }) => {
    window.swup.hooks.on("content:replace", () => {
      if (location.pathname === B) {
        setTimeout(() => window.swup.navigate(C), 0);
      }
    }, { once: false });
  }, { B, C });
  await p.evaluate((B) => window.swup.navigate(B), B);
  await p.waitForTimeout(2500);
  const before = await p.evaluate(() => ({ url: location.pathname, bound: window.__bound, push: window.__push }));
  const link = p.locator("#toc a[href^='#']").first();
  let clicked = false;
  if (await link.count()) { await link.click(); clicked = true; }
  await p.waitForTimeout(500);
  const after = await p.evaluate(() => ({ url: location.pathname, bound: window.__bound, push: window.__push }));
  out.tocFast = { before, after, clicked, pushDelta: after.push - before.push };
  await p.close();
}

console.log(JSON.stringify(out, null, 2));
await b.close();
