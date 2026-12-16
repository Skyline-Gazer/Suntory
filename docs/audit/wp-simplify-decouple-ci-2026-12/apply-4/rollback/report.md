# WP #154 Task 5.6 isolated rollback rehearsal

## Scope and identity

- Assignment: Task 5.6 isolated rollback rehearsal only, `group/free-deepseek`.
- Assigned commit: `03fa434f5b65af6fda2a3e8876153c75a3ea9aaf` (`tree c982795063277be323b86bea99d29ad710493b70`).
- Runtime: Node `v24.22.3`, Git `2.53.0`.
- Approved archive commit: `43ff878452cde0899900c26301d3fb353c1b0477`.
- Fixture root: `/tmp/s154-rollback`. Repository writes, commits, ref updates, remote operations, builds, installs, browser runs and active contract edits: none.

The assigned commit's three approved delta files still match the approval package:

| Approved delta | SHA-256 |
|---|---|
| `docs/wp-l5-dep-compat-contract-delta-v3.1.md` | `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782` |
| `docs/wp-l5-r8-contract-delta-v1.6.md` | `e052da32d5f4353ce708bf5fadf4fb6f05a5cae2956e35d7c1e7d1f41a6bb5e4` |
| `docs/wp-l5-r9-contract-delta-v1.3.md` | `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9` |

Concurrent drift observed after the initial check: the branch advanced to `f8dd11bee79f8a2a87aec9aca1fedb129d07343e` (`tree 1570e59c634be8f23089383ca351290141dff52d`). The three paths changed after the assigned commit are `.github/workflows/asset-provenance.yml`, `.github/workflows/biome.yml` and `scripts/node-runtime.test.mjs`. This rehearsal stayed pinned to immutable `03fa434f` blobs. Worktree status was clean before and after the run, and no ref changed during the run.

## Method

`verify.mjs` reads immutable blobs with read-only Git commands, materializes snapshots and work copies only under `/tmp/s154-rollback/fixtures`, applies real file restorations/deletions, and verifies Git blob IDs and SHA-256 digests. A synthetic Stage-2 deletion exists only in the fixture.

Reproduce from the assigned worktree:

```bash
SRC=/path/to/assigned-worktree /tmp/s154-rollback/rehearse.sh
# Equivalent direct command:
# node /tmp/s154-rollback/verify.mjs "$SRC" /tmp/s154-rollback > /tmp/s154-rollback/outcomes.json
```

Full machine-readable outcomes and Git blob IDs are in `/tmp/s154-rollback/outcomes.json`.

## Outcomes

### 1. Stronger prior mandatory workflow restored with Node 24 preserved

The assigned `03fa434f:.github/workflows/build.yml` is byte-identical to `9169ff5b640b6d59f69dcb1435805b9ec21a299a`. The fixture removed 144 lines representing the Stage-2 candidates for retirement: R12 rerun, separate R8 browser invocation, frozen batch (131 lines including 15 `run_package_tests` calls) and final R8 compare/rebuild. Applying the snapshot restored all bytes and all mandatory markers. Node 24 checks after restoration had zero violations: two `node: [ 24 ]` matrices, read-only permissions, disabled credential persistence, reviewed action pins, no ref-wide concurrency cancellation, and supported cache pin.

| Restored file | Git blob | SHA-256 |
|---|---|---|
| `.github/workflows/asset-provenance.yml` | `a59730b855115a765c3a498eb7f5c1ca711ddf2b` | `7c5933a75f6c1c10250adc7acd703d81c1afa5342274235001ef268cdb8c8016` |
| `.github/workflows/biome.yml` | `808a5dae44fefb5a91fd63e04dbc8df15fddecd3` | `887802ceb27ed082c50c40949ef6bb5a32238ad6a7dbe0d66c251838cd1aa447` |
| `.github/workflows/build.yml` | `d28f6982df28d0197597d6b1e8b99920ca616f83` | `e4bfaf583f36d60c2ef95d015db3dbc65fa96759f437bc5ddac554ca233f76ec` |

Negative control: the old dev workflow `b6eec48002f4f186b0afa840c81d1a737a90c020` is rejected with ref-wide concurrency present, persisted credentials not disabled, and unsupported cache pin `0057852bfaa89a56745cba8c7296529d2fc39830`.

### 2. Cache pin isolation

| Fixture state | Result |
|---|---|
| Supported pin `55cc8345863c7cc4c66a329aec7e433d2d1c52a9` | Accepted |
| Cache step removed for guaranteed clean misses | Accepted, all non-cache bytes and mandatory commands identical |
| Old pin `0057852bfaa89a56745cba8c7296529d2fc39830` only | Rejected as `UNSUPPORTED_PIN` |
| Supported pin with `bash scripts/r8-packed-test.sh` removed | Rejected with the mandatory marker missing |

### 3. Fonts and notices restored as one 8-file unit

Full restoration to `6cdd4c22^` produced `OLD_MATCH`. Forward restoration to `6cdd4c225aadb9236cbbbbe7ae4dbf6ce329c21d` produced `NEW_MATCH`. Rolling back sources while leaving `NOTICE` and `docs/asset-provenance.md` at the newer state produced `MIXED` and was rejected.

