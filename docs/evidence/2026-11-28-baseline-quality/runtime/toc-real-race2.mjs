import { chromium } from "/home/ian/workspace/Suntory-verify-26/node_modules/@playwright/test/index.mjs";
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.addInitScript(() => {
  window.__pushes = 0;
  const orig = history.pushState.bind(history);
  history.pushState = (...a) => { window.__pushes++; return orig(...a); };
});
await p.goto("http://127.0.0.1:4321/posts/guide/", { waitUntil: "domcontentloaded" });
const link = p.locator('#toc a[href*="/posts/"], a[href="/posts/"]').first();
const href = await link.getAttribute('href').catch(()=>null);
await p.goto("http://127.0.0.1:4321/posts/guide/", { waitUntil: "domcontentloaded" });
// navigate via client router immediately
const nav = p.locator('a[href="/posts/"]').first();
await nav.click({ timeout: 2000 }).catch(e=>{});
await p.waitForTimeout(1500);
const postLinks = await p.locator('a[href^="/posts/"]').evaluateAll(a=>a.slice(0,5).map(x=>x.getAttribute('href')));
const results=[];
for (const h of postLinks) {
  if (h === '/posts/') continue;
  await p.goto("http://127.0.0.1:4321"+h, { waitUntil: "domcontentloaded" });
  const other = await p.locator('a[href^="/posts/"]').evaluateAll(a=>a.map(x=>x.getAttribute('href')).find(x=>x!==h && x!==location.pathname && !x.endsWith('/')));
  if (!other) continue;
  await p.goto("http://127.0.0.1:4321"+h, { waitUntil: "domcontentloaded" });
  await p.locator(`#toc a[href^="#"]`).first().waitFor({ timeout: 2000 }).catch(()=>{});
  await p.evaluate((u)=>{ const a=document.createElement('a'); a.href=u; a.id='__race'; a.textContent='x'; document.body.appendChild(a); a.click(); }, other);
  await p.waitForTimeout(1200);
  await p.evaluate(()=>{window.__pushes=0});
  const toc = p.locator('#toc a[href^="#"]').first();
  if (await toc.count()) { await toc.click(); await p.waitForTimeout(200); }
  results.push({from:h, to: other, url: await p.evaluate(()=>location.pathname), pushes: await p.evaluate(()=>window.__pushes)});
}
console.log(JSON.stringify({href, results}, null, 2));
await b.close();
