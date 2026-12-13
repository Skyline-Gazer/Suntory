# R9 evidence re-adjudication and digest reconciliation — 2026-12-13

Issued by GC under Owner decision D-1A (2026-12-13) and the execution-principle clause
"Reconcile the three incorrect worker-reported receipt digests against authoritative
on-disk evidence. Preserve superseded values, failed attempts and re-adjudications."

Nothing in this record alters a historical receipt. Round-1 and round-2 receipts and
their evidence directories are preserved unchanged; this record is additive.

---

## Part A — R9 round-2 test-harness defect: re-adjudication

### A.1 What was claimed

GATE-L5-R9 round 2 returned `PASS` at `3c0d011fb9f47c5ff45827e26a7f2a259a96fe58`, and
REV-L5-R9 round 2 returned `SUPPORTED`. Outcome O-03 (upgrade and rollback) was reported
as executed with recomputed user-tree hashes and two distinct artifact digests.

### A.2 What is actually true — verified by GC in the candidate source

Read from `git show 3c0d011f:scripts/package-boundary.test.mjs` and
`git show 3c0d011f:scripts/lib/consumer-contract.mjs`:

1. **One pack directory for both artifacts.** `R9-03` creates a single
   `packDir` (`mkdtempSync(join(scratchTmp(), "suntory-r9-tgz-"))`) and passes it to both
   `packTarballAtCommit(repoRoot, R9_BASE_COMMIT, packDir)` and
   `packTarballInRepo(repoRoot, packDir)`.
2. **Same artifact filename.** `packTarballInRepo` returns
   `join(destDir, filename)` where `filename` is `npm pack`'s printed basename. Prior and
   next share package name and version, so both packs write the same
   `<name>-<version>.tgz` into the same directory and the second overwrites the first.
3. **Both digests computed after both packs.** The `t.diagnostic` lines calling
   `tarballDigest(priorTarball)` and `tarballDigest(nextTarball)` execute after
   `nextTarball` is produced, and both variables resolve to the same file. The two
   reported digests are therefore two readings of the **second** artifact.
4. **npm only.** All three `installThemeTarball(...)` calls pass `"npm"`. pnpm is never
   exercised in this test.
5. **No rebuild after upgrade or rollback.** `runConsumerBuild(site, "/")` runs only after
   the prior install. No build follows the upgrade and none follows the rollback.

### A.3 Consequence

The round-2 O-03 evidence does **not** establish that two genuinely different artifacts
were installed, and does not establish a build-verified upgrade or rollback. Installing
"prior", then "next", then "prior" with a single file exercises the same tarball three
times.

This is a **test-harness defect**, not a product defect: the product code under test was
not shown to be wrong, but the predicate that was supposed to prove upgrade and rollback
was not actually exercised.

### A.4 Disposition

- The round-2 `PASS` is **withdrawn as a basis for integration authorization**. It remains
  in the record as the verdict it was; it is simply no longer relied upon.
- PR #132 remains on **HOLD**.
- A bounded round 3 is authorized under the existing `WP-L5-R9` / `GATE-L5-R9` identities
  with a versioned contract delta (D-1A), to be evaluated by a fresh independent Gate
  Owner at the exact new candidate, with its own REV.
- Preserved unchanged: `receipts/wp-l5-r9-gate-receipt-2026-12-13-r2.json`,
  `receipts/wp-l5-r9-review-receipt-2026-12-13-r2.json`, and
  `/home/ian/workspace/tmp/wp-l5-r9-gate-indep-r2/`, `/home/ian/workspace/tmp/wp-l5-r9-rev2/`.

### A.5 GC's own share of the defect

GC accepted the round-2 O-03 evidence without reading the harness. The gate spec asked
the Gate Owner to recompute user-tree hashes; it did not ask anyone to verify that the two
tarballs were distinct. The round-3 dispatch will require that predicate explicitly, with
a negative control that fails when artifact paths alias.

---

## Part B — three worker-reported receipt digests: reconciliation

In each case the worker reported a digest that did not match the file on disk. In each
case the on-disk value is authoritative. The receipts themselves are unchanged; only the
reported values are corrected here.

| # | Receipt | Worker reported | On-disk sha256 (authoritative) | Verified |
| --- | --- | --- | --- | --- |
| 1 | `wp-l5-r8-review-receipt-2026-12-13-r2.json` | `00f295a9…` | `ea412948f6f5eecfa685e3660747ae2bf9e92a7175cdd5f305d92fbdc076c195` | 2026-12-13, recomputed |
| 2 | `wp-l5-r9-review-receipt-2026-12-13.json` | `7282504b…` | `563bdc8140b9ad8186f381e076f046165e4226dec63f42a6972ff2278935c890` | 2026-12-13, recomputed |
| 3 | `wp-l5-r9-review-receipt-2026-12-13-r2.json` | `18236db734de52f0a730780ea6401961c957e2e5e8d1d6347bec7f249b22751f` | `b5a1d1c5ccab74a9d6242ce1d96950b273347ea781f6b5a2e7e185f599f97bf9` | 2026-12-13, recomputed |

For reference, the other receipt digests recomputed the same day and found correct:

| Receipt | sha256 |
| --- | --- |
| `wp-l5-r7-gate-receipt-2026-12-13.json` | `941eea0b96427443231a94f599b4d577b02d57ae0ec4ea8873d1c9f1883e47f7` |
| `wp-l5-r7-review-receipt-2026-12-13.json` | `f618be732c04c3ea73d723fa8978499d0222d8cc0a123a2805861ae3b9102340` |
| `wp-l5-r8-gate-receipt-2026-12-13-r2.json` | `2e2f14a9ee011127927d808ea81f387a86a797c286eab3ed57ad8d5d52994413` |
| `wp-l5-r9-gate-receipt-2026-12-13-r2.json` | `c92d1c8f91150cdc42fb35da23c8474c5459325d7ba5d46069d2e02b8ad80db2` |

### B.1 Pattern

All three mismatches are consistent with a digest taken **before** a final write to the
receipt — the worker hashed the file, then edited it (or the editor's write landed after
the hash). The verdicts and contents were unaffected in all three cases; only the
reported digest was wrong.

### B.2 Rule applied

The file is the authority; a worker's summary of it is a claim. Every digest in GC's
reports is recomputed from disk before it is repeated. This is the fourth occurrence
recorded in this programme (an earlier R8 round produced one), and the rule is unchanged.
