import { chromium } from "/home/ian/workspace/Suntory-verify-26/node_modules/@playwright/test/index.mjs";
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on("pageerror", e => errs.push(String(e)));
await p.goto("http://127.0.0.1:4321/posts/markdown-enhancements/", { waitUntil: "load" });
await p.waitForTimeout(800);
const n = await p.locator(".custom-md .m3-code-tree").count();
await p.locator(".custom-md .m3-code-tree").nth(0).locator(".m3-code-tree__expand-btn").click();
await p.locator("dialog.m3-code-tree-dialog").waitFor({ state: "visible" });
await p.keyboard.press("Escape");
await p.waitForTimeout(50);
const second = await p.evaluate(() => {
  const btns = [...document.querySelectorAll(".m3-code-tree__expand-btn")];
  const outside = btns.filter(b => !b.closest("dialog.m3-code-tree-dialog"));
  if (!outside[0]) return false;
  outside[0].click();
  return true;
});
await p.waitForTimeout(1200);
const mid = await p.evaluate(() => ({
  dialogs: [...document.querySelectorAll("dialog.m3-code-tree-dialog")].map(d => ({ open: d.open, cls: d.className, trees: d.querySelectorAll(".m3-code-tree").length })),
  overflow: getComputedStyle(document.body).overflow,
  active: !!document.querySelector("dialog.m3-code-tree-dialog"),
}));
await p.keyboard.press("Escape");
await p.waitForTimeout(700);
const after = await p.evaluate(() => ({
  dialogs: [...document.querySelectorAll("dialog.m3-code-tree-dialog")].map(d => d.open),
  overflow: getComputedStyle(document.body).overflow,
}));
console.log(JSON.stringify({ n, second, mid, after, errs }, null, 2));
await b.close();
