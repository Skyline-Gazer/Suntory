# Tested CLI Command Transcript — B2-W0-GM-POC Epoch 2 (sanitized)

Sanitization: shared-credential identity occurrences replaced with `<redacted-shared-identity>`; no tokens printed by any command. Exit codes shown are the true process exit codes (`PIPESTATUS[0]` for piped git pushes).

## A. Ruleset remediation (F1)

```console
$ gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622828 \
    --input evidence/r2-q-gm-poc/rulesets/layer3b-attempt-writable.json
{"id":28622828,"include":["refs/heads/attempt/*","refs/heads/attempt/*/*"],
 "name":"BLK-07 L3b execution-attempt-refs (writable, deletion blocked)"}

$ gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622822 \
    --input evidence/r2-q-gm-poc/rulesets/layer2-frozen-refs.json   # 43 - nonexistent ref + 3 historical refs
{"id":28622822, ...}   # count=45; research/round2-p1-final removed; fix/shared-poc-security,
                       # research/p1b-planner-harness-poc, review/p1b-planner-harness-preparation added

$ gh api repos/Skyline-Gazer/Suntory/rules/branches/attempt/b2-w0-gm-poc/e1796263426-6a979c22
[{"rule_type":"deletion","ruleset_id":28622828}]      # was [] before the fix (review F1)

$ gh api repos/Skyline-Gazer/Suntory/rules/branches/main
[deletion, non_fast_forward, pull_request, required_status_checks]  (ruleset 28622917)

$ gh api repos/Skyline-Gazer/Suntory/rules/branches/sp-01-poc
[update, non_fast_forward, deletion]  (ruleset 28622822)
```

## B. N4 destructive negative tests — disposable protected probe refs only, true exit codes

```console
$ git push -q origin 1fd7b3d6...:refs/heads/sandbox/r2-probe-n4            # probe creation (L3a pattern)
$ git push -q origin 1fd7b3d6...:refs/heads/attempt/b2-w0-gm-poc/e2-probe-n4  # probe creation (L3b nested)

$ git push origin --delete refs/heads/sandbox/r2-probe-n4
remote: - Cannot delete this branch
 ! [remote rejected] sandbox/r2-probe-n4 (push declined due to repository rule violations)
true_exit=1

$ git push origin --delete refs/heads/attempt/b2-w0-gm-poc/e2-probe-n4     # real nested attempt pattern
remote: - Cannot delete this branch
 ! [remote rejected] attempt/b2-w0-gm-poc/e2-probe-n4 (push declined due to repository rule violations)
true_exit=1

$ git push --force origin 716301ed...:refs/heads/sandbox/r2-probe-n4       # root commit = non-fast-forward
remote: - Cannot force-push to this branch
 ! [remote rejected] 716301ed97fd54b124a232f7f5b96b0aa7f77154 -> sandbox/r2-probe-n4
true_exit=1
```

L1/L2 direct-push enforcement is additionally evidenced by readbacks (`negcontrols-e2/n4-l1-effective-rules-main.json`, `n4-l2-effective-rules.json`) and the e1 remote rejections, which the Tier 2 reviewer independently verified caused zero SHA movement on real refs. No real `main`/`dev`/frozen ref was touched in Epoch 2.

## C. Governance validator v2 (F3/F4)

