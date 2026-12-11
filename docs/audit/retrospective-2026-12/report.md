# REA-WP-10 integrated audit report

**Status:** CONSOLIDATION_COMPLETE
**Baseline B:** `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`
**Cutoff:** `2026-12-08T14:56:40Z`
**Admission tip:** `0e3bdd62b4285af19910cf9df24f8d92f40c68b3`

## 1. Accepted gate receipts

- **REA-G01** (REA-WP-01): PASS_WITH_LIMITATIONS; receipt `docs/audit/retrospective-2026-12/wp-01/attempt-02/qa-receipt-v2.json` @ `821baea5a207978f01a7cb683a2cbe908ddf6f06`; 0 limitation entries.
- **REA-G02** (REA-WP-02): PASS_WITH_LIMITATIONS; receipt `docs/audit/retrospective-2026-12/wp-02/qa-receipt.json` @ `51d088fcc3dec8c87eda8b279c9058b78dfaa02e`; 5 limitation entries.
- **REA-G03** (REA-WP-03): PASS_WITH_LIMITATIONS; receipt `docs/audit/retrospective-2026-12/wp-03/attempt-02/qa-receipt.json` @ `6de9a1df2ee59b6dce3c84743539dc4cdf1afb9d`; 0 limitation entries.
- **REA-G04** (REA-WP-04): PASS_WITH_LIMITATIONS; receipt `docs/audit/retrospective-2026-12/wp-04/qa-receipt-v6.json` @ `08b55414c3e1e304eadeafe26cc0e1a23554c79b`; 0 limitation entries.
- **REA-G05** (REA-WP-05): PASS_WITH_LIMITATIONS; receipt `docs/audit/retrospective-2026-12/wp-05/qa-receipt-v2.json` @ `da78453a970b5dea1ff2a2a86372cd6463910616`; 4 limitation entries.
- **REA-G06** (REA-WP-06): PASS_WITH_LIMITATIONS; receipt `docs/audit/retrospective-2026-12/wp-06/qa-receipt.json` @ `9a95b560722f372b089a61d9b3ce11ce71f8552f`; 2 limitation entries.
  - LIM-WP06-REPRO-ENV: WP06_PRODUCER_COMMIT required for byte-identical regeneration of CTRL rows when git HEAD is Z; not recorded in manifest.json or report.md.
  - LIM-WP06-TDD-SEMANTIC: §14 DEMONSTRATED_TDD RED demonstrates absent-handoff refusal at G05 base, not mapping-regression TDD.
- **REA-G07** (REA-WP-07): PASS_WITH_LIMITATIONS; receipt `docs/audit/retrospective-2026-12/wp-07/qa-receipt.json` @ `2f7f1944f898f031d392583408660e2b321f8796`; 3 limitation entries.
  - L1-reproduction-controls-results-dirty: Full report.md reproduction block leaves validation/controls-results.json modified.
  - L2-validation-json-check-count: Committed validation.json skips handoff checks at Z; --require-handoff adds two checks.
  - L3-qa-unattributed-structured-session: Two historical QA receipts indexed as UNATTRIBUTED lack structured reviewer session fields in source JSON.
- **REA-G08** (REA-WP-08): PASS_WITH_LIMITATIONS; receipt `docs/audit/retrospective-2026-12/wp-08/qa-receipt-r2.json` @ `a3d4d0e589615f410bcf8678ee369dc2b9fe8d7f`; 1 limitation entries.
  - L1-a11y-unverified: G08:a11y:003 and G08:a11y:006 remain UNVERIFIED.
- **REA-G09** (REA-WP-09): PASS_WITH_LIMITATIONS; receipt `docs/audit/retrospective-2026-12/wp-09/qa-receipt.json` @ `0e3bdd62b4285af19910cf9df24f8d92f40c68b3`; 4 limitation entries.
  - L1-unverified-mobile-exit: G09:D2:0003 remains UNVERIFIED for both baseline and candidate.
  - L2-unverified-anchor-offset: G09:D4:0003 remains UNVERIFIED due to unstable target_offset across duplicate samples.
  - L3-validation-pin-not-z: Authoritative validation-tip.json and controls-tip.json pin d0eaecb48, not delivered tips Z or P2.

## 2. Per work package coverage reconciliation

