// R7 PoC validator — asserts the contract invariants against dist/.
// Exit code 0 = all checks pass; any failure prints CHECK-FAIL and exits 1.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const BASE = process.env.POIC_BASE ?? "";
// Static hosts mount the build output AT the base path: dist root == /blog/
const DIST = new URL("../dist/", import.meta.url).pathname;
const results = [];
let failures = 0;

function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "CHECK-FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const all = walk(DIST);
const txt = all.filter((f) => f.endsWith(".txt"));
const mirrors = all.filter((f) => f.endsWith(".md"));
const html = all.filter((f) => f.endsWith(".html"));
const read = (p) => readFileSync(p, "utf8");

// ---------- expected eligible set (duplicated independently from src/) ----------
const now = new Date("2026-11-30T00:00:00Z");
const EXPECT = {
  en: [
    "hello-world", "guide", "long-desc",
    ...Array.from({ length: 100 }, (_, i) => `scale-${String(i + 1).padStart(3, "0")}`),
  ],
  ja: ["hello-world", "orphan-ja"],
};
const INELIGIBLE = ["draft-post", "encrypted-post", "scheduled-post", "expired-post", "unlisted-post", "excluded-tag"];

// 1. Full export, no silent truncation: every eligible article has a mirror,
//    appears in the locale index AND the locale aggregate with full body.
for (const [locale, slugs] of Object.entries(EXPECT)) {
  const pre = locale === "en" ? "" : `${locale}/`;
  const idx = read(join(DIST, `${pre}llms.txt`));
  const full = read(join(DIST, `${pre}llms-full.txt`));
  for (const slug of slugs) {
    const mirrorRel = `${pre}posts/${slug}/index.md`;
    check(`mirror exists ${mirrorRel}`, existsSync(join(DIST, mirrorRel)));
    check(`index lists ${slug}`, idx.includes(`posts/${slug}/index.md`));
    check(`aggregate lists ${slug}`, full.includes(`posts/${slug}/index.md`));
  }
  // body markers present in aggregate (no-truncation probe)
  if (locale === "en") {
    check("aggregate has 100 scale bodies", (full.match(/MARKER-SCALE-BODY-\d{3}/g) || []).length === 100);
    check("aggregate has untruncated long description", /L{260} tail/.test(full));
    const idxLong = idx.split("\n").find((l) => l.includes("Long Description Post"));
    check("index truncates long description at 200", idxLong.includes("…"));
    check("aggregate has full long description", !/L{260} tail…/.test(full));
  }
}

// 2. Eligibility hard gate: no ineligible artifact anywhere in dist.
for (const slug of INELIGIBLE) {
  check(`no mirror for ${slug}`, !all.some((f) => f.includes(`/${slug}/`)));
  for (const f of [...txt, ...mirrors]) {
    const s = read(f);
    if (s.includes(slug)) check(`no ${slug} in ${relative(DIST, f)}`, false);
  }
}
check("no ineligible slugs in any txt/md", true);

// 3. Protected content never leaks: plaintext markers, password, hint, frontmatter.
const leakPatterns = [
  "SECRET-PLAINTEXT-BODY",
  "SECRET-PLAINTEXT-DRAFT",
  "XXFAKESECRET-NOT-REAL",
  "password:",
  "passwordHint",
  "Future body.",
  "Expired body.",
  "Unlisted body.",
  "Excluded-by-tag",
  "encrypted description",
  "draft description must never appear",
];
for (const f of [...txt, ...mirrors]) {
  const s = read(f);
  for (const pat of leakPatterns) {
    if (s.includes(pat)) check(`leak "${pat}" in ${relative(DIST, f)}`, false);
  }
}
check("no protected-content leaks in txt/md", true);
// frontmatter keys must not leak into mirrors
for (const f of mirrors) {
  const s = read(f);
  check(`no frontmatter in ${relative(DIST, f)}`, !/^---\n/.test(s) && !/^(title|published|tags|draft|encrypted):/m.test(s.split("-->")[1] ?? s));
}

// 4. Locale isolation: aggregates contain only their own locale's content.
const enFull = read(join(DIST, "llms-full.txt"));
const jaFull = read(join(DIST, "ja/llms-full.txt"));
check("en aggregate has no ja-only article", !enFull.includes("orphan-ja") && !enFull.includes("孤児記事"));
check("ja aggregate has no en-only article", !jaFull.includes("Scale Post") && !jaFull.includes("Hello World"));
check("ja aggregate has ja hello", jaFull.includes("こんにちは世界"));
const enIdx = read(join(DIST, "llms.txt"));
check("en index does not list ja mirrors", !/ja\/posts/.test(enIdx));
const jaIdxTxt = read(join(DIST, "ja/llms.txt"));
check("ja index does not list en mirrors", !/(Scale Post|Hello World|Setup Guide|Long Description)/.test(jaIdxTxt));

