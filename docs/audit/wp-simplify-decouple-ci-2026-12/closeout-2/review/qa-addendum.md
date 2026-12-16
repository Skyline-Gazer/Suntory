# Averroes Generation 8 QA addendum

**Reviewer.** Averroes  
**Routing.** `group/free-deepseek` only. No routing failure occurred.  
**Candidate.** Commit `a8bbb30e3f58a4df48a367c47e36264880d94108`, tree `39bda937ab9784502880768ee7171aab466a7278`.  
**Scope.** Read-only addendum covering the revised proposal design, the evidence-only peer follow-up, and the Owner's bounded Task 5.2 scope authorization. No repository edits, cleanup, tests, builds, installs, I4E replay, implementation, activation, or cutover were performed. No replay was performed. No Gate verdict is issued.

## 1. Reviewed identities

The staged proposal manifest verifies all six listed files.

| Artifact | SHA-256 |
|---|---|
| Staged `design.md` | `9b6d224bd4656dc2078082c2047909a9719ef5135f4c560692e4d4b4b3a42b5b` |
| Staged `proposal/SHA256SUMS` | `e8c1fb2533954a4f40e9c94ae079d3f5d731c47f51a71b7153f321fddc8d6b74` |
| Staged `qualification/peer/followup.json` | `e3ec16087a5a788028615463d604b846da6de0b4221e90766cf70cb36ddb0b9c` |
| Staged `qualification/peer/followup.md` | `6fe92e392ba40488136d8aa69785f2e1ae0f89fa817f7372b1e5736fe1391d80` |
| Staged closeout-2 `README.md` | `8f4f738a5f637f5a96e1b4d21d1b8ee8f5237bffc51f84f6747254f04f3bf5c4` |
| Active DEP-COMPAT v3 | `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64` |
| Active DEP-COMPAT activation | `975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8` |

`followup.json` records `source_sha256` `99a88d733b9e3cd35f85c36e8cc9815aa49c3320eedec483993a43777169486f` and states that it is an evidence-only projection whose original attribution and verdicts are rejected.

## 2. Revised design against active P-06 and P-08

**Disposition. Aligned for the P-04–P-08 design row.** The earlier `REVISION_REQUIRED` finding on this row is resolved.

The revised `design.md:103` now tracks active DEP-COMPAT v3 directly:

- It requires actual strict packed installs and both graph commands to exit 0.
- It limits P-06 to `invalid`, `missing`, or `extraneous` **peer** diagnostics attributable to the theme's declarations.
- It applies P-08 only to diagnostics outside theme attribution.
- It requires theme-triggered records to retain their actual attribution and to be proved through physical paths, declared ranges, resolutions, and graph edges.
- It prohibits inferring compatibility from labels or exit codes.
- It requires unresolved classification or missing proof to block acceptance, with no suppression or waiver.

The earlier additions that broadened rejection to all theme-attributable invalid or missing dependencies and created a candidate-inventory exception are removed. The revised text is a restatement of active v3 for the plan. It does not itself activate any amendment or change the contract.

## 3. Peer follow-up evidence

**Disposition. Accepted only as the stated evidence-only projection.** The sanitized projection no longer carries forward the rejected attribution or predicate verdicts.

### Tailwind peer range

For both npm and pnpm, `@tailwindcss/typography@0.5.20` declares `tailwindcss: ">=3.0.0 || >=4.0.0 || insiders"` and resolves `tailwindcss@4.3.5`.

The follow-up verifies that the two stable arms are independently valid and satisfied:

- `>=3.0.0`: valid and satisfied by `4.3.5`.
- `>=4.0.0`: valid and satisfied by `4.3.5`.
- `insiders`: non-semver token, not parseable or evaluable by Node semver.

The combined stable arms `>=3.0.0 || >=4.0.0` are valid and satisfied. The full raw range remains unparseable, and the follow-up explicitly applies no waiver. **P-07 remains open** for this full-range proof limitation.

### npm alias closure specs

The first peer pass mistakenly treated three npm alias dependency specifications as raw semver ranges. The follow-up correctly parses the `npm:<package>@<range>` form:

| Alias key | Target and range | Resolved | Result |
|---|---|---|---|
| `string-width-cjs` | `string-width` `^4.2.0` | `4.2.3` in npm and pnpm | satisfied |
| `strip-ansi-cjs` | `strip-ansi` `^6.0.1` | `6.0.1` in npm and pnpm | satisfied |
| `wrap-ansi-cjs` | `wrap-ansi` `^7.0.0` | `7.0.0` in npm and pnpm | satisfied |

The prior three dependency-range failures are therefore analyzer parse defects. The corrected closure issue count is zero.

