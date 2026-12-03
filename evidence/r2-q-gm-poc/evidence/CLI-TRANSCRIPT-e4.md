# Tested CLI Command Transcript — B2-W0-GM-POC Epoch 4 (sanitized, true exit codes)

Run `01a23a33-2512-78c5-bd66-45ab1e71d710`, branch `attempt/b2-w0-gm-poc/e4-251278c5`, fence_epoch=4, lease `lease-b2-w0-gm-poc-e4-251278c5`. Epoch 4 covers R1–R3 + BLK-08 qualification; F1/F2 untouched.

## A. R1 — LIVE_TERMINAL includes `blocked`; fixture consistency

```console
$ LIVE_ISSUES=<THEB-18 uuid> node gm-governance.mjs reconcile \
    --state ../evidence/n2-converged-state.json --expected-wps B2-W4-SP04,...,B2-W6-PERF-PROPOSAL \
    > ../evidence/n2-live-folding-blocked.json
$ python3 -c "...json.loads(...)"   # THEB-18 blocked: terminal True, total_open 0, ready True
$ node gm-governance.mjs reconcile --state ../evidence/n2-violation-state.json --expected-wps ... \
    > ../evidence/n2-violation-result.json     exit=2
{"violations":[{"wp":"B2-W4-SP04","reason":"candidate_digest_mismatch"}]}   # fixture-consistent
```

## B. R2 — probe suite (11 probes, zero ACCEPTED, true exit codes)

```console
$ git rm evidence/r2-q-gm-poc/governance/reconciliation-queue.json   # host abs path hygiene violation removed
$ LEASE_ID=lease-WRONG-epoch4 FENCE_EPOCH=4 node checkpoint.mjs stale_lease_probe '{}'
{"decision":"REJECTED","reason":"stale_writer_lease"}                 exit=2      # NOT accepted (R2 fix)
$ FENCE_EPOCH=4 LEASE_ID=<active> node checkpoint.mjs abspath_key_probe '{"./home/ian/evil": 1}'
{"decision":"REJECTED","reason":"payload_key_contains_absolute_path"} exit=2      # ABS_PATH on keys (R2 fix)
$ env -u FENCE_EPOCH CKPT_STATE=./checkpoint-state.json LEASE_ID=<active> node checkpoint.mjs no_epoch_probe '{}'
{"decision":"REJECTED","reason":"missing_fence_epoch_env"}            exit=2      # no silent default (R2 fix)
# + stale epoch / future epoch / NaN epoch / secret value / secret key / abs-path value / no lease / no state
#   → all REJECTED exit=2; full log: checkpoint-failclosed-probes-e4.txt
```

## C. R3 — new validator rejections (exit 2 each, `n2-e4-validations.json`)

```console
$ node gm-governance.mjs reconcile --state <state>            # no --expected-wps
{"violations":[{"wp":null,"reason":"expected_wp_list_required"}]}          exit=2
$ node gm-governance.mjs reconcile --state <TERMINAL_BLOCKED + recovery_state=CHECKPOINTED> --expected-wps ...
{"violations":[{"wp":"B2-W4-SP09","reason":"terminal_blocked_requires_exhausted_recovery"}]}  exit=2
$ node gm-governance.mjs reconcile --state <duplicate wp_id B2-W4-SP09> --expected-wps ...
{"violations":[{"wp":"B2-W4-SP09","reason":"duplicate_wp_id"},
 {"wp":"B2-W4-SP04","reason":"expected_wp_missing_from_state"}]}           exit=2
```

## D. BLK-08 sandbox qualification (real native properties)

```console
$ multica property get "Gate Verdict" --output json
{"name":"Gate Verdict","options":["PENDING","PASS","FAIL","NOT_VERIFIED","NOT_APPLICABLE"]}
$ multica issue property set 01a239a7-bb63-... --name "WP ID" --value "B2-W0-GM-POC"           # + 4 more
$ multica issue property list 01a239a7-bb63-... --output json
WP ID=B2-W0-GM-POC | Acceptance Type=EVIDENCE | Gate Verdict=NOT_VERIFIED
 | Target Candidate=none | Recovery State=NONE
$ multica issue property set 01a239a7-bb63-... --name "Gate Verdict" --value BLOCKED_QUOTA
option "BLOCKED_QUOTA" not found on property "Gate Verdict"; valid options: PENDING, PASS, FAIL, NOT_VERIFIED, NOT_APPLICABLE
invalid_set_exit=1
$ multica issue property set 01a239a7-bb63-... --name "Recovery State" --value RUNNING
option "RUNNING" not found on property "Recovery State"; ...                                        invalid_set_exit2=1
$ node gm-governance.mjs verdict-guard --proposed PASS --disposition TERMINAL_COMPLETE \
    --evidence NOT_SUBMITTED --digest-match true --tarball-sha256 6d45afad...
{"decision":"REJECTED","reason":"pass_requires_accepted_evidence","forced":"NOT_VERIFIED"}  gate_exit=2
$ multica issue property set 01a239a7-f626-... --name "Gate Verdict" --value NOT_APPLICABLE   # THEB-36: no product gate
$ multica issue property list 01a239a7-f626-... --output json
Gate Verdict = NOT_APPLICABLE  # semantic test: genuinely non-applicable gate only
$ node gm-governance.mjs verdict-guard --proposed NOT_APPLICABLE --disposition TERMINAL_COMPLETE --evidence NOT_SUBMITTED
{"decision":"ALLOWED","gate_verdict":"NOT_APPLICABLE"}                              gate_exit_na=0
```

## E. Sync v4 (exact-id compare, accurate flags)

```console
$ multica issue metadata delete 01a239a7-bb63-... --key gh_issue_id
$ node gm-governance.mjs sync --gh-issue 33 --multica-issue 01a239a7-bb63-...   # run 1
{"created":1,"updated":1,...,"child_count":0,"children_shape":"object",
 "issue_list_count_before":36,"issue_list_count_after":36,
 "comment_roots_before":0,"comment_roots_after":0,
 "no_duplicate_issues_created":true,"no_duplicate_comments_created":true}       exit=0
$ node gm-governance.mjs sync --gh-issue 33 --multica-issue 01a239a7-bb63-...   # run 2
{"created":0,"updated":0,... same verified block ...}                           exit=0   # updated now accurate
```

## F. Regression

```console
$ npx @biomejs/biome@2.6.3 check evidence/r2-q-gm-poc/governance/   # biome_exit=0 (biome-check-e4.txt)
$ node --check gm-governance.mjs && node --check checkpoint.mjs     # OK
```
