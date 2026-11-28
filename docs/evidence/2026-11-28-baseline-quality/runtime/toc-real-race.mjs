import { chromium } from "/home/ian/workspace/Suntory-verify-26/node_modules/@playwright/test/index.mjs";
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.addInitScript(() => {
  window.__pushes = 0;
  const orig = history.pushState.bind(history);
  history.pushState = (...a) => { window.__pushes++; return orig(...a); };
});
await p.goto("http://127.0.0.1:4321/", { waitUntil: "domcontentloaded" });
// click a post link as soon as it exists, inside first 300ms
const link = p.locator('a[href*="/posts/"]').first();
await link.click({ timeout: 3000 }).catch(()=>{});
await p.waitForTimeout(1500);
const state = await p.evaluate(() => ({
  url: location.pathname,
  toc: !!document.querySelector("#toc"),
  listeners: window.__listeners ?? null,
}));
const tocLink = p.locator("#toc a[href^='#']").first();
if (await tocLink.count()) {
  await p.evaluate(() => { window.__pushes = 0; });
  await tocLink.click();
  await p.waitForTimeout(250);
  state.pushes = await p.evaluate(() => window.__pushes);
  state.hash = await p.evaluate(() => location.hash);
}
console.log(JSON.stringify(state));
await b.close();
