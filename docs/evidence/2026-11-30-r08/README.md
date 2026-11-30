# R8 Evidence — Multilingual Publishing, SEO & GEO (2026-11-30)

Controlling brief: `docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md` @ `a1732e98a7297c2903807ccafd874421dc34fd04` (§R8 + Cross-cutting mandate). Report: `docs/analysis/2026-11-30-r08-research.md`.

## Evidence classes used here

- **VERIFIED_STATIC**: read directly from the pinned product source (main `923da07e`) or third-party source (GitHub raw).
- **VERIFIED_RUNTIME**: produced and parsed by the isolated PoC builds in this directory.
- **INFERRED**: documented behavior not directly executed here (e.g., Hugo per-language RSS from per-language Site semantics).
- **NOT_VERIFIED**: claims that cannot be proven locally (external validators, real crawlers, Search Console data).

## Layout

- `poc/` — the isolated PoC project (source, lockfile, validation script, build/install logs).
- `outputs/a-native-i18n/` — variant A: `@astrojs/sitemap` with `i18n` option (native path-based alternates).
- `outputs/b-serialize-links/` — variant B: `serialize()` with per-page `lastmod` + exact reciprocal hreflang links from the translation graph (+ `x-default`).
- `outputs/c-base-blog/` — variant B built with `base: '/blog/'` (base-path correctness).
- `outputs/d-per-locale/` — variant D: one `@astrojs/sitemap` instance per locale via `filenameBase` + robots listing all four indexes.
- `poc/validation-results.json` — machine-readable record of all 121 checks (all pass).
## Reproduction

```bash
cd poc
pnpm install --frozen-lockfile
# variant A
POC_SITEMAP_MODE=native-i18n pnpm build && cp -r dist dist-a && rm -rf dist
# variant B
POC_SITEMAP_MODE=serialize-links pnpm build && cp -r dist dist-b && rm -rf dist
# variant C (base path)
POC_SITEMAP_MODE=serialize-links POC_BASE=/blog/ pnpm build && cp -r dist dist-c && rm -rf dist
# variant D (per-locale sitemaps)
POC_SITEMAP_MODE=per-locale pnpm build && cp -r dist dist-d
python3 validate.py   # expects {"total": 121, "passed": 121, "failed": 0}
```

Exact versions (VERIFIED_RUNTIME, from `pnpm ls` + lockfile):

| Package | Version | npm latest on 2026-11-30 |
|---|---|---|
| astro | 7.4.13 (pinned) | 7.4.13 (released 2026-11-18) |
| @astrojs/sitemap | 3.7.6 (pinned) | 3.7.6 |
| @astrojs/rss | 4.0.19 (pinned) | 4.0.19 |

Toolchain: Node v24.22.3, pnpm 11.28.2, Python 3.14.4 (stdlib `xml.etree` parser only — see report "Test limits").

## Key runtime facts proven by the PoC (VERIFIED_RUNTIME)

1. `@astrojs/sitemap` **excludes endpoints** (`rss.xml`, `atom.xml`, `robots.txt`, sitemap files) — only `page` routes are listed.
2. The integration's `i18n` option groups alternates **by URL path shape among actually-built URLs**; with same-slug translation identity it produced correct clusters and NO phantom links for locale-only posts in this fixture. It cannot emit `x-default`.
3. `serialize()` can inject per-URL `lastmod` (frontmatter-derived) and exact reciprocal `links` (translation-graph-derived) including `x-default` — proven correct against the shared model.
4. Multiple `sitemap()` instances with distinct `filenameBase` produce isolated per-locale index+chunk files; robots.txt can list them all.
5. `@astrojs/rss` v4: GUID auto = link with `isPermaLink="true"`; `<lastBuildDate>` NOT emitted; item `content` becomes entity-escaped `<content:encoded>` (no CDATA; `]]>` harmless); `rss()` returns a `Response` (wrapping it in another `Response` corrupts output to `[object Response]` — observed and fixed during PoC).
6. Empty-locale RSS (`items: []`) builds a valid feed; empty-locale Atom with deterministic epoch `<updated>` validates.
7. Base path: Astro `base` is URL-level; sitemap URLs, robots Sitemap line, feed links, canonical/hreflang/discovery must all prepend it manually — all verified correct in variant C. (The product's `Layout.astro` discovery links use `${Astro.site}rss.xml` — base-path naive; product robots.txt uses `new URL("sitemap-index.xml", SITE)` — also base-path naive. VERIFIED_STATIC.)
8. XML escaping: `&`, `<`, `>`, quotes, apostrophes, CJK, emoji round-trip correctly through both feed paths; invalid XML control characters stripped by the product's own `stripInvalidXmlChars`-style filter.
9. Eligibility invariants: draft and noindex pages appear in NO surface; encrypted posts appear in sitemap and feeds with masked content/notice and no plaintext leak.

## Known limits (NOT_VERIFIED here)

- No XSD/W3C schema validation (stdlib parser only; no lxml in environment).
- No external sitemap/hreflang validators (Google/Bing tools are online services; local tests only).
- No real crawler, feed-reader, Search Console, or IndexNow submissions.
- Google/Bing/OpenAI doc pages carry no visible last-updated dates; classification is "as fetched 2026-11-30".
