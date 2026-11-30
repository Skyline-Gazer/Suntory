# Evidence index — R2 internationalization research (2026-11-30)

Task: Skyline-Gazer/Suntory #15 R2 (Project #19). Branch `research/r02`. Base `a1732e98a7297c2903807ccafd874421dc34fd04`.
Report: `docs/analysis/2026-11-30-r02-research.md` (same branch).

## Contents

- `CHECKPOINT.md` — final execution checkpoint: pre-flight, fixed refs, progress, closeout corrections, Gate A acceptance (comment `7267208979`)
- `poc/project/` — disposable Astro 7.4.13 i18n PoC source (13 config files; 13 scenarios incl. expected failures; manual `[lang]` route; injectRoute integration). `package-lock.json` = platform-complete lockfile generated from official npm registry, sha256 prefix `00105a01b117f874`, `npm ci` verified
- `poc/astro-7.4.13-runtime-results.md` — VERIFIED_RUNTIME results table + validation findings + docs reconciliation + NOT_VERIFIED list.
- `poc/logs/` — raw build logs per variant (`c1.log` … `c7-baddefault.log`).
- `static/firefly-i18n-audit.md` — Firefly `5de25c40` UI-dictionary baseline (VERIFIED_STATIC anchors).
- `static/canonical-9df2a1a-i18n-audit.md` — **CORRECTED canonical baseline** `9df2a1a`: Firefly-lineage i18n, zh_CN fallback present, blob identity vs `5de25c40` (D1)
- `static/shirone-suntory-i18n-audit.md` — Shirone `2a91f325` / old main `923da07e`: **historical candidate source only** (ADOPT/ADAPT evidence), not product baseline
- `static/kirari-multilingual-audit.md` — Kirari `kirari/main` full multilingual model (VERIFIED_STATIC anchors incl. dead-config finding).
- `poc/project/reproduce.sh` — full automated D3 reproduction (clean dir per scenario, `npm ci`, dist cleanup, per-file byte/SHA-256 manifests)
- `poc/project/diagnostics-selfcheck.mjs` — D4 diagnostics U1–U8 (ALL 8 PASS)
- `poc/results-2026-11-30/` — exit codes, route/byte/hash manifests, logs, npm-ci.log, lockfile.sha256 for the complete 13-scenario run
- `docs/astro-i18n-official-docs.md` — Astro official docs extract (v7 / 7.4.13, @astrojs/sitemap 3.7.6)
- `docs/pagefind-multilingual-docs.md` — Pagefind 1.6.0 docs extract.
- `docs/papermod-stack-theme-i18n.md` — PaperMod + Stack theme conventions extract.
- `docs/PROVENANCE.md` — full scout transcripts at `history://AstroI18nDocs`, `history://HugoI18nDocs`, `history://PagefindI18n`, `history://PaperModI18n`.

## Reproduce the PoC (full automation)

```bash
cd poc/project && bash reproduce.sh && node diagnostics-selfcheck.mjs
```
node ≥22.23.4, npm ≥9.6.5; `R02_POC_WORK` selects a clean work dir (default `/tmp/r02-poc-repro`; use `/home/ian/tmp` when /tmp is small). 13 config files / 13 scenarios, all exit codes as expected; per-scenario `.status`/`.manifest`/`.log` saved in `poc/results-2026-11-30/`.

Environment: node v24.22.3, pnpm 11.28.2, npm registry reachable (2026-11-30). Astro pinned 7.4.13 = npm dist-tag `latest` at execution; GitHub release published 2026-11-18.