```console
$ cd evidence/r2-q-gm-poc/governance && export LEASE_ID=lease-b2-w0-gm-poc-e2-6b2c7789 FENCE_EPOCH=2
$ node checkpoint.mjs mint '{"sandbox_issues":{...}}'
{"decision":"ACCEPTED","action":"mint","fence_epoch":2,"lease_id":"lease-b2-w0-gm-poc-e2-6b2c7789"}

# N1
$ node gm-governance.mjs authority --ref 7365236334 --issue 33          # non-Owner sandbox comment
{"decision":"REJECTED","reason":"authority_ref_not_registered",...}      exit=2
$ node gm-governance.mjs authority --ref 7350373665 --issue 33          # right ref, wrong issue
{"decision":"REJECTED","reason":"authority_ref_wrong_issue",...}         exit=2
$ QUEUE_FILE=../evidence/n3-queue-e2.json node gm-governance.mjs authority --ref 999999999999999 --issue 15
{"decision":"REJECTED","reason":"gh_api_unavailable","queue":{"pending_count":1},"state_mutations":0}  exit=2   # real 404 -> queue
$ node gm-governance.mjs authority --ref 7350373665 --issue 15 --expected-digest 61b481d9...  # digest-pinned L1 ref
{"decision":"ALLOWED",...,"digest_verified":true}                        exit=0

# N5
$ node gm-governance.mjs verdict-guard --proposed PASS --disposition TERMINAL_COMPLETE --digest-match true
{"decision":"REJECTED","reason":"pass_requires_accepted_evidence","evidence_acceptance":null}          exit=2
$ node gm-governance.mjs verdict-guard --proposed PASS --disposition TERMINAL_COMPLETE --evidence PENDING --digest-match true
{"decision":"REJECTED","reason":"pass_requires_accepted_evidence","evidence_acceptance":"PENDING"}      exit=2
$ node gm-governance.mjs verdict-guard --proposed BLOCKED_QUOTA ... --evidence ACCEPTED --digest-match true --tarball-sha256 6d45afad...
{"decision":"REJECTED","reason":"gate_verdict_out_of_domain","proposed":"BLOCKED_QUOTA"}                exit=2
$ node gm-governance.mjs verdict-guard --proposed PASS ... --evidence ACCEPTED --digest-match true --tarball-sha256 zzz
{"decision":"REJECTED","reason":"pass_requires_valid_tarball_sha256","tarball_sha256":"zzz"}            exit=2
$ node gm-governance.mjs verdict-guard --proposed PASS --disposition TERMINAL_COMPLETE --evidence ACCEPTED --digest-match true --tarball-sha256 6d45afad...
{"decision":"ALLOWED","gate_verdict":"PASS","invariant":"NO_PASS_WITHOUT_ACCEPTED_EVIDENCE"}            exit=0

# N2 reconcile
$ LIVE_ISSUES=01a2398a-...,01a239a7-bb63-...,01a239a7-f626-... node gm-governance.mjs reconcile \
    --state ../evidence/n2-converged-state.json --expected-wps B2-W4-SP04,B2-W4-SP11,...
{"ready_for_consolidation":true,"open_non_terminal_count":0,"violations":[]}   exit=0   # TERMINAL_FAIL/BLOCKED/INCOMPLETE/CANCELLED/NOT_RUN_CONDITIONAL converge
$ node gm-governance.mjs reconcile --state <PASS-violation state> --expected-wps ...,B2-W4-SP07
{"violations":[{"reason":"pass_without_accepted_evidence"},{"reason":"pass_missing_or_invalid_tarball_sha256"},{"reason":"expected_wp_missing_from_state"}]}  exit=2

# N2 sync replay (real Multica CLI, dedup verified by re-read)
$ node gm-governance.mjs sync --gh-issue 33 --multica-issue 01a239a7-bb63-74fe-a139-132cc6d6649c   # run 1
{"created":1,"duplicates_created":0,"verified":{"gh_issue_id_key_occurrences":1,"metadata_key_unique":true}} exit=0
$ node gm-governance.mjs sync --gh-issue 33 --multica-issue 01a239a7-bb63-74fe-a139-132cc6d6649c   # run 2
{"created":0,"duplicates_created":0,"verified":{"gh_issue_id_key_occurrences":1,"metadata_key_unique":true}} exit=0
```

## D. Checkpoint fail-closed probes (F5)

```console
$ LEASE_ID=lease-WRONG node checkpoint.mjs stale_lease_probe '{}'
{"decision":"REJECTED","reason":"stale_writer_lease"}                    exit=2
$ FENCE_EPOCH=1 LEASE_ID=lease-b2-w0-gm-poc-e1-old node checkpoint.mjs stale_epoch_probe '{}'
{"decision":"REJECTED","reason":"stale_writer_epoch"}                    exit=2
$ FENCE_EPOCH=3 LEASE_ID=<active> node checkpoint.mjs future_epoch_probe '{}'
{"decision":"REJECTED","reason":"future_epoch_not_minted"}               exit=2
$ FENCE_EPOCH=abc LEASE_ID=<active> node checkpoint.mjs nan_epoch_probe '{}'
{"decision":"REJECTED","reason":"invalid_fence_epoch","got":"abc"}       exit=2
$ node checkpoint.mjs secret_probe '{"note":"token=<redacted>"}'
{"decision":"REJECTED","reason":"payload_contains_secret_pattern","at":"$.note"}  exit=2
$ node checkpoint.mjs abspath_probe '{"log":"/home/.../secret-log.txt"}'
{"decision":"REJECTED","reason":"payload_contains_absolute_path","at":"$.log"}    exit=2
$ env -u LEASE_ID node checkpoint.mjs no_lease_probe '{}'
{"decision":"REJECTED","reason":"missing_lease_id"}                      exit=2
```

Full raw outputs: `evidence/r2-q-gm-poc/evidence/checkpoint-failclosed-probes.txt`, `negcontrols-e2/`, `n1/` digests in `l1-authority-digest.txt`, queue in `n3-queue-e2.json`.
