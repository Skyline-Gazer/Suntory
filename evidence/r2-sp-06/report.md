# B2-W4-SP06 Verification Report — Public Surfaces, Feeds, Mirror, OG/JSON-LD & Index Export (`poc.7`)

- **Work Package**: `B2-W4-SP06`
- **Target Branch**: `r2/sp-06-poc`
- **Base Commit**: `45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Executed At (UTC)**: `2026-12-06T14:29:08.585Z`
- **Frozen Artifact**: `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`, 49050 bytes)
- **TSV Row Accounting**: **10 PASS / 0 FAIL / 10 TOTAL** (matches `assertions.tsv` data rows = 10)
- **Overall Verdict**: **PASS** (zero Round-1 PASS inheritance; all probes executed empirically against installed `poc.7.tgz`)

## OUT-0049 Conflict History & Resolution

- Round-1 conflict (`OUT-0049` / `THEB-40`): feed URN generation previously risked divergent helpers (`uniformFeedUrn`) and implicit fallback when frontmatter `id` was absent.
- Frozen `poc.7.tgz` resolution verified empirically: `publication.uniformFeedUrn` is removed (`undefined`), RSS (`<guid isPermaLink="false">`) and Atom (`<id>`) consume frozen `identity.feedId` (`urn:post:<id>:<locale>`), and omitting explicit `id` on a feed-eligible post fails closed with `FEED_DECLARED_ID_MISSING`.

## OUT-0266 Fail-Closed Preservation

- Reserved surface slugs (e.g. `index-export.json` on standalone page) fail closed at build time with `CONTENT_RESERVED_SLUG`.
- Duplicate route slugs within a locale fail closed at build time with `CONTENT_DUPLICATE_ID`.

## Assertion Results

| ID | Status | Detail |
|---|---|---|
| `sp06-tarball-poc7-provenance` | **PASS** | poc.7.tgz sha256=361ea113b984 bytes=49050 version=0.0.0-poc.7 |
| `sp06-consumer-build-exit-0` | **PASS** | astro build exit=0 dist_files=39 |
| `sp06-llms-txt-en-and-ja` | **PASS** | llms.txt(581B) ja/llms.txt(306B) public-only |
| `sp06-llms-full-txt-en-and-ja` | **PASS** | llms-full.txt(621B) ja/llms-full.txt(202B) public-only |
| `sp06-markdown-mirror-strips-containers-preserves-prose-and-fences` | **PASS** | ::: containers & leaf directives stripped; inner prose, ::1, fenced code preserved; restricted mirrors absent |
| `sp06-og-and-jsonld-public-post` | **PASS** | public post emits og:title/description/type=article/url and BlogPosting JSON-LD |
| `sp06-jsonld-suppressed-on-noindex-and-unlisted` | **PASS** | noindex & unlisted HTML exist with noindex robots meta and zero application/ld+json |
| `sp06-index-export-json-default-and-locale` | **PASS** | en=4 records [cjk,directives-demo,hello,stable-identity]; ja=2 records [hello,ja-solo] |
| `sp06-OUT-0049-conflict-history-and-uniform-feed-urn` | **PASS** | RSS/Atom emit urn:post:<id>:<locale>; uniformFeedUrn removed; missing id fails closed (FEED_DECLARED_ID_MISSING) |
| `sp06-OUT-0266-fail-closed-reserved-and-duplicate` | **PASS** | reserved slug (CONTENT_RESERVED_SLUG) and duplicate route (CONTENT_DUPLICATE_ID) fail closed |
