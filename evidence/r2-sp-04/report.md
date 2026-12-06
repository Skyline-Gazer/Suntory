# B2-W4-SP04 Verification Report — Routing, Taxonomy, Collisions & Reserved Segments (`poc.7.tgz`)

- **Executed at (UTC)**: 2026-12-06T14:34:16.209Z
- **Base Commit**: `45aa07481ea0df21d04dd5ea98ef17d13d396f09` (`origin/qualification/r2-qpkg-poc7`)
- **Target Artifact**: `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.7.tgz`
- **Tarball SHA-256**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` (49050 bytes)
- **Result**: **PASS** (10/10 passed, 0 failed)
- **Round-1 Inheritance**: None (0% — all probes executed empirically in `/tmp` against installed immutable `poc.7.tgz`)

## Scope Covered

- **OUT-0347**: Implicit free-tag taxonomy fallback resolving unregistered string tags deterministically to `/tags/<slug>/`.
- **OUT-0342 / OUT-0348**: Post route slug collisions (`CONTENT_DUPLICATE_ID`), declared `id` collisions (`FEED_URN_COLLISION`), and same-locale taxonomy term slug collisions (`TAXONOMY_IMPLICIT_TAG_COLLISION`).
- **OUT-0344 / OUT-0349**: All 12 reserved segments (including `index-export.json`) enforced across posts, pages, and config taxonomy term slugs.
- **OUT-0350**: Empty tag route exclusion (unused registered tags and draft-only tags emit zero `/tags/*` pages).
- **Negative Controls**: 5 explicit fail-closed negative controls (`sp04-neg-1` through `sp04-neg-5`).

## Empirical Assertions

| Assertion ID | Status | Detail |
|---|---|---|
| `sp04-tarball-integrity` | **PASS** | poc.7.tgz verified sha256=361ea113b984 size=49050B |
| `sp04-out-0347-implicit-free-tag-fallback` | **PASS** | unregistered tag 'Free Tag Alpha' deterministically emitted /tags/free-tag-alpha/index.html (OUT-0347) |
| `sp04-registered-tag-precedence` | **PASS** | registered tag ja-only rendered configured localized label '日本語のみ' at /ja/tags/ja-only/ |
| `sp04-out-0350-empty-tag-route-exclusion` | **PASS** | unused registered tag and draft-only tag emitted zero /tags/* routes (OUT-0350) |
| `sp04-out-0344-0349-reserved-segments-matrix` | **PASS** | all 12 reserved segments (incl. index-export.json) rejected in config taxonomy validation (OUT-0349) |
| `sp04-neg-1-reserved-index-export-post` | **PASS** | post slug 'index-export.json' rejected with CONTENT_RESERVED_SLUG (OUT-0344) |
| `sp04-neg-2-reserved-page-slug` | **PASS** | page slugs 'admin' and 'index-export.json' rejected with CONTENT_RESERVED_SLUG |
| `sp04-neg-3-reserved-term-slug-config` | **PASS** | config taxonomy term slug 'index-export.json' rejected fail-closed during astro build (CONFIG_TERM_SLUG / OUT-0349) |
| `sp04-neg-4-tag-slug-collision` | **PASS** | distinct tags 'My Tag' and 'my-tag' sharing slug 'my-tag' in en rejected with TAXONOMY_IMPLICIT_TAG_COLLISION (OUT-0348) |
| `sp04-neg-5-duplicate-post-slug-and-id` | **PASS** | duplicate route slug and declared id rejected with both CONTENT_DUPLICATE_ID and FEED_URN_COLLISION (OUT-0342) |
