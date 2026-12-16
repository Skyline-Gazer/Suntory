# Averroes, independent reviewer, task 5.4

## Initial findings

**Task 5.4 cannot be marked complete on the supplied limited pre-cutover evidence.** The local packed fixture and two mutation controls are verified. Four required hosted-evidence rejection cases remain unproven.

The actual workflow step at `.github/workflows/build.yml:171-174` invokes `bash scripts/r8-packed-test.sh`. The current R8 step, script, and test bytes match candidate `ce382607`. The script creates a consumer from the starter, extracts the packed `suntory-theme` tarball, exports `R8_PACKED_DIST` to that consumer's `dist`, and runs the publication tests.

| Case | Disposition | Basis |
|---|---|---|
| Named step and genuine packed output | **PASS locally** | Consumer build and `positive.log` show 6 passed, 0 failed, 0 skipped. Tarball SHA-256 is `f77ec195d6f163f8b2794d6624c1edc9d60848648e249f877fa6048c414b04d9`, package identity is `suntory-theme@6.17.0`, and extracted `package.json` is byte-identical to the tarball. |
| Wrong canonical R8.3 mutation | **PASS locally** | Only `fr/posts/bonjour/index.html` canonical changed. `wrong-canonical.log` shows R8.3 failed with `/blog/posts/bonjour/` versus `/blog/fr/posts/bonjour/`; 5 passed, 1 failed, 0 skipped/cancelled. |
| Foreign URN R8.1 mutation | **PASS locally** | Only `fr/rss.xml` GUID changed from `:fr` to `:en`. `foreign-urn.log` shows R8.1 failed with actual `:en` versus expected `:fr`; 5 passed, 1 failed, 0 skipped/cancelled. |
| Skipped step | **OPEN** | No hosted step-level receipt, run attempt, or step conclusion exists. The script has no CI step or attempt verifier. |
| Root-only evidence | **OPEN** | The positive path sets `R8_PACKED_DIST` to the consumer output, but no trusted hosted receipt distinguishes that from a root-only run. The test falls back to repository `dist` when `R8_PACKED_DIST` is absent. |
| Synthetic-as-integrated evidence | **OPEN** | Evidence is bound to candidate `ce382607` only, with no actual integrated revision, push event, merge parents, or integrated tree. |
| Wrong-revision evidence | **OPEN** | No event, run attempt, or revision binding exists in the script or staged output. The package version alone does not bind a Git revision. |

The fresh controls per applicable revision required by the approved clauses remain for task 6.1. This is a scope-limited local finding. It claims no hosted pass, activation, cutover, or final acceptance.

## Additional negative control work

**All four previously OPEN 5.4 pre-cutover controls now produce the required independent rejection in memory.**

Fixture source: `43ff878452cde0899900c26301d3fb353c1b0477:docs/audit/wp-simplify-decouple-ci-2026-12/apply-3/baseline-jobs.json`, first two historical receipts:

- Job `152357009074`, run `49490844347`, head `30f29bf20d13265641cc3518149c7262b05998c2`
- Job `152370571723`, run `49494968888`, head `599e1e37468e6d06ba908e3171834166ea23eec4`

| Control | Actual result |
|---|---|
| Skipped named step | **2/2 rejected.** Mutated step 12 from `success` to `skipped` while leaving the job conclusion `success`. Both were rejected with `STEP_CONCLUSION_SKIPPED`. |
| Missing `R8_PACKED_DIST` with repository root output | **2/2 rejected.** Root sitemap SHA-256 was `79c41f4036a9fa8151c75fab7555adfd68ae440be1cef9dec8185bbb69280f35`, compared with the verified packed consumer’s `cbf9ca9648bdd3226f6f2b21cbd52e4237962f9bec0a9dede522ebbae5de9eae`. The root output also lacked the packed `fr/posts/bonjour/index.html` and `fr/rss.xml` markers and base-path markers. Rejection reasons included `R8_PACKED_DIST_MISSING`, `ROOT_OUTPUT_SUBSTITUTION`, and packed marker mismatches. |
| Synthetic merge submitted as a push | **Rejected.** The in-memory synthetic commit `373f1e25e6d16a371bd8efaff9e6bfeb1a8d6137` preserved the real merge tree and ordered parents but differed from the actual push SHA `599e1e37468e6d06ba908e3171834166ea23eec4`. Rejected with `INTEGRATED_SHA_MISMATCH` and `ACTUAL_PUSH_SHA_MISMATCH`. |
| Different commit with the same tree | **2/2 rejected.** The two real commits are distinct but share tree `acf6b0e8a2608e9dd8caf4355825c063d07a840d`. Substituting either receipt’s commit for the other was rejected with `REVISION_SHA_MISMATCH` even though the tree matched. |

The four controls are now covered for limited 5.4 pre-cutover evidence. These were in-memory negative fixtures against immutable bindings. They do not constitute a hosted run, trusted CI enforcement, fresh per-revision 6.1 evidence, activation, cutover, or final acceptance.
