# WP #154 task 4.2 candidate-bound qualifying proof (v2)

## Status

PASS at pre-cutover evidence scope for candidate `300b08f147da1848eef3e969a14713360a092f17` (tree `cbc117c6250d320cbdde3a002b1afd57be467c36`). No blocking gap remains for the single qualifying-suite binding finding. No rebuild, product edit, CI dispatch, cutover, or second browser suite was performed.

## Candidate binding

- Candidate commit: `300b08f147da1848eef3e969a14713360a092f17`
- Candidate tree: `cbc117c6250d320cbdde3a002b1afd57be467c36`
- Build: isolated `build-a`, metadata SHA-256 `2d1ff025d57f00aa375ebd04253af5f217fa8a0aadacc14918d6c9dd71276b83`, candidate archive SHA-256 `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d`.
- Verified source files match both the candidate build and the assigned worktree at the expected hashes:
  - `playwright.config.ts`: `5b9b08022cd16d7fbafaf1ac167beca192ef7486a87cfc8be13dd379997194f4`
  - `src/components/features/NoindexAmendmentConformance.spec.ts`: `faf4c7762c0d56a1f28093a0d5de912644cd4b480cd83db16fa22fff7f61e5fe`
  - `tests/R8.spec.ts`: `ef20f51d1b281b66b0cd46134dad6bbffbfcb4666a2ecc2e93c0266d98708ca1`
  - `tests/wp-l5-i4c-pagefind.spec.ts`: `65d2b0b6842e222521a73f2a4349e6414ba5a0778a3b56aa8fc4b9ba9926579f`
  - `tests/wp-l5-i4c-panzoom.spec.ts`: `80cf98294bc9f1e718403dca71441c29f5dd3c9531085b82c2c068ca4bc08044`
  - `package.json`: `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615`
- Worktree HEAD and tree were unchanged before and after; source hash snapshots are identical. Exact candidate copies are under `evidence/candidate/`.
- Dist inventory before and after: 319 files, 51 directories, 0 symlinks, 16872653 bytes, aggregate SHA-256 `80b42ecfd99faeff6618f3ad2c191838a5f13d4223e6223fd95861f237b9b98d`. The before/after manifests are byte-identical.

## Qualifying execution

- Exactly one qualifying Playwright run was executed against the existing isolated build and its existing dist. Mode: `qualifying`; CI: `true`; workers: `1`; retries: `0`; one preview server; Chromium channel; failure screenshot and trace retention configured.
- Raw artifacts are preserved exactly under `raw/` and are intentionally kept out of the sanitized `evidence/` directory:
  - `raw/playwright.json`: 100078 bytes, SHA-256 `2e2f158f3d7b658fa91b6f882b1f3c2ad74135e040365d318524bf19e0a0c20e`
  - `raw/playwright.stdout`: 195 bytes, SHA-256 `d6425a03187af98f7ceb2020a2892fbf0c5a75c915b895abc670e15c0836af2d`
  - `raw/playwright.stderr`: 1267 bytes, SHA-256 `4bf44387b8250d91daeb5277085bfc64c2d2a9f95a45f16f48b19cf96322d158`
  - `raw/exit-code.txt`: exit `0`, SHA-256 `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa`
  - `raw/test-results/.last-run.json`: status `passed`, SHA-256 `91d1c43004802cd49950d78eb11c8fa7d05da8ffffe219a8b13b2f561bc00903`
- The run exited `0`; stdout recorded `Running 71 tests using 1 worker` and `71 passed (2.4m)`. Stderr recorded exactly one preview start.
- Report stats: expected 71, skipped 0, unexpected 0, flaky 0, errors 0. Counters: 71 tests, 71 unique IDs, 71 attempts, 0 retries, 71 passed.
- Project counts: features 37, wp-l5-i4a 2, wp-l5-i4b 21, r8 5, i4c 6.
- Exact ID parity: the qualifying list reconstructed from the report is byte-identical to the reviewed qualifying inventory (SHA-256 `561e7a2e846a2b27a09e90c45b6f8bed7d63424c368b229b13f178110ce69000`). All 71 tuples match the archived browser results (SHA-256 `2f2efd3e37e7ae4c2d9d69597abd11f6c1087b8df8c7ca8926e18b07c7e9fdd4`) with 0 missing, 0 extra, and matching order.
- Sanitized allowlisted result summary, including all 71 exact IDs and per-test outcomes, is in `evidence/qualifying-summary.json` (SHA-256 `d6bbfc1cee28010fd7cc440523bd33523d566c1e55fc35e64e1b3f730a0937f2`).

