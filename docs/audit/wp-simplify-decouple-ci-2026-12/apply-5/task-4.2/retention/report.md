# WP #154 task 4.2 consolidated pre-cutover proof

## Status

PASS at pre-cutover evidence scope. No blocking gap remains for the task 4.2 pre-cutover evidence predicates. Product files, CI wiring, and cutover state are unchanged.

## Scope

- Scratch-only proof built from the existing sanitized projection prototype and the bounded native Playwright fixtures.
- No product edits, dependency installs, new browser suite, build, cutover, or delegation.
- Node v24.22.3. Source worktree remains at `300b08f147da1848eef3e969a14713360a092f17` with only its three pre-existing modifications untouched.
- Available capacity stayed at 43G. This is a narrow allowlisted evidence-retention proof.

## (a) Sanitized projection and trace retention

- `evidence/projection.json` is the allowlisted structural projection of the native masked positive fixture. SHA-256 `614946534a1e429de6d103bbf814f21a06198c5e7b3de79c1bdf8fbcf63f1fce`, 21,757 bytes.
- Retained structure: 1 test, 1 attempt, 0 retries, 7 trace entries, 5 trace/network files, 86 events, 0 unrecognized events, 2 stack files, 10 stacks, 10 frames, event timings, call identifiers, and network summaries.
- Raw native positive artifacts contained 22 canary-prefix occurrences, 9 query-value occurrences, 2 header-value occurrences, and 28 private-path occurrences across the raw JSON, error-context, trace, and log. The consolidated proof contains 0 canary hits, 0 query or header hits, 0 generic secret markers, and 0 private paths in every proof file.
- Raw result JSON, trace zip, error-context Markdown, HTML report, raw log, and unsafe automatic screenshot hashes are absent from the proof. Only allowlisted JSON, report Markdown, manifest, capacity logs, and the single safe PNG are present.
- Six verifier negative controls for canaries, paths, raw hashes, unsafe screenshots, false retention claims, and unknown event payloads all rejected as intended.
- Boundary: this is an offline allowlisted structural projection. It is not product CI wiring and does not provide Trace Viewer rendering.

## (b) Retained safe failure screenshot

- `evidence/retained-failure-screenshot.png` is the native masked failure screenshot retained as evidence. SHA-256 `e6ab2d0d5ec6f40748404ae9bc1806cb8fbdaca4ff4c3e84a9dbc788dbceea53`, 4,035 bytes, 800x600 RGB.
- Digest matches both the base64 attachment in the native positive result JSON and the previously extracted source PNG. The PNG has no text chunks and zero canary or private-path strings.
- Pixel verification: the masked secret panel covers 24,000 pixels with one unique color, all black. The safe panel retains 32 colors, 22,842 green background pixels, and visible text. Visual inspection confirmed the safe panel is visible and the secret region is fully black.
- Negative control: the native automatic screenshot, which is not retained, has SHA-256 `cb05b37576602be432273de5d3cef7fbe134f9836ee928ad094368c608622699` and 240 colors in the secret panel, including red background and white text. Masking was required.
- Boundary: safety is proven for this bounded fixture mask selector and pixel region. General untrusted content needs explicit selector policy per page.

## (c) Reviewed configuration, inventory, execution, and R12 citations

