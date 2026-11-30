# Evidence index — R2 internationalization research (2026-11-30)

Task: Skyline-Gazer/Suntory #15 R2 (Project #19). Branch `research/r02`. Base `a1732e98a7297c2903807ccafd874421dc34fd04`.
Report: `docs/analysis/2026-11-30-r02-research.md` (same branch).

## Contents

- `CHECKPOINT.md` — execution checkpoint: pre-flight findings, fixed refs, progress log, open items (includes the Matrix v2 Owner-acceptance discrepancy record).
- `poc/project/` — disposable Astro 7.4.13 i18n PoC source (13 config variants c1–c8, c7-*, c4r; pages incl. manual `[lang]` dynamic route; injectRoute integration). `poc/project/package-lock.json` = pinned reproducible lockfile (sha256 prefix `466914f3ac23623c`).
- `poc/astro-7.4.13-runtime-results.md` — VERIFIED_RUNTIME results table + validation findings + docs reconciliation + NOT_VERIFIED list.
- `poc/logs/` — raw build logs per variant (`c1.log` … `c7-baddefault.log`).
- `static/firefly-i18n-audit.md` — Firefly `5de25c40` UI-dictionary baseline (VERIFIED_STATIC anchors).
- `static/shirone-suntory-i18n-audit.md` — Shirone `2a91f325` / Suntory `923da07e` UI-dictionary + override layer (VERIFIED_STATIC anchors).
- `static/kirari-multilingual-audit.md` — Kirari `kirari/main` full multilingual model (VERIFIED_STATIC anchors incl. dead-config finding).
- `docs/astro-i18n-official-docs.md` — Astro official docs extract (v7 / 7.4.13, @astrojs/sitemap 3.7.6).
- `docs/hugo-multilingual-official-docs.md` — Hugo v0.170.1 official docs extract.
- `docs/pagefind-multilingual-docs.md` — Pagefind 1.6.0 docs extract.
- `docs/papermod-stack-theme-i18n.md` — PaperMod + Stack theme conventions extract.
- `docs/PROVENANCE.md` — full scout transcripts at `history://AstroI18nDocs`, `history://HugoI18nDocs`, `history://PagefindI18n`, `history://PaperModI18n`.

## Reproduce the PoC

```bash
cd poc/project && npm install && npx astro build --config configs/c1.mjs   # repeat per config in the results table
```

Environment: node v24.22.3, pnpm 11.28.2, npm registry reachable (2026-11-30). Astro pinned 7.4.13 = npm dist-tag `latest` at execution; GitHub release published 2026-11-18.
