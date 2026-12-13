# WP-L5-I4C contract delta v1.3 — C3 binds to the state this work package introduces (2026-12-13)

Amends `docs/wp-l5-i4c-contract.md` (`21cd6514…`) with delta v1.1 (`598a7e7f…`) and delta v1.2
(`24871576…`). Issued after `GATE-L5-I4C` round 2 returned `FAIL` on C3 and on the receipt identity.

## 1. Why C3 cannot have a baseline RED

Delta v1.2 §3 asked for C3's RED to be a positive assertion timing out against a baseline that never
leaves its loading state. The gate measured the baseline and found no loading state to leave:
`AdvancedSearch.svelte` at `bbebca08` renders no `pagefind-loading` and no `pagefind-error` element.
The loading state C3 talks about is introduced **by this work package**. An assertion about it cannot
fail on a baseline that does not have it, and the gate is right that the current test passes there
vacuously.

This is the same situation as C1: the requirement is a guarantee about behaviour this work package
adds, not a defect the baseline exhibits. Demanding a baseline RED for it invites a fabricated one.

## 2. C3 restated

**C3 — the loading state must terminate.** If the search page renders a loading state while it waits
for pagefind, that state must end on either event: `pagefindready` initializes the search, and
`pagefindloaderror` ends the wait and shows the error or empty state. It must not persist.

Evidence, at the level §3 names (production build, real browser):

- **Green:** with the probe forced to fail, the loading element becomes hidden and the error or empty
  state becomes visible within the timeout.
- **Negative control, mandatory:** remove the `pagefindloaderror` listener from
  `AdvancedSearch.svelte`, rebuild, and show the same test **fails** — the loading element stays
  visible. Restore the listener. This is what proves the listener is doing the work; a test that
  dispatches the event itself proves only that the handler works when called.
- **Classification:** `RETROSPECTIVE_REGRESSION` or `NOT_VERIFIED_ORDER`, with the reason recorded:
  the baseline has no loading state, so there is no baseline behaviour to reject. A baseline RED for
  C3 is not required and must not be manufactured.

C1's classification follows the same rule and the Contractor's structural RED (`searchDefinesOwnLoader`
failing on the baseline build) is accepted as it stands.

## 3. Receipt identity

The receipt in the tip names `481c647` while the last commit that changes product or test code is
`4829d775`. Name the latter. Determine it with `git log -1 --format=%H -- src scripts tests`, not
from memory, and confirm `git diff --name-only 4829d775 <tip>` lists only files under `receipts/`.

## 4. Acceptance effect

C1, C2, C4 and C5 stand as the gate accepted them. C3 is judged by §2. Nothing else changes.
