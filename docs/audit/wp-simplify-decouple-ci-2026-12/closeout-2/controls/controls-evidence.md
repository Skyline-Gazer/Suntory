# Sanitized audit controls evidence

**Boundary.** These are independent-of-matrix control observations at candidate `a8bbb30e3f58a4df48a367c47e36264880d94108`. They do not establish qualification, Gate acceptance, activation, cutover, or replay authority.

## 1. Archive and worktree exclusion

The candidate archive was produced from the exact commit and extracted into an isolated scratch tree. The four dirty worktree files were excluded.

| Path | Worktree SHA-256 | Archive SHA-256 | Archive matches commit | Worktree edits excluded |
|---|---|---|---|---|
| `openspec/changes/simplify-decouple-ci/tasks.md` | `fe0ddb637976016db33ed3c22e6e9d7c4e01a31246d926229e7bcfcbfef2c08f` | `82149dcc4b3703fc2518d2504c08c03bc211bb24bf84cf06f5a6b6bce8df78c9` | true | true |
| `scripts/lib/consumer-contract.mjs` | `e4737e2b8ebad1ca6d1364118cf1d8b505db2dbfcffee24aba074fb695c017a2` | `3be5e846fe41b7c5d4d3f725e94e39d7bfa5b39ccbc3ff94bfe0a9440b864287` | true | true |
| `scripts/lib/dep-compat-consumer.mjs` | `02fa08c6359015c4847ab7b2d6c69433c69784d292c75f7e1cb3a161d7d38eb0` | `647be121d158894e1ee9da13e6397684e43789977b350e7ba4ca7f02f991609e` | true | true |
| `scripts/wp-l5-dep-compat.test.mjs` | `2a1f44527477539996b3976c74c669c6a01a00b1b5a6d89946a18391e66692d4` | `f380cd29126bb894d3ca3ba313e050662cd783981a7e7de7b7f61ac89d878d9c` | true | true |

Clean control scripts match committed blobs.

| Script | Archive SHA-256 | Committed blob SHA-256 | Match |
|---|---|---|---|
| `scripts/check-dep-peer-compat.mjs` | `0e8718e871b045105382b53a8a4ca2c4ac2eace0ab04b7eabf2dbfb00c2ecba2` | `0e8718e871b045105382b53a8a4ca2c4ac2eace0ab04b7eabf2dbfb00c2ecba2` | true |
| `scripts/check-package-boundary.mjs` | `d3f4370dee614bf86bbd8d4489e78880322389f902a667963c35bf7a8cb0061f` | `d3f4370dee614bf86bbd8d4489e78880322389f902a667963c35bf7a8cb0061f` | true |

Worktree HEAD and worktree status were unchanged before and after the controls. The control dependency was `yaml@2.9.1`, loaded through an isolated read-only symlink inside the scratch archive. No installs or shared-tree writes occurred.

## 2. P13 direct control observations

Check source `scripts/check-dep-peer-compat.mjs` SHA-256 is `0e8718e871b045105382b53a8a4ca2c4ac2eace0ab04b7eabf2dbfb00c2ecba2`.

- Direct peer evaluation for `@astrojs/mdx@8.2.0` with `astro@7.4.14`, `@astrojs/markdown-satteri@0.4.10`, and `@astrojs/markdown-remark@7.3.10` produced two failures.
  - `@astrojs/mdx@8.2.0 requires astro ^7.5.0; manifest supplies 7.4.14`
  - `@astrojs/mdx@8.2.0 requires @astrojs/markdown-satteri ^0.5.0; manifest supplies 0.4.10`
- Direct admitted-range check for `@astrojs/mdx` at `^8.1.6` rejected with `admitted @astrojs/mdx range permits 8.2.0: @astrojs/mdx@8.2.0 requires astro ^7.5.0; manifest supplies 7.4.14; @astrojs/mdx@8.2.0 requires @astrojs/markdown-satteri ^0.5.0; manifest supplies 0.4.10`.

These are direct function controls only. They are not an installed consumer run or a CI run.

## 3. P14 fail-closed observations

Four distinct failure classes produced four distinct representative diagnostics.

| Condition | Observed diagnostic |
|---|---|
| Unsatisfied peer | `admitted @astrojs/mdx range permits 8.2.0: @astrojs/mdx@8.2.0 requires astro ^7.5.0; manifest supplies 7.4.14; @astrojs/mdx@8.2.0 requires @astrojs/markdown-satteri ^0.5.0; manifest supplies 0.4.10` |
| Missing or unparseable evidence | `missing or unparseable packed manifest` and `missing @astrojs/mdx dependency` |
| Prohibited resolver configuration | `prohibited resolver configuration: package.json overrides`, `prohibited resolver configuration: package.json resolutions`, and `weakened peer enforcement in consumer .npmrc: /legacy-peer-deps\s*=\s*true/i` |
| Unproved range invariant | `cannot establish §3.1 invariant for @astrojs/mdx declaration ">=8.1.6 <9.0.0"` |

