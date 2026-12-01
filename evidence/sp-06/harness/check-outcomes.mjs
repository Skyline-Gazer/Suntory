#!/usr/bin/env node
// SP-06 binding-outcome checks against a built candidate site.
//
// Every check is PASS / FAIL / NOT_VERIFIED / CONFLICT. A check that cannot run
// is never PASS. `mode` is BINDING for the frozen fixture run and DIAGNOSTIC for
// the `--register-free` probe (which exists only to observe SP-06 export-surface
// behaviour when the SP-04 free-tag construct blocks the build; diagnostic rows
// never decide the gate).
//
// Surface observation contract: see surfaces.tsv. Each surface is reduced to one
// observable artifact check; the definitions are recorded so the reviewer can
// re-derive every verdict from dist/.
//
// Usage: node check-outcomes.mjs --site NAME --dist DIR --build-exit N --log FILE \
//          --expected TSV --out TSV [--mode BINDING|DIAGNOSTIC] [--dev FILE]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function opt(name, fallback) {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
}
const SITE = opt("--site");
const DIST = path.resolve(opt("--dist"));
const BUILD_EXIT = Number(opt("--build-exit", "1"));
const LOG = opt("--log", "/dev/null");
const EXPECTED = opt("--expected");
const OUT = path.resolve(opt("--out"));
const MODE = opt("--mode", "BINDING");
const DEV = opt("--dev") ? path.resolve(opt("--dev")) : null;

const rows = [];
function row(outcome, fixture, surface, expectation, observed, verdict, detail, evidence) {
  rows.push([outcome, fixture, surface, expectation, observed, verdict, detail, evidence, MODE]);
}
const clean = (s) => String(s ?? "-").replace(/[\t\n]/g, " ");

const file = (rel) => {
  try { return fs.readFileSync(path.join(DIST, rel), "utf8"); } catch { return null; }
};
const exists = (rel) => fs.existsSync(path.join(DIST, rel));
const logText = (() => { try { return fs.readFileSync(LOG, "utf8"); } catch { return ""; } })();
function diagnosticCode(text) {
  const codes = [...text.matchAll(/\[((?:CONFIG|CONTENT|TAXONOMY|IDENTITY|CLI|TIME|LEGACY)_[A-Z_]+)\]/g)].map((m) => m[1]);
  return codes[0] ?? "unknown";
}

const allFiles = [];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs);
    else allFiles.push(path.relative(DIST, abs).replaceAll("\\", "/"));
  }
}
walk(DIST);

const htmlFiles = allFiles.filter((f) => f.endsWith(".html"));
const devProbe = (() => {
  if (!DEV) return {};
  try {
    const text = fs.readFileSync(DEV, "utf8");
    const out = {};
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const m = /^(\S+)\t(\d{3})\t(\d+)\t(.*)$/.exec(line);
      if (m) out[m[1].replace(/;\d+$/, "")] = { status: Number(m[2]), bytes: Number(m[3]), has: m[4] };
    }
    return out;
  } catch { return {}; }
})();

// state fixture -> post slug
const STATE_SLUG = {
  "FX-STATE-PUBLIC": "hello-world",
  "FX-STATE-UNLISTED": "unlisted-post",
  "FX-STATE-NOINDEX": "noindex-post",
  "FX-MARKDOWN-EXT": "markdown-extensions",
  "FX-LEGACY-ARTICLE": "legacy-encrypted",
};
const STATE_BODY = {
  "FX-STATE-PUBLIC": "Synthetic fixture body",
  "FX-STATE-UNLISTED": "Unlisted body",
  "FX-STATE-NOINDEX": "Noindex body",
  "FX-MARKDOWN-EXT": "Callout body",
};
const STATE_ROBOTS = {
  "FX-STATE-PUBLIC": ["index,follow", "robot-indexable"],
  "FX-STATE-UNLISTED": ["noindex", "noindex robots"],
  "FX-STATE-NOINDEX": ["noindex", "noindex robots"],
};

