# WP-L5-I4C contract delta v1.2 — scope of evidence files and what each RED must bind to (2026-12-13)

Amends `docs/wp-l5-i4c-contract.md` (`21cd6514…`) with delta v1.1 (`598a7e7f…`). Issued after
`GATE-L5-I4C` round 1 returned `FAIL` on three grounds: two of them are defects in this basis, one is
a defect in the candidate's evidence.

## 1. Why

The gate found that `docs/wp-l5-i4c-contract-delta-v1.1.md` and the capture files under
`receipts/captures/` are outside the write scope. That is correct: delta v1.1 permitted
`receipts/wp-l5-i4c-contractor-*.json` and `receipts/captures/wp-l5-i4c-*.txt`, and the Contractor
named its captures `c1-c3-red.txt`, `c4-red.txt`, `c5-red.txt`, `green-all.txt`, which match neither
pattern; and no delta ever permitted a delta file. The basis was wrong, not the Contractor.

The gate also found that C1 and C3 do not have a binding baseline RED, and that C2's RED fails for a
missing test hook rather than for the defect. Those are real evidence defects, and they expose a
question the contract should have answered: what a RED binds to when the defect is a race or a state
that the baseline can reach only sometimes.

## 2. §1 write scope, corrected

Replace delta v1.1 §2's capture pattern and add the delta files:

- `docs/wp-l5-i4c-contract-delta-v1.1.md` and `docs/wp-l5-i4c-contract-delta-v1.2.md` — part of the
  basis, committed with the code.
- `receipts/captures/*.txt` — captured command output only, each file being the raw output of a
  documented command with its command line and exit status. No source, no product change.

`receipts/wp-l5-i4c-contractor-2026-12-13.json` stays permitted. Nothing else under `receipts/` is.

## 3. What each RED must bind to

- **C1.** First measure the baseline: on a production build of the base commit, count the module
  imports of `pagefind.js` (not the `HEAD` probes). If the baseline yields exactly one, then C1 has no
  baseline behaviour to reject, and a fabricated RED is worse than none. In that case C1 is proven as
  a **structural** guarantee, classified `NOT_VERIFIED_ORDER` with that reason recorded, by a unit test
  of the loader-selection branch: when `window.__loadPagefind` exists the page calls it and defines
  nothing; when it does not, the page defines a loader, publishes it under the same name, and reuses a
  pending load rather than starting a second import. Record the baseline and candidate counts side by
  side. If the baseline does yield two imports, produce the RED that shows it.

- **C2.** The test must not depend on a hook that does not exist in the baseline. Drive the transition
  with a `document`-dispatched `pagefindready` and assert the visible result — the loading state ends
  and the search is usable. The RED is the same test against the baseline, failing because the
  `window`-dispatched event never reaches the page. A failure caused by a selector that only the
  candidate introduces is not a RED for C2.

- **C3.** Assert the terminal state **positively**: after a forced probe failure, an element that
  exists only after initialization (the search input or the results region) is visible. `toBeHidden`
  on an element the baseline never renders passes vacuously and proves nothing. The RED is that
  positive assertion timing out against a baseline that never leaves its loading state.

- **C4, C5.** Unchanged; the gate accepted both as `DEMONSTRATED_TDD`.

## 4. Receipt identity

The Contractor's receipt named `e82eeec9` while the last product commit is `481c647`. The receipt
must name the last commit that changes product or test code, and the commit that updates it must
change only files under `receipts/` (delta v1.1 §3). Check the name against
`git rev-list --max-count=1` of the product path, not against memory.

## 5. Acceptance effect

No product requirement changes. The gate evaluates C1–C5 against §3's binding rules and checks scope
against §2. A candidate whose evidence does not bind to the defect still fails, however green it is.
