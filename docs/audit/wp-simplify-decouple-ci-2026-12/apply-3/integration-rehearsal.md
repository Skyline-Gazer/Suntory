# #154 preliminary process rehearsal

McClintock, gate_owner, group/free-deepseek, 01a27922-490d-7151-91f3-7234deb05c21. Tabletop assessment of the integration process before design clarification. No binding verdict on final amendment bytes.

**Byte Binding**
The staged bytes are internally consistent:

- All six entries in `native.sha256` verify.
- All three entries in `amendments.sha256` verify.
- Every staged content file matches the corresponding byte in the worktree.
- Against `ce382607`, seven files changed: `design.md`, `proposal.md`, `ci-qualification/spec.md`, `tasks.md`, and all three amendment documents.
- `.openspec.yaml` and `node-runtime-compatibility/spec.md` remain unchanged.
- `git diff --check` reports no whitespace errors.

**Boundary Feasibility**
The staged process is feasible as a manual, independent control on GitHub Free. It fails closed when a mismatch is observed before merge. A race occurring after the final read cannot be prevented. Postmerge verification can detect it and block acceptance and dependent integrations, although the unexpected merge has already landed.

| Tabletop case | Required behavior | Assessment |
|---|---|---|
| Base advance before final read | Live destination tip differs from authorized `B`, so clearance is void. Stop and renew review and Owner authorization. | Fail-closed when the advance is observed. |
| Base advance after final read | Dev remains non-strict, so GitHub can permit the stale merge. Postmerge verification compares actual parents, tree, policy and evidence against the authorized tuple and blocks acceptance and dependents on drift. | Detectable after landing. No atomic prevention. |
| Green guard deletion | Required contexts can remain green through app `15368`. Independent comparison of workflow, callees, tests, policy and authorized diff must refuse the tuple despite green UI checks. | Procedurally fail-closed. It depends on reviewer completeness. A post-read change is detected after landing. |
| Concurrent qualifying merges | Qualifying integrations sharing a base or evidence dependency are serialized through reconciliation. The second integration is deferred. Once the first lands, the second tuple is stale and requires renewed review and authorization. | Logically fail-closed. Operational serialization ownership is unspecified. |
| Cancellation | A missing, cancelled or incomplete latest attempt blocks clearance. Recovery requires a complete new attempt on the original immutable tuple, preserving earlier failures. If unavailable, a new candidate and authorization are required. | Fail-closed. Cancellation after the final read is detected postmerge. |
| Post-read drift | The design explicitly accepts the lack of atomic enforcement. Postmerge verification checks actual push identity, parents, tree, policy, required CI and applicable evidence. Any mismatch stops acceptance and dependent integrations. | Containment after landing. The merge itself is not prevented. |

**Remaining Gaps And Minimal Options**
- Serialization has no named reservation owner or claim mechanism. Two actors could both believe they hold clearance. The minimum no-settings option is one recorded active integration reservation in the existing PR and audit evidence, held from final recheck through actual push reconciliation.
- The serialization clause names qualifying integrations. A concurrent routine or documentation merge can still advance the destination base during the window. Extending the reservation to every merge to that destination during the short window would reduce this accepted race.
- The existing rules permit merge, squash and rebase. The reviewed tuple is built around `M` with ordered parents `B,H`, and postmerge verification requires correspondence with reviewed `M`. A squash or rebase result cannot preserve that parent relationship. The minimum option is to require a merge commit for governed integrations, or define how squash and rebase outputs are independently predicted and authorized before landing.

These are tabletop conclusions from the staged text. No GitHub behavior, API race timing, or rerun availability was exercised. No tests, edits, settings operations, subdelegation, historical replay, or final gate decision occurred.

## Coordinator disposition

The resulting design names the Owner-authorized integrator and requires a single active tuple for the relevant PR, coordination of all merges advancing its destination and deferral through reconciliation. Uncertain coordination stops progression. The exact-head merge commit must preserve ordered parents B,H and the reviewed tree. Squash/rebase substitution requires stopping and reconciling with the Owner. No extra system or settings change. See the independent delta review for the final design digest.