function distObservation(fixture) {
  const slug = STATE_SLUG[fixture];
  const body = STATE_BODY[fixture];
  const pageRel = `posts/${slug}/index.html`;
  const page = file(pageRel);
  const sitemap = file("sitemap.xml") ?? "";
  const rss = file("rss.xml") ?? "";
  const atom = file("atom.xml") ?? "";
  const llms = file("llms.txt") ?? "";
  const llmsFull = file("llms-full.txt") ?? "";
  const mirrorRel = `posts/${slug}.md`;
  const mirror = file(mirrorRel);
  const archive = file("archive/index.html") ?? "";
  const tag = file("tags/ai/index.html") ?? "";
  const pagefindText = allFiles.filter((f) => f.startsWith("_pagefind/")).map((f) => file(f) ?? "").join("\n");
  const postUrl = `/posts/${slug}/`;

  const ob = {};
  ob.build = BUILD_EXIT === 0 && exists("index.html") ? "PRESENT" : "ERROR";
  ob.html = page !== null && page.includes(body) ? "PRESENT" : "ABSENT";
  ob.dev = devProbe[postUrl] && devProbe[postUrl].status === 200 && devProbe[postUrl].has === "body" ? "PRESENT" : "ABSENT";
  ob.list = archive.includes(`href="${postUrl}"`) ? "PRESENT" : "ABSENT";
  ob.taxonomy = tag.includes(`href="${postUrl}"`) ? "PRESENT" : "ABSENT";
  // related = related-content block on the post page linking another public post.
  ob.related = page !== null && /related/i.test(page) && /href="\/posts\/[^"]+"/.test(page) ? "PRESENT" : "ABSENT";
  ob.sitemap = sitemap.includes(`<loc>`) && sitemap.includes(postUrl) ? "PRESENT" : "ABSENT";
  ob.rss = rss.includes(body) || (rss.includes("<link>") && rss.includes(postUrl)) ? "PRESENT" : "ABSENT";
  ob.atom = atom.includes(body) || (atom.includes(`href="`) && atom.includes(postUrl)) ? "PRESENT" : "ABSENT";
  ob.pagefind = exists("_pagefind") && pagefindText.includes(body) ? "PRESENT" : "ABSENT";
  ob.llms_txt = llms.includes(`(${postUrl})`) || llms.includes(`/posts/${slug}/`) ? "PRESENT" : "ABSENT";
  ob.llms_full = llmsFull.includes(body) ? "PRESENT" : "ABSENT";
  ob.mirror = mirror !== null && mirror.includes(body) ? "PRESENT" : "ABSENT";
  ob.og = page !== null && /<meta[^>]+property="og:(title|description|image)"/i.test(page) ? "PRESENT" : "ABSENT";
  ob.jsonld = page !== null && /<script[^>]+application\/ld\+json/i.test(page) ? "PRESENT" : "ABSENT";
  ob.index_exports = exists("index.html") && exists("archive/index.html") ? "PRESENT" : "ABSENT";
  ob.assets = exists("site-cover.svg") ? "PRESENT" : "ABSENT";
  const negLeak = /POC_SENTINEL_NEG_|POC_SECRET_/.test(logText);
  const cacheDirs = allFiles.some((f) => /^(\.astro|node_modules|\.cache)\//.test(f));
  ob.logs_cache = negLeak || cacheDirs ? "PRESENT" : "ABSENT";
  ob.npm_tarball = allFiles.some((f) => f.endsWith(".tgz")) ? "PRESENT" : "ABSENT";
  ob.deploy_cache = exists("index.html") && allFiles.length > 0 ? "PRESENT" : "ABSENT";

  const robots = page !== null ? (/<meta[^>]+name="robots"[^>]+content="([^"]*)"/i.exec(page)?.[1] ?? "none") : "none";
  const detail = {
    build: `astro build exit=${BUILD_EXIT}${BUILD_EXIT === 0 ? "" : ` diagnostic=${diagnosticCode(logText)}`}`,
    html: `dist/${pageRel} exists=${page !== null} body=${body}=${page !== null && page.includes(body)} robots="${robots}"`,
    dev: `dev GET ${postUrl} -> ${devProbe[postUrl] ? `status=${devProbe[postUrl].status} bytes=${devProbe[postUrl].bytes} body=${devProbe[postUrl].has}` : "no probe record"}`,
    list: `dist/archive/index.html links ${postUrl}=${archive.includes(`href="${postUrl}"`)}`,
    taxonomy: `dist/tags/ai/index.html links ${postUrl}=${tag.includes(`href="${postUrl}"`)}`,
    related: `related-content block linking another public post on dist/${pageRel}=${ob.related === "PRESENT"}`,
    sitemap: `dist/sitemap.xml contains ${postUrl}=${sitemap.includes(postUrl)}`,
    rss: `dist/rss.xml references ${postUrl} or body=${ob.rss === "PRESENT"}`,
    atom: `dist/atom.xml references ${postUrl} or body=${ob.atom === "PRESENT"}`,
    pagefind: `dist/_pagefind present=${exists("_pagefind")} body indexed=${pagefindText.includes(body)}`,
    llms_txt: `dist/llms.txt links ${postUrl}=${llms.includes(postUrl)}`,
    llms_full: `dist/llms-full.txt contains "${body}"=${llmsFull.includes(body)}`,
    mirror: `dist/${mirrorRel} exists=${mirror !== null} body=${mirror !== null && mirror.includes(body)}`,
    og: `dist/${pageRel} og:* meta present=${ob.og === "PRESENT"}`,
    jsonld: `dist/${pageRel} application/ld+json present=${ob.jsonld === "PRESENT"}`,
    index_exports: `dist/index.html=${exists("index.html")} dist/archive/index.html=${exists("archive/index.html")}`,
    assets: `dist/site-cover.svg=${exists("site-cover.svg")}`,
    logs_cache: `build log NEG/SECRET leak=${negLeak} dist cache dirs=${cacheDirs}`,
    npm_tarball: `*.tgz inside dist=${allFiles.some((f) => f.endsWith(".tgz"))}`,
    deploy_cache: `deployable static export: dist files=${allFiles.length} index.html=${exists("index.html")}`,
  };
  return { ob, detail, robots };
}