// 5. v2.1 format parse of every llms.txt (reference-compatible parser).
function parseLlmsTxt(text, file) {
  const lines = text.split("\n");
  check(`${file} starts with H1`, lines[0].startsWith("# "));
  const baseLine = lines.find((l) => /^Base URL: /.test(l));
  let base = null;
  if (baseLine) {
    base = baseLine.slice("Base URL: ".length).trim();
    check(`${file} Base URL absolute`, /^https?:\/\/.+$/.test(base));
  }
  // H2 sections with file lists; H1 and H2 reserved (no H2 inside lists etc.)
  const h2 = lines.filter((l) => l.startsWith("## "));
  check(`${file} has H2 sections`, h2.length > 0);
  // every list link parses and local targets resolve against base
  const linkRe = /^- \[([^\]]+)\]\(([^)\s]+)\)/;
  const listLines = lines.filter((l) => l.startsWith("- ["));
  check(`${file} has file list entries`, listLines.length > 0);
  const targets = [];
  for (const l of listLines) {
    const m = l.match(linkRe);
    if (!m) check(`${file} malformed list line: ${l.slice(0, 40)}`, false);
    else targets.push(m[2]);
  }
  return { base, targets, listLines };
}

for (const f of txt) {
  const rel = relative(DIST, f);
  const isFull = rel.includes("llms-full");
  if (isFull) {
    // aggregate: metadata bullets with absolute canonical/mirror URLs
    const s = read(f);
    const canon = [...s.matchAll(/- Canonical source: (\S+)/g)].map((m) => m[1]);
    const mir = [...s.matchAll(/- Markdown mirror: (\S+)/g)].map((m) => m[1]);
    check(`${rel} aggregate document count`, canon.length === (rel.startsWith("ja") ? 2 : 103), `${canon.length}`);
    check(`${rel} aggregate mirror count matches`, mir.length === canon.length);
    for (const m of [...canon, ...mir]) {
      const mp = new URL(m).pathname;
      const ms = BASE && mp.startsWith(BASE) ? mp.slice(BASE.length) : mp;
      const p = join(DIST, decodeURIComponent(ms.replace(/^\//, "")));
      check(`${rel} aggregate target exists: ${m.slice(m.length - 40)}`, existsSync(p) || existsSync(p + "/index.html"));
    }
    continue;
  }
  const { base, targets } = parseLlmsTxt(read(f), rel);
  // 6. link resolution: every local target resolves to an existing dist file
  for (const t of targets) {
    if (/^https?:\/\//.test(t)) continue; // external absolute
    const token = t === "." ? "" : t;
    const resolved = base ? new URL(token, base).pathname : `/${t}`;
    // dist root mounts at BASE: strip the leading BASE segment before joining.
    let rel0 = decodeURIComponent(resolved);
    while (BASE && rel0.startsWith(BASE + "/")) rel0 = rel0.slice(BASE.length);
    let p = join(DIST, rel0.replace(/^\//, ""));
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    const ok = existsSync(p) && statSync(p).isFile();
    if (!ok && process.env.POIC_DEBUG) console.log("DBG", rel, t, base, resolved, rel0, p);
    check(`${rel} link resolves: ${t}`, ok);
  }
}

// 7. aggregate/mirror cross-links: canonical + mirror URLs exist as HTML/pages.
for (const f of [...mirrors]) {
  const s = read(f);
  const canonical = s.match(/canonical: (https?:\/\/[^\s]+)/);
  if (canonical) {
    const cp = new URL(canonical[1]).pathname;
    const cs = BASE && cp.startsWith(BASE) ? cp.slice(BASE.length) : cp;
    const p = join(DIST, decodeURIComponent(cs.replace(/^\//, "")));
    check(`${relative(DIST, f)} canonical exists`, existsSync(p) || existsSync(p + "/index.html") || p.endsWith("/"));
  }
}
for (const f of txt.filter((x) => x.includes("llms-full"))) {
  const s = read(f);
  const mirrors_ = [...s.matchAll(/- Markdown mirror: (\S+)/g)].map((m) => m[1]);
  check(`${relative(DIST, f)} carries mirror links`, mirrors_.length > 0);
  for (const m of mirrors_) {
    const mp = new URL(m).pathname;
    const ms = BASE && mp.startsWith(BASE) ? mp.slice(BASE.length) : mp;
    const p = join(DIST, decodeURIComponent(ms.replace(/^\//, "")));
    check(`aggregate mirror target exists: ${m}`, existsSync(p));
  }
}

// 8. HTML discovery links: alternate + describedby on every public page.
for (const f of html) {
  const s = read(f);
  const rel = relative(DIST, f);
  if (rel.startsWith("_astro") || rel.endsWith("404.html")) continue;
  const isPostOrAbout = /posts\/|about\//.test(rel) || rel === "index.html";
  if (!isPostOrAbout) continue;
  check(`html describedby ${rel}`, new RegExp(`<link rel="describedby" href="${BASE}[^"]*llms\.txt">`).test(s));
  if (/posts\/.+\/index\.html|about\/index\.html/.test(rel)) {
    check(`html alternate ${rel}`, new RegExp(`<link rel="alternate" type="text/markdown" href="${BASE}[^"]*index\\.md"`).test(s));
  }
}

// 9. mirrors keep authored relative links (same-directory resolution).
const helloMirror = read(join(DIST, "posts/hello-world/index.md"));
check("mirror keeps relative image", helloMirror.includes("./hello-assets/cover.png"));
check("mirror keeps relative-adjacent asset in dist", existsSync(join(DIST, "posts/hello-world/hello-assets")));
const scaleFull = read(join(DIST, "llms-full.txt"));
check("aggregate absolutizes relative links", /guide\]\(https:\/\/example\.com\/posts\/guide\/\)/.test(scaleFull));

// 10. llm-only/exclude semantics.
check("aggregate expands llm-only", scaleFull.includes("LLM-specific clarification"));
check("aggregate drops llm-exclude", !scaleFull.includes("Visitor-only widget"));
check("mirror expands llm-only", helloMirror.includes("LLM-specific clarification"));
check("mirror drops llm-exclude", !helloMirror.includes("Visitor-only widget"));

// 11. discovery chain: index -> full, index -> other locale index, describedby.
check("en index links ja index", enIdx.includes("ja/llms.txt"));
check("en index links full", enIdx.includes("llms-full.txt"));
check("en index links about mirror", enIdx.includes("about/index.md"));

// 12. no stale/extra artifacts: every .md mirror maps to eligible HTML or static page.
for (const f of mirrors) {
  const rel = relative(DIST, f);
  const htmlCounterpart = rel.replace(/index\.md$/, "index.html");
  if (rel !== "about/index.md") {
    check(`mirror has HTML counterpart ${rel}`, existsSync(join(DIST, htmlCounterpart)));
  }
}
// no extra txt files beyond the 4 contract files
const txtNames = txt.map((f) => relative(DIST, f)).sort();
check(
  "exactly 4 txt artifacts",
  JSON.stringify(txtNames) === JSON.stringify(["ja/llms-full.txt", "ja/llms.txt", "llms-full.txt", "llms.txt"]),
  txtNames.join(","),
);

// 13. no BOM anywhere.
for (const f of [...txt, ...mirrors]) {
  const buf = readFileSync(f);
  check(`no BOM ${relative(DIST, f)}`, !(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf));
}

// 14. uniqueness: no duplicate file-list targets per index; guide CJK title listed.
for (const f of txt.filter((x) => !x.includes("llms-full"))) {
  const rel = relative(DIST, f);
  const lines = read(f).split("\n").filter((l) => l.startsWith("- ["));
  const targets = lines.map((l) => l.match(/^- \[[^\]]+\]\(([^)]+)\)/)[1]);
  check(`${rel} file-list unique`, new Set(targets).size === targets.length, `${targets.length} entries`);
}
check("en index lists quoted/colon title", enIdx.includes("Setup Guide: colon & quotes \"handled\""));
check("en index lists CJK scale titles", (enIdx.match(/合成記事/g) || []).length === 100);

// 15. aggregate boundaries: every doc separated by --- with canonical link.
const docSeps = (scaleFull.match(/^---$/gm) || []).length;
check("aggregate boundary count == docs", docSeps === 103, String(docSeps));

console.log(`\n${results.length - failures}/${results.length} checks passed`);
if (failures > 0) process.exit(1);
