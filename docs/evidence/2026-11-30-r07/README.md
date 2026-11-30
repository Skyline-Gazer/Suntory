# R7 Evidence Index — 2026-11-30 LLM Content Export

Owner gate: Research Brief @ `a1732e98a7297c2903807ccafd874421dc34fd04` §R7; #3 Matrix v2 acceptance (`ed769139`, round-4 PASS). All content is synthetic except read-only observations of frozen/current product source and their build output.

## grading

- `VERIFIED_STATIC` — source/spec bytes read, no execution needed.
- `VERIFIED_RUNTIME` — command + output captured (Astro build / validator / curl).
- `INFERRED` — reasoned from evidence but not directly exercised.
- `NOT_VERIFIED` — cannot claim; listed in report §10.

## contents

### `spec/`
- `llmstxt.org-index.html/.txt` — v2.1 proposal page (Published 2024-09-03, Modified 2026-11-28), curl 2026-11-30.
- `llmstxt.org-changes.html/.txt` — v1→v2→v2.1 changes (relative URL + Base URL, H3+, section summaries, discovery link relations).
- `llmstxt.org-parser-js.html` — official parser demo page (reference-compatible parsing basis).
- `fetch-manifest.txt` — URLs, date, sha256 of raw HTML.

### `audit/`
- frozen `9df2a1a` `src/pages/llms.txt.ts` (F-69 basis, 133 lines) and Firefly `5de25c40` counterpart; `firefly-diff.txt` — only line 119 differs (password description suppression added by Suntory).
- current `main@923da07e` llms endpoints + `llms-utils.ts` + `llmsConfig.ts` + types + `post-encryption.ts`.
- `site-doc-266.txt` — Firefly-Docs `zh/guide/site.md:266` doc anchor (MATCH basis).
- `astro-version.txt` — npm dist-tag/release verification (Astro 7.4.13).

### `poc/` — isolated Astro 7.4.13 consumer
- `src/`, `astro.config.mjs`, `package.json`, `tests/verify.mjs`, `scripts/gen-scale.mjs`, `scripts/run-poc.mjs` — reproducible PoC source.
- Logs: `build-root.log`, `verify-root.log` (1428/1428), `build-blog.log`, `verify-blog.log` (1428/1428 with `POIC_BASE=/blog`), `build-disabled.log`, `build-disabled-404mode.log` (GET-404 writes a 9-byte `dist/llms.txt` — G5), `build-encrypted-nopass.log` (build fails closed), `timing.txt`, `sizes.json`, `hashes.txt`, `artifacts.txt`.
- `out-*.txt/.md` — representative generated index/aggregate/mirror outputs (head samples).

### `product-builds/`
- `baseline-9df2a1a-llms.txt` — real frozen product build output; line 22 lists encrypted demo post title+URL (BOM present).
- `current-llms.txt`, `current-llms-full-sample.txt` — real main build output; 22 public articles, full dump with nondeterministic `Generated on` line, encrypted/draft excluded.
- `baseline-build.log`, `current-build.log` — build logs (external pre/post steps skipped; llms endpoints independent).

## reproduce

```bash
cd <poc dir>
npm i astro@7.4.13 --no-audit --no-fund
node scripts/gen-scale.mjs
npx astro build && node tests/verify.mjs
POIC_BASE=blog npx astro build && POIC_BASE=/blog node tests/verify.mjs
POIC_DISABLE=1 npx astro build   # zero artifacts / zero discovery links
node scripts/run-poc.mjs         # all scenarios and evidence logs
```

Expected: 1428/1428 on both build modes, `RESULT determinism identical=true`, fail-closed build error present, disabled variant emits no llms artifacts.

## privacy note

All PoC fixture bodies/markers are invented (`MARKER-*`, `SCALE-BODY-END-*`, fake encrypted password). No real password or protected content is used; product build outputs contain only public demo content from the frozen/current trees.