## R12 outcomes and eligible controls

- `src/components/features/NoindexAmendmentConformance.spec.ts` has SHA-256 `faf4c7762c0d56a1f28093a0d5de912644cd4b480cd83db16fa22fff7f61e5fe` and 6 tests.
- All 6 R12 tests passed in the qualifying run with one attempt each and zero retries:
  - outcome 3: noindex retained on on-site listings (positive + negative controls): expected, 1 attempt, 0 retries, 3220 ms
  - outcome 4: exports exclude noindex; control present on each surface (negative controls): expected, 1 attempt, 0 retries, 63 ms
  - outcome 5: robots noindex metadata on noindex page: expected, 1 attempt, 0 retries, 779 ms
  - outcome 6a: draft+noindex — no route, listing, or export: expected, 1 attempt, 0 retries, 91 ms
  - outcome 6b: unlisted+noindex — route, robots, absent listings/exports; control on exports: expected, 1 attempt, 0 retries, 1900 ms
  - outcome 4 supplement: Pagefind excludes noindex; control indexed: expected, 1 attempt, 0 retries, 7 ms
- Eligible controls: the spec asserts public control `code-examples` on listings, taxonomy indexes, exports and sitemap, Markdown mirror, Pagefind, and an eligible actual post card on each numbered pagination page.
- Fresh dist-level verifier `evidence/r12-controls.json` has SHA-256 `17c0e4ca75e40ff6ba88cf9cb1e671f859d235d46f37e08f6b207dffff810e77` and passes all seven groups: 3 listing surfaces, taxonomy indexes, 1 live numbered page, 9 export surfaces, Markdown mirror, Pagefind, and robots/coexistence.
- Comparison with the earlier control summary (`d1fc2a992732004ad6e4a261d72df5b282768cac656480c3f7b94440000ad75a`): only the recorded byte length of `dist/2/index.html` differs (210791 prior, 210811 on this build); every boolean control check is identical and true. See `evidence/r12-controls-comparison.json`.

## Separate bounded retention proof

- The native masked failure screenshot and allowlisted projection proof remains separate at sibling `s154-42-consolidated`. Its manifest verified all 8 entries.
- Key digests: retained screenshot `e6ab2d0d5ec6f40748404ae9bc1806cb8fbdaca4ff4c3e84a9dbc788dbceea53`; projection `614946534a1e429de6d103bbf814f21a06198c5e7b3de79c1bdf8fbcf63f1fce`; verification `7b01239ef79181d3d2137caaa1eeed26cbb3ba372f46764bbaf7543ae5dd9e55`; manifest `df2f5544703a15ed23934aebdf40e172c4cfe3e4788a9cd99ed64b9256b1a194`.
- Reference record: `evidence/retention-reference.json` (SHA-256 `5f80bd9f47a1e41ae54ac6c64f31fb071e9e26031bdadc0e6c47b6ba7fcd22f7`).
- This fixture-based retention proof is not mixed into the candidate-bound 71-case run.

## Hygiene and limitations

- Hygiene scan over `evidence/` and this report: zero private-path occurrences, zero credential or canary markers, and zero raw artifact files inside `evidence/`. The reviewed test title about zero browser-storage panel writes accounts for six text occurrences across the inventory lists and sanitized summary; no unapproved occurrence is present. Exact raw run artifacts remain isolated under `raw/`.
- Capacity check: `/dev/sda2       118G   76G   42G  65% /` before and `/dev/sda2       118G   82G   36G  70% /` after; retained v2 evidence is under 1 MB.
- Limitations: this is pre-cutover evidence only. Product files, CI wiring, contract activation, and Stage-2 state were not changed. The passing qualifying run emitted no failure artifacts, so masked failure-screenshot retention is evidenced by the separate bounded fixture proof. Trace Viewer rendering remains outside this proof.

## Evidence files

