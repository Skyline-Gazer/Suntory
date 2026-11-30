# R2 Internationalization Research — working checkpoint (final)

Task: Skyline-Gazer/Suntory #15 R2 (Project #19). Branch `research/r02` @ worktree `/home/ian/.omp/wt/research-r02-Suntory`, base `a1732e98a7297c2903807ccafd874421dc34fd04` (Owner correction round C1–C5 brief revision).
NOTE: an earlier version of this checkpoint (written at session start) was lost from the worktree mid-session — this file is the complete final record.

## Pre-flight record (2026-11-30)

- **#3 Matrix v2 acceptance — discrepancy noted.** Verified: Matrix v2 delivered at `canonical/audit-and-analysis` `ed769139` (G3 round-4 PASS, `docs/evidence/2026-11-29-g3-cross-audit/`); errata E1–E6 at `0225e602`; owner corrections C1–C5 folded into brief at `a1732e98`; errata E7–E9 registered in issue #3 comment `7266874225` (2026-11-30T02:17Z) which still calls explicit Owner acceptance "the only remaining blocker". Issue #15 body likewise says BLOCKED at its last recorded update. The R2 task dispatch (Owner side) states acceptance exists and orders execution → proceeding per direct instruction; this note is the record. NOT_VERIFIED: an explicit acceptance record on #3/Project #19 (read tools could not show one newer than `7266874225`).
- Frozen brief read in full from `a1732e98` (blob `df9fcbbb`); brief blob at `0225e602` (`d35b1487`) differs — the C1–C5 revision is the controlling text.
- Remote check: `refs/heads/audit-and-analysis` on github.com/Skyline-Gazer/Suntory = `a1732e98` (base already on remote → push of `research/r02` adds only this task's commits). `refs/heads/main` = `9df2a1a` (G1-frozen product SHA).
- Scope: R2 only. No shared-doc edits, no merge, no issue status updates, only `research/r02` push of report + this evidence dir.

## Fixed references

- Product (Shirone-derived M3E rewrite, Suntory local `main`): `923da07e` = `shirone/main` `2a91f325` lineage
- Firefly-derived Stage 2 baseline: `1585aabf`; Matrix v2 product code base `9df2a1a` (G1-frozen; = Skyline-Gazer `main`)
- Upstream Firefly: `5de25c40` (firefly/master); Kirari: `5700bcde` (kirari/main); fuwari `6d39b0d` (same UI-dict family, no content i18n); mizuki — single-language theme, no i18n files (low relevance)
- Astro latest stable at execution: **7.4.13** (npm `latest`, GitHub release published 2026-11-18, engines node ≥22.23.4); PoC lockfile sha256 prefix `466914f3ac23623c`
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
