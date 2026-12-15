# WP-L5-ML1 contract delta v1.2 — binding basis, write scope and the superseded M8 text (2026-12-13)

Amends `docs/wp-l5-ml1-contract.md` (`609329012e…`) together with delta v1.1 (`2f752821…`). Issued
after `REV-L5-ML1` returned `NOT_SUPPORTED` on two findings about the acceptance basis rather than the
candidate's behaviour.

## 1. Why this delta exists

The review raised two findings that are correct on the documents as they stood:

- **RF-01.** The frozen contract still contains M8 as an empty recursive `diff -r`, and delta v1.1
  called itself "additive only" while replacing M8's criterion. A reviewer is entitled to read the
  frozen text as still binding. That ambiguity is a defect in the acceptance basis, not in the
  candidate.
- **RF-02.** Three changed paths are outside §3 as written: `src/lib/post-slug-collision.ts`,
  `docs/wp-l5-ml1-contract-delta-v1.1.md`, and `scripts/build-theme-package.mjs`.

Neither finding shows the product is wrong. Both show the contract did not say what it meant. This
delta says it.

## 2. The acceptance basis is the contract plus its deltas

The Owner's instruction for this campaign is to "record an explicit amendment without rewriting
historical contract or acceptance bytes" (D-2, 2026-12-13). A versioned delta is that instrument: it
amends the basis without editing the frozen file. The frozen `docs/wp-l5-ml1-contract.md` stays
byte-identical at `609329012e…`; the deltas are committed beside it and are equally binding.

**The acceptance basis for `WP-L5-ML1` is therefore:**

1. `docs/wp-l5-ml1-contract.md`, sha256 `609329012e0684911910ea1c3ac96a29abda7fa86ee725d6fbe2645b1b989601`;
2. `docs/wp-l5-ml1-contract-delta-v1.1.md`, sha256 `2f752821add5056d378bc1e1ab8d58a61fa6f04d85728e9074d95517e0e1b75c`;
3. `docs/wp-l5-ml1-contract-delta-v1.2.md` (this file).

**M8 in §4 of the frozen contract, and the M8 row of its §5 table, are superseded by delta v1.1 §2
and are not acceptance criteria.** A gate or review that evaluates M8 by an empty recursive `diff -r`
is applying a clause this basis removes; a candidate that reports a raw `diff -r` as its M8 evidence
has not met the requirement (delta v1.1 §4). M8 is evaluated as M8a (route-set invariance), M8b
(normalised rendered-content equivalence) and M8c (recorded build nondeterminism). The measured 78
differing paths are the expected consequence of the product's `Math.random()` banner subtitle and
Astro's scoped-style identifiers, both of which M8c requires to be recorded rather than eliminated.

## 3. §3 write scope, restated

Add to §3's allowlist, in addition to everything it already permits:

- `src/lib/post-slug-collision.ts` — the same-locale collision predicate M7 requires. A new module
  under `src/lib/` is permitted **only** if it is imported solely by `buildPostRoutePaths` and its
  callers, adds no configuration key, and changes no visibility decision. Any other new file under
  `src/lib/` remains a scope violation.
- `docs/wp-l5-ml1-contract-delta-v1.1.md` and `docs/wp-l5-ml1-contract-delta-v1.2.md` — the deltas are
  part of the basis and must be committed with the code.

Explicitly **not** permitted: `scripts/build-theme-package.mjs`. The template-literal change in the
current candidate is a cosmetic no-op with no requirement behind it, and §7 already forbids an
unrelated refactor. It must be reverted, not regularised. A candidate that still carries it fails
scope.

## 4. Re-evaluation required

This delta changes the basis, so the previous `GATE-L5-ML1` PASS and `REV-L5-ML1` `NOT_SUPPORTED` are
both superseded and neither is inherited. At the corrected candidate:

1. a fresh independent gate evaluates M1–M10 against the basis in §2, including the scope allowlist
   in §3 applied as an **allowlist**: every changed path must appear in §3 or be a new file in the
   categories §3 names, and any other path is named as a finding;
2. then its numbered review, independently.

Both must reach a supporting verdict before integration. No requirement other than M8's instrument and
the scope allowlist changes; M1–M7, M9 and M10 stand as written.
