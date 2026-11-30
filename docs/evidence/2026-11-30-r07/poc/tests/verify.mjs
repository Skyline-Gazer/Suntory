// R7 PoC validator — all directory paths derived from this file (no /tmp).
// Usage: POIC_BASE=blog POIC_PREFIX=1 node tests/verify.mjs [--prefix]
// Exit 0 when all checks pass; prints "N/N checks passed" for the assertion count.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL("..", import.meta.url)));
const DIST = join(ROOT, "dist");
const PREFIX = process.argv.includes("--prefix");   // D6 prefixed-default mode
const BASE = process.env.POIC_BASE ?? "";            // e.g. "blog"
const BASE_URL_PATH = BASE ? `/${BASE}` : "";
const LOC = (l) => PREFIX && l === "en" ? "en/" : (l === "ja" ? "ja/" : ""); // output dir prefix for locale
const LURL = (l) => PREFIX && l === "en" ? "/en" : (l === "en" ? "" : `/${l}`);

const results = [];
let failures = 0;
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "CHECK-FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}
function walk(d, out = []) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const all = walk(DIST);
const txt = all.filter((f) => f.endsWith(".txt"));
const mirrors = all.filter((f) => f.endsWith(".md"));
const html = all.filter((f) => f.endsWith(".html"));
const read = (p) => readFileSync(p, "utf8");
const baseUrlLine = PREFIX ? "https://example.com/" : `https://example.com${BASE_URL_PATH}/`;
const expect = {
  en: ["hello-world", "guide", "long-desc", ...Array.from({ length: 100 }, (_, i) => `scale-${String(i + 1).padStart(3, "0")}`)],
  ja: ["hello-world", "orphan-ja"],
};
// D4: three LLM-EXCLUDED but PUBLICLY PUBLISHED pages; their HTML must exist.
const LLM_EXCLUDED_PUBLIC = ["excluded-tag", "unlisted-post", "encrypted-post"];
const LLM_EXCLUDED_UNPUBLISHED = ["draft-post", "scheduled-post", "expired-post"];

// 1. No implicit language mixing, and full locale export.
for (const [locale, slugs] of Object.entries(expect)) {
  const pre = LOC(locale);
  const idx = read(join(DIST, `${pre}llms.txt`));
  const full = read(join(DIST, `${pre}llms-full.txt`));
  for (const slug of slugs) {
    check(`mirror exists ${pre}posts/${slug}/index.md`, existsSync(join(DIST, `${pre}posts/${slug}/index.md`)));
    check(`index lists ${slug}`, idx.includes(`posts/${slug}/index.md`));
    check(`aggregate lists ${slug}`, full.includes(`posts/${slug}/index.md`));
  }
  if (locale === "en") {
    check("aggregate has 100 scale bodies", (full.match(/MARKER-SCALE-BODY-\d{3}/g) || []).length === 100);
    check("aggregate has untruncated long description", /L{260} tail/.test(full));
    check("index truncates long description", idx.split("\n").find((l) => l.includes("Long Description Post")).includes("…"));
    check("aggregate boundary count == docs", (full.match(/^---$/gm) || []).length === 103);
    check("aggregate absolutizes relative links", /guide\]\(https:\/\/example\.com\/posts\/guide\/\)/.test(full));
  }
}
check("en aggregate has no ja-only article", !read(join(DIST, `${LOC("en")}llms-full.txt`)).includes("orphan-ja"));
check("ja aggregate has no en-only article", !read(join(DIST, "ja/llms-full.txt")).includes("Scale Post"));
check("en index does not list ja mirrors", !/ja\/posts/.test(read(join(DIST, `${LOC("en")}llms.txt`))));
const jaIdx = read(join(DIST, "ja/llms.txt"));
check("ja index does not list en mirrors", !/(Scale Post|Hello World|Setup Guide|Long Description)/.test(jaIdx));

// 2. D4 negative test: LLM-excluded-but-public pages keep their HTML.
for (const slug of LLM_EXCLUDED_PUBLIC) {
  const htmlPath = join(DIST, PREFIX ? "en" : "", "posts", slug, "index.html");
  check(`public HTML exists for LLM-excluded ${slug}`, existsSync(htmlPath), relative(DIST, htmlPath));
  if (existsSync(htmlPath)) {
    const s = read(htmlPath);
    check(`no markdown alternate on LLM-excluded ${slug}`, !/rel="alternate" type="text\/markdown"/.test(s));
    check(`no describedby on LLM-excluded ${slug}`, !/rel="describedby"/.test(s));
    if (slug === "encrypted-post") check("encrypted HTML has no plaintext body", !s.includes("SECRET-PLAINTEXT-BODY") && /data-encrypted-gate/.test(s));
  }
  for (const f of [...txt, ...mirrors]) check(`LLM artifacts exclude ${slug}`, !read(f).includes(slug));
  check(`no mirror for ${slug}`, !mirrors.some((f) => f.includes(`/${slug}/`)));
}
for (const slug of LLM_EXCLUDED_UNPUBLISHED) {
  check(`no LLM artifact for unpublished ${slug}`, ![...txt, ...mirrors].some((f) => read(f).includes(slug)));
}