| Path | Prior SHA-256 | Post-font SHA-256 |
|---|---|---|
| `NOTICE` | `1ff512fa753db3ec11bcd59d24c386ba938d45a52ee995ebf419539d1281e92f` | `592acccaeee40d12b259da61646002ae2f59c0980ff77db614e55678783a427e` |
| `docs/asset-provenance.md` | `6d3155452e9f070dea414115c15f9e8d2183859fc95f19d614c0d2897d53658b` | `753643a2c49dd555fca9341c56aa265e77910ef23c5e70d3c2256729d556a525` |
| `package.json` | `20e069078edd3d28b6b3f2926a8361c1736176f0b463c7bc25dcf4dd779b856c` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` |
| `pnpm-lock.yaml` | `9e4cc5c6ad92a09f8e2a97099fa47724e38ec0dd79fc7e44e0d2a8c64f3d7d06` | `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176` |
| `scripts/local-fonts.test.mjs` | absent | `07c5edf3dd974adda34db6e4bc9ff10f67056664a3988bbae675e4877f71cedb` |
| `src/config/fontConfig.ts` | `f7add87e8355fcee5889998ca417993d232eea8e405380e4cb8628327dae0b01` | `945a4835674552738a315b1b819352b0b7643bd0c89b859303c979db722c6fff` |
| `src/integration/theme-fonts.ts` | `04a827d99cbb041974d6563f9bf62d6114a99d77d2faf4c5ca0b17709d305e29` | `389095c333496412518196e2bdea760cc565e084cdde811dbacbb4e12481d4d6` |
| `src/types/fontConfig.ts` | `539243cd3898b56002841e877ee81c912d511c0382d89ac5520f123da3a5dac9` | `5f7e2845ba6aeca1c3ea6e369608a2f3b292c326278e493accf8cc55f00a2b14` |

### 4. `#163` revert, suspension and separate restoration

`#163` merge `aa51a81bc2e42593046f34d47b3e3fe6e9b06778` (`tree 9bd9d19a43ba0e99736a96a7a0862ffaf0b71ac8`) adds nine paths relative to first parent `846b1fe79fca6178ae8c4431265a37987e243bdd`. Workflow and `#163` path sets have zero overlap.

Reversion removed all nine bytes, and the accepted `openspec/specs/node-runtime-compatibility/spec.md` digest `fabf933400bb157f7ba7a7d0ff1bb85d7a88c3641386f16a056207184a84f6ab` disappeared. The guard reported `SUSPENDED`. Applying only CI workflow files still reported `SUSPENDED`. Restoring the `aa51a81b` snapshot recovered all nine files and the exact spec digest, with status `RESTORED_SEPARATE_ACTIVATION_LOCKED`. Appending one byte to the spec caused `SUSPENDED` again, and re-restoring returned to the restored state.

| `#163` path | SHA-256 |
|---|---|
| `openspec/changes/archive/.gitkeep` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `openspec/changes/archive/2026-12-15-align-node24-baseline/.openspec.yaml` | `5c00dcd8a89b3f105c0b1c4fc480ea45c421f18c75618b11d1458ea2b5d6a939` |
| `openspec/changes/archive/2026-12-15-align-node24-baseline/design.md` | `a5178933f67f5abf0244b1e07e0711e60bebc7014d6e6be51e9d75c0c9effbcb` |
| `openspec/changes/archive/2026-12-15-align-node24-baseline/proposal.md` | `066523d010a730bcb52edd438773340c35be9cd2ccc441fed7a836f89005afd9` |
| `openspec/changes/archive/2026-12-15-align-node24-baseline/specs/node-runtime-compatibility/spec.md` | `c8a681ea4698738e2acdd8319a815de4460e2b232bbf4da471e6c4e29adeb936` |
| `openspec/changes/archive/2026-12-15-align-node24-baseline/tasks.md` | `6c94ede1437db573cda66ce21591e65547afd860eb64654c20e2da0a8bff29a3` |
| `openspec/config.yaml` | `f0082e9c22e8ce1d611c0f3b4d4915ce445e7ff2553cda6b713b6c25f390984c` |
| `openspec/specs/.gitkeep` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `openspec/specs/node-runtime-compatibility/spec.md` | `fabf933400bb157f7ba7a7d0ff1bb85d7a88c3641386f16a056207184a84f6ab` |

### 5. Unbuilt replacement limits

The fixture-only Stage-2 deletion lacks 19 mandatory markers: 15 `run_package_tests` calls, both retired browser invocations, `R8_COMPARE`, and the `clock_leaks` line. No `replacement-evidence.json` exists for that fixture, so the activation decision is `REJECTED_UNBUILT_REPLACEMENT_NO_EVIDENCE`.

This proves file-level rollback mechanics and fail-closed fixture guards only. It does not prove replacement parity, runtime behavior, mandatory-command counts on a real candidate, new-context behavior, build or browser results, package or release-candidate qualification, actual push verification, or activation readiness. No `pnpm check:links`, product build, install, Playwright, historical CI replay, or tasks 1–5.5 evidence was run. Because the branch advanced to `f8dd11be`, the two changed workflow files must be reconciled before any authorized Task 5.6 operation.