## 4. P16 exact restoration evidence

Each negative control wrote a negative state to an isolated fixture, observed the expected rejection, restored the pristine bytes, verified the restored digest, verified `scripts/check-dep-peer-compat.mjs` remained unchanged, and re-ran the positive check.

| Control | Target fixture | Pristine SHA-256 | Negative-state SHA-256 | Restored SHA-256 | Negative fired | Restored | Positive check after restore |
|---|---|---|---|---|---|---|---|
| `NC-1_incompatible_peer_pair` | `positive-fixture.json` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` | `0dd61dc14d11dc06d47e262157631fe6a2b7e08bca59a19e954fe0fff18b7c2a` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` | true | true | true |
| `NC-2_overrides` | `positive-fixture.json` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` | `56877f9deebe586864173cfbbf3ec9617ec1cea2785aeb0955c483742aea10ab` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` | true | true | true |
| `NC-2_resolutions` | `positive-fixture.json` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` | `eb24ec059156f797cf3a509f386109d6730fd8daea04acf01e73ea56c8aa7c59` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` | true | true | true |
| `NC-3_npmrc_legacy` | `positive-consumer.npmrc` | `61540fd325e2b04781e458c6755e0dfe6943ac7d79bf750d381311c7c69e4f37` | `a093bb2fed59d699b7f9a62a5203cc196054c624e9c39c6d908c9e7db5dd2464` | `61540fd325e2b04781e458c6755e0dfe6943ac7d79bf750d381311c7c69e4f37` | true | true | true |
| `NC-3_npmrc_strict_false` | `positive-consumer.npmrc` | `61540fd325e2b04781e458c6755e0dfe6943ac7d79bf750d381311c7c69e4f37` | `474e8b3392fc0c864d7433e50eee230a9d14b76995272f44f00425a0ef79eec7` | `61540fd325e2b04781e458c6755e0dfe6943ac7d79bf750d381311c7c69e4f37` | true | true | true |
| `NC-3_pnpm_rules` | `positive-consumer-pnpm-workspace.yaml` | `db3c51674d1930e0464e4f412cf39898925d71e5c0e3b0d7ed9027478dc11781` | `3c4f82a8da8ede34c2882b4124123c2eac9f45e75d496af8ef02e097288e8e82` | `db3c51674d1930e0464e4f412cf39898925d71e5c0e3b0d7ed9027478dc11781` | true | true | true |

For every row, `scripts/check-dep-peer-compat.mjs` SHA-256 before and after the control was `0e8718e871b045105382b53a8a4ca2c4ac2eace0ab04b7eabf2dbfb00c2ecba2`. The check source remained unchanged in all six rows.

The positive baseline fixture SHA-256 was `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615`. This equals the candidate `package.json` SHA-256.

## 5. P15 active wiring and gaps

### Active wiring observed

| Item | Exact observation |
|---|---|
| Workflow | `.github/workflows/build.yml`, SHA-256 `00849d6d2a72a0938121ba8f4114e24b4add9adad016acb5b4aa334a8ab45062` |
| `L5_BASELINE` | `4b9519372c18311b7a09ed38feff980aeff5d714` |
| Step | `Run frozen package checks when applicable`, line 162 |
| `run_package_tests` guard | Lines 170 through 183 |
| DEP-COMPAT invocation | Lines 220 through 222, count 1 |
| Referenced paths | `scripts/wp-l5-dep-compat.test.mjs`, `package.json`, `pnpm-lock.yaml`, `scripts/check-dep-peer-compat.mjs`, `scripts/lib/dep-compat-consumer.mjs`, `scripts/fixtures/wp-l5-dep-compat/` all present in the archive |

Invocation lines:

```text
220: run_package_tests WP-L5-DEP-COMPAT scripts/wp-l5-dep-compat.test.mjs \
221: package.json pnpm-lock.yaml scripts/check-dep-peer-compat.mjs \
222: scripts/lib/dep-compat-consumer.mjs scripts/fixtures/wp-l5-dep-compat/
```

### Guard harness observations

The guard function was extracted from the archived workflow and exercised in an isolated temporary fixture with a fake `node` executable. This did not run candidate tests.

| Case | Exit | Observed result |
|---|---:|---|
| Applicable test file present | 0 | Fake node received `--import tsx --test scripts/dummy.test.mjs` |
| Check absent and product unchanged | 0 | `FIXTURE: NOT APPLICABLE; package implementation is absent` |
| Check removed and product changed | 1 | `::error::FIXTURE changed the product tree but scripts/dummy.test.mjs is missing` |

### P15 gaps

