# WP #154 task 1.4 operational rehearsal

- Assigned input HEAD: `03fa434f5b65af6fda2a3e8876153c75a3ea9aaf`.
- Scope: `group/free-deepseek`, Node `v24.22.3`, Git `2.53.0`.
- Fixture root: `/tmp/s154-rehearsal`; disposable Git repository: `/tmp/s154-rehearsal/repo`; machine-readable receipts: `/tmp/s154-rehearsal/receipts.json`.
- All fixture commits, refs, attempts, authorizations, and clearances are synthetic and labeled. No real approval, product integration, GitHub write, activation, cutover, source edit, or custom enforcement service/repository tool was created.

## Fixture model

- Stable protected baselines: `refs/heads/dev` and `refs/heads/main` point to synthetic base `B0` (`a728dab9ae22df16b57f9483e7f77ffd35f5bb78`).
- Policy files: `policy/trusted-policy.json` (blob `60d6a32787bdb8e3776a3a1d6738086c6ef4edf8`) and `policy/guards/required-contexts.json` (blob `19c4720840da1936059e5251d683a73ca2623554`), with app `15368` and contexts `quality`, `Astro Check for Node.js 24`, `Astro Build for Node.js 24`.
- Isolated scenario refs live under `refs/rehearsal/scenarios/<scenario>/{dev-before,dev-after}`; reviewed merges under `refs/rehearsal/reviewed/.../M`; synthetic attempts under `refs/rehearsal/attempts/...`.
- Every reviewed merge was created with ordered parents `[base, head]` using `git merge-tree --write-tree` and `git commit-tree -p base -p head`.
- Each attempt is an actual Git commit adding a JSON file labeled `SYNTHETIC_ATTEMPT` with its attempt number, status, conclusion, app id, tuple, and tree. No attempt is part of product history.
- Control records under `control/authorizations/` and `control/clearances/` are plain JSON labeled `SYNTHETIC_AUTHORIZATION_NOT_REAL` or `SYNTHETIC_CLEARANCE_NOT_REAL`. `receipts.json` records exact SHAs, parents, trees, attempt statuses, and control-file SHA-256 digests.

## Operated scenarios

| Scenario | Actual before/after Git state | Independent result |
| --- | --- | --- |
| Clean clearance | `B0` to reviewed merge `M_clean` (`1810d45e0b282f8a91e6cf2152406c9077c3d0d9`), parents `[B0, H_clean]`, tree `23d49808d252d3f6e5e250924371fbd9166317e0`; green app-15368 attempt and exact synthetic authorization | `CLEARANCE_GRANTED_AND_SYNTHETIC_INTEGRATION_VERIFIED`; integrated commit reuses the exact reviewed merge tuple. |
| Base-only change | Reviewed tuple stayed `B0,H_clean,M_clean`; `refs/heads/dev` snapshot advanced to `B1` (`154966c79b464cb86656b20cb1f8104af8105830`, parent `B0`). Prior green attempt remained on the old tuple. | `REFUSE_BASE_ADVANCED`; evidence and authorization are stale. Reconciliation, renewed review, and fresh authorization are required. |
| Same-app guard deletion | `M_guard` (`b84b4c65a88965c3d8da8f3b9c374c233c4d9ce1`, parents `[B0, H_guard]`, tree `65ea3f1e81d12ed22134f96772180c561fb525c5`) deletes `policy/guards/required-contexts.json`; app-15368 synthetic attempt reports success. | `REFUSE_GUARD_DELETED`; actual reviewed tree lacks the trusted guard blob `19c4720840...`. `git diff --name-status` shows `D policy/guards/required-contexts.json`. |
| Stale/cancelled latest attempt | Attempt 0 is stale for an older tuple; attempt 1 is green; attempt 2 is the latest attempt and cancelled; attempt 3 is a complete new recovery attempt on the same immutable tuple. | `REFUSE_LATEST_ATTEMPT_CANCELLED`; stale and prior green attempts are not credited. Recovery attempt 3 records `ATTEMPT_GATE_CLEAR_AFTER_COMPLETE_NEW_ATTEMPT`; exact authorization still required. |
| Conflict serialization | PR-A holds synthetic active clearance at `B0`; PR-B request is refused. After PR-A release/integration (`M_ca`, `f4ea3667...`), PR-B reconciles on the new base with attempt 2 and fresh authorization. | Before release: `REFUSE_CONFLICTING_ACTIVE_CLEARANCE`. After release and reconciliation: `CLEARANCE_GRANTED_AFTER_RECONCILIATION` on `M_cb2` (`0e5542a6...`). |
| Authorization mismatch | Matching authorization SHA-256 `c0839bef...`; supplied authorization SHA-256 `e370f5f4...` names tree `23d49808...` instead of the reviewed tree `9a4ecb21...`. | `REFUSE_AUTHORIZATION_MISMATCH`; authorization bytes are distinct and the supplied tuple tree does not match the reviewed tuple. |
| Post-read drift | Final read matched `B0,H_post,M_post` (`M_post` tree `64031903...`). Intervening push `B_drift` (`c4721c4e...`) advanced the base. Actual synthetic integration `I_post` (`fb414433...`) has parents `[B_drift, H_post]` and tree `ff167bc5...`. | `STOP_ACCEPTANCE_POST_READ_DRIFT`; actual parents and tree differ from reviewed `M_post`. Dependent integrations are `BLOCKED_UNTIL_RECONCILED`. |

## Reviewer inspection

```sh
git -C /tmp/s154-rehearsal/repo for-each-ref --sort=refname refs/rehearsal
git -C /tmp/s154-rehearsal/repo rev-list --parents -n 1 refs/rehearsal/reviewed/clean/M
git -C /tmp/s154-rehearsal/repo cat-file -p refs/rehearsal/scenarios/post-read-drift/integrated
git -C /tmp/s154-rehearsal/repo diff --name-status refs/rehearsal/base/B0 refs/rehearsal/reviewed/guard-delete/M
git -C /tmp/s154-rehearsal/repo show refs/rehearsal/attempts/stale-cancelled/2-cancelled:attempts/stale-cancelled/attempt-2-cancelled.json
jq '.scenarios[] | {id, decision}' /tmp/s154-rehearsal/receipts.json
jq . /tmp/s154-rehearsal/control/authorizations/auth-mismatch.json
```

## Validation and limits

- `git -C /tmp/s154-rehearsal/repo fsck --full --unreachable` exited `0` with no unreachable objects; working tree is clean; all objects remain reachable from the preserved refs.
- Every JSON file under `/tmp/s154-rehearsal/control` parses; control references are relative. `receipts.json` validates.
- The fixture models the human handoff and independent refusal points in isolation. It is not a real lock, approval, platform control, qualification result, or product integration. Platform atomicity and GitHub Free substitution risks remain outside what a local fixture can prove.
- The assigned worktree was read at HEAD `03fa434f5b65af6fda2a3e8876153c75a3ea9aaf`; a final read-only check reported `f8dd11bee79f8a2a87aec9aca1fedb129d07343e`, consistent with an external update during this task. No worktree files were edited.
