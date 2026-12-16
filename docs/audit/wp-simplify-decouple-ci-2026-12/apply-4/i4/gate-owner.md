# McClintock · independent checkpoint, no final acceptance

## Task 5.3 scope ruling

**Disposition: blocked under a literal application of I4E A3 and §8 unless the Owner records a narrow reconciliation. The historical PASS can be preserved, but it cannot be inherited as current proof.**

Verified:

- The active I4E contract is `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968`.
- **A3** requires reported digests to come from files on disk and verdict `output_sha256` values to match committed captures.
- **§8** fails closed when “a recorded digest does not match the file it names.”
- All **27,118 local Git blobs** were hashed. Neither §1 digest is present:
  - baseline capture `23811e478e…`
  - baseline probe `46f7f5b122…`

  Their named paths are also absent from reachable trees. Therefore the contract’s recorded §1 digests cannot be matched to local evidence.
- The historical PASS exists at unreachable commit `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84` for candidate `58143c5b…`, tree `7b59c9fe…`. Its own contract, RED, GREEN, and packed-consumer hashes match the files committed at that commit.
- The contractor JSON in that same tree, and still in canonical `dev` and the assigned worktree, records three mismatches:
  - contract `6e349b8a…` versus actual `31eb1f28…`
  - RED `a4d0ab00…` versus actual `11b3d707…`
  - GREEN `c298dc54…` versus actual `3b86e018…`
- Round-3 committed RED, GREEN, predicate-1, and packed-consumer evidence hashes do match the files on disk, but they do not remove the stale JSON or supply the missing §1 artifacts.

### Minimum Owner action

Record one narrow written reconciliation for **task 5.3 only** in the #154 audit evidence:

1. Preserve the round-2 PASS as a historical fact at `f083146e…`; do not retract or rewrite it.
2. Acknowledge that the missing §1 originals and stale contractor JSON do not satisfy I4E A3/§8 and cannot be used as current qualification evidence.
3. Prohibit inheritance of the historical PASS.
4. Direct task 5.3 to create fresh committed evidence-history captures with SHA-256 values recomputed from files on disk, covering real enumeration, baseline/default bytes, nested paths, collisions, packed consumer, and preservation of historical RED/GREEN by reference.
5. Limit the reconciliation to task 5.3; it should not amend the I4E contract or alter product history.

Without that reconciliation, task 5.3 must fail closed on the recorded A3/§8 defects. If the Owner instead requires literal current I4E compliance, that requires a separate I4E correction or contract disposition, outside task 5.3.

No files were changed, and no tests, builds, qualification replays, or remote actions were performed.