- REA-WP-01 | REA-G01 | shard_denominator | 9623 | 9623 | manifest.coverage.list
- REA-WP-02 | REA-G02 | verdict_counts | - | VERIFIED_STATIC=82 | manifest.coverage.verdict_counts
- REA-WP-03 | REA-G03 | stable_ids | 303 | 303 | manifest.coverage
- REA-WP-04 | REA-G04 | stable_ids | 659 | 659 | manifest.coverage
- REA-WP-05 | REA-G05 | category_breakdown | 13774 | COMMIT=3309;CUMULATIVE_EFFECT=261;L5_WP_IMPL=13;MERGE_PARENT_DIFF=301;PATH=9318;PRODUCT_PATH=199;R2_WP_IMPL=36;RENAMED=310;REVERTED=3;UNMERGED_CANDIDATE=24 | manifest.coverage
- REA-WP-05 | REA-G05 | coverage_total | 13774 | 13774 | manifest.coverage_total
- REA-WP-06 | REA-G06 | unreconciled | - | - | manifest.coverage shape not handled
- REA-WP-07 | REA-G07 | unreconciled | - | - | manifest.coverage shape not handled
- REA-WP-08 | REA-G08 | criteria | 115 | 115 | manifest.coverage
- REA-WP-08 | REA-G08 | verdict_counts | - | FAIL=4;NOT_APPLICABLE=1;NOT_COMPARABLE=2;REA_VERIFIED_PASS=106;UNVERIFIED=2 | manifest.coverage.verdict_counts
- REA-WP-09 | REA-G09 | scenarios | 34 | 34 | manifest.coverage

- G08 runtime criteria ids: 115; G09 scenario ids: 34; overlap: 0.

## 3. Verdict vocabulary mapping (sources)

- WP-01: field `verdict`; pass=[VERIFIED_STATIC, VERIFIED_RUNTIME]; open=[UNVERIFIED, FAIL, NOT_APPLICABLE]; source `docs/audit/retrospective-2026-12/wp-01/shards/SHARD-CONTRACT.md`.
- WP-02: field `verdict`; pass=[VERIFIED_STATIC]; open=[(none in delivered evidence)]; source `docs/audit/retrospective-2026-12/wp-02/shards/SHARD-CONTRACT.md (same verdict enum as G01)`.
- WP-03: field `verification_status + disposition (no verdict column)`; pass=[verification_status=VERIFIED and disposition=NO_FINDING]; open=[disposition=FINDING or verification_status=UNVERIFIED]; source `docs/audit/retrospective-2026-12/wp-03/evidence.jsonl + shard handoff schema`.
- WP-04: field `verification_status (no verdict column)`; pass=[VERIFIED; planning_anchor UNVERIFIED on CROSS:G03-210-UNVERIFIED-PRESERVED (inherited G03, not WP-04 defect)]; open=[UNVERIFIED (except preservation anchor above)]; source `docs/audit/retrospective-2026-12/wp-04/evidence.jsonl + wp-04/qa-receipt-v3.json limitations`.
- WP-05: field `verdict`; pass=[VERIFIED]; open=[FINDING]; source `docs/audit/retrospective-2026-12/wp-05/evidence.jsonl`.
- WP-06: field `verdict`; pass=[VERIFIED]; open=[FINDING]; source `docs/audit/retrospective-2026-12/wp-06/evidence.jsonl`.
- WP-07: field `verdict`; pass=[VERIFIED_STATIC, VERIFIED]; open=[UNVERIFIED]; source `docs/audit/retrospective-2026-12/wp-07/evidence.jsonl`.
- WP-08: field `verdict`; pass=[REA_VERIFIED_PASS]; open=[FAIL, UNVERIFIED, NOT_COMPARABLE, NOT_APPLICABLE]; source `docs/audit/retrospective-2026-12/wp-08/evidence.jsonl`.
- WP-09: field `verdict`; pass=[REA_VERIFIED_PASS]; open=[UNVERIFIED, NOT_APPLICABLE]; source `docs/audit/retrospective-2026-12/wp-09/evidence.jsonl`.

## 4. Verdict distribution (reconciles to criteria index)

