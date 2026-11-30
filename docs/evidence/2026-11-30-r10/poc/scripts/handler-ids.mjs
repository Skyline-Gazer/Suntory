// R10: identify leaking listener handlers by source snippet
import { chromium } from "@playwright/test";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4390";

async function handlers(page, type) {
  const session = await page.context().newCDPSession(page);
  const { result } = await session.send("Runtime.evaluate", { expression: "document" });
  const { listeners } = await session.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
  const out = [];
  for (const l of listeners.filter(l => l.type === type)) {
    let src = "";
    try {
      const props = await session.send("Runtime.getProperties", { objectId: l.handler.objectId, returnByValue: false });
      src = "";
    } catch { src = "?"; }
    out.push((l.handler?.description || "?").replace(/\s+/g, " ").slice(0, 110));
  }
  await session.detach();
  return out;
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const beforeCR = await handlers(page, "swup:content:replace");
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1200);
const afterCR = await handlers(page, "swup:content:replace");

// count identical snippets
const tally = (arr) => { const m = {}; for (const s of arr) m[s] = (m[s] || 0) + 1; return m; };
console.log("BEFORE content:replace handlers:"); console.log(JSON.stringify(tally(beforeCR), null, 1));
console.log("AFTER (+2):"); console.log(JSON.stringify(tally(afterCR), null, 1));
fs.writeFileSync("/tmp/r10-src/.r10-poc/handler-snippets.json", JSON.stringify({ beforeCR: tally(beforeCR), afterCR: tally(afterCR) }, null, 2));
await browser.close();
