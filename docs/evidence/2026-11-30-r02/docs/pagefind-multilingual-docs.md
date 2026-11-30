# Pagefind multilingual — docs extract (fetched 2026-11-30; Pagefind 1.6.0)

Sources: pagefind.app/docs (multilingual, config-options, indexing, api, search-config, multisite) + CHANGELOG (v1.6.0, 2026-11-01) + deployed 1.6.0 loader artifacts. Full verbatim transcript: `history://PagefindI18n`.

## Language detection & index splitting

Detection is **page-level from `<html lang>`**: "When indexing, Pagefind will look for a `lang` attribute on your `html` element. Indexing will then run independently for each detected language. When Pagefind initializes in the browser it will check the same `lang` attribute and load the appropriate index." Serving: "If you load Pagefind search on a page tagged as `<html lang="pt-br">`, you will automatically search only the pages on the site with the same language." Loader facts (1.6.0 artifacts): language lowercased, default `unknown`; lookup = exact key → primary subtag → largest index; manifest `pagefind-entry.json` maps each language to `{hash, wasm, page_count}`.

## Language support / CJK

"Pagefind will work automatically for any language. Explicit language support improves the quality of search results and the Pagefind UI." 51 locales listed: 44 with UI translations; stemming for ~32; **specialized (CJK segmentation) for zh, ja, th** — "Specialized languages are only supported in Pagefind's extended release, which is the default when running `npx pagefind`"; "does not support stemming for specialized languages, but does support segmentation for words not separated by whitespace" (example: `每個月都` → `每個`,`月`,`都`). Unstemmed languages still searchable; missing UI translation → UI shown in English.

## Implications for Suntory

- Locale isolation is automatic **if every page ships a correct `<html lang>`** (R2 contract requirement) — per-locale search with zero extra machinery.
- `zh` vs `zh-CN` vs `zh-TW` pages: distinct index keys; subtag fallback exists in loader (primary-subtag match) but docs do not document the order — treat zh-CN/zh-TW as separate indexes; locale registry should emit one canonical `lang` value per locale.
- Mixed-language pages split per language key only by html lang; no per-section language tagging documented.
- Cache/incremental: fragments hashed per file; index regenerated over output — regeneration cost scales with page count, no documented cross-build caching.
- Multisite: one index per deploy root (documented); per-locale site splits are just separate deploys.
