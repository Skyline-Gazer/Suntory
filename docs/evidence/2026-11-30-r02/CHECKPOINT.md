# R2 Internationalization Research — working checkpoint (final)

Task: Skyline-Gazer/Suntory #15 R2 (Project #19). Branch `research/r02` @ worktree `/home/ian/.omp/wt/research-r02-Suntory`, base `a1732e98a7297c2903807ccafd874421dc34fd04` (Owner correction round C1–C5 brief revision).
NOTE: an earlier version of this checkpoint (written at session start) was lost from the worktree mid-session — this file is the complete final record.

## Pre-flight record (2026-11-30)

- **#3 Matrix v2 acceptance — CORRECTED in closeout (D5)**: Owner acceptance exists at issue #3 comment `7267208979` (2026-11-30T02:40:17Z), explicitly lifting #15 Gate A. The older "discrepancy/dispatched on instruction" note below is retained as historical record only — do not re-request acceptance.
- Frozen brief read in full from `a1732e98` (blob `df9fcbbb`); brief blob at `0225e602` (`d35b1487`) differs — the C1–C5 revision is the controlling text.
- Remote check: `refs/heads/audit-and-analysis` on github.com/Skyline-Gazer/Suntory = `a1732e98` (base already on remote → push of `research/r02` adds only this task's commits). `refs/heads/main` = `9df2a1a` (G1-frozen product SHA).
- Scope: R2 only. No shared-doc edits, no merge, no issue status updates, only `research/r02` push of report + this evidence dir.

## Fixed references

- **Canonical product baseline: `9df2a1a`** (Skyline-Gazer `main`, G1-frozen, Matrix v2 code base) — Firefly-lineage i18n, 7 UI locales, zh_CN fallback STILL PRESENT, no override layer
- Historical candidate sources (NOT product baseline): Shirone `2a91f325` / old Suntory main `923da07e` — 10-locale UI dict + override layer + Intl; Kirari `5700bcde` — full manual multilingual model
- Firefly-derived Stage 2 baseline: `1585aabf`; Matrix v2 product code base `9df2a1a` (G1-frozen; = Skyline-Gazer `main`)
- Upstream Firefly: `5de25c40` (firefly/master); Kirari: `5700bcde` (kirari/main); fuwari `6d39b0d` (same UI-dict family, no content i18n); mizuki — single-language theme, no i18n files (low relevance)
- Astro latest stable at execution: **7.4.13** (npm `latest`, GitHub release published 2026-11-18, engines node ≥22.23.4); closeout lockfile sha256 prefix `00105a01b117f874` (platform-complete, `npm ci` verified from official registry); older sha `466914f3ac23623c` superseded
- Toolchain: node v24.22.3, pnpm 11.28.2, npm registry reachable

## Evidence grading

VERIFIED_STATIC / VERIFIED_RUNTIME / INFERRED / NOT_VERIFIED per issue #3 §D. All PoC results VERIFIED_RUNTIME unless marked; doc extracts VERIFIED_STATIC; contract proposals INFERRED (design); see report §8 for NOT_VERIFIED list.

## Progress log (all complete)

- [x] Pre-flight: worktree created, brief read, refs fixed
- [x] Astro latest-stable recheck — 7.4.13 confirmed
- [x] Static i18n audits — firefly/shirone=suntory-main/kirari/fuwari/mizuki
- [x] Docs research — Astro/Hugo/Pagefind/PaperMod+Stack (scout transcripts: history://AstroI18nDocs, history://HugoI18nDocs, history://PagefindI18n, history://PaperModI18n)
- [x] PoCs — 13 config variants on Astro 7.4.13; results in poc/astro-7.4.13-runtime-results.md; raw logs in poc/logs/
- [x] Report — docs/analysis/2026-11-30-r02-research.md (comparison; candidate contracts C-L1…C-L6; fallback decision table; acceptance matrix A1–A14; Native Capability Matrix; F-ID mapping F-01/07/13/38/67/68/69; handoffs to R1/R5/R7/R8)
- [x] Commit + push research/r02 (see report for final SHA)

## Session incident log

- Session display layer mangled one proper noun repeatedly (`withastro` ↔ `withastro`-like tokens) including inside `edit` tool strings; resolved by constructing the string via character codes in bash/python and byte-verifying. Affects no conclusions.
- Initial CHECKPOINT.md write reported success but the file was absent at commit time; rewritten as this final record.

## Rulings (executing-plans ledger equivalents)

- Ruling: proceeded despite missing explicit Owner-acceptance artifact — direct R2 task dispatch states acceptance exists; dispatch is the operative Owner instruction; discrepancy recorded above and in report §0. Cost if wrong: work products land before Gate A formally opens (no product changes made; risk is procedural only).
- Ruling: PoC evidence uses a disposable project outside the repo (`/home/ian/tmp/r02-poc`) with source+lockfile+logs copied into this evidence dir — matches "隔离局部 PoC" and avoids any repo pollution. Cost if wrong: none (reproducible from copied source).

## Closeout correction (D1–D5)

- Verified worktree `/home/ian/.omp/wt/research-r02-Suntory`, branch `research/r02`, pre-closeout HEAD `d442d213` = remote SHA; frozen base `a1732e98`, frozen product baseline `9df2a1a`.
- D1: canonical `9df2a1a` i18n blob-identical to Firefly `5de25c40`; zh_CN fallback at `translation.ts:42-50`; no i18nConfig/override; report matrix/F-ID/RETAIN judgments corrected (FIX/ADOPT candidates are proposals, not existing capability).
- D2: exact byte/SHA-256 comparison replaces `du -sk` claim — c1 941 B/7 routes/0 JS vs c6-clean 916 B/7 routes/0 JS (4/7 file hashes identical), d2-single 572 B/4 routes; theme-layer overhead explicitly NOT_VERIFIED (Shared PoC).
- D3: `poc/project/reproduce.sh` + `poc/results-2026-11-30/` — 13 config files / 13 scenarios, clean dir per scenario, `npm ci` from official registry, expected failures (`c6`, `c7-upper2`, `c7-baddefault`) all matched; per-file exact bytes + SHA-256 manifests. `diagnostics-selfcheck.mjs` PASS (8 use-case groups U1–U8).
- D4: authority order `frontmatter lang > locale directory > migration filename suffix` with conflicts reported; native-config coexistence limited to tested shape (automatic routing, no fallback, no middleware, SSG, manual `[lang]` routes); all other user-config combinations NOT_VERIFIED.
- D5: Gate A acceptance comment `7267208979` verified; report §0 corrected; no re-request.
- Deliverables unchanged in scope: only `docs/analysis/2026-11-30-r02-research.md` and `docs/evidence/2026-11-30-r02/` on `research/r02`; no product code, shared docs, merge, or issue-status changes.
