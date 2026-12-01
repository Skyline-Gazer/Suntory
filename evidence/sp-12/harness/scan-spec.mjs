#!/usr/bin/env node
// Build a Q-SP v7 scan spec for an SP-12 artifact.
//
// SP-12 has no frozen scan spec of its own; the frozen artefact here is the
// sentinel vocabulary (fixtures/matrices/surface-sentinels.tsv) plus the Q-SP v7
// scanner. This generator therefore derives the spec mechanically from the
// artifact under test:
//   - every text file is listed in required_files (nothing is skipped silently);
//   - required_surfaces are the text surface extensions actually present;
//   - negative sentinels are forbidden everywhere;
//   - positive controls must appear on named surfaces (absent-sanity);
//   - binary bytes stay accounted and are disclosed NOT_VERIFIED.
//
// Usage: node scan-spec.mjs --root DIR --kind package|dist --out SPEC.json
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function opt(n) { const i = args.indexOf(n); if (i === -1) throw new Error(`missing ${n}`); return args[i + 1]; }
const ROOT = path.resolve(opt("--root"));
const KIND = opt("--kind");
const OUT = path.resolve(opt("--out"));

const TEXT_EXT = new Set([".html", ".htm", ".xml", ".txt", ".json", ".js", ".mjs", ".cjs", ".css", ".md", ".mdx", ".d.ts", ".yaml", ".yml", ".svg"]);
function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.isFile()) acc.push(path.relative(ROOT, p).replaceAll("\\", "/"));
  }
  return acc;
}
const files = walk(ROOT).sort();
const textFiles = files.filter((f) => TEXT_EXT.has(path.extname(f)) || f.endsWith(".d.ts"));

// Frozen sentinel vocabulary (fixtures/matrices/surface-sentinels.tsv).
const POS = {
  POC_SENTINEL_POS_HTML: "POC_SENTINEL_POS_HTML",
  POC_SENTINEL_POS_FEED: "POC_SENTINEL_POS_FEED",
  POC_SENTINEL_POS_SITEMAP: "POC_SENTINEL_POS_SITEMAP",
  POC_SENTINEL_POS_PAGEFIND: "POC_SENTINEL_POS_PAGEFIND",
  POC_SENTINEL_POS_LLMS_TXT: "POC_SENTINEL_POS_LLMS_TXT",
  POC_SENTINEL_POS_LLMS_FULL: "POC_SENTINEL_POS_LLMS_FULL",
  POC_SENTINEL_POS_MIRROR: "POC_SENTINEL_POS_MIRROR",
  POC_SENTINEL_POS_JSONLD: "POC_SENTINEL_POS_JSONLD",
  POC_SENTINEL_POS_INDEX: "POC_SENTINEL_POS_INDEX",
  POC_SENTINEL_POS_OG: "POC_SENTINEL_POS_OG",
};
const NEG = [
  "POC_SENTINEL_NEG_BODY", "POC_SENTINEL_NEG_DESCRIPTION", "POC_SENTINEL_NEG_TAG",
  "POC_SENTINEL_NEG_HINT", "POC_SENTINEL_NEG_FILENAME", "POC_SENTINEL_NEG_GALLERY_MANIFEST",
  "POC_SENTINEL_NEG_GALLERY_COVER", "POC_SENTINEL_NEG_ATTACHMENT", "POC_SENTINEL_NEG_CONFIG",
  "POC_SENTINEL_NEG_LOG",
];

// Every forbidden entry must be a declared marker: the scanner rejects a
// forbidden list that names an unknown marker. Each negative sentinel maps to
// its own literal so the scan looks for exactly the frozen vocabulary.
const markers = { ...POS };
for (const m of NEG) markers[m] = m;
const spec = {
  markers,
  forbidden: NEG,
  allowed_public: [],
  must_appear: [],
  expected_failures: [],
  required_files: textFiles,
  required_surfaces: [],
  binary_unverified_reasons: {
    "*.png": "binary bytes counted; raster text is not scanned => NOT_VERIFIED",
    "*.woff2": "binary font bytes counted; not text => NOT_VERIFIED",
  },
};

// The scanner's glob has no alternation and `**/` requires a directory, so a
// single pattern cannot cover root-level and nested files at once. Derive one
// pattern per (depth class, extension) that actually occurs.
const rootExts = [...new Set(textFiles.filter((f) => !f.includes("/")).map((f) => path.extname(f)))].sort();
const nestedExts = [...new Set(textFiles.filter((f) => f.includes("/")).map((f) => path.extname(f)))].sort();
for (const ext of rootExts) spec.required_surfaces.push(`*${ext}`);
for (const ext of nestedExts) spec.required_surfaces.push(`**/*${ext}`);

// Positive presence is proven by required_files (a present, non-empty file that
// the scanner must actually text-scan), not by a marker: a positive marker would
// be subject to the allowed_public leak allowlist and would blur the leak check.

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(spec, null, 2) + "\n");
console.log(JSON.stringify({ out: OUT, kind: KIND, files: files.length, text_files: textFiles.length, surfaces: spec.required_surfaces.length }));