// 3. Privacy hard gate.
for (const pat of ["SECRET-PLAINTEXT-BODY", "SECRET-PLAINTEXT-DRAFT", "password:", "passwordHint", "Future body.", "Excluded-by-tag", "encrypted description"]) {
  for (const f of [...txt, ...mirrors]) if (read(f).includes(pat)) check(`leak ${pat} in ${relative(DIST, f)}`, false);
}
check("no protected-content leaks", true);

// 4. v2.1 format + link resolution.
for (const f of txt) {
  const rel = relative(DIST, f);
  const lines = read(f).split("\n");
  check(`${rel} starts H1`, lines[0].startsWith("# "));
  check(`${rel} Base URL line`, lines.some((l) => l === `Base URL: ${baseUrlLine}`));
  check(`${rel} has H2`, lines.some((l) => l.startsWith("## ")));
  if (rel.endsWith("llms-full.txt")) {
    const canon = [...read(f).matchAll(/- Canonical source: (\S+)/g)].map((m) => m[1]);
    const mir = [...read(f).matchAll(/- Markdown mirror: (\S+)/g)].map((m) => m[1]);
    check(`${rel} document/mirror count`, canon.length > 0 && canon.length === mir.length, `${canon.length}`);
    for (const u of [...canon, ...mir]) {
      let pth = new URL(u).pathname;
      if (BASE_URL_PATH && pth.startsWith(BASE_URL_PATH)) pth = pth.slice(BASE_URL_PATH.length);
      check(`${rel} target exists`, existsSync(join(DIST, pth.replace(/^\//, ""))) || existsSync(join(DIST, pth.replace(/^\//, "") + "/index.html")));
    }
    continue;
  }
  for (const m of read(f).matchAll(/^- \[[^\]]+\]\(([^)\s]+)\)/gm)) {
    const t = m[1];
    if (/^https?:/.test(t)) continue;
    // Tokens already include base/locale segments; resolve against origin root.
    const abs = new URL(t === "." ? "" : t, "https://example.com/").pathname;
    let pth = abs;
    if (BASE_URL_PATH && pth.startsWith(BASE_URL_PATH)) pth = pth.slice(BASE_URL_PATH.length);
    let p = join(DIST, pth.replace(/^\//, ""));
    if (process.env.POIC_DEBUG) console.log("DBG", rel, t, pth, p);
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    check(`${rel} link resolves ${t}`, existsSync(p) && statSync(p).isFile());
  }
}

// 5. BOM / discovery / no stale.
for (const f of [...txt, ...mirrors]) {
  const buf = readFileSync(f);
  check(`no BOM ${relative(DIST, f)}`, !(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf));
}
const enIdx = read(join(DIST, `${LOC("en")}llms.txt`));
check("en index links full + translations", enIdx.includes("llms-full.txt") && (PREFIX || enIdx.includes("ja/llms.txt")));
check("en index lists quoted/colon title", enIdx.includes("Setup Guide: colon & quotes \"handled\""));
check("en index lists 100 CJK titles", (enIdx.match(/合成記事/g) || []).length === 100);
for (const f of html) {
  const rel = relative(DIST, f);
  if (!/posts\/.+\/index\.html|index\.html$/.test(rel) || rel.startsWith("_astro")) continue;
  const s = read(f);
  if (LLM_EXCLUDED_PUBLIC.some((slug) => rel.includes(`/${slug}/`))) continue;
  const expectLoc = rel.startsWith("ja/") ? "/ja" : (PREFIX ? "/en" : "");
  check(`html describedby ${rel}`, new RegExp(`rel="describedby" href="${BASE_URL_PATH}${expectLoc}/llms.txt"`).test(s));
}

// 6. D6: prefixed-default root discovery.
if (PREFIX) {
  const root = read(join(DIST, "llms.txt"));
  check("root is discovery-only", root.includes("discovery-only index") && !root.includes("## Articles"));
  check("root has no article links", !/posts\//.test(root));
  check("root links en + ja indexes", root.includes("en/llms.txt") && root.includes("ja/llms.txt"));
  check("root has no full dump link", !root.includes("llms-full"));
  check("default locale full exists under /en/", existsSync(join(DIST, "en/llms-full.txt")));
  check("no unprefixed root llms-full", !existsSync(join(DIST, "llms-full.txt")));
  check("en HTML has describedby /en/llms.txt", /rel="describedby" href="\/en\/llms\.txt"/.test(read(join(DIST, "en/posts/hello-world/index.html"))));
} else {
  check("no prefixed en/llms.txt in unprefixed mode", !existsSync(join(DIST, "en/llms.txt")));
}

console.log(`\n${results.length - failures}/${results.length} checks passed`);
if (failures > 0) process.exit(1);
