# Preliminary revision 2 review before corrections

The accompanying reverse patch reconstructs the two earlier files from the final snapshot in the native change directory. All other planning files were identical.

- design.md SHA-256 4e66473b2de788061d9b12969a408b5f87b56f67162d7c2675154cf5930c3b6a
- tasks.md SHA-256 9648aa934cf466bcc4a0cbd75b95578c13490a7bcc9b5825a49bdf6ebb1ce9c2

**REVISION_REQUIRED — independent pre-Apply planning review**

Planning revision 2 resolves most revision-1 findings and accommodates the Owner’s stated allowances. These material corrections remain:

- **Amendment identity:** `openspec/changes/simplify-decouple-ci/design.md:74` assigns the R9 outcome-1 amendment to delta v1.2, but that activated delta governs artifact distinctness and is already byte-bound by `docs/contract-activation-2026-12-14.md:14`. Specify a new successor delta, with corresponding scope and activation requirements in `openspec/changes/simplify-decouple-ci/tasks.md:25`. Likewise identify successor instruments explicitly for active R8 v1.5 and DEP-COMPAT v3 rather than appearing to amend their approved bytes.
- **R8.3 scope versus one build:** `openspec/changes/simplify-decouple-ci/design.md:72` applies packed R8.3 to changes affecting “publication surfaces” without qualifying them as packed surfaces. Read literally, the routine unshipped `firefly.md` prose change affects root feeds and would require packed evidence, contradicting the one-build rule at `openspec/changes/simplify-decouple-ci/design.md:30` and `openspec/changes/simplify-decouple-ci/specs/ci-qualification/spec.md:23`. Align the wording with packed publication at `openspec/changes/simplify-decouple-ci/specs/node-runtime-compatibility/spec.md:4` and explicitly exclude unshipped demo prose from packed R8.3.
- **One-build classifier boundary:** `openspec/changes/simplify-decouple-ci/design.md:38` defines several rejected body constructs, but `openspec/changes/simplify-decouple-ci/tasks.md:37` and `openspec/changes/simplify-decouple-ci/tasks.md:55` do not require negative controls for links, HTML/MDX, imports, fences, directives, or edits outside the exact `firefly.md` prose allowlist. Add those controls so a feed-affecting body edit cannot inherit the one-build exception.
- **Security and RC wiring:** `openspec/changes/simplify-decouple-ci/design.md:23` requires disabled persisted credentials, no secrets, no privileged PR triggers, no path filters and no cross-trust cache writes, while `openspec/changes/simplify-decouple-ci/tasks.md:40` covers only `contents: read` and effective permissions. Add explicit implementation and verification coverage. Also define an executable reusable-workflow path for RC `quality` and audit execution at `openspec/changes/simplify-decouple-ci/design.md:40`; GitHub cannot “local call” a job, and `openspec/changes/simplify-decouple-ci/tasks.md:51` currently stages only `qualification.yml` while preserving the three required contexts.

Future enforcement proof is correctly deferred: stale-base rejection, trusted-policy enforcement and guard-deletion controls are pre-cutover tasks in `openspec/changes/simplify-decouple-ci/design.md:46` and `openspec/changes/simplify-decouple-ci/tasks.md:26`, so their present lack of proof is not the basis for this planning verdict.

Independence: this was a read-only planning review. I had no implementation or acceptance role, made no repository writes, performed no dispatch, network access, or tests, and used CodeGraph before code inspection.
