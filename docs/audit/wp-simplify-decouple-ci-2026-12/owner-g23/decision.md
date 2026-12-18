# Owner decision · #154 · Continuity Generation 23

Date: 2026-12-18

## Mandatory role binding

- **Singer / Cursor Composer 2.5 (`cursor/composer-2.5`)** is the sole implementation actor for substantive code, tests, CI configuration and subsequent defect fixes. Composer must actually execute code changes.
- **Codex GC** coordinates recovery, planning, dispatch, progress and evidence management. GC must not take over Composer's implementation responsibility.
- **Kierkegaard** is the independent reviewer and must remain separate from implementation.
- **Euclid** is the sole Owner of `GATE-SIMPLIFY-DECOUPLE-CI` and must remain separate from implementation and independent review.
- If Composer is unavailable, implementation stops and reports `BLOCKED`. No implementation model switch is permitted without explicit Owner authorization.
- The reviewer and Gate Owner may be replaced only while preserving their separation from implementation.

These bindings apply to the current and subsequent sessions until the Owner changes them.

## Execution direction

Continue the existing OpenSpec change and approved contracts without adding a WP, quality gate or research phase. Reuse evidence that remains valid and bound to the applicable candidate. Assign remaining Task 5.2 work and current-candidate performance corrections to Composer. Address nonessential documentation dependency installation, routine Chromium installation overhead, caching and duplicate execution only through the smallest necessary implementation. Revalidate documentation CI at 60 seconds, routine product CI at 180 seconds, repeated builds, repeated browser tests and daily frozen qualification under comparable conditions. Preserve all mandatory verification, safety assertions and P-15 bypass controls.

Independent QA and the sole Gate Owner must issue their own conclusions. GitHub Issue #154, Project status, OpenSpec tasks, CI receipts and the Continuity checkpoint must stay synchronized.

## Preserved evidence and contract limits

The Owner Generation 21 approval remains limited to the four independent npm observations and 32 assertions at:

- candidate `e2b1a4ae47684fac51dd3716cba8b425ddfed830`
- tree `3ba4681b27ca387902423de7d392a005fca70f3e`
- npm graph SHA-256 `4c62139d6396637de657e71504051cd2af28f64d71018a6f7369d5f94a40255a`
- npm lock SHA-256 `c9dec645cb707c0a000c61ba6bb9700d014621cfe47b4b9875f58008c926b2f1`

That approval does not transfer to a successor graph. Preserve the original `UNCLASSIFIED_ERROR`, `GRAPH_CAPTURE_MISMATCH`, damaged v2 evidence and original aggregate FAIL. No §2.1 substitution, retrospective PASS, cross-graph credit or contract waiver is granted.

## Hard stops

LOCKED: merge to `dev` or `main`; formal CI cutover; Ruleset changes; contract relaxation or performance-target changes; release; deployment; Stage-2 unlock. The final unified qualification report is required after all executable Task 5.2 and remaining authorized work is completed. Stop early only for a genuine contract conflict, an unresolvable blocker or an Owner-only decision.
