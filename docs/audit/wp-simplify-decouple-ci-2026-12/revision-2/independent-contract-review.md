# Revision 2 independent planning review

Independent reviewer via group/free-deepseek. Scope is the six native files in this snapshot. No Gate adjudication.

**PASS — Independent Pre-Apply Planning Review**

The four prior material gaps are closed:

- **Amendment identities:** `openspec/changes/simplify-decouple-ci/design.md:72` creates a new R8 v1.6 delta, `openspec/changes/simplify-decouple-ci/design.md:74` creates R9 v1.3 while preserving active v1.2, and `openspec/changes/simplify-decouple-ci/design.md:75` creates a DEP-COMPAT v3.1 delta. `openspec/changes/simplify-decouple-ci/tasks.md:25` aligns.
- **One-build and R8.3 boundary:** `openspec/changes/simplify-decouple-ci/design.md:72` now limits packed R8.3 to packed publication surfaces and explicitly excludes proven unshipped demo prose. `openspec/changes/simplify-decouple-ci/tasks.md:55` requires proof of that exclusion.
- **Classifier controls:** `openspec/changes/simplify-decouple-ci/design.md:38` defines the rejected constructs. `openspec/changes/simplify-decouple-ci/tasks.md:37` and `openspec/changes/simplify-decouple-ci/tasks.md:55` now require negative controls for links, HTML/MDX, imports, fences, directives, edits outside the exact `firefly.md` paragraph, and other posts.
- **Security and RC wiring:** `openspec/changes/simplify-decouple-ci/tasks.md:40` covers persisted-credential removal, secret forwarding, privileged triggers, path filters, cache trust and effective permissions. `openspec/changes/simplify-decouple-ci/design.md:40` and `openspec/changes/simplify-decouple-ci/tasks.md:51` define and verify reusable-workflow RC quality and audit execution without replacing the existing PR/push contexts.

No remaining material planning correction is identified.

**Future Cutover Limitations**

This PASS is planning-only. Actual trusted-policy and atomic-freshness enforcement remains conditional at `openspec/changes/simplify-decouple-ci/design.md:46` and must be proven before cutover under `openspec/changes/simplify-decouple-ci/tasks.md:26`. Exact-byte amendment approval and activation, workflow/context continuity, negative controls, candidate and integrated-revision evidence also remain implementation-stage requirements at `openspec/changes/simplify-decouple-ci/tasks.md:25`, `openspec/changes/simplify-decouple-ci/tasks.md:40`, `openspec/changes/simplify-decouple-ci/tasks.md:51` and `openspec/changes/simplify-decouple-ci/tasks.md:60`. Failure of those proofs blocks cutover and returns the unresolved protection choice to the Owner.

Independence: this was a read-only planning review. I had no implementation or acceptance role and performed no edits, tests, network access or dispatch.
