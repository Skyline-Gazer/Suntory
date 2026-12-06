# B2-W4-SP03 Verification Report — i18n, Hreflang & CJK Pagefind Search (`poc.7.tgz`)

- **Executed at (UTC)**: 2026-12-06T14:33:59.487Z
- **Base Commit**: `45aa07481ea0df21d04dd5ea98ef17d13d396f09` (`origin/qualification/r2-qpkg-poc7`)
- **Target Artifact**: `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.7.tgz`
- **Tarball SHA-256**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` (49050 bytes)
- **Pagefind Version**: `pagefind@1.6.0`
- **Result**: **PASS** (10/10 passed, 0 failed)
- **Round-1 Inheritance**: None (0% — all probes executed empirically in `/tmp` against installed immutable `poc.7.tgz`)

## Scope Covered

- **Default vs Non-default Routing**: Default locale (`en`) unprefixed routes and non-default locale (`ja`) prefixed routes across HTML, sitemaps, feeds, llms, and index-export surfaces.
- **Hreflang & Translation Identity**: Reciprocal `en`/`ja`/`x-default` alternates on paired posts and sitemaps; single-locale posts omit bogus alternates.
- **OUT-0354 / OUT-0496**: CJK Pagefind indexing with `pagefind@1.6.0` on frozen `poc.7.tgz`, verifying both `en` and `ja` language indexes, CJK body indexing, and `data-pagefind-ignore` suppression of non-public posts.
- **Negative Controls**: 4 fail-closed/isolation controls (no `/en/` prefix, non-public exclusion from Pagefind, invalid default locale rejection, cross-locale tag isolation).

## Empirical Assertions

| Assertion ID | Status | Detail |
|---|---|---|
| `sp03-tarball-integrity` | **PASS** | poc.7.tgz verified sha256=361ea113b984 size=49050B |
| `sp03-default-locale-unprefixed-routes` | **PASS** | 12 default-locale (en) unprefixed HTML pages verified with lang="en" (10 public + 2 data-pagefind-ignore) + 9 unprefixed non-HTML endpoints/mirrors (21 en routes total; 37 non-Pagefind dist files incl. 14 ja routes, health.txt, and .suntory-attachments-manifest.json) |
| `sp03-nondefault-locale-prefixed-routes` | **PASS** | 6 non-default-locale (ja) /ja/-prefixed HTML pages verified with lang="ja" (all 6 public) + 8 /ja/-prefixed non-HTML endpoints/mirrors (14 ja routes total; 18 HTML pages across en+ja) |
| `sp03-hreflang-translation-identity` | **PASS** | reciprocal hreflang (en, ja, x-default) verified on paired posts & sitemaps; solo ja post omits en/x-default |
| `sp03-out-0354-cjk-pagefind-index` | **PASS** | pagefind@1.6.0 built _pagefind en(pages=10) & ja(pages=6), fragments=16 |
| `sp03-out-0496-cjk-pagefind-content` | **PASS** | pagefind@1.6.0 CJK verified: total_pages=18, en=10, ja=6, artifacts=32 |
| `sp03-neg-no-default-locale-prefix` | **PASS** | zero /en/ prefixed routes generated for default locale en |
| `sp03-neg-nonpublic-excluded-from-pagefind` | **PASS** | non-public posts excluded from dist/_pagefind/ (en=10, ja=6) |
| `sp03-neg-invalid-default-locale` | **PASS** | default locale 'fr' outside supported [en, ja] rejected fail-closed |
| `sp03-neg-cross-locale-tag-isolation` | **PASS** | ja-only tag emitted under /ja/tags/ja-only/ and absent from default /tags/ja-only/ |
