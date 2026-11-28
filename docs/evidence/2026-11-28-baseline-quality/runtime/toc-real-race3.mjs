import { chromium } from "/home/ian/workspace/Suntory-verify-26/node_modules/@playwright/test/index.mjs";
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.addInitScript(() => {
  window.__pushes = 0;
  const orig = history.pushState.bind(history);
  history.pushState = (...a) => { window.__pushes++; return orig(...a); };
});
const out=[];
for (const [from,to] of [["/posts/guide/","/posts/markdown-enhancements/"],["/posts/markdown-enhancements/","/posts/guide/"]]) {
 await p.goto("http://127.0.0.1:4321"+from, { waitUntil: "domcontentloaded" });
 const ok = await p.evaluate((u)=>{ const a=document.createElement('a'); a.href=u; a.textContent='x'; a.style.cssText='position:fixed;top:0;left:0;z-index:99999'; document.body.appendChild(a); a.click(); return true; }, to);
 await p.waitForTimeout(1300);
 const url = await p.evaluate(()=>location.pathname);
 const toc = p.locator('#toc a[href^="#"]').first();
 await p.evaluate(()=>{window.__pushes=0});
 if (await toc.count()) { await toc.click(); await p.waitForTimeout(200); }
 out.push({from,to,url,pushes:await p.evaluate(()=>window.__pushes),hash:await p.evaluate(()=>location.hash)});
}
console.log(JSON.stringify(out,null,2));
await b.close();
