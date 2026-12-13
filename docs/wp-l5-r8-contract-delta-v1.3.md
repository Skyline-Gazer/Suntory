# WP-L5-R8 contract delta v1.3 — R8.3 llms surface instrument (2026-12-13)

Applies to `docs/wp-l5-r8-contract.md` sha256 `f9c5fb16…` and deltas v1.1 sha256 `8c0a521f…` and v1.2 sha256
`46f8042c…`. Round-2 gate evidence and the merged R7 integration on `dev` are unchanged product scope; this delta
corrects only the R8.3 dispatch instrument after CI failure.

## 1. §4 write scope — add the delta document

Add to the allowed list: `docs/wp-l5-r8-contract-delta-v1.3.md`.

## 2. R8.3 — select llms paths by canonical locale

Outcome 3 is unchanged: canonical URLs must agree across HTML, feeds, sitemap and R7 `llms` exports. R7 outcome 3
(frozen) makes the root `llms.txt` and `llms-full.txt` the **default-locale** surfaces; posts whose canonical
locale is any other supported locale appear only in `/<locale>/llms.txt` and `/<locale>/llms-full.txt`.

The round-2 candidate's `scripts/r8-publication.test.mjs` R8.3 block always read root `llms.txt` and
`llms-full.txt` for every locale variant. After R7 integration, `dev` fails the packed-theme step with
`error: 'llms.txt'` while HTML, feed, sitemap and hreflang assertions pass. That is a test defect, not a product
defect.

**Correction (instrument only):** in R8.3, for each variant looped by canonical locale, assert against:

- default locale: `llms.txt`, `llms-full.txt` at the site root;
- any other supported locale: `/<locale>/llms.txt`, `/<locale>/llms-full.txt`.

Leave every HTML, feed, sitemap and hreflang assertion in R8.3 unchanged. Forbidden paths in §4 remain forbidden
(`src/utils/llms-exports.ts`, R7 route files, `package.json`, and so on).

## 3. Round-3 shape

Branch `fix/wp-l5-r8-llms-canonical-assertion` from `dev` at the post-R7 integration head. Commits are limited to
this delta and the R8.3 test correction. Do not modify `feat/wp-l5-r8-multilingual-publishing` history. A fresh gate
run applies; round-2 receipts remain on record.

— GC, 2026-12-13