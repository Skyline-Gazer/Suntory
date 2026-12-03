#!/usr/bin/env node
// Deterministic synthetic corpus generator for the B2-W0-PERF-BASE benchmark.
//
// The SAME body bytes are emitted for every target; only the frontmatter envelope
// differs (each static site generator has its own content schema). Tag values are
// drawn from a FIXED, pre-declared set so the corpus is compatible with strict
// taxonomy validation (C1 poc.5 rejects unknown taxonomy ids). This is the
// "non-free-tag-compatible" scale baseline required by the work package.
//
// Usage: node generate.mjs --scale 300 --out ../corpus/scale-300
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

export const TAGS = [
  "ai",
  "poc",
  "cjk",
  "ja-only",
  "performance",
  "astro",
  "hugo",
  "benchmark",
  "markdown",
  "design",
  "engineering",
  "research",
];

export const CATEGORIES = ["engineering", "research", "design", "notes"];

export function tagsFor(index) {
  const a = TAGS[index % TAGS.length];
  const b = TAGS[(index * 7 + 3) % TAGS.length];
  return a === b ? [a] : [a, b];
}

export function dateFor(index) {
  // 2020-01-01 + index days, always a valid ISO calendar date.
  const d = new Date(Date.UTC(2020, 0, 1 + index));
  return d.toISOString().slice(0, 10);
}

export function bodyFor(index) {
  const n = String(index).padStart(3, "0");
  return `Synthetic benchmark post ${n} for the Suntory Round 2 performance baseline. This paragraph is
deliberately long enough to exercise paragraph shaping, hyphenation and line breaking without
depending on any external asset.

## Overview

The corpus is generated deterministically so every target renders the same words, headings,
lists and code fences. Differences in output therefore come from the generator or theme, not
from content volume drift. Post ${n} keeps a stable unique token so pages are not deduplicated.

### Details

A second-level discussion with inline \`code\`, a [link](https://example.com/post/${n}), and
**bold** plus *emphasis* runs. The body intentionally avoids images so the measurement is not
confounded by per-target image optimisation pipelines; that limitation is disclosed in the
methodology document.

- first bullet for post ${n}
- second bullet with \`inline code\`
- third bullet with a [relative link](/about/)

1. ordered step one
2. ordered step two
3. ordered step three

| metric | value | unit |
| --- | --- | --- |
| posts | ${n} | count |
| body | synthetic | kind |
| tags | fixed | set |

> A blockquote used to exercise block-level rendering. It carries no external references.

\`\`\`js
export function post${n}(input) {
  const doubled = input * 2;
  return { id: ${index}, doubled, ok: doubled > 0 };
}
\`\`\`

## Closing

Final paragraph for post ${n}. It exists so the rendered document has a predictable trailing
block and a stable word count across every target under test.
`;
}

function frontmatter(kind, index) {
  const n = String(index).padStart(3, "0");
  const title = `Benchmark Post ${n}`;
  const description = `Synthetic benchmark post ${n} used for the Suntory Round 2 performance baseline.`;
  const tags = tagsFor(index);
  const date = dateFor(index);
  if (kind === "firefly") {
    const category = CATEGORIES[index % CATEGORIES.length];
    return `---
title: ${title}
published: ${date}
description: ${description}
tags: [${tags.join(", ")}]
category: ${category}
draft: false
---
`;
  }
  if (kind === "hugo") {
    return `---
title: "${title}"
date: ${date}T00:00:00Z
description: "${description}"
tags: [${tags.join(", ")}]
draft: false
---
`;
  }
  if (kind === "astro") {
    return `---
title: "${title}"
published: ${date}
description: "${description}"
tags: [${tags.join(", ")}]
draft: false
---
`;
  }
  if (kind === "c1") {
    return `---
title: "${title}"
published: "${date}"
declaredId: "post-${n}"
description: "${description}"
tags:
${tags.map((t) => `  - ${t}`).join("\n")}
---
`;
  }
  throw new Error(`unknown corpus kind: ${kind}`);
}

export function renderPost(kind, index) {
  return `${frontmatter(kind, index)}${bodyFor(index)}`;
}

export function slugFor(index) {
  return `post-${String(index).padStart(3, "0")}`;
}

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

function main() {
  const args = process.argv.slice(2);
  const get = (flag) => {
    const i = args.indexOf(flag);
    return i === -1 ? undefined : args[i + 1];
  };
  const scale = Number(get("--scale") ?? 300);
  const out = path.resolve(get("--out") ?? `scale-${scale}`);
  const kinds = ["firefly", "hugo", "astro", "c1"];

  fs.rmSync(out, { recursive: true, force: true });
  const manifest = { scale, generated_at_utc: new Date().toISOString(), tags: TAGS, kinds: {}, body_sha256: {} };
  for (const kind of kinds) {
    const dir = path.join(out, kind);
    fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < scale; i++) {
      const slug = slugFor(i);
      fs.writeFileSync(path.join(dir, `${slug}.md`), renderPost(kind, i));
    }
    manifest.kinds[kind] = scale;
  }
  for (let i = 0; i < scale; i++) manifest.body_sha256[slugFor(i)] = sha256(bodyFor(i));
  fs.writeFileSync(path.join(out, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`generated scale=${scale} -> ${out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
