# Independent contract review for #154

Averroes, reviewer, group/free-deepseek, 01a27922-4976-7d90-9d67-81d60988db70. The first review covered the three final amendment files and the prior design paragraph. The follow-up covers the sole subsequent change to design.md and binds the final manifests. The working tree was based on ce382607999c948cb463cfff64ca15de17ebc860. Its committed baseline predates these proposed edits.

## Final delta review

**Approval-scope verdict — PASS (delta-only)**

- `native.sha256` matches `26ed221167a55fb24a222cd50fc9d000c2e9c351d98cde66129c237ce2cbe789`; all six entries verify. Only `design.md` changed (`d7b03d806629e5ab4ebf233eafea46647ce77c8d38672f6380e01dcc35b3c324`), with the other five native digests unchanged.
- `amendments.sha256` remains `5f03613880aa28bfb3408520459c221f07e704a7303169bf1a84a4b81ab7bb39`; all three contract digests verify unchanged.
- The revised integration paragraph names the Owner-authorized integrator, requires PR-recorded active tuple and conflict coordination through destination reconciliation, and stops when coordination is uncertain. It limits integration to the exact head and a merge commit with ordered parents `B,H` and the reviewed tree, rejecting silent squash or rebase substitution.

This is an approval-scope finding for the staged exact bytes only. It authorizes no activation, cutover, or Gate decision.

## Underlying contract review before design clarification

**Approval-scope verdict — PASS**

The final staged bytes are internally consistent, match the worktree at `ce382607`, and satisfy the stated Owner direction for GitHub Free.

| Exact staged path | SHA-256 |
|---|---|
| `docs/wp-l5-dep-compat-contract-delta-v3.1.md` | `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782` |
| `docs/wp-l5-r8-contract-delta-v1.6.md` | `e052da32d5f4353ce708bf5fadf4fb6f05a5cae2956e35d7c1e7d1f41a6bb5e4` |
| `docs/wp-l5-r9-contract-delta-v1.3.md` | `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9` |

Manifest binding:

- `amendments.sha256` — `5f03613880aa28bfb3408520459c221f07e704a7303169bf1a84a4b81ab7bb39`, with all three entries verified.
- `native.sha256` — `710e0d8898962fb87f89bf1da98a03b78fb21933c66af3f464b13ebc84b99905`, with all six OpenSpec entries verified and unchanged from the earlier review.

The revised contracts now clearly state their delta scope and require conflicting qualifying integrations sharing a base or evidence dependency to remain deferred from the final recheck through actual push reconciliation. They also bind evidence separately to each revision at the stronger combined scope.

Across the contracts and OpenSpec bytes, the required controls are present: unchanged PR/dev/main protections and all three app-15368 contexts, independent review, explicit Owner authorization for the exact tuple, immediate premerge checks, postmerge verification, drift stops, reconciliation, and documented GitHub Free residual races and same-app substitution risk.

This verdict covers the exact approval-bound bytes only. It does not authorize activation, cutover, or a final Gate decision.
