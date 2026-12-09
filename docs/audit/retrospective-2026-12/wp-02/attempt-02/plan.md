# REA-WP-02 (Audit-01) execution plan

Principal session: `orca_session_id:e9866d8d-54d1-4aca-a927-f07567cd031a` (Cursor / composer-2.5 per dispatch).

## Immutable inputs

| Input | Value |
| --- | --- |
| Governing baseline B | `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` |
| Cutoff UTC | `2026-12-08T14:56:40Z` |
| Original Firefly SHA | `5de25c40cf3778451107dd2508e869536dac27ad` |
| G01 receipt | `docs/audit/retrospective-2026-12/wp-01/attempt-02/qa-receipt-v2.json` SHA-256 `9e025b2d8c316632d9cab14ec1a39be416a78852ac2e51b958c144dc84c1793c` |
| G01 manifest SHA-256 | `df343d944b37d7bb3b42322c3efd22fff85e16cfd2afc5350d1f0ecb309fe598` |
| Feature denominator | 82 Feature IDs (`F-01`..`F-82`) from frozen `final-feature-decision-matrix.tsv` blob `cafde02e` |

## Write scope

Only `docs/audit/retrospective-2026-12/wp-02/**`. No QA receipt.

## Shard inventory (OD-10)

Disjoint F-ID sets; runtime test trees under scratch `rea-wp-02-test-firefly` (shared read-only source, one writable install).

| Shard | Domain | Assigned F-IDs |
| --- | --- | --- |
| SHARD-PAGES | pages/layout/routes | F-01,F-04,F-07,F-10,F-21,F-23,F-30,F-35,F-36,F-47,F-51,F-53,F-67,F-68,F-69,F-74,F-75,F-80 |
| SHARD-THEME | responsive theme/fonts/display | F-02,F-03,F-05,F-08,F-09,F-27,F-28,F-29,F-31,F-32,F-33,F-38,F-39,F-41,F-42,F-43,F-45,F-56,F-57,F-58,F-72,F-76,F-79 |
| SHARD-MOTION | motion/Swup/scroll baseline contracts | F-66 |
| SHARD-NAV | nav/sidebar/TOC/calendar/search | F-11,F-12,F-13,F-14,F-15,F-16,F-17,F-18,F-22,F-24,F-25,F-26,F-37,F-46,F-49,F-54,F-64,F-65 |
| SHARD-CONTENT | Markdown/math/code/content | F-06,F-19,F-20,F-40,F-44,F-52,F-55,F-59,F-71,F-73,F-82 |
| SHARD-MEDIA | wallpaper/gallery/visual embeds | F-34,F-50,F-60,F-61,F-62,F-63 |
| SHARD-PERSONAL | profile/widgets/stats | F-42,F-43,F-45 (cross-ref THEME), F-77 — see shard matrix for authoritative assignment |
| SHARD-EXTERNAL | comments/third-party | F-44,F-55,F-57 (enabled paths) |
| SHARD-SEO | feed/SEO/OG/publishing | F-01,F-23,F-51,F-53,F-67,F-69,F-75,F-81 (shared read-only refs in evidence) |
| SHARD-SECURITY | privacy/crypto/API surfaces | F-34,F-48,F-50,F-70,F-34 |
| SHARD-ENG | deployment/a11y/build | F-77,F-78,F-79,F-81 |

**Correction:** `SHARD-PERSONAL` owns F-42,F-43,F-45,F-77 only; `SHARD-THEME` excludes those four. `SHARD-SECURITY` owns F-48,F-70 and encryption-related F-34,F-50 static contracts. `SHARD-SEO` primary rows F-75,F-81,F-67,F-69 without duplicating disposition (matrix references only).

Expected ID union: 82 + discovered behaviors via delta-register.

## Checkpoint strategy

1. Freeze register + anchors (`matrices/01-*`, `02-*`) — **checkpoint A**
2. Complete all shard static passes — **checkpoint B**
3. Runtime probe (build/preview smoke) — **checkpoint C**; failures → `BASELINE_RUNTIME_BLOCKED_*` classification
4. Merge `evidence.jsonl`, `manifest.json`, `report.md`, validator exit 0 — **handoff**

Resume: re-run `scripts/build_handoff.py` + `validate_handoff.py` after shard completion.

## Runtime isolation

- Read-only product source: `/home/ian/workspace/rea/rea-wp-02-source` @ B
- Firefly baseline tree: `/home/ian/workspace/rea/rea-wp-02-scratch/rea-wp-02-test-firefly` @ `5de25c40`
- Scratch/TMP: `/home/ian/workspace/rea/rea-wp-02-scratch/contractor-cursor`

## Out of scope (explicit)

Audit-02..08, product repairs, QA receipt, WP-08/09 runtime equivalence matrices (F-66 dynamic matrix deferred to REA-WP-09 with baseline contracts anchored here).