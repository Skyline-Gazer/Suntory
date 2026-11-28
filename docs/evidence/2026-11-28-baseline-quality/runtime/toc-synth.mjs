import { chromium } from "/home/ian/workspace/Suntory-verify-26/node_modules/@playwright/test/index.mjs";
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = [];
p.on("pageerror", e => errs.push(String(e)));
await p.addInitScript(() => {
  window.__push = 0;
  const push = history.pushState.bind(history);
  history.pushState = (...a) => { window.__push++; return push(...a); };
  window.__listeners = [];
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t, h, o) {
    if (this instanceof Element && this.id === "toc" && t === "click") {
      window.__listeners.push(this);
    }
    return add.call(this, t, h, o);
  };
});
await p.goto("http://127.0.0.1:4321/posts/markdown/", { waitUntil: "load" });
await p.waitForTimeout(1000);
const r = await p.evaluate(async () => {
  const before = { push: window.__push, listeners: window.__listeners.length };
  const ghost = document.createElement("table-of-contents");
  document.body.appendChild(ghost);
  ghost.remove();
  await new Promise(r => setTimeout(r, 500));
  const mid = { push: window.__push, listeners: window.__listeners.length, connected: [...window.__listeners].map(n => n.isConnected) };
  const link = document.querySelector("#toc a[href^='#']");
  const click = link ? (link.click(), true) : false;
  await new Promise(r => setTimeout(r, 300));
  return { before, mid, click, after: { push: window.__push, listeners: window.__listeners.length } };
});
console.log(JSON.stringify({ r, errs }, null, 2));
await b.close();
