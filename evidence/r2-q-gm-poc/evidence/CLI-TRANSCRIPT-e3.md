# Tested CLI Command Transcript — B2-W0-GM-POC Epoch 3 (sanitized, true exit codes)

Sanitization: shared-credential identity replaced with `<redacted-shared-identity>`; no tokens printed. Epoch 3 run `01a239ed-0132-7d62-bcc4-f385b6450e79`, branch `attempt/b2-w0-gm-poc/e3-0132bcc4`, fence_epoch=3, lease `lease-b2-w0-gm-poc-e3-0132bcc4`.

## A. F7 — missing artifacts committed & audit fixed

```console
$ cp RUNBOOK-rollback-disable.md CLI-TRANSCRIPT-e2.md BOT-FINDINGS-TRIAGE-PR34.md \
      n1-n5-decision-log-e2.txt ref-snapshot-before.txt  -> evidence/r2-q-gm-poc/evidence/
$ jq -c '.resources' .multica/project/resources.json > legacy-audit/project-resources.json
$ awk -F'\t' '$1!="THEB-11"' audit.tsv  # drop duplicate/garbage row, reinsert THEB-11 (live title+wakeup) in numeric order
$ awk -F'\t' '{print NR": "$1}' legacy-audit/audit.tsv
1: THEB-3 2: THEB-4 ... 22: THEB-24            # 22 rows, ordered
```

## B. F3 — reconcile hardening (v3)

```console
$ node gm-governance.mjs reconcile --state ../evidence/n2-converged-state.json
{"open_non_terminal_count":0,"ready_for_consolidation":true,"violations":[]}        exit=0
$ node gm-governance.mjs reconcile --state ../evidence/n2-converged-state.json \
    --expected-wps B2-W4-SP04,...,B2-W6-PERF-PROPOSAL
exit=0  (all expected WPs present)

# PASS with target_frozen_digest OMITTED — now a violation (was exit 0 in Epoch 2)
$ node gm-governance.mjs reconcile --state ../evidence/n2-violation-state.json      # PASS + missing frozen digest
{"violations":[{"wp":"B2-W4-SP04","reason":"pass_missing_or_invalid_target_frozen_digest",
 "correction":"NOT_VERIFIED"}]}                                                     exit=2
$ # PASS + mismatched digest (aa..aa vs 6d45afad...)
{"violations":[{"wp":"B2-W4-SP04","reason":"candidate_digest_mismatch"}]}           exit=2
$ node gm-governance.mjs reconcile --state <recovery_state:"BOGUS" variant>
{"violations":[{"wp":"B2-W4-SP04","reason":"recovery_state_out_of_domain","value":"BOGUS"}]}  exit=2
$ echo '[]' > empty.json && node gm-governance.mjs reconcile --state empty.json
{"decision":"REJECTED","reason":"empty_state_rejected"}                             exit=2

# LIVE_ISSUES folds live Multica status into readiness BEFORE it is computed
$ LIVE_ISSUES=<THEB-36 uuid> node gm-governance.mjs reconcile ...                   # THEB-36 = todo
{"live_open_non_terminal_count":1,"open_non_terminal_count_total":1,
 "ready_for_consolidation":false,"live":[{"identifier":"THEB-36","status":"todo"}]} exit=0
$ multica issue status 01a239a7-f626-7433-af2f-413b05b03de6 done                    # sandbox-scoped transition
$ LIVE_ISSUES=<THEB-36 uuid> node gm-governance.mjs reconcile ...
{"ready_for_consolidation":true,"live_open_non_terminal_count":0,
 "open_non_terminal_count_total":0}                                                 exit=0
```

## C. F3 — verdict-guard non-PASS domain checks (v3)

