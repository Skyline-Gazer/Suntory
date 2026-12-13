# WP-L5-R9 contract delta v1.1 — upgrade/rollback harness correction (2026-12-13)

Amends `docs/wp-l5-r9-contract.md` (frozen, `c09e5e81…`). Owner authority: decision D-1A.
Additive only; no historical contract, receipt or acceptance byte is rewritten.

## 1. Withdrawn evidence

GATE-L5-R9 round 2 (`c92d1c8f…`) and REV-L5-R9 round 2 (`b5a1d1c5…`) accepted O-03 at
`3c0d011f`. That evidence is withdrawn **as a basis for integration** because the harness did
not prove what it reported:

- `R9-03` passed one `packDir` to both packing calls; prior and next share package name and
  version, so `npm pack` wrote the same `<name>-<version>.tgz` twice and the second overwrote
  the first.
- Both reported digests were computed after the second pack and resolved to the same file.
- Only npm was exercised. No build ran after the upgrade or after the rollback.

The receipts and evidence directories remain in the record unchanged. They are simply no
longer relied upon.

## 2. Artifacts under test

- **Prior artifact:** packed from the accepted pre-R7 packaging baseline, `dev`
  `d90c0e97a4c726f32178412b46ec7a6ca41f4295` (the base R7 and R8 were cut from).
- **Next artifact:** packed from the R9 round-3 candidate, which is the integrated product —
  R7, R8, R8 round 3 and the R12 noindex amendment on `dev`, plus this round's harness
  correction.

Both artifacts may carry the same package name and version. Identity is established by
content, not by version.

## 3. Required correction (Owner, D-1A §"Required correction")

1. Pack prior and next into **separate isolated directories**.
2. Record each artifact's **commit, tree, SHA-256 and file inventory immediately after
   packing**, before any installation.
3. Prove the two artifacts have **genuinely different product contents**, not merely
   different archive metadata: identify at least one product file present only in the next
   artifact and one only in the prior, and assert them from the packed contents.
4. Verify **neither artifact is overwritten or modified** during the whole test — re-hash both
   at the end and compare.
5. Exercise **both npm and pnpm**, each in its own clean consumer workspace.
6. **Seed and hash the user-owned files before the first installation.**
7. Install prior → build → upgrade to next → build → roll back to prior → build.
8. Verify the **installed theme identity and the distinguishing product contents at every
   transition**. Package-manager exit 0 is not proof that the requested artifact was
   installed; read the installed tree.
9. Verify user-owned content, configuration, assets and every other contractually protected
   file remain unchanged at every step.
10. Permit only expected package-manager manifest and lockfile changes; do not classify those
    as user-content loss.
11. Include negative controls that detect: **artifact-path aliasing** (two packs resolving to
    one file), **incorrect installed artifact identity**, and **user-data modification**.

## 4. Retained obligations

The existing clean-install, diagnostics, package-boundary and CI obligations of the R9
contract are unchanged and must still pass.

## 5. Prohibited

No version bump, no registry publication, no artificial version change, no unrelated product
modification. Do not claim published-version or semver compatibility from same-version local
tarball transitions; those remain deferred under their existing lifecycle policy.

## 6. Acceptance

PASS only with every correction item evidenced from logs, both package managers exercised,
the three negative controls demonstrated to fire, user-owned hashes equal at every step, the
two artifacts proven distinct and unmodified, regressions green, and no unexecuted mandatory
predicate. The RED must be genuine: the round-2 harness, run against this contract, must fail
the aliasing control before the correction is applied.
