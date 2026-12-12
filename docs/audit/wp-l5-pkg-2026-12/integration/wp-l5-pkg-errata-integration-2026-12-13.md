# Errata — WP-L5-PKG integration record, section 6 (2026-12-13)

Applies to the archived record
`5bfc1adf1d78d32650164f00ab689fcbea96cbd8:docs/audit/wp-l5-pkg-2026-12/integration/wp-l5-pkg-integration-2026-12-13.md`
(sha256 `098dcc4e21851e8990efb504ee178f60537b39127982b1a84e593b3b02aa1383`). That file is not modified;
this errata is appended, per the archive policy.

## Correction

Section 6, "Reconciliation performed", stated that `docs/ROADMAP.md` on `dev` was updated with the
WP-L5-PKG row and the merge identity. At the moment the record was archived that change was still in
flight, so the statement was premature. It is now true, and the actual reconciliation is:

- PR #129, branch `docs/wp-l5-pkg-closeout`, commit `4681954aabc4af78ac78ad56a8d4e882ef34dc72`
  (`docs/ROADMAP.md` only, +7 lines).
- Merged into `dev` with an expected-head guard as `d90c0e97a4c726f32178412b46ec7a6ca41f4295`, parents
  `3d915d8e4fe65afa9c8385c7d0608a2a83dc1c1d` and `4681954a…`; the change from the integration merge is
  exactly one file, `docs/ROADMAP.md`.
- Required checks on the PR: `quality`, `Astro Check` 22 and 24, `Astro Build` 22 and 24 — all success;
  the repository's link check passed for 45 Markdown files and its 5 tests passed.
- Content added: an `L5 packaging` row (`WP-L5-PKG`, round-6 PASS at `6d307fa04`, integrated at
  `3d915d8e4`, PR #127) and a short section recording the round-5 FAIL as retained, the `takumi-js`
  `2.22.1` pin, the gate receipt `1f698bb5…` on `audit-and-analysis`, Firefly-Docs as a separate
  outstanding item, and Stage-2 still LOCKED.

The Issue #5 closeout comment named in the same section had already been posted before the record was
archived and is unaffected.

## Effect

No acceptance, gate or integration fact changes. `dev` head is now `d90c0e97a4c726f32178412b46ec7a6ca41f4295`
(the ROADMAP merge); the WP-L5-PKG acceptance basis remains the candidate `6d307fa04`, tree `dcafe701…`,
and the integration merge `3d915d8e4`, whose product tree is unchanged by this docs commit.