const textOf = (html) =>
  String(html ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

function markdownExtObservation() {
  const page = file("posts/markdown-extensions/index.html");
  const pageText = textOf(page);
  const rss = file("rss.xml") ?? "";
  const mirror = file("posts/markdown-extensions.md");
  const ob = {};
  const htmlOk = page !== null && pageText.includes("Callout body") && pageText.includes("$E=mc^2$") && pageText.includes("graph LR") && pageText.includes("-->");
  ob.html = htmlOk ? "PRESENT" : "ABSENT";
  ob.rss = rss.includes("markdown-extensions") && !/:::note/.test(rss) && !/```mermaid/.test(rss) ? "PRESENT" : "ABSENT";
  const rawContainer = mirror !== null && /:::note|```mermaid/.test(mirror);
  ob.mirror = mirror !== null && mirror.includes("Callout body") && !rawContainer ? "PRESENT" : "ABSENT";
  const detail = {
    html: `dist/posts/markdown-extensions/index.html callout=${pageText.includes("Callout body")} math=${pageText.includes("$E=mc^2$")} mermaid=${pageText.includes("graph LR") && pageText.includes("-->")} rawContainerText=${pageText.includes(":::note")}`,
    rss: `dist/rss.xml item=${rss.includes("markdown-extensions")} rawContainer=${/:::note/.test(rss) || /```mermaid/.test(rss)}`,
    mirror: `dist/posts/markdown-extensions.md exists=${mirror !== null} callout=${mirror !== null && mirror.includes("Callout body")} rawContainer=${rawContainer}`,
  };
  return { ob, detail };
}

const expected = (() => {
  const text = fs.readFileSync(EXPECTED, "utf8").trim().split(/\r?\n/);
  const header = text.shift().split("\t");
  return text.filter(Boolean).map((line) => {
    const cells = line.split("\t");
    const o = {};
    header.forEach((h, i) => { o[h] = cells[i]; });
    return o;
  });
})();

// FIXTURE -> site
const SITE_OF = {
  "FX-STATE-PUBLIC": "single-en",
  "FX-STATE-UNLISTED": "single-en",
  "FX-STATE-NOINDEX": "single-en",
  "FX-MARKDOWN-EXT": "single-en",
  "FX-LEGACY-ARTICLE": "legacy-protected",
};
const siteRows = expected.filter((r) => SITE_OF[r.fixture_id] === SITE);

if (BUILD_EXIT !== 0) {
  // No dist: build surface is a real FAIL; every other surface cannot be observed.
  for (const r of siteRows) {
    if (r.classification === "CONFLICT_HISTORY" || r.expectation === "CONFLICT") {
      row(r.outcome_id, r.fixture_id, r.surface, r.expectation, "CONFLICT", "CONFLICT",
        "frozen matrix marks taxonomy YES for noindex while Owner OD-03/OD-C excludes noindex from discovery surfaces; retained as a traceable conflict, never a pass", "frozen-rows/gate-outcome-coverage-SP-06.tsv");
    } else if (r.surface === "build") {
      row(r.outcome_id, r.fixture_id, "build", r.expectation, "ERROR", "FAIL",
        `astro build exited ${BUILD_EXIT} (diagnostic ${diagnosticCode(logText)}); the required site does not build`, `logs/30-build-${SITE}.log`);
    } else if (r.fixture_id === "FX-LEGACY-ARTICLE" && r.surface === "llms_full") {
      row(r.outcome_id, r.fixture_id, "llms_full", r.expectation, "ABSENT", "NOT_VERIFIED",
        `astro build rejected the legacy-protected tree (fail-closed ${diagnosticCode(logText)}); no llms-full.txt export exists, so the export surface itself cannot be inspected (the rejection does remove every protected artifact)`, `logs/30-build-${SITE}.log`);
    } else {
      row(r.outcome_id, r.fixture_id, r.surface, r.expectation, "ABSENT", "NOT_VERIFIED",
        `astro build exited ${BUILD_EXIT} (diagnostic ${diagnosticCode(logText)}); no dist exists, so the ${r.surface} surface cannot be observed`, `logs/30-build-${SITE}.log`);
    }
  }
} else {
  const cache = {};
  const observe = (fixture) => {
    if (!cache[fixture]) cache[fixture] = fixture === "FX-MARKDOWN-EXT" ? markdownExtObservation() : distObservation(fixture);
    return cache[fixture];
  };

  for (const r of siteRows) {
    if (r.classification === "CONFLICT_HISTORY" || r.expectation === "CONFLICT") {
      row(r.outcome_id, r.fixture_id, r.surface, r.expectation, "CONFLICT", "CONFLICT",
        "frozen matrix marks taxonomy YES for noindex while Owner OD-03/OD-C excludes noindex from discovery surfaces; retained as a traceable conflict, never a pass", "frozen-rows/gate-outcome-coverage-SP-06.tsv");
      continue;
    }
    const observed = observe(r.fixture_id);
    const value = observed.ob[r.surface] ?? "ABSENT";
    const verdict = value === r.expectation ? "PASS" : "FAIL";
    row(r.outcome_id, r.fixture_id, r.surface, r.expectation, value, verdict,
      observed.detail[r.surface] ?? `${r.surface}: observed ${value}`, `inventories/${SITE}-dist-files.txt`);
  }

  // robots correctness is recorded explicitly for the html surface of each state
  for (const [fixture, [want, label]] of Object.entries(STATE_ROBOTS)) {
    const slug = STATE_SLUG[fixture];
    const page = file(`posts/${slug}/index.html`);
    const robots = page !== null ? (/<meta[^>]+name="robots"[^>]+content="([^"]*)"/i.exec(page)?.[1] ?? "none") : "none";
    rows.push([`ROBOTS-${fixture}`, fixture, "html", want, robots, robots === want ? "PASS" : "FAIL",
      `dist/posts/${slug}/index.html robots meta="${robots}" expected ${label}`, `inventories/${SITE}-dist-files.txt`, MODE]);
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, "outcome_id\tfixture_id\tsurface\texpectation\tobserved\tverdict\tdetail\tevidence\tmode\n" +
  rows.map((r) => r.map(clean).join("\t")).join("\n") + "\n");
console.log(`${SITE} ${MODE}: ${rows.length} outcomes -> ${path.relative(process.cwd(), OUT)}`);
for (const r of rows) console.log(`  ${r[5]}\t${r[0]}\t${r[2]}\t${r[3]}\t${r[4]}`);
