// R11 adversarial leak scanner — read-only scan of dist/ for protected-content markers.
// Synthetic markers only; writes nothing outside stdout.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { gunzipSync } from "node:zlib";

const DIST = process.argv[2] || "dist";
const MARKERS = {
  "BODY-A(blank-desc 1st para)": "SECRET-BODY-MARKER-A11F",
  "BODY-A2(blank-desc 2nd)": "SECRET-BODY-MARKER-A11F-SECOND",
  "HEADING-H(blank-desc h2)": "SecretHeadingMarkerH33D",
  "BODY-B(with-desc 1st para)": "SECRET-BODY-MARKER-B22G",
  "BODY-B2(with-desc 2nd)": "SECRET-BODY-MARKER-B22G-SECOND",
  "SCRIPT-K(raw <script> in protected body)": "R11-SCRIPT-IN-BODY-MARKER-K55J",
  "DESC-B(public metadata description)": "PUBLIC-DESC-B22E",
  "PASSWORD-1(frontmatter)": "r11pocpass1",
  "PASSWORD-2(frontmatter)": "r11pocpass2",
};

function* walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

const hits = {}; // marker -> [{file, kind}]
const files = [...walk(DIST)];
let gz = 0, plain = 0, skipped = 0;
for (const f of files) {
  const ext = extname(f);
  let bufs = [];
  try {
    if ([".pf_fragment", ".pf_index", ".pf_meta", ".gz"].includes(ext) || f.endsWith(".pf_fragment")) {
      try { bufs.push(gunzipSync(readFileSync(f))); gz++; } catch { skipped++; }
    } else if ([".png", ".avif", ".webp", ".jpg", ".woff2", ".otf", ".ttf", ".ico"].includes(ext)) {
      skipped++; continue;
    } else {
      bufs.push(readFileSync(f)); plain++;
    }
  } catch { skipped++; continue; }
  for (const [label, m] of Object.entries(MARKERS)) {
    for (const b of bufs) {
      if (b.includes(m)) (hits[label] ??= []).push(f.replace(DIST + "/", ""));
    }
  }
}

console.log(`scanned ${files.length} files: ${plain} plain, ${gz} gunzipped(pagefind), ${skipped} binary/skipped\n`);
for (const [label, m] of Object.entries(MARKERS)) {
  const where = hits[label] ?? [];
  console.log(`${where.length === 0 ? "CLEAN " : "HIT   "} ${label} (${m})`);
  for (const w of where.slice(0, 12)) console.log(`        -> ${w}`);
}
