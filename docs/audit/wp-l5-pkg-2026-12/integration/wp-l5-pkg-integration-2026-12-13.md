# WP-L5-PKG — integration and closeout evidence (2026-12-13)

Binding: Owner Decision — WP-L5-PKG Final Integration, room `WP-l5` message
`637a68d7-c2e7-4a4c-974c-9df12cc3493c`. Every value below was read from GitHub and from the local
repository by GC immediately before and after the merge, not taken from a report.

## 1. Pre-merge verification (fail-closed)

| Expected (Owner) | Observed | Result |
|---|---|---|
| Candidate `6d307fa042d2698ec6de7f6473c08cc12aff9a37` | PR #127 head, `refs/heads/l5-pkg` | match |
| Product tree `dcafe7012773a75e8fff4bc9e3ce3b88b58080ae` | tree of `6d307fa04` | match |
| Base `9c37b6258ca350638e06474e722e28f36b4157af` | `refs/heads/dev` tip | match |

- PR #127: `OPEN`, `MERGEABLE`, `mergeStateStatus: CLEAN`, base `dev`.
- Required CI at `6d307fa04`: `quality`, `audit`, `Astro Check` 22 and 24, `Astro Build` 22 and 24 — all
  `SUCCESS`. `Sourcery review` `SKIPPED` (advisory), `CodeRabbit` `SUCCESS` (advisory), Vercel preview
  comment `SUCCESS`.
- Merge executed with an expected-head guard (`--match-head-commit 6d307fa04…`).

## 2. Merge identity

- Merge commit `3d915d8e4fe65afa9c8385c7d0608a2a83dc1c1d`, merged 2026-12-12T16:17:46Z.
- Parents: `9c37b6258ca350638e06474e722e28f36b4157af` (`dev`) and
  `6d307fa042d2698ec6de7f6473c08cc12aff9a37` (accepted candidate).
- Tree: `dcafe7012773a75e8fff4bc9e3ce3b88b58080ae` — identical to the accepted candidate tree.
- `git diff 6d307fa04 3d915d8e4` is empty: the merge introduced no content beyond the accepted candidate.
- `refs/heads/dev` now points at the merge commit; `refs/heads/main` unchanged at `9df2a1a2e`.
- Committed PLAN Delta r6 at `docs/wp-l5-pkg-plan-delta-r6.md` still recomputes to
  `04221694b12b206bc2bde5a9c95ed0adcc6a21ed574a559fae3da1a39ae3ef8d`; Delta r2 at
  `docs/wp-l5-pkg-contract-delta-r2.md` to `883ba11c…`; frozen contract untouched.

## 3. Post-merge CI on the actual merge revision

| Workflow | Run | Conclusion |
|---|---:|---|
| Build and Check | `48996634953` | success — jobs: Astro Build 24, Astro Check 24, Astro Check 22, Astro Build 22 all success |
| Code quality | `48996634995` | success |
| Asset provenance | `48996634904` | success |

Two Dependabot update runs were in progress on the repository at the same time; they are scheduled
dependency-update jobs, not part of this integration and not triggered by it.

## 4. Acceptance basis carried forward

- Independent `GATE-L5-PKG` round-6 verdict **PASS** at `6d307fa04`, receipt
  `wp-l5-pkg-gate-receipt-2026-12-12-r6.json` sha256
  `1f698bb55e9ab577672edc723e313c5c17e024a5f4bb6e7217e5477efaa4c03b`, summary `3ef7ad82…`.
- Tarball `6a2185fe8fe1396485a34fff65f3cbc8fba65175afb112177fc9e334628d159d`, 303 members, bundled
  integration `313f790151f28015454275c5adc978a9217ceeac5214a187b32622a42a99c0fd`.
- Round 5 remains **FAIL** and preserved; r3 and r4 PASS verdicts remain historical and are not inherited.

## 5. Boundaries maintained

- No merge into `main`; no npm publication; no version bump; no deployment; no modification of another
  repository; Stage-2 remains **LOCKED**.
- `OFF-06` (Officina/Ordo) is separate and unaffected.
- Firefly-Docs follow-up retained as a separate outstanding item.

## 6. Reconciliation performed

- Issue #5 (Suntory) received a closeout comment recording the packaging WP as delivered and integrated,
  with the residual issue scope called out rather than silently closed.
- `docs/ROADMAP.md` on `dev` updated with the WP-L5-PKG row and the merge identity (docs-only change).
- Archive (`audit-and-analysis`) receives this record, the Owner authorization, and the closeout.
