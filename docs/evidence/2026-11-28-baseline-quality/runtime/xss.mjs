import { chromium } from "/home/ian/workspace/Suntory-verify-26/node_modules/@playwright/test/index.mjs";
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage();
const errors = [];
p.on("pageerror", e => errors.push(String(e)));
await p.goto("http://127.0.0.1:4398/posts/xss-demo/", { waitUntil: "load" });
await p.waitForTimeout(2500);
const r = await p.evaluate(() => ({
  title: document.title,
  imgs: [...document.querySelectorAll("img[src='x']")].map(i => i.outerHTML),
  scripts: [...document.querySelectorAll("script[type='application/ld+json']")].map(s => s.textContent.slice(0, 120)),
  bodyStart: document.body.innerHTML.slice(0, 200),
}));
console.log(JSON.stringify({ r, errors }, null, 2));
await b.close();
