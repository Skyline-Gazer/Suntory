// R10 closeout — canonical 9df2a1a listener accumulation attribution (CDP handler locations).
// Isolated: static server 127.0.0.1:4394, throwaway context, headless Chromium.
// Runs 3 post<->archive cycles, then groups document/window listeners by
// (event type, script identity, line:col) and reports before/after deltas with the
// function's source context so each accumulating registration can be attributed.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import { createHash } from "node:crypto";

const BASE = "http://127.0.0.1:4394";
const POST = "/posts/code-examples/";
const ARCHIVE_SEL = 'a.category-pill[href="/archive/"]';
const OUT = process.argv[2] || "results-canonical-attribution.json";

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const session = await ctx.newCDPSession(page);
const scripts = new Map();
const sources = new Map();
await session.send("Debugger.enable");
session.on("Debugger.scriptParsed", (e) => {
  scripts.set(e.scriptId, { url: e.url, startLine: e.startLine, startColumn: e.startColumn });
});

async function getSource(id) {
  if (sources.has(id)) return sources.get(id);
  try {
    const { scriptSource } = await session.send("Debugger.getScriptSource", { scriptId: id });
    sources.set(id, scriptSource);
    return scriptSource;
  } catch {
    sources.set(id, "");
    return "";
  }
}

function offsetOf(src, line, col) {
  let off = 0;
  for (let i = 0; i < line; i++) {
    const n = src.indexOf("\n", off);
    if (n < 0) return src.length;
    off = n + 1;
  }
  return Math.min(src.length, off + col);
}

async function snapshot(expr) {
  const { result } = await session.send("Runtime.evaluate", { expression: expr });
  const { listeners } = await session.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
  const rows = [];
  for (const l of listeners) {
    const info = l.scriptId ? scripts.get(l.scriptId) : null;
    let loc = "native";
    let hash = "native";
    let context = "";
    if (l.scriptId) {
      const src = await getSource(l.scriptId);
      const url = info?.url || "inline";
      loc = `${url}:${(l.lineNumber ?? -1) + 1}:${(l.columnNumber ?? -1) + 1}`;
      hash = createHash("sha1").update(src).digest("hex").slice(0, 8);
      const off = offsetOf(src, l.lineNumber ?? 0, l.columnNumber ?? 0);
      context = src.slice(Math.max(0, off - 60), off + 110).replace(/\s+/g, " ");
    }
    rows.push({ type: l.type, loc, hash, context });
  }
  return rows;
}

function group(rows) {
  const m = new Map();
  for (const r of rows) {
    const key = `${r.type} @ ${r.loc} [src ${r.hash}]`;
    const e = m.get(key) || { n: 0, context: r.context };
    e.n++;
    m.set(key, e);
  }
  return m;
}

await page.goto(BASE + POST, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
const beforeDoc = group(await snapshot("document"));
const beforeWin = group(await snapshot("window"));

for (let i = 0; i < 3; i++) {
  await page.evaluate((s) => document.querySelector(s)?.click(), ARCHIVE_SEL);
  await page.waitForTimeout(600);
  await page.goBack().catch(() => {});
  await page.waitForTimeout(600);
}
await page.waitForTimeout(800);
const afterDoc = group(await snapshot("document"));
const afterWin = group(await snapshot("window"));

function deltas(before, after) {
  const keys = new Set([...before.keys(), ...after.keys()]);
  const rows = [];
  for (const k of keys) {
    const b = before.get(k)?.n || 0;
    const a = after.get(k)?.n || 0;
    if (a !== b) rows.push({ key: k, before: b, after: a, delta: a - b, context: (after.get(k) || before.get(k)).context });
  }
  return rows.sort((x, y) => y.delta - x.delta);
}

const out = {
  target: "canonical 9df2a1a — listener accumulation attribution after 3 post<->archive cycles",
  document: deltas(beforeDoc, afterDoc),
  window: deltas(beforeWin, afterWin),
  totals: {
    doc_before: [...beforeDoc.values()].reduce((a, b) => a + b.n, 0),
    doc_after: [...afterDoc.values()].reduce((a, b) => a + b.n, 0),
    win_before: [...beforeWin.values()].reduce((a, b) => a + b.n, 0),
    win_after: [...afterWin.values()].reduce((a, b) => a + b.n, 0),
  },
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log("WROTE", OUT);
console.log("doc total", out.totals.doc_before, "->", out.totals.doc_after, "| win", out.totals.win_before, "->", out.totals.win_after);
for (const r of out.document) console.log("DOC", r.delta > 0 ? "+" : "", r.delta, r.key, "|", r.context.slice(0, 130));
for (const r of out.window) console.log("WIN", r.delta > 0 ? "+" : "", r.delta, r.key, "|", r.context.slice(0, 130));
await browser.close();