```console
$ node gm-governance.mjs verdict-guard --proposed PASS --disposition TERMINAL_COMPLETE --digest-match true --tarball-sha256 6d45afad...
{"decision":"REJECTED","reason":"evidence_acceptance_out_of_domain","evidence_acceptance":null}   exit=2
$ node gm-governance.mjs verdict-guard --proposed NOT_VERIFIED --disposition BOGUS --evidence REJECTED
{"decision":"REJECTED","reason":"disposition_out_of_domain","disposition":"BOGUS"}                exit=2
$ node gm-governance.mjs verdict-guard --proposed NOT_VERIFIED --disposition TERMINAL_FAIL --evidence BOGUS
{"decision":"REJECTED","reason":"evidence_acceptance_out_of_domain","evidence_acceptance":"BOGUS"} exit=2
$ node gm-governance.mjs verdict-guard --proposed NOT_VERIFIED --disposition TERMINAL_FAIL --evidence REJECTED
{"decision":"ALLOWED","gate_verdict":"NOT_VERIFIED"}                                              exit=0
$ node gm-governance.mjs verdict-guard --proposed PASS --disposition TERMINAL_COMPLETE --evidence ACCEPTED --digest-match true --tarball-sha256 6d45afad...
{"decision":"ALLOWED","gate_verdict":"PASS"}                                                      exit=0  (positive control only)
```

## D. F4 — authority digest pinning mandatory + real gh failure (v3)

```console
$ node gm-governance.mjs authority --ref 7365236334 --issue 33
{"decision":"REJECTED","reason":"authority_ref_not_registered"}                    exit=2
$ node gm-governance.mjs authority --ref 7350373665 --issue 15                     # NO --expected-digest
{"decision":"REJECTED","reason":"missing_expected_digest","note":"registered
 authority refs MUST pin the current body sha256 (BLK-10 shared identity)"}        exit=2
$ node gm-governance.mjs authority --ref 7350373665 --issue 33 --expected-digest 61b481d9...
{"decision":"REJECTED","reason":"authority_ref_wrong_issue"}                       exit=2
$ node gm-governance.mjs authority --ref 7350373665 --issue 15 --expected-digest 61b481d9...
{"decision":"ALLOWED","digest_verified":true}                                      exit=0
$ GH_HOST=nonexistent.invalid QUEUE_FILE=../evidence/n3-queue-e3.json node gm-governance.mjs authority \
    --ref 7350373665 --issue 15 --expected-digest 61b481d9...                      # REAL gh failure (DNS)
error connecting to nonexistent.invalid
{"decision":"REJECTED","reason":"gh_api_unavailable","queue":{"pending_count":1},
 "state_mutations":0}                                                              exit=2
```

## E. F4 — sync: child_count from `.total` + real dedup verification (v3)

```console
$ multica issue metadata delete 01a239a7-bb63-74fe-a139-132cc6d6649c --key gh_issue_id
$ node gm-governance.mjs sync --gh-issue 33 --multica-issue 01a239a7-bb63-74fe-a139-132cc6d6649c   # run 1
{"created":1,"duplicates_created":0,"verified":{"gh_issue_id_key_occurrences":1,
 "metadata_key_unique":true,"child_count":0,"children_shape":"object",
 "issue_list_count_before":35,"issue_list_count_after":35,
 "comment_roots_before":0,"comment_roots_after":0,
 "no_duplicate_issues_created":true,"no_duplicate_comments_created":true}}          exit=0
$ node gm-governance.mjs sync --gh-issue 33 --multica-issue 01a239a7-bb63-74fe-a139-132cc6d6649c   # run 2
{"created":0,... same verified block ...}                                          exit=0
# NOTE: verified counts are re-read live after the write; duplicate absence is computed, not hardcoded.
# Transient "Could not reach the Multica server" CLI failures are retried once before fail-closed enqueue.
```

## F. F5 — checkpoint fail-closed probes (v3, all REJECTED, true exit codes)

