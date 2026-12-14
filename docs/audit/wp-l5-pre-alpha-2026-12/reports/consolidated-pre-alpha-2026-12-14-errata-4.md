# Errata — R8 Node 24 packed-theme withdrawal (GATE-L5-R8, delta v1.4 §6 item 7) (2026-12-14)

Appended under the archive's append-only policy. Nothing already archived is modified or removed; this
record withdraws incorrect packed-theme acceptance narratives under the amended R8 contract.

## Authority

**Date:** 2026-12-14.

**R8 contract delta v1.4** (Owner-approved revision 2), proposal digest SHA-256
`055092e7f3238679535bacdbe5d6948e4c38567603fa48574e95af4578cc2ca9`, as archived in
`consolidated-pre-alpha-2026-12-14-errata-3.md`.

## Archived statements withdrawn

| Document | Location | Quoted sentence |
| --- | --- | --- |
| `reports/consolidated-pre-alpha-2026-12-14.md` | §1 (R8 post-merge run paragraph) | Node 24 passed the same step, and Astro Check 22/24, `quality` and `audit` passed. |
| `reports/consolidated-pre-alpha-2026-12-14-corrected.md` | §1 (R8 post-merge run paragraph) | Node 24 passed the same step, and Astro Check 22/24, `quality` and `audit` passed. |

Each sentence appears immediately after the record of run `49074198271` failing on Node 22 at the step
"Test multilingual feeds and sitemap from the packed theme". `consolidated-pre-alpha-2026-12-14-errata-2.md`
documented CI step-level facts for the corrected closeout; this record applies the **GATE-L5-R8** verdict
text under delta v1.4 §6 item 7 and withdraws the narratives above and any archived receipt or narrative
with the same implication.

## Withdrawal (GATE-L5-R8 verdict text)

Any archived receipt or narrative that states WP-L5-R8 packed-theme acceptance was met by a **Node 24**
Actions leg, or that **both** Node 22 and Node 24 executed the packed-theme step, is **withdrawn**.
Under delta v1.4 digest `055092e7…`, only **Node 22** step-level **success** on the packed-theme step
satisfies the mandatory R8.3 amendment predicate; Node 24 packed-theme scope is **out of mandatory
acceptance**; skipped steps are **SKIPPED**, never PASS.