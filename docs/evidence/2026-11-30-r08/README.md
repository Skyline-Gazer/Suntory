# R8 Evidence — Multilingual Publishing, SEO & GEO (2026-11-30, closeout-corrected)

Controlling brief: `docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md` @ `a1732e98a7297c2903807ccafd874421dc34fd04` (§R8 + Cross-cutting mandate). Report: `docs/analysis/2026-11-30-r08-research.md`.
Gate A: Matrix v2 Owner Acceptance confirmed — issue #3 comment `7267208979` (2026-11-30T02:40:17Z).

**Closeout correction scope**: canonical product baseline re-anchored to **`9df2a1a2`** (frozen product baseline; `923da07e` is retained only as a historical post-refactor reference). PoC rebuilt in a fresh isolated directory with the frozen lockfile: 5 variants, **644/644 checks passing** (`poc/validation-results.json`), full-artifact sensitive scan clean, checksums in `SHA256SUMS`.

## Evidence classes

- **VERIFIED_STATIC**: read directly from canonical product source (`9df2a1a2`) or third-party docs/source.
- **VERIFIED_RUNTIME** (`class:"measured"` in results): produced and parsed by the PoC builds here.
- **measured_native_behavior**: library behavior recorded by probes (not contract assertions).
- **INFERRED**: documented behavior not executed here.
- **NOT_VERIFIED**: claims unprovable locally (external validators, real crawlers, Search Console, IndexNow).

## Layout

- `poc/` — isolated PoC project: `src/`, `package.json`, `pnpm-lock.yaml` (frozen), `astro.config.mjs`, `validate.py`, `build.sh`, `logs/`, `validation-results.json`.
- `outputs/a-native-i18n/` — variant A: `@astrojs/sitemap` `i18n` option (path-shape alternates; measurements document its two-sided clustering failure).
- `outputs/b-serialize-links/` — variant B: `serialize()` with per-page `lastmod` + exact reciprocal hreflang links from the translationKey graph (+ `x-default`).
- `outputs/c-base-blog/` — variant B built with `base: '/blog/'`.
- `outputs/d-per-locale/` — variant D: per-locale `@astrojs/sitemap` instances (`filenameBase`) + robots listing all four indexes.
- `outputs/e-rename/` — variant B with a renamed post slug (GUID stability demonstration).
- `SHA256SUMS` — sha256 of every file in this directory (171 files; `sha256sum -c SHA256SUMS` verifies).

## Reproduction

```bash
cd poc
./build.sh   # pnpm install --frozen-lockfile, then builds dist-a..dist-e and runs validate.py
# expected: {"total": 644, "passed": 644, "failed": 0}
```

Versions (VERIFIED_RUNTIME from lockfile + `pnpm ls`): astro **7.4.13** (npm `latest`, 2026-11-18), @astrojs/sitemap **3.7.6**, @astrojs/rss **4.0.19**. Toolchain: Node 24.x, pnpm (lockfileVersion frozen-compatible), Python 3.14 stdlib XML.

## Key runtime facts proven (VERIFIED_RUNTIME)

1. `@astrojs/sitemap` excludes endpoints (`rss.xml`, `atom.xml`, `robots.txt`, sitemap files) — pages only.
2. `@astrojs/sitemap` `i18n` option groups alternates by **URL path shape**, not translation identity: measured — it WRONGLY clusters same-slug non-translations (`/clash/` + `/ja/clash/`, distinct keys) and MISSES different-slug real translations (`/legacy-en-slug/` ↔ `/ja/renamed-ja-slug/`, same key). No `x-default`, no per-page `lastmod`.
3. `serialize()` injects per-page `lastmod` (content dates) and exact reciprocal `links` incl. `x-default` from the translation graph; multiple `sitemap()` instances with `filenameBase` produce isolated per-locale index+chunk files; robots lists them.
4. `@astrojs/rss`: GUID auto = item link (`isPermaLink="true"`, not overridable); **absolutizes relative item links against `site`** (probe — product `url()`-relative links therefore LOSE the deployment base path when `site` lacks it); no `<lastBuildDate>`; item `content` → entity-escaped `<content:encoded>` (no CDATA; `]]>` harmless); `rss()` returns a `Response` — double-wrapping corrupts output to `[object Response]`.
5. Renaming a post slug changes the permalink-derived GUID (measured B→E) → reader duplicate risk; no local evidence that readers auto-converge via redirects (contract decision deferred to R5/R8 joint ruling).
6. Eligibility projections per canonical 9df2a1a policy, verified across all 5 variants: drafts never built; **noindex pages ARE built with `<meta name="robots" content="noindex">`** yet absent from sitemap+feeds; **encrypted pages ARE built with `noindex, noarchive`**, masked body, feeds keep title+dates with emptied description and notice content; sensitive fixtures (`SECRET-PLAINTEXT-BODY-MUST-NOT-LEAK`, encrypted description, draft body) absent from ALL 141 output artifacts (independent scan).
7. Empty-locale feeds: RSS valid zero-item feed with `<language>`; Atom valid with `xml:lang` and deterministic epoch `<updated>` (contract; baseline used build clock — contrast documented).
8. `og:locale` uses `language_TERRITORY` underscore form (`en_US`, `ja_JP`, `zh_CN`) — distinct from BCP 47/hreflang (`zh-Hans`); product `getOgLocale` mapping table exists at 9df2a1a (VERIFIED_STATIC).
9. JSON-LD `<`/`>`/`&` escaping (`\u003c` etc.) verified: an author title containing `</script><script>alert(1)</script>` yields exactly one parseable JSON-LD block, no raw `<`/`&`, headline round-trips (5 variants).

## Limits (NOT_VERIFIED)

No XSD/W3C schema validation (stdlib parser only); no external sitemap/hreflang/feed validators; no real crawlers/readers/Search Console/IndexNow; Google/Bing/OpenAI pages carry no visible last-updated dates (as fetched 2026-11-30). Full security contract (real encryption, key handling, leak surfaces) belongs to **R11**; this PoC only simulates protection-state projection with synthetic markers.