### Residue-internal peer edges and theme closure

The follow-up confirms the expected separation:

- Two satisfied peer edges exist inside npm root residue: root extraneous `@napi-rs/wasm-runtime@1.3.0` resolves its `@emnapi/core` and `@emnapi/runtime` peers to root extraneous copies.
- No root-residue package supplies a peer to the actual theme dependency closure.
- In both managers, the theme closure's nested `@napi-rs/wasm-runtime@1.2.2` resolves its `@emnapi/core` and `@emnapi/runtime` peers to nested copies under `@tailwindcss/oxide-wasm32-wasi`. All four nested peer edges are valid and satisfied.

This preserves the residue-internal distinction without treating it as proof of compatibility for the whole installation.

### Diagnostics and attribution

The staged projection deliberately excludes diagnostic attribution and verdicts. That exclusion is correct. It must not be read as a P-06 or P-08 pass.

The six distinct npm `extraneous` root records remain triggered by the theme's transitive optional-bundle chain through `@tailwindcss/oxide-wasm32-wasi`. The earlier proposal to classify them as unrelated non-theme P-08 diagnostics is rejected in the staged record. Current evidence therefore does not establish P-06 or P-08 closure. The six records remain visible and fail-closed pending a valid disposition under the active contract.

P-17 remains supported by the existing enumeration and nonparticipation proof. P-07 remains open because the full Tailwind range cannot be parsed and because a complete install-time environment snapshot is still absent. The separate P-07 environment controls are not claimed complete here.

## 4. Owner Task 5.2 scope authorization

**Disposition. The bounded OG correction is within the explicit Task 5.2 authorization as a #154 runtime correction.** It is not a DEP-COMPAT WP change and does not create a DEP-COMPAT P-23 pass.

The authorization is bounded to the minimal product-owned correction after the upstream and framework remedies failed. The candidate delta from parent `300b08f147da1848eef3e969a14713360a092f17` is limited to two files:

- `src/pages/og/[...slug].ts`, three insertions and one deletion replacing the static `takumi-js/response` import with the existing `requireFromTheme()` loader inside `GET`.
- `scripts/package-boundary.test.mjs`, a test-only addition asserting decoded starter PNG metadata and stats at `/` and `/blog/` for npm and pnpm.

The product edit stays within the existing theme loader and does not introduce a resolver override, dependency change, lockfile change, shim, or disabled feature. The test-only assertion is directly tied to the correction's qualification boundary and does not change shipped product behavior.

Scope limits that remain:

1. **No DEP-COMPAT P-23 verdict.** The authorization belongs to #154 Task 5.2 runtime scope. The historical DEP-COMPAT WP still forbids `src/**`, and its P-23 jurisdiction remains separate.
2. **No authorization to include dirty experimental files.** The worktree's other modified files are excluded from the clean candidate. Any inclusion would need separate authorization and assessment.
3. **No authorization for dependency, resolver, lock, feature, or broader product changes.** The permission covers the minimal OG correction and its directly associated qualification evidence.
4. **No waiver of P-06, P-07, P-15, R9, or other mandatory predicates.** The authorization does not resolve the six-record contract boundary or the unparseable Tailwind range.
5. **No inherited I4E verdict and no new I4E equivalence claim.** Because the OG route changes shipped bytes, qualification must exercise the shared pack and build boundary and must not transfer a historical I4E PASS. Preserve the historical evidence unchanged.
6. **No live R9 credit.** The candidate still needs the isolated lock-pin correction and a fresh qualification run that actually executes the R9 transitions and new PNG assertions.

## 5. Remaining qualification blockers

1. Resolve the six npm root `extraneous` records under active P-06/P-08 without misclassifying theme-triggered diagnostics as unrelated non-theme entries.
2. Close P-07 for the unparseable Tailwind `insiders` token and the missing full install-time environment evidence, with no waiver.
3. Correct the stale `R9_LOCK_SHA256` through the separately authorized clean successor and execute R9 so the PNG assertions and transitions actually run.
4. Preserve the Task 5.2 product-correction authorization at the exact commit/tree and keep DEP-COMPAT P-23 as a separate jurisdictional determination.
5. Complete the remaining mandatory Task 5.2 controls and bind their evidence to the final candidate.

**Addendum conclusion.** The revised design now aligns with active P-06 and P-08. The follow-up is usable only for the range, alias, and peer-distribution findings it contains, with P-07 still open. The OG edit fits the Owner's bounded Task 5.2 product-correction authorization and does not convert it into a DEP-COMPAT scope change. P-06/P-07, R9, and the remaining qualifications stay open, and no activation, cutover, or Gate verdict is issued.