- Criteria-index rows: **27015**.
- Schema gaps (no verdict/status): **0**.
- WP-01: FAIL=20, NOT_APPLICABLE=9, UNVERIFIED=28, VERIFIED_STATIC=9595
- WP-02: VERIFIED_STATIC=82
- WP-03: VERIFIED:NO_FINDING=303
- WP-04: PRESERVED_UNVERIFIED=1, VERIFIED=658
- WP-05: FINDING=2300, VERIFIED=11474
- WP-06: FINDING=547, VERIFIED=667
- WP-07: UNVERIFIED=54, VERIFIED=5, VERIFIED_STATIC=1123
- WP-08: FAIL=4, NOT_APPLICABLE=1, NOT_COMPARABLE=2, REA_VERIFIED_PASS=106, UNVERIFIED=2
- WP-09: NOT_APPLICABLE=1, REA_VERIFIED_PASS=31, UNVERIFIED=2
- Open finding index population: **2970** (FAIL=24, FINDING=2847, NOT_APPLICABLE=11, NOT_COMPARABLE=2, UNVERIFIED=86).

## 5. FAIL / UNVERIFIED / NOT_COMPARABLE rows

- `EV-WP01-CI-0012` **UNVERIFIED** (REA-WP-01): status=completed; conclusion=cancelled; event=push; head_sha=fd40ac4f32d2f27ee8f5d05080de04ffd41d2771; head_branch=main; run_number=5; run_attempt=1; created_at — evidence `EV-WP01-CI-0012`.
- `EV-WP01-CI-0046` **UNVERIFIED** (REA-WP-01): status=completed; conclusion=cancelled; event=pull_request; head_sha=369a2730a704354e1bf2fb27197dfc1bbfb8c8fe; head_branch=docs/multica-suntory-v3-review-2026-1 — evidence `EV-WP01-CI-0046`.
- `EV-WP01-CI-0053` **UNVERIFIED** (REA-WP-01): status=completed; conclusion=cancelled; event=pull_request; head_sha=600afde6ff0915ba71055ec14bddca31d1e7df70; head_branch=docs/multica-suntory-v3-review-2026-1 — evidence `EV-WP01-CI-0053`.
- `EV-WP01-CI-0054` **UNVERIFIED** (REA-WP-01): status=completed; conclusion=cancelled; event=pull_request; head_sha=3b9ade52431a3510961431548707d63eb8dbe20a; head_branch=docs/multica-suntory-v3-review-2026-1 — evidence `EV-WP01-CI-0054`.
- `EV-WP01-CI-0069` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=7e7226d24940ba74327ddcb7a8aabf3d3c52c094; head_branch=attempt/stage2-ci/theb-40-probe; run_nu — evidence `EV-WP01-CI-0069`.
- `EV-WP01-CI-0087` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=c95256eabfe7b79a258dc2ccb57ed1ae87b273b3; head_branch=dependabot-npm_and_yarn-patch-updates-1 — evidence `EV-WP01-CI-0087`.
- `EV-WP01-CI-0090` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=0efb75a7b04f727fbe1be9210e266ce9950bad0e; head_branch=agent/suntory-composer-executor/2c3e9be — evidence `EV-WP01-CI-0090`.
- `EV-WP01-CI-0102` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=f882e87bc91b68f8bd4ef2e493888eda85e8b8a2; head_branch=attempt/b2-w1-config-diag-sec/e17965234 — evidence `EV-WP01-CI-0102`.
- `EV-WP01-CI-0122` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=push; head_sha=7d980e270e932c24ec1b955892e7ae38aa067a52; head_branch=ci/r2-w1-combined-validation; run_number=1; run — evidence `EV-WP01-CI-0122`.
- `EV-WP01-CI-0139` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=00b41a7ead45f5ba65761ef12cc7b420fd860f2f; head_branch=agent/suntory-composer-executor/2c3e9be — evidence `EV-WP01-CI-0139`.
- `EV-WP01-CI-0140` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=d6dee93a4c436e073aa3bcf0f653138fe9b47497; head_branch=attempt/b2-w1-config-diag-sec/e17965234 — evidence `EV-WP01-CI-0140`.
- `EV-WP01-CI-0142` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=77d2cc2b3a442ab8d5727f8175ec910a2cad96ba; head_branch=attempt/b2-w1-config-diag-sec/e17965234 — evidence `EV-WP01-CI-0142`.
- `EV-WP01-CI-0146` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=push; head_sha=832cf931f699a773c6e451d6c6936e1e66fa2fd2; head_branch=ci/r2-w1-combined-validation-5wp; run_number=1; — evidence `EV-WP01-CI-0146`.
- `EV-WP01-CI-0149` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=acaa7c9b5aafdd38b7b04b2a898184e81fcb2db0; head_branch=attempt/b2-w1-attach-contain/e179652341 — evidence `EV-WP01-CI-0149`.
- `EV-WP01-CI-0150` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=b2db2ae72322fc7c8f52bd0e3afc87180add7862; head_branch=attempt/b2-w1-attach-contain/e179652341 — evidence `EV-WP01-CI-0150`.
- `EV-WP01-CI-0151` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=9485a3e585c50b14270a4082add75b1221bfba05; head_branch=attempt/b2-w1-attach-contain/e179652341 — evidence `EV-WP01-CI-0151`.
- `EV-WP01-CI-0155` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=47daae77fda97ddbc77994932c7632a8a4bb3c5b; head_branch=agent/suntory-composer-executor/2c3e9be — evidence `EV-WP01-CI-0155`.
- `EV-WP01-CI-0157` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=0e2b959be8452809088f68f844136ff71d650470; head_branch=attempt/b2-w2-candidate-integrate/e1-po — evidence `EV-WP01-CI-0157`.
- `EV-WP01-CI-0159` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=172a6407e22ef977e48cd13a34966e17e6add7ec; head_branch=attempt/b2-w2-candidate-integrate/e1-po — evidence `EV-WP01-CI-0159`.
- `EV-WP01-CI-0160` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=dc5869573cafc8ee7abd0150c24fe9e2771333cf; head_branch=attempt/b2-w2-candidate-integrate/e1-po — evidence `EV-WP01-CI-0160`.
- `EV-WP01-CI-0187` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=667745e8ae443ce7f78222001ce5e1fbb11b4633; head_branch=attempt/b2-w6b-router-integrate/e1-poc9 — evidence `EV-WP01-CI-0187`.
- `EV-WP01-CI-0217` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=22a978ec21aa85808ea2fb6949479f6142f0328f; head_branch=feat/l5-wp-05-placeholder-provenance; r — evidence `EV-WP01-CI-0217`.
- `EV-WP01-CI-0236` **UNVERIFIED** (REA-WP-01): status=completed; conclusion=startup_failure; event=dynamic; head_sha=4b9519372c18311b7a09ed38feff980aeff5d714; head_branch=dev; run_number=17; run_attempt=1; c — evidence `EV-WP01-CI-0236`.
- `EV-WP01-CI-0286` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=5afa59dd797a6171ba78e5751266a3653e5b08e1; head_branch=feat/l5-wp-10-encryption-removal; run_n — evidence `EV-WP01-CI-0286`.
- `EV-WP01-CI-0323` **FAIL** (REA-WP-01): status=completed; conclusion=failure; event=pull_request; head_sha=22bbcc63b419e7e8a6a901f526f3848f4cbf7310; head_branch=feat/l5-wp-11a-content-feed-identity; r — evidence `EV-WP01-CI-0323`.
- `EV-WP01-CI-0325` **UNVERIFIED** (REA-WP-01): status=in_progress; conclusion=(none); event=pull_request; head_sha=1074a325ae742b412137e3a5cced7254790ec1ed; head_branch=feat/l5-wp-11a-content-feed-identity;  — evidence `EV-WP01-CI-0325`.
- `EV-WP01-PR-0001` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=main head=dependabot-npm_and_yarn-patch-updates-f3186f5456 head_sha=ec4c2a3e5f6b15c98f3344de563c90c6e3df2ad7 me — evidence `EV-WP01-PR-0001`.
- `EV-WP01-PR-0007` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=True base=dev head=qualification/l5-wave1a head_sha=bed0a1b80fa4b8753de319f788371aa0aafddb99 merge_commit_sha=17bd08d0d8a3 — evidence `EV-WP01-PR-0007`.
- `EV-WP01-PR-0008` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=True base=audit-and-analysis head=docs/v3-handoff-20261208 head_sha=c8baeb77eb010cae595a2c76c949a6b686c1f252 merge_commit_ — evidence `EV-WP01-PR-0008`.
- `EV-WP01-PR-0009` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=True base=audit-and-analysis head=docs/suntory-product-handoff-20261208 head_sha=9a2b95db9515d9140bd615d832ccbe8436ec9fa4  — evidence `EV-WP01-PR-0009`.
- `EV-WP01-PR-0015` **UNVERIFIED** (REA-WP-01): state=open disposition=OPEN draft=False base=dev head=feat/l5-wp-11a-content-feed-identity head_sha=1074a325ae742b412137e3a5cced7254790ec1ed merge_commit_sha=9b — evidence `EV-WP01-PR-0015`.
- `EV-WP01-PR-0016` **UNVERIFIED** (REA-WP-01): state=open disposition=OPEN draft=False base=dev head=feat/l5-wp-11b-view-transition-router head_sha=178d7a7869f2d07a1cd02a13f6f61ada59a4f588 merge_commit_sha=f — evidence `EV-WP01-PR-0016`.
- `EV-WP01-PR-0018` **UNVERIFIED** (REA-WP-01): state=open disposition=OPEN draft=False base=dev head=docs/cbe-wp-gate-contract head_sha=ee98b72ffd3554732df13992022111997f9327ab merge_commit_sha=558e671b362b8 — evidence `EV-WP01-PR-0018`.
- `EV-WP01-PR-0022` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=main head=dependabot-npm_and_yarn-patch-updates-dee04df81a head_sha=1a381c76abe9b5b9b3664f2e4a9b62dcf7b48ad5 me — evidence `EV-WP01-PR-0022`.
- `EV-WP01-PR-0025` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=dev head=dependabot-npm_and_yarn-patch-updates-83a1336445 head_sha=1fb04312d776714cc13c7c9f255a225fc87fa25b mer — evidence `EV-WP01-PR-0025`.
- `EV-WP01-PR-0027` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=research/shared-poc-candidates head=attempt/b2-w0-toolchain/e1764729031-aed6e11d head_sha=e1a1182dc5f8faba9a0aa — evidence `EV-WP01-PR-0027`.
- `EV-WP01-PR-0028` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=chore/r2-poc-toolchain head=attempt/b2-w0-toolchain/e2-aed6e11d head_sha=c2b08e7d7a4f732e3dac0d42362174a622e851 — evidence `EV-WP01-PR-0028`.
- `EV-WP01-PR-0032` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=chore/r2-poc-toolchain head=attempt/b2-w0-lockfix/e1764753812-4638fdc9 head_sha=63eae7b9c194954cf1fdb9c8dbd96f9 — evidence `EV-WP01-PR-0032`.
- `EV-WP01-PR-0033` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=chore/r2-poc-toolchain head=attempt/b2-w0-lockfix/e3-fd832237 head_sha=e7a9214283765071cc8de18b829abb8fed3678b2 — evidence `EV-WP01-PR-0033`.
- `EV-WP01-PR-0034` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=dev head=docs/multica-suntory-v3-review-2026-12-04 head_sha=8f95d757d6271292afeab2e67255ecbb0f8675cf merge_comm — evidence `EV-WP01-PR-0034`.
- `EV-WP01-PR-0035` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=dev head=agent/suntory-composer-executor/7eb93aa03864 head_sha=d583a88d2aff7a3bbc664f4d16d26753d2a97236 merge_c — evidence `EV-WP01-PR-0035`.
- `EV-WP01-PR-0038` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=True base=fix/r2-wp-tax-id-legacy head=attempt/stage2-ci/theb-40-probe head_sha=7e7226d24940ba74327ddcb7a8aabf3d3c52c094 m — evidence `EV-WP01-PR-0038`.
- `EV-WP01-PR-0039` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=True base=fix/r2-wp-pagefind head=attempt/stage2-ci/theb-42-probe head_sha=ca283956024f4592995e0d83d2ef30b0c98ebb8e merge_ — evidence `EV-WP01-PR-0039`.
- `EV-WP01-PR-0041` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=dev head=ci/review-closure-gate head_sha=f799629cadc61a74d24293654d7e6b1838472669 merge_commit_sha=a91f9f3cedbd — evidence `EV-WP01-PR-0041`.
- `EV-WP01-PR-0042` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=dev head=dependabot-npm_and_yarn-patch-updates-12cff0159a head_sha=c95256eabfe7b79a258dc2ccb57ed1ae87b273b3 mer — evidence `EV-WP01-PR-0042`.
- `EV-WP01-PR-0076` **UNVERIFIED** (REA-WP-01): state=open disposition=OPEN draft=False base=dev head=dependabot-github_actions-github-actions-a98a146e59 head_sha=82a05b905094dd0916c6500ab944403839dc41e0 merg — evidence `EV-WP01-PR-0076`.
- `EV-WP01-PR-0079` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=dev head=docs/v3-operating-specification-2026-12-07 head_sha=1f4f1cee9a8385e7618f4386e72c0ba9571170d6 merge_com — evidence `EV-WP01-PR-0079`.
- `EV-WP01-PR-0085` **UNVERIFIED** (REA-WP-01): state=closed disposition=CLOSED draft=False base=audit-and-analysis head=docs/v3-design-revision-2026-12-07 head_sha=1ee43d40cd27648040aba3d13f90ee4945ce91a4 me — evidence `EV-WP01-PR-0085`.
- `JOB:141350405035` **UNVERIFIED** (REA-WP-07): {"conclusion": "cancelled", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "fd40ac4f32d2f27ee8f5d05080de04ffd41d2771", "job_id": — evidence `EV-WP07-E2-00056`.
- `JOB:141350405293` **UNVERIFIED** (REA-WP-07): {"conclusion": "cancelled", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "fd40ac4f32d2f27ee8f5d05080de04ffd41d2771", "job_id": — evidence `EV-WP07-E2-00057`.
- `JOB:141350405349` **UNVERIFIED** (REA-WP-07): {"conclusion": "cancelled", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "fd40ac4f32d2f27ee8f5d05080de04ffd41d2771", "job_id": — evidence `EV-WP07-E2-00058`.
- `JOB:141350405363` **UNVERIFIED** (REA-WP-07): {"conclusion": "cancelled", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "fd40ac4f32d2f27ee8f5d05080de04ffd41d2771", "job_id": — evidence `EV-WP07-E2-00060`.
- `JOB:144887708982` **UNVERIFIED** (REA-WP-07): {"conclusion": "cancelled", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "369a2730a704354e1bf2fb27197dfc1bbfb8c8fe", "job_id": — evidence `EV-WP07-E2-00127`.
- `JOB:144890738200` **UNVERIFIED** (REA-WP-07): {"conclusion": "cancelled", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "600afde6ff0915ba71055ec14bddca31d1e7df70", "job_id": — evidence `EV-WP07-E2-00145`.
- `JOB:145026214150` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "7e7226d24940ba74327ddcb7a8aabf3d3c52c094", "job_id": " — evidence `EV-WP07-E2-00178`.
- `JOB:145304875580` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "c95256eabfe7b79a258dc2ccb57ed1ae87b273b3", "job_id": " — evidence `EV-WP07-E2-00208`.
- `JOB:145304876069` **UNVERIFIED** (REA-WP-07): {"conclusion": "cancelled", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "c95256eabfe7b79a258dc2ccb57ed1ae87b273b3", "job_id": — evidence `EV-WP07-E2-00209`.
- `JOB:145304876137` **UNVERIFIED** (REA-WP-07): {"conclusion": "cancelled", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "c95256eabfe7b79a258dc2ccb57ed1ae87b273b3", "job_id": — evidence `EV-WP07-E2-00210`.
- `JOB:145304876190` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "c95256eabfe7b79a258dc2ccb57ed1ae87b273b3", "job_id": " — evidence `EV-WP07-E2-00211`.
- `JOB:145627449250` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "0efb75a7b04f727fbe1be9210e266ce9950bad0e", "job_id": " — evidence `EV-WP07-E2-00218`.
- `JOB:145921870239` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "f882e87bc91b68f8bd4ef2e493888eda85e8b8a2", "job_id": " — evidence `EV-WP07-E2-00230`.
- `JOB:146014589893` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "7d980e270e932c24ec1b955892e7ae38aa067a52", "job_id": " — evidence `EV-WP07-E2-00247`.
- `JOB:146043407103` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "00b41a7ead45f5ba65761ef12cc7b420fd860f2f", "job_id": " — evidence `EV-WP07-E2-00285`.
- `JOB:146043408902` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "d6dee93a4c436e073aa3bcf0f653138fe9b47497", "job_id": " — evidence `EV-WP07-E2-00286`.
- `JOB:146044181806` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "77d2cc2b3a442ab8d5727f8175ec910a2cad96ba", "job_id": " — evidence `EV-WP07-E2-00288`.
- `JOB:146063088158` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "832cf931f699a773c6e451d6c6936e1e66fa2fd2", "job_id": " — evidence `EV-WP07-E2-00292`.
- `JOB:146067513744` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "acaa7c9b5aafdd38b7b04b2a898184e81fcb2db0", "job_id": " — evidence `EV-WP07-E2-00295`.
- `JOB:146068136785` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "b2db2ae72322fc7c8f52bd0e3afc87180add7862", "job_id": " — evidence `EV-WP07-E2-00296`.
- `JOB:146068477095` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "9485a3e585c50b14270a4082add75b1221bfba05", "job_id": " — evidence `EV-WP07-E2-00297`.
- `JOB:146104742285` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "47daae77fda97ddbc77994932c7632a8a4bb3c5b", "job_id": " — evidence `EV-WP07-E2-00301`.
- `JOB:146106050232` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "0e2b959be8452809088f68f844136ff71d650470", "job_id": " — evidence `EV-WP07-E2-00303`.
- `JOB:146110113798` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "172a6407e22ef977e48cd13a34966e17e6add7ec", "job_id": " — evidence `EV-WP07-E2-00305`.
- `JOB:146110860745` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "dc5869573cafc8ee7abd0150c24fe9e2771333cf", "job_id": " — evidence `EV-WP07-E2-00306`.
- `JOB:146331214471` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "667745e8ae443ce7f78222001ce5e1fbb11b4633", "job_id": " — evidence `EV-WP07-E2-00336`.
- `JOB:146737036139` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "22a978ec21aa85808ea2fb6949479f6142f0328f", "job_id": " — evidence `EV-WP07-E2-00385`.
- `JOB:147356491707` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "5afa59dd797a6171ba78e5751266a3653e5b08e1", "job_id": " — evidence `EV-WP07-E2-00507`.
- `JOB:147548670198` **UNVERIFIED** (REA-WP-07): {"conclusion": "failure", "criterion_tree": "NOT_APPLICABLE", "g06_disposition_row": "NONE", "head_sha": "22bbcc63b419e7e8a6a901f526f3848f4cbf7310", "job_id": " — evidence `EV-WP07-E2-00575`.
- `RUN:46264206804` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00592`.
- `RUN:47287528967` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00626`.
- `RUN:47288445750` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00633`.
- `RUN:47288983918` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00634`.
- `RUN:47328629980` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00649`.
- `RUN:47408358937` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00667`.
- `RUN:47505090795` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00670`.
- `RUN:47598761492` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00682`.
- `RUN:47628256763` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00699`.
- `RUN:47637319686` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00716`.
- `RUN:47637320345` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00717`.
- `RUN:47637570936` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00719`.
- `RUN:47643530660` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00723`.
- `RUN:47644916179` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00726`.
- `RUN:47645112493` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00727`.
- `RUN:47645220021` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00728`.
- `RUN:47656719207` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00732`.
- `RUN:47657132765` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00734`.
- `RUN:47658412591` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00736`.
- `RUN:47658648704` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00737`.
- `RUN:47728188057` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00764`.
- `RUN:47850338532` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00789`.
- `RUN:47900495413` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00799`.
- `RUN:48031239194` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00849`.
- `RUN:48086599243` **UNVERIFIED** (REA-WP-07): {"artifact_total_count": 0, "artifacts_http_status": 200, "artifacts_json_sha256": "cf9aab5f56815f2d460071d44b89e551e254d9c6b41a31d973e77a75a13c329f", "attempt" — evidence `EV-WP07-E2-00886`.
- `G08:a11y:003` **UNVERIFIED** (REA-WP-08): Accessibility.spec.ts contains no skip-to-main assertion; criterion not executed in Playwright pass — evidence `EV-WP08-E2-0015`.
- `G08:a11y:006` **UNVERIFIED** (REA-WP-08): Accessibility.spec.ts does not invoke axe-core; no axe violation scan executed — evidence `EV-WP08-E2-0018`.
- `G08:func:0003` **FAIL** (REA-WP-08): L41:title: "Firefly",; L44:subtitle: "Demo site",; L47:site_url: "https://firefly.cuteleaf.cn",; L51:"Firefly 是一款基于 Astro 框架和 Fuwari 模板开发的清新美观且现代化个人博客主题模板，专为技术爱 — evidence `EV-WP08-E1-0084`.
- `G08:perf:001` **NOT_COMPARABLE** (REA-WP-08): populations differ; sample_wall_seconds in receipt not used for PASS — evidence `EV-WP08-E3-0001`.
- `G08:perf:003` **FAIL** (REA-WP-08): named_chunks=['_astro/SwupPreloadPlugin.drkA5vW6.js', '_astro/Swup.modern.Ds7DjtjX.js', '_astro/Swup.wQpqpZlg.js', '_astro/SwupScriptsPlugin.KOkp8JHL.js', '_ast — evidence `EV-WP08-E3-0003`.
- `G08:perf:004` **NOT_COMPARABLE** (REA-WP-08): router CSS gz delta not isolated in this pass; see perf:003 chunks — evidence `EV-WP08-E3-0004`.
- `G08:perf:005` **FAIL** (REA-WP-08): post_html_max_bytes=1072003; post_html_max_rel=dist/posts/markdown-mermaid/index.html; post_count=12; limit=153600 — evidence `EV-WP08-E3-0005`.
- `G08:perf:006` **FAIL** (REA-WP-08): {"dist_manifest_identical_across_samples": false, "distinct_manifests": ["6dc2a6b68ed78272d0a4ab455c2766db430b59087803553451e042e1b6095571", "a58bdc0046bed0792b — evidence `EV-WP08-E3-0006`.
- `G09:D2:0003` **UNVERIFIED** (REA-WP-09): {'baseline': [[None, {'opacity_spread': [1, 1], 'y_spread': [0.0, 0.0], 'opacity_effects': {'effect': 'opacity', 'missing': True}}], [None, {'opacity_spread': [ — evidence `EV-WP09-R3-D2-0003`.
- `G09:D4:0003` **UNVERIFIED** (REA-WP-09): {'baseline': [[True, {'target_offset': 175.984375, 'hash': '#this-is-an-h2'}], [True, {'target_offset': 222.984375, 'hash': '#this-is-an-h2'}]], 'candidate': [[ — evidence `EV-WP09-R3-D4-0003`.

## 6. Finding class (verdict-derived OD-09 mapping)

- Derived from the row verdict via the mechanical OD-09 table below; not a per-finding root-cause analysis.
- Mechanical map: UNVERIFIED→evidence_gap; FAIL→unauthorized_regression; NOT_COMPARABLE/NOT_APPLICABLE→authorized_difference.
- authorized_difference: 2
- evidence_gap: 86
- unauthorized_regression: 24
- FAIL breakdown: **20** REA-WP-01 historical CI inventory rows (feature/dependabot branch runs, `verification_type=classification`); **4** REA-WP-08 product criterion FAILs.
- Per work package and evidence kind (FAIL / UNVERIFIED / NOT_COMPARABLE rows only):
  - REA-WP-01: FAIL:historical_ci_inventory=20, UNVERIFIED:api-snapshot=22, UNVERIFIED:historical_ci_inventory=6
  - REA-WP-07: UNVERIFIED:github_actions_run=54
  - REA-WP-08: FAIL:product_criterion=4, NOT_COMPARABLE:product_criterion=2, UNVERIFIED:product_criterion=2
  - REA-WP-09: UNVERIFIED:runtime-playwright=2

## 7. Remediation summary

- Remediation-plan entries: **2959** (FAIL=24, FINDING=2847, NOT_COMPARABLE=2, UNVERIFIED=86).
- Full entries: `remediation-plan.md`.

## 8. Isolation and audit-only diff

- Delivered audit tree (working tree vs baseline B): `git diff --name-only 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd | grep -vc '^docs/audit/retrospective-2026-12/wp-10/handoff-commit.json$'` → **2295** paths; audit-tree-only=True.
- G10 producer commit (**P2**) and handoff binding (**Z**) are pinned in `wp-10/handoff-commit.json` (`producer_output_commit`; Z is the commit that adds that file). Verify pins with `git ls-remote origin refs/heads/audit/rea-2026-12` — do not rely on SHAs embedded in this report for isolation (§8 intentionally cites only fixed audit anchors below).
- Upstream admission scope: `git diff --name-only 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd 0e3bdd62b4285af19910cf9df24f8d92f40c68b3` → **2272** paths (stops at admission tip; excludes WP-10 producer commits).
- Producer work lives under `docs/audit/retrospective-2026-12/`.

## 9. Post-cutoff metadata inventory

- Post-cutoff register rows: **5** (metadata only; WP-01 `dispatch/post-cutoff-delta.jsonl` seed).
- Authoritative post-cutoff product deltas: `post-cutoff-delta-register.jsonl`. In-cutoff reconciliations that mention post-cutoff work also appear in `delta-register.jsonl` with classification POST_CUTOFF.

## 10. Not verified / limitations

- Gate receipts are PASS_WITH_LIMITATIONS; see §1 limitation bullets and upstream `qa-receipt.json` files.
- Open UNVERIFIED rows in findings index: **86**.

