# WP-L5-I4C contract — client runtime lifecycle: pagefind loading, panzoom listener ownership, request dedup (2026-12-13)

Work package `WP-L5-I4C`, acceptance gate `GATE-L5-I4C`, review `REV-L5-I4C`. Base: the `dev` head the
dispatch names. Provenance: upstream `CuteLeaf/Firefly` PR #742, head
`4fe3e3f2db5828593fa79b3f2275e6a508fef092`, baseline pin `5de25c40`, adopted under the Owner's D-4
extension (2026-12-13). This contract is committed to the repository together with the code it
governs, in the same commit range, and its bytes are frozen once dispatched.

## 1. Scope

Paths this work package may change:

- `src/pages/search.astro`
- `src/components/pages/AdvancedSearch.svelte`
- `src/plugins/diagram-panzoom-script.js`
- `src/utils/fetch-dedup.ts`
- new test files under `scripts/` and `tests/`
- `docs/wp-l5-i4c-contract.md` (this file)

Every other path is out of scope. In particular: `src/components/layout/Navbar.astro`,
`src/components/controls/Search.svelte`, `src/utils/memos-adapter.ts`, `package.json`, any lockfile,
`astro.config.mjs`, `starter/`, and anything under `src/pages/[locale]/`.

Two parts of upstream PR #742 are **not** adopted, for recorded reasons:

- `src/utils/memos-adapter.ts` — the dynamic-memos feature was removed by WP-L5-08. Restoring or
  editing that file would restore a removed feature. Not adopted.
- the `immersive-reading-utils.ts` call reorder — in the retained product
  `updateImmersiveReadingVisibility()` reads only `immersiveConfig().enable`, `isPostPage()` and
  `isDesktop()`, none of which `enterImmersiveReading()` changes, so moving the call changes no
  observable state. A requirement that cannot be shown to change behaviour is not adopted.

## 2. Atomic requirements

### C1 — one pagefind import per document

In a production build, a page must import `pagefind.js` at most once regardless of which entry point
asks for it. The navigation bar already exposes a de-duplicated loader as `window.__loadPagefind`.
The search page must use that loader when it exists instead of defining and running a second one. If
it does not exist, the page may define its own loader, and it must publish it under the same name
`window.__loadPagefind` and reuse any already-pending load, so that a second caller does not start a
second import.

Observable: instrument the module import (or count requests for `pagefind.js`) on a production build
of `/search` and assert exactly one.

### C2 — one event target

Every producer of `pagefindready` and `pagefindloaderror` dispatches on `document`, and every
consumer listens on `document`. `window` is not an event target for these events anywhere in the
product after this work package.

Observable: `window.dispatchEvent(new Event('pagefindready'))` reaches no consumer; a
`document`-dispatched event reaches both the navigation search and the advanced search.

### C3 — a failed pagefind load is observable, never a silent hang

A non-200 response to the `HEAD` probe, or a rejected `import`, must end in a dispatched
`pagefindloaderror`. The search page must leave its loading state on either event: on
`pagefindready` it initializes; on `pagefindloaderror` it stops waiting and renders its error or
empty state. It must not remain indefinitely in a "loading" state with no event having fired.

Observable: with the `pagefind.js` probe forced to fail, the advanced search page reaches a terminal
state and does not hang.

### C4 — panzoom listener ownership across reinit

`initInteraction` owns one `AbortController` per container. Every listener it registers on the
container — `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `dblclick`, and each control
button's `click` — is registered with that controller's signal. A reinit aborts the previous
controller before registering the new set. After N reinits of the same container, exactly one set of
listeners is live.

Observable, and the reason this is a real defect rather than a leak: today a `dblclick` is handled by
every listener ever registered. With two live listeners the first zooms and the second, seeing a
non-unit scale, resets — a double-click appears to do nothing. So: reinit a container an even number
of times, dispatch one `dblclick`, and the scale must advance by exactly one step. It must advance by
exactly one step after any number of reinits, which is only true when one set of listeners is live.
The existing control-bar removal in `_diagramPanZoomReinit` stays.

### C5 — dedup cache cleanup raises no unhandled rejection

`fetchWithDedup` consumes the promise derived by `finally`, so a failed fetch produces no
`unhandledrejection` event, while the caller still receives the rejection. The same shape applies to
any other `finally`-based cache cleanup in the changed files.

Observable: a Node process with an `unhandledRejection` listener calls `fetchWithDedup` against a URL
that fails, catches the rejection, and observes no `unhandledRejection`.

## 3. Acceptance surfaces and their level

- **C1, C2** — production build served locally; request and event observation in a real browser
  (Playwright). A unit test may additionally prove the loader-selection branch.
- **C3** — Playwright against the production build with the pagefind probe intercepted to fail.
- **C4** — unit test over the plugin's exported reinit entry, in a DOM environment, counting listener
  effect; plus one Playwright assertion that a real reinit does not double-zoom.
- **C5** — Node unit test with `unhandledRejection` observation.

No requirement is satisfied by reading source text alone. A source-text assertion may accompany a
behavioural test but never replace it.

## 4. TDD classification

Every behaviour-changing requirement above is developed Red–Green–Refactor and classified in the
receipt as `DEMONSTRATED_TDD`, `RETROSPECTIVE_REGRESSION` or `NOT_VERIFIED_ORDER`. For each:

- the RED must fail **for the stated reason**, not because of a missing import, a syntax error or a
  missing fixture;
- at least one negative control per requirement must fire its own predicate (for example, the C4
  count test must fail when the abort is removed);
- the RED capture is retained with the command that produced it and its exit status.

## 5. Prohibited

- No change to `Navbar.astro`'s loader behaviour beyond what C1 requires of the search page; its
  dedup and its error stub stay.
- No new dependency, no dependency version change, no lockfile change.
- No change to the pagefind index generation, its output path, or the build pipeline.
- No test that asserts source text in place of behaviour for C1–C5.
- No removal or weakening of an existing test to make this work pass.
- No unrelated refactoring, formatting sweep, or rename outside §1.

## 6. Retained obligations

- The navigation search (`Search.svelte`) keeps working on every page, including its existing
  `pagefindloaderror` handling.
- The advanced search keeps working on a normal production build, with results returned for a query
  that has matches.
- The panzoom controls keep working on a normal diagram, including drag, double-click zoom, reset and
  the control bar.
- The existing WP-L5-I4A, I4-B, ML1 and security-regression suites continue to pass unchanged. If a
  change to this work package makes one of them fail, that is a finding, not a licence to edit it.

## 7. Evidence

The receipt reports, per requirement: the command, its exit status, the observed value before and
after, and the path of the retained capture. Every digest in the receipt is computed with
`sha256sum` from the file on disk at the time of writing. A value copied from an earlier report is a
finding.

## 8. Deliverables

1. The five requirements implemented within §1's paths.
2. Tests and their RED captures, retained.
3. `docs/wp-l5-i4c-contract.md` committed with the code, byte-identical to this file.
4. A receipt at `receipts/wp-l5-i4c-contractor-<date>.json` reporting per-requirement evidence,
   TDD classification, and the exact candidate identity (head, tree, base).
5. One pull request against `dev`, with the contract and the code in the same range.