- `evidence/candidate-binding.json`: SHA-256 `1a0b524b0db7a0ef0314d3d3f6615818969f5064f0b64560a7b6da083c6a8b70`
- `evidence/qualifying-summary.json`: SHA-256 `d6bbfc1cee28010fd7cc440523bd33523d566c1e55fc35e64e1b3f730a0937f2`
- `evidence/inventory-verification.json`: SHA-256 `b17325fb5bba360a64deef5b0b756d0e3a762ebb0dad24a35643f26fcef9d17e`
- `evidence/r12-controls.json`: SHA-256 `17c0e4ca75e40ff6ba88cf9cb1e671f859d235d46f37e08f6b207dffff810e77`
- `evidence/r12-controls-comparison.json`: SHA-256 `231f416e3c8a2a101d5882021473a11ffe778ce7b2e853bf36a42560d9e5c987`
- `evidence/retention-reference.json`: SHA-256 `5f80bd9f47a1e41ae54ac6c64f31fb071e9e26031bdadc0e6c47b6ba7fcd22f7`
- `evidence/candidate/playwright.config.ts`: SHA-256 `5b9b08022cd16d7fbafaf1ac167beca192ef7486a87cfc8be13dd379997194f4`
- `evidence/candidate/NoindexAmendmentConformance.spec.ts`: SHA-256 `faf4c7762c0d56a1f28093a0d5de912644cd4b480cd83db16fa22fff7f61e5fe`
- `evidence/candidate/R8.spec.ts`: SHA-256 `ef20f51d1b281b66b0cd46134dad6bbffbfcb4666a2ecc2e93c0266d98708ca1`
- `evidence/candidate/wp-l5-i4c-pagefind.spec.ts`: SHA-256 `65d2b0b6842e222521a73f2a4349e6414ba5a0778a3b56aa8fc4b9ba9926579f`
- `evidence/candidate/wp-l5-i4c-panzoom.spec.ts`: SHA-256 `80cf98294bc9f1e718403dca71441c29f5dd3c9531085b82c2c068ca4bc08044`
- `evidence/candidate/package.json`: SHA-256 `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615`
- `evidence/candidate/build-a-build.json`: SHA-256 `2d1ff025d57f00aa375ebd04253af5f217fa8a0aadacc14918d6c9dd71276b83`
- `evidence/candidate/archive-hash.txt`: SHA-256 `df16d6b6007853c402e7b27b6d7200f79d20ed045e542c490d2f3a40585d39db`
- `evidence/inventory/default.list`: SHA-256 `93a5ad825dbe6603c070b64ff41680634593e19be23f07a6bb24786f4f00e365`
- `evidence/inventory/routine.list`: SHA-256 `df1302064b8d27a72d38604dd3b12dff1724be7c41416ec6456d86f0f727e567`
- `evidence/inventory/qualifying.list`: SHA-256 `561e7a2e846a2b27a09e90c45b6f8bed7d63424c368b229b13f178110ce69000`
- `evidence/inventory/qualifying-from-run.list`: SHA-256 `561e7a2e846a2b27a09e90c45b6f8bed7d63424c368b229b13f178110ce69000`
- `evidence/dist-before.json`: SHA-256 `99ee020601b02d925ffb4c1b4c161709ceabe1a466beada1d25ceb2314d2f827`
- `evidence/dist-after.json`: SHA-256 `3aa995d19624ad5811f4794b7843e68a71530948b20be17ca7852144f3668b7a`
- `evidence/dist-before.manifest.sha256`: SHA-256 `80b42ecfd99faeff6618f3ad2c191838a5f13d4223e6223fd95861f237b9b98d`
- `evidence/dist-after.manifest.sha256`: SHA-256 `80b42ecfd99faeff6618f3ad2c191838a5f13d4223e6223fd95861f237b9b98d`
- `evidence/source-before.sha256`: SHA-256 `bac3f49edd74d374ecd0973def9ad4d75374b1944f73afee88b1f0965cd26125`
- `evidence/source-after.sha256`: SHA-256 `bac3f49edd74d374ecd0973def9ad4d75374b1944f73afee88b1f0965cd26125`
- `evidence/worktree-head.txt`: SHA-256 `340fdce2aa024ed7792c08b29d18321acb338b984457aea1c79b545185931c1f`
- `evidence/worktree-tree.txt`: SHA-256 `fc34eb4fb86f0b2c31f763b740b268c72ca22e868fd38adc620c0833c03e8fc9`
- `evidence/worktree-head-after.txt`: SHA-256 `340fdce2aa024ed7792c08b29d18321acb338b984457aea1c79b545185931c1f`
- `evidence/worktree-tree-after.txt`: SHA-256 `fc34eb4fb86f0b2c31f763b740b268c72ca22e868fd38adc620c0833c03e8fc9`
