# Proposed Owner authorization for prospective P-15 activation

Pending decision. This proposal neither records activation nor grants integration authority.

If separately approved, authorize recording prospective activation of only the P-15 addendum at 4d2b66d6d3af7e3a33db84babfcf5367783b44f5:docs/audit/wp-simplify-decouple-ci-2026-12/p15-03ed/p15-delta.md, SHA-256 372f986617253a4d4990a468e152c3edbbf80dad828950feb36d6d760f3c4eab, additive to active DEP-COMPAT v3 SHA-256 d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64. Preserve §5 scope outside this addendum, P-01 through P-26, all five P-17 duties, the existing independent jurisdictions and historical verdicts.

## Reviewed implementation inputs

- Skyline-Gazer/Suntory #154, WP-SIMPLIFY-DECOUPLE-CI, GATE-SIMPLIFY-DECOUPLE-CI. McClintock owns the product Gate. Averroes provides independent QA. Preserve GATE-L5-DEP-COMPAT.
- Base dev b6eec48002f4f186b0afa840c81d1a737a90c020. Prior candidate 03ed25f0d1d728abcc95a7a42796adc02ae2e185.
- PR #169 head 9504182b9da48af1dc2c553d15bc5cde9aef4677, tree 1a26702669da7ea427a3d9c11d9a1e0131318104. Build workflow SHA-256 1c9959a813854b7303e9b0a5b650e252ec76fcf042b0cc4cb08fc24a8429accc.
- PR test merge 5c66a481c1911d9c629cbc82b0299e1bd7542db6. Its parents are the base then the head. Only the head received candidate P-15 execution. No delivered revision exists.
- Run 49956288143 attempt 1, job 153980169047. Proof bundle SHA-256 1618907deae7e4be001eeb9c9852b88e96e6916038d33060acc0005f61e3e172 binds the lock and graph digests. Packed SHA-256 c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7.
- Control runs 49956526620, 49956546447 and 49956563756 must remain failed for the demonstrated reasons.

## Conditions and limits

Recheck approved bytes, unchanged scope, trusted-base review, independent QA, live revision identities, required results, parity, operational rehearsal and rollback prerequisites before recording activation. Any missing, conflicting or stale evidence stops progression. Record the actual effective revision through the existing activation mechanism only after authorization and prerequisites. A changed implementation or base requires renewed review. No earlier evidence acquires active acceptance retroactively.

No merge, delivery, CI cutover, enforcement removal, protection change or lifecycle decision follows. R8 v1.6, R9 v1.3 and DEP-COMPAT v3.1 remain inactive. No v3.2 exception. Keep Stage-2 locked.

For any later integration require separate exact-tuple Owner authorization, independent review closure, serialized freshness checks and post-merge verification on the actual push revision. Require fresh P-15 results for applicable inputs, successful required contexts, evidence of restored guard integrity and reconciliation of discrepancies. If verification fails, hold progression and preserve first-failure records. Use the existing reviewed rollback process under separate authority. Reverting to 03ed25f0 alone would restore the known P-15 failure and cannot establish acceptance.

## Additional immutable bindings

Existing v3 activation record SHA-256 975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8. Decoded proof SHA-256 1b058c1b19bbd49068058acff2062e01794dd1206f4278e3a47c08e1e2bc9dfc. This request binds the following files at the candidate, the three control commits, and the actual CI lock and graph digests. No cross-graph carryover.

```text
1c9959a813854b7303e9b0a5b650e252ec76fcf042b0cc4cb08fc24a8429accc  .github/workflows/build.yml
680e6db542100025ab9026fda3b268659355bf9ea150b420a8b61931b8ac205f  scripts/dep-compat-ci-proof.mjs
781763949fbaaed7312d21fe4c584b0d7349038ff752fa9f593d7cf51cbc4630  scripts/dep-compat-ci-proof.test.mjs
6cd7e86c297c30d61f38b74ed5acd188758f44db30b68abbf473547ffba0bc64  scripts/dep-compat-ci-reporter.mjs
77222d75c80631b2a66db603fb3b32d376e6bd19b733e93b6a31e40aabd32455  scripts/wp-l5-dep-compat.test.mjs
invocation fe2962f95984b61bace183ae3484a857a94f1559 fb4393ba6fbd0c156b4fc7fd12416abe3c493f7d P15_INVOCATION_MISSING
guard 4bd58fa55c05a8017d5e1a002ecba4a5249180df 4b5b59a5ac8cff1867c81289968b158d5e7343e9 P15_GUARD_MISSING
bypass c5984c7ca0b050211fe7fbf5d72539dc65b967ff 2309dd523492aea5711ce1a0ad4ee12a1f337b24 P15_GUARD_BYPASSED
Root pnpm 2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176 231e57e0434379a7e5458adb168a1f077235278c661e9ebe4cba1279e13e913a
npm normalized 6cd69b2c573a9b01c4dad7b3ac8880d20c60db7acb9f93d906f949689ac66a40 9b815fc05e823936b4616d2080695db9ee63597b45c4f228de0aa42c5eff7e64 raw 05d16a60b785f19473c20bfaebb2584add3b1c23d4fdd036c96606bb2be213ad 3f1efeb9181c38f2dae309cbd94d73b264239902aa8b8d01f87705b8726b63fe
pnpm normalized ed3a0b015565c590241c3ba137c6ee0f6d66060aaa1781f4b029d1dc1982c5ba ed049560073276523b08f3ccb1216a8ec96219e45f3b3b1dc8416bf03319d8bc raw c8354c0e161b90edbffeff206ff1e4ea149f81f8698019bb69a819a553c7e61a fa1394a9cd79a78138f9060c67112a4afcb85dff928b7abfe0a0683f7df975a2
```
