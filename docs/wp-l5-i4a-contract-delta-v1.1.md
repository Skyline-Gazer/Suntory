# WP-L5-I4A contract delta v1.1 — config scope and D-surface coverage (2026-12-13)

Amends `docs/wp-l5-i4a-contract.md` (`66105a5a…`). Additive only.

## 1. Why this delta exists

The round-1 candidate (`3f522bd15fe65abfe3d73cecadb459e661d5799f`, PR #136) changed two paths
that §1 did not name, and its D-surface assertions cover fewer surfaces than §3 names. Neither is
a product defect. The first is a contract-scope omission by the dispatcher: running a Playwright
spec from `tests/` alongside the existing specs in `src/components/features/` requires registering
a second Playwright project. The second is an evidence gap against the acceptance table.

## 2. Authorized paths (added to §1)

- `playwright.config.ts` — permitted only to register the new spec as an additional Playwright
  project. The existing project must keep `testDir: "src/components/features"` and the same six
  `testMatch` entries, so `pnpm exec playwright test` runs exactly the same existing specs as
  before plus the new one.
- `scripts/r8-playwright.config.mjs` — existing file; permitted to strip the `projects` key so its
  own `testDir`/`testMatch` apply. No other change to that file.

The `tests/R8.spec.ts` change (the `fixtures` category count `1` → `3`) is authorized under
contract §6: it is a count-only change, it is caused by two new past-dated fixtures in that
category, and the future-dated fixture is correctly excluded from the count.

## 3. D1 — every named surface needs a non-vacuous assertion

Contract §3 names the surfaces for D1. The round-1 test asserts absence from `index.html`, the
feed and index files, and Pagefind. The following named surfaces have no assertion and must get
one:

- every pagination page (`2/index.html`, `3/index.html`, …);
- `archive/index.html`;
- every file under `categories/`, including the fixture category's own page;
- every file under `tags/`, including the fixture tag's own page;
- every file under `series/`;
- the per-page Markdown mirror: `posts/wp-i4a-future-scheduled.md` must not exist.

Where a surface aggregates counts rather than listing slugs (the tags index, the categories
index), assert the count excludes the future-dated post. An assertion that passes because the
surface never mentions the fixture for an unrelated reason is vacuous and does not count; the
future fixture must be reachable by that surface's own selector. If a surface cannot be made
non-vacuous with the existing fixtures, add the minimum fixture metadata needed (for example a
`series` value) and say so.

## 4. D2 — the OG artifact must be asserted

Contract §3 requires `dist/<route>/index.html` **and its OG image** for the future-dated post.
The round-1 test asserts only the HTML file. Assert the OG artifact exists (a glob under the OG
output directory matching the slug is sufficient) and name the path in the evidence.

## 5. Unchanged

Every other item of the contract stands. The scope, the atomic requirements A1–A6, B1–B5,
C1–C2, D1–D8, E1–E4, the TDD rules, the prohibited list and the retained obligations are not
amended.

## 6. Acceptance effect

The Gate evaluates the candidate against the contract plus this delta. It must treat a D1 surface
without a non-vacuous assertion, or a missing D2 OG assertion, as an unproven requirement.