```console
$ LEASE_ID=lease-WRONG-... node checkpoint.mjs stale_lease_probe '{}'
{"decision":"REJECTED","reason":"stale_writer_lease"}                    exit=2
$ FENCE_EPOCH=1 LEASE_ID=lease-b2-w0-gm-poc-e1-old node checkpoint.mjs stale_epoch_probe '{}'
{"decision":"REJECTED","reason":"stale_writer_epoch"}                    exit=2
$ FENCE_EPOCH=4 LEASE_ID=<active> node checkpoint.mjs future_epoch_probe '{}'
{"decision":"REJECTED","reason":"future_epoch_not_minted"}               exit=2
$ FENCE_EPOCH=abc LEASE_ID=<active> node checkpoint.mjs nan_epoch_probe '{}'
{"decision":"REJECTED","reason":"invalid_fence_epoch","got":"abc"}       exit=2
$ LEASE_ID=<active> node checkpoint.mjs secret_probe '{"note":"token=<redacted>"}'
{"decision":"REJECTED","reason":"payload_contains_secret_pattern","at":"$.note"}  exit=2
$ LEASE_ID=<active> node checkpoint.mjs secret_key_probe '{"token_x":"<redacted>"}'
{"decision":"REJECTED","reason":"payload_contains_secret_pattern","at":"$.token_x"}  exit=2   # KEY scan (F5 fix)
$ LEASE_ID=<active> node checkpoint.mjs abspath_probe '{"log":"/home/.../secret-log.txt"}'
{"decision":"REJECTED","reason":"payload_contains_absolute_path","at":"$.log"}    exit=2
$ env -u LEASE_ID node checkpoint.mjs no_lease_probe '{}'
{"decision":"REJECTED","reason":"missing_lease_id"}                      exit=2
$ env -u CKPT_STATE node checkpoint.mjs no_state_probe '{}'
{"decision":"REJECTED","reason":"missing_ckpt_state_env"}                exit=2   # no default path (BUG #4 fix)
```

Raw: `checkpoint-failclosed-probes-e3.txt` (9 probes, 10 `REJECTED` lines incl. continuation, `exit=2` on every rejection).

## G. F5 — coordinator mint epoch rotation (v3 fix)

```console
$ CKPT_STATE=/tmp/rot-state.json LEASE_ID=lease-rot-e1 FENCE_EPOCH=1 node checkpoint.mjs mint '{}'
{"decision":"ACCEPTED","action":"mint","fence_epoch":1,"lease_id":"lease-rot-e1"}
$ CKPT_STATE=/tmp/rot-state.json LEASE_ID=lease-rot-e2 FENCE_EPOCH=2 node checkpoint.mjs mint '{}'
{"decision":"ACCEPTED","action":"mint_rotation","fence_epoch":2,"lease_id":"lease-rot-e2","superseded_epochs":[1]}
$ CKPT_STATE=/tmp/rot-state.json LEASE_ID=lease-rot-e2 node checkpoint.mjs event_on_e2 '{}'
{"decision":"ACCEPTED","fence_epoch":2,...}
$ CKPT_STATE=/tmp/rot-state.json LEASE_ID=lease-rot-e3 FENCE_EPOCH=3 node checkpoint.mjs mint '{}'
{"decision":"ACCEPTED","action":"mint_rotation","fence_epoch":3,"lease_id":"lease-rot-e3","superseded_epochs":[1,2]}
$ CKPT_STATE=/tmp/rot-state.json LEASE_ID=lease-rot-e2 node checkpoint.mjs stale_after_rotation '{}'
{"decision":"REJECTED","reason":"stale_writer_lease"}                    exit=2
```

On the committed e3 state (which already carried the Epoch 2 record), the Epoch 3 mint performed a live rotation:
```console
$ CKPT_STATE=./checkpoint-state.json LEASE_ID=lease-b2-w0-gm-poc-e3-0132bcc4 FENCE_EPOCH=3 node checkpoint.mjs mint '{"sandbox_issues":{...},"recovery_attempt_count":2}'
{"decision":"ACCEPTED","action":"mint_rotation","fence_epoch":3,
 "lease_id":"lease-b2-w0-gm-poc-e3-0132bcc4","superseded_epochs":[2]}
```

## H. Post-fix regression check

```console
$ npx @biomejs/biome@2.6.3 check evidence/r2-q-gm-poc/governance/     # biome_exit=0 (biome-check-e3.txt)
$ node gm-governance.mjs sync ...   # post-biome: created 0, child_count 0, shape object, list 35->35
$ node gm-governance.mjs authority --ref 7350373665 --issue 15 --expected-digest 61b481d9...
{"decision":"ALLOWED","digest_verified":true}                          exit=0
```
