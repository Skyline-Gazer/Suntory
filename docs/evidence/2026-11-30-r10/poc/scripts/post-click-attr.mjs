import { chromium } from "@playwright/test";
const BASE = "http://127.0.0.1:4391";
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext(); const page = await ctx.newPage();
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(900);
const c1 = await (async () => { const s = await page.context().newCDPSession(page); const { result } = await s.send("Runtime.evaluate", { expression: "document" }); const { listeners } = await s.send("DOMDebugger.getEventListeners", { objectId: result.objectId }); await s.detach(); return listeners.filter(l => l.type === "click").length; })();
await page.click('a[href*="/posts/admonitions/"]'); await page.waitForTimeout(1400);
const s = await page.context().newCDPSession(page);
const { result } = await s.send("Runtime.evaluate", { expression: "document" });
const { listeners } = await s.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
const clicks = listeners.filter(l => l.type === "click");
await s.detach();
console.log("archive clicks:", c1, "post clicks:", clicks.length);
// Try to get function location for each click handler
for (const l of clicks) {
  try {
    const props = await s.send("Runtime.getProperties", { objectId: l.handler.objectId, returnByValue: false });
    const loc = props.internalProperties?.find(p => p.name === "[[FunctionLocation]]");
    // fall back: use Debugger to resolve script by handler evaluation
    console.log("handler:", l.handler.className, l.handler.description ? l.handler.description.slice(0,80).replace(/\s+/g," ") : "(native)");
  } catch (e) { console.log("handler: <err>", e.message?.slice(0,60)); }
}
await browser.close();