1. No candidate-bound CI run or run link showing the DEP-COMPAT check executed is included in this controls bundle. Active v3 §5.3 lists a CI run showing the check as required evidence.
2. Deletion of the DEP-COMPAT invocation lines 220 through 222 removes the only candidate-local trigger. No candidate-local assertion was found that fails when those lines are deleted. Proving invocation or guard removal fails CI requires candidate-bound CI mutation and execution or independent workflow-diff review.
3. The guard harness proves extracted guard behavior on a dummy fixture. It is not a mutation of candidate CI and does not prove that an actual candidate check failure or removal produces the required CI outcome.
4. Prospective v3.1 §5.3 and P-15 are not active in the candidate tree. This controls bundle does not evaluate v3.1 native qualification dependencies, independent guard and check removal failure, or stronger fail-closed conditions.

No acceptance claim is made for P15.

## 6. P17 static enumeration summary

Candidate P17 enumeration scanned 9 files and found 2 override entries. No suppression or force flags were found. No named peer override entries were found. Enumeration was complete for the scanned static file set. Independent graph classification remains required.

| File | Line | Override key | Value | Classification |
|---|---:|---|---|---|
| `pnpm-workspace.yaml` | 9 | `katex` | `"^0.19.1"` | requires graph classification |
| `pnpm-lock.yaml` | 185 | `katex` | `^0.19.1` | requires graph classification |

See `p17-diff-b6eec480.md` for the exact baseline comparison and five P17 activation duties.

## 7. P01 to P03 and P25 input integrity

All listed inputs were present and byte-identical before and after the controls. This is input-integrity evidence only. It does not re-qualify P-01 through P-03 or P-25.

| Group | Path | SHA-256 | Unchanged |
|---|---|---|---|
| p01_p03 | `package.json` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` | true |
| p01_p03 | `pnpm-lock.yaml` | `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176` | true |
| p01_p03 | `pnpm-workspace.yaml` | `2d7477ea58ecaf265cd3ff36d7d3787de06ee57b52d50579e75a6b1afbc89622` | true |
| p01_p03 | `docs/wp-l5-dep-compat-supported-versions.md` | `2f23565c629db106098f63c87838a25646380b7d52f85bbed9085bc1ce94c479` | true |
| p01_p03 | `docs/wp-l5-dep-compat-contract-v3.md` | `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64` | true |
| p01_p03 | `docs/wp-l5-dep-compat-contract-delta-v3.1.md` | `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782` | true |
| p01_p03 | `scripts/check-dep-peer-compat.mjs` | `0e8718e871b045105382b53a8a4ca2c4ac2eace0ab04b7eabf2dbfb00c2ecba2` | true |
| p01_p03 | `scripts/check-package-boundary.mjs` | `d3f4370dee614bf86bbd8d4489e78880322389f902a667963c35bf7a8cb0061f` | true |
| p25 | `docs/wp-l5-r9-contract.md` | `c09e5e8187162d81fe08657c33f8ed37273a25d049ebd329a7d4fe7659db146c` | true |
| p25 | `docs/wp-l5-r9-contract-delta-v1.1.md` | `66d255a05568e5c469a36d9dad9ecbb7144218a4e5f0bfd66823adb14852e3ae` | true |
| p25 | `docs/wp-l5-r9-contract-delta-v1.2.md` | `232bba2168bf7efc4ed0bd26964cc773b83385e1c0d8804f9acc888b4c28995a` | true |
| p25 | `docs/wp-l5-r9-contract-delta-v1.3.md` | `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9` | true |
| p25 | `docs/contract-activation-2026-12-14.md` | `6f2a8019a8899855da27dfb4bdce06559b4c6973bc13957febca6718b3ae8255` | true |
| p25 | `scripts/package-boundary.test.mjs` | `14fea961ed0bf28ec510514abc8160cb04b309b44e9a748ae1f61ae6cd5f933c` | true |
| p25 | `scripts/content-publication-consistency.test.mjs` | `4532db4997150d1bdfd1ba71032d2a9339ed3dfdc691cf2e95ea573d0feefc67` | true |
| p25 | `scripts/content-identity.test.mjs` | `3586f7d12e7ff575544ec1752b69722e1b9a5be8f12850e7c24508d994637d42` | true |
| p25 | `scripts/lib/consumer-contract.mjs` | `3be5e846fe41b7c5d4d3f725e94e39d7bfa5b39ccbc3ff94bfe0a9440b864287` | true |
| p25 | `scripts/build-theme-package.mjs` | `29f07f74fd6de510f93cdf0432c2d25ad3ae48469b5ff4e39fac4a2c000bb828` | true |

## 8. Capacity and repository state

Sanitized capacity observations were 28 GiB available at 77% used before the controls and 28 GiB available at 77% used after the controls. This covers the controls run only and does not cover package installs or builds.

Worktree HEAD remained `a8bbb30e3f58a4df48a367c47e36264880d94108`. Worktree status was unchanged, with the same four dirty files excluded from the archive.
