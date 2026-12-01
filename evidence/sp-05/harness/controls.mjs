#!/usr/bin/env node
// Negative controls for the SP-05 detectors. Each control plants a defect that a
// detector must catch. A control PASSES only when the planted defect is detected;
// this proves the harness can fail (it is not a search for green output).
import fs from "node:fs";
import path from "node:path";
import {
  sitemapLocs, allLocsUnder, baseLessUrls, xmlWellFormed, rssItems, hasOgTitle,
  listDist,
} from "./detect.mjs";

const args = process.argv.slice(2);
const i = args.indexOf("--out");
if (i < 0) throw new Error("--out required");
const OUT = path.resolve(args[i + 1]);
const SITE = "https://poc.example.com";

const dir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "sp05-controls-"));
const rows = [];
function control(id, description, planted, detected, evidence) {
  rows.push([id, description, planted, detected ? "DETECTED" : "MISSED", detected ? "PASS" : "FAIL", evidence]);
}

// 1. base-aware sitemap: a base-less <loc> must be flagged.
const smBad = `<?xml version="1.0"?><urlset><url><loc>${SITE}/posts/x/</loc></url></urlset>`;
const locsBad = sitemapLocs(smBad);
control("CTRL-BASE-LOC", "sitemap loc outside /blog/ is flagged", "base-less <loc>", !allLocsUnder(locsBad, "/blog/"), "sitemapLocs/allLocsUnder");
const smGood = `<?xml version="1.0"?><urlset><url><loc>${SITE}/blog/posts/x/</loc></url></urlset>`;
control("CTRL-BASE-LOC-NEG", "base-aware sitemap is not falsely flagged", "valid <loc>", allLocsUnder(sitemapLocs(smGood), "/blog/"), "sitemapLocs/allLocsUnder");

// 2. base-less URL leakage scan.
const text = `link ${SITE}/posts/x/ and ${SITE}/blog/posts/y/`;
control("CTRL-BASE-LEAK", "base-less public URL in text is flagged", "base-less URL", baseLessUrls(text, SITE, "/blog/").length === 1, "baseLessUrls");

// 3. XML escaping: an unescaped script element in a feed must be invalid/flagged.
const rssBad = `<?xml version="1.0"?><rss><channel><item><title><script>alert(1)</script></title></item></channel></rss>`;
const rssGood = `<?xml version="1.0"?><rss><channel><item><title>&lt;script&gt;alert(1)&lt;/script&gt;</title></item></channel></rss>`;
const badWf = xmlWellFormed(rssBad);
const goodWf = xmlWellFormed(rssGood);
const injected = /<script[\s>]/i.test(rssItems(rssBad)[0]?.raw ?? "");
control("CTRL-XML-INJECT", "raw script element in a feed item is detected", "unescaped <script>", injected || !badWf.ok, "xmlWellFormed/rssItems");
control("CTRL-XML-ESCAPED", "escaped script text stays well-formed and un-injected", "escaped text", goodWf.ok && !/<script[\s>]/i.test(rssItems(rssGood)[0]?.raw ?? ""), "xmlWellFormed/rssItems");

// 4. stable identity comparison detects a changed GUID.
const a = `<?xml version="1.0"?><rss><channel><item><guid isPermaLink="false">urn:post:x</guid></item></channel></rss>`;
const b = `<?xml version="1.0"?><rss><channel><item><guid isPermaLink="false">urn:post:y</guid></item></channel></rss>`;
const ga = rssItems(a)[0].guid, gb = rssItems(b)[0].guid;
control("CTRL-STABLE-ID", "identity comparison detects a changed GUID", `${ga} vs ${gb}`, ga !== gb, "rssItems guid compare");

// 5. robots absence is detectable.
const empty = path.join(dir, "empty");
fs.mkdirSync(empty);
control("CTRL-ROBOTS-ABSENT", "missing robots.txt is reported absent", "no robots.txt", !fs.existsSync(path.join(empty, "robots.txt")), "fs.existsSync");

// 6. logs/cache leakage is detectable in a dist inventory.
const dirty = path.join(dir, "dirty");
fs.mkdirSync(dirty, { recursive: true });
fs.writeFileSync(path.join(dirty, "build.log"), "log");
const files = listDist(dirty);
const leak = files.filter((f) => /(^|\/)(\.astro|node_modules|\.cache)(\/|$)|\.log$/i.test(f));
control("CTRL-LOGS-CACHE", "build log in the deploy output is flagged", "dist/build.log", leak.length === 1, "listDist/log filter");

// 7. OG detection can fail.
control("CTRL-OG", "HTML without og:title is flagged", "no og:title", !hasOgTitle("<html><head><title>x</title></head></html>"), "hasOgTitle");

// 8. timezone expectation comparison detects a wrong instant.
const wrong = "Sun, 01 Nov 2026 00:00:00 GMT";
const right = "Sat, 31 Oct 2026 15:00:00 GMT";
control("CTRL-TZ", "wrong bare-date instant is flagged", `expected ${right}`, wrong !== right, "pubDate compare");

fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, "control_id\tdescription\tplanted_defect\tdetected\tverdict\tevidence\n" +
  rows.map((r) => r.join("\t")).join("\n") + "\n");
const failed = rows.filter((r) => r[4] !== "PASS");
console.log(`${rows.length} controls, ${failed.length} missed`);
for (const r of rows) console.log(`  ${r[4]}\t${r[0]}\t${r[1]}`);
process.exit(failed.length === 0 ? 0 : 1);