- `playwright.config.ts` at candidate commit `03fa434f5b65af6fda2a3e8876153c75a3ea9aaf` and current HEAD `300b08f147da1848eef3e969a14713360a092f17` is byte-identical, SHA-256 `5b9b08022cd16d7fbafaf1ac167beca192ef7486a87cfc8be13dd379997194f4`. It has one mode variable, invalid-mode failure, one preview server, one worker, zero retries in extended modes, Chromium channel, and failure screenshot and trace settings.
- Archived inventories: default 60 unique IDs, SHA-256 `93a5ad825dbe6603c070b64ff41680634593e19be23f07a6bb24786f4f00e365`; routine 65 unique IDs, SHA-256 `df1302064b8d27a72d38604dd3b12dff1724be7c41416ec6456d86f0f727e567`; qualifying 71 unique IDs, SHA-256 `561e7a2e846a2b27a09e90c45b6f8bed7d63424c368b229b13f178110ce69000`. The qualifying list is byte-identical to the archived union list. The increments are 5 R8 cases and 6 I4C cases.
- Archived browser results, SHA-256 `2f2efd3e37e7ae4c2d9d69597abd11f6c1087b8df8c7ca8926e18b07c7e9fdd4`, contain 71 unique IDs matching the union list with zero missing or extra IDs, 71 positive single-pass durations, and stats expected 71, skipped 0, unexpected 0, flaky 0.
- Qualifying Playwright report, SHA-256 `dd6fa1182c598578eb7feaee81a2099d501e2bbb129d0395ca0297498f919deb`, has 71 tests, 71 attempts, 0 retries, 71 passed, and project counts features 37, I4A 2, I4B 21, R8 5, I4C 6.
- R12 conformance spec `src/components/features/NoindexAmendmentConformance.spec.ts` has SHA-256 `faf4c7762c0d56a1f28093a0d5de912644cd4b480cd83db16fa22fff7f61e5fe` and 6 tests. All 6 passed with one attempt each in the qualifying run.
- R12 control summary SHA-256 `d1fc2a992732004ad6e4a261d72df5b282768cac656480c3f7b94440000ad75a` rechecked byte-identically and reports all checks passed: 3 listing surfaces, taxonomy indexes, pagination set, 9 export surfaces plus sitemap, Markdown mirrors, Pagefind, robots metadata, and draft and unlisted coexistence. The static pagination flags aggregate homepage plus numbered pages. The browser spec separately requires an eligible actual post card on the numbered page.
- Browser control report SHA-256 `9c23d5f391043fe81ea2ac1b3af5c1e3dfb2b6633e903c5b9f1404e181579679` records 14 negative controls rejected and the positive control accepted, covering omissions, duplicates, missing projects, empty input, skipped, flaky, unexpected, fabricated rows, and zero durations.

## (d) Gaps and boundaries relative to task 4.2

- No blocking gap remains in the pre-cutover evidence predicates: sanitized structural retention, safe masked failure screenshot retention, reviewed single-preview R8 and I4C configuration, unique 65 routine and 71 qualifying inventories, one expected execution per ID, zero retries, R12 outcomes 3-6 controls, and rejection controls are all evidenced.
- The proof is scratch-only. It demonstrates sanitized evidence retention through the allowlisted projection and the bounded native mask fixture. It does not wire those mechanisms into product CI.
- The full 71-case qualifying run passed and emitted no failure artifacts. Failure screenshot retention and sanitization are therefore evidenced by the bounded positive fixture.
- The projection is structural JSON. Trace Viewer rendering is outside this proof.
- The static pagination control summary aggregates the homepage and numbered pages. The reviewed browser spec separately verifies an eligible actual post card on the numbered page.

## Evidence files

- `evidence/projection.json`: SHA-256 `614946534a1e429de6d103bbf814f21a06198c5e7b3de79c1bdf8fbcf63f1fce`
- `evidence/retained-failure-screenshot.png`: SHA-256 `e6ab2d0d5ec6f40748404ae9bc1806cb8fbdaca4ff4c3e84a9dbc788dbceea53`
- `evidence/inventory-verification.json`: SHA-256 `8b6e129b674c3c2392dbf46583ffb5a414c13c8a3494f13fce5a7a714bae769b`
- `evidence/screenshot-verification.json`: SHA-256 `23e47d77eb6d55c9cbc279dad61a29c3910e514546466df3c6d86605b1c8acfc`
- `evidence/verification.json`: SHA-256 `7b01239ef79181d3d2137caaa1eeed26cbb3ba372f46764bbaf7543ae5dd9e55`
- `manifest.sha256`: SHA-256 recorded in the final response.
