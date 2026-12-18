# #154 Generation 8 peer-analysis follow-up

Status: COMPLETE_WITH_OPEN_LIMITATIONS
Generated: 2026-12-18T07:42:46.466Z
Runtime: Node v24.22.3; semver 7.8.6 (tree SHA-256 c1175506aa8602714942b8c4250fbb6d2547760bd213843714cb69bcdeb0625f)

## Preservation

- First analysis preserved unchanged: true.
- First results SHA-256: d6cd269134a59e4d8dfd8a5cc12315db03dd6e324bf3469dc40eae1ebf227ed6.
- First report SHA-256: f1a305219a870e45bf057dabf20b53fad937b623499ea827b5bb90e519a04dcf.
- First SHA256SUMS intact: false.
- Pack SHA-256: 3c080c30bedfa97b64cfdd25f4eaa0c79a6ae9cc1f6a01760688173722317a43; expected match: true; first-analysis match: true.
- The preserved first results.json contains six raw consumer path strings in root graph-node problem fields. This follow-up does not modify that file and uses sanitized projections only.

## Tailwind OR peer range

- Raw range: `>=3.0.0 || >=4.0.0 || insiders`.
- Resolved peer: tailwindcss@4.3.5 in both managers.

| Arm | Semver valid | Satisfies 4.3.5 | Classification |
| --- | --- | --- | --- |
| `>=3.0.0` | true | true | stable-arm-satisfied |
| `>=4.0.0` | true | true | stable-arm-satisfied |
| `insiders` | false | null | non-semver-token |

- Stable-arm combination: `>=3.0.0 || >=4.0.0`; valid true; satisfies 4.3.5 true.
- Full raw range is semver-verifiable: false. Non-semver token remains: `insiders`. No waiver.

## Three npm alias closure specs

| Alias key | Raw spec | Resolved name | npm version | pnpm version | Satisfied |
| --- | --- | --- | --- | --- | --- |
| string-width-cjs | `npm:string-width@^4.2.0` | string-width | 4.2.3 | 4.2.3 | true |
| strip-ansi-cjs | `npm:strip-ansi@^6.0.1` | strip-ansi | 6.0.1 | 6.0.1 | true |
| wrap-ansi-cjs | `npm:wrap-ansi@^7.0.0` | wrap-ansi | 7.0.0 | 7.0.0 | true |

- Unique alias specs: 3; all satisfied: true; closure issues after alias parsing: 0.

## Six npm residue diagnostics and duplicates

- First-pass root problems: 6.
- First-pass duplicated graph-node entries: 6.
- First-pass residue.root unclassified artifacts: 6.
- Corrected unique diagnostics: 6; classified: 6; theme-attributable: 0; unclassified: 0.

| Package | Root version | Nested version | Root flags | Nested range satisfied | Bundled | Classification |
| --- | --- | --- | --- | --- | --- | --- |
| @emnapi/core | 1.11.3 | 1.11.3 | extraneous=true, overridden=false | true | true | non-theme-optional-bundled-hoisting-residue |
| @emnapi/runtime | 1.11.3 | 1.11.3 | extraneous=true, overridden=false | true | true | non-theme-optional-bundled-hoisting-residue |
| @emnapi/wasi-threads | 1.2.3 | 1.2.3 | extraneous=true, overridden=false | true | true | non-theme-optional-bundled-hoisting-residue |
| @napi-rs/wasm-runtime | 1.3.0 | 1.2.2 | extraneous=true, overridden=false | true | true | non-theme-optional-bundled-hoisting-residue |
| @tybys/wasm-util | 0.10.5 | 0.10.3 | extraneous=true, overridden=false | true | true | non-theme-optional-bundled-hoisting-residue |
| tslib | 2.9.1 | 2.8.1 | extraneous=true, overridden=false | true | true | non-theme-optional-bundled-hoisting-residue |

- Why the first pass double-counted: The first pass emitted each of the six npm extraneous root residue diagnostics twice, once from root.problems and once from the matching root graph node, and also emitted a residue.root unclassified entry. It then treated the two duplicated sets as theme-attributable because the full theme closure contains @tailwindcss/oxide-wasm32-wasi and nested @napi-rs/wasm-runtime peer names. The top chain packages suntory-theme, @tailwindcss/vite and @tailwindcss/oxide do not declare the residue. The corrected classification is six unique non-theme-optional-bundled-hoisting-residue diagnostics with zero theme-attributable and zero unclassified entries.

## Root residue peers versus theme peers

- Any root residue supplies a peer: true (2 edges).
- Root residue supplies a theme peer: false (0 edges).
- Theme nested @napi-rs/wasm-runtime@1.2.2 peer edges: 4; all satisfied by nested copies: true.

- Distinction: The two satisfied root-residue peer edges are internal to the npm root hoisting-residue cluster: root extraneous @napi-rs/wasm-runtime@1.3.0 resolves @emnapi/core and @emnapi/runtime peers to root extraneous copies. No root residue supplies any peer to the theme dependency closure. The theme closure's @napi-rs/wasm-runtime@1.2.2 resolves its @emnapi peers to nested copies under @tailwindcss/oxide-wasm32-wasi in both managers.

## Verdicts and open gaps

| Predicate | Verdict | Explanation |
| --- | --- | --- |
| P-06 | PASS | No theme-attributable peer diagnostic remains. All theme-chain peers resolve inside the consumer. The two satisfied root-residue peer edges are residue-internal and do not supply a theme peer. |
| P-07 | OPEN_LIMITATION | Manager versions, commands, exits, graphs, configs, and raw artifacts are hash-verified. The insiders token prevents full-range Node-semver proof, and no full install-time environment snapshot is present. No waiver. |
| P-08 | PASS | The six npm diagnostics are one unique set of expected non-theme optional bundled hoisting residue entries. The six graph-node entries are duplicates. Corrected unclassified count is zero and corrected theme-attributable diagnostic count is zero. |
| P-17 | PASS | The pre-existing katex override remains enumerated and nonparticipating in astro, MDX, and markdown-satteri peer resolution. Consumer configs contain no override, resolution, suppression, or forced-install setting. |

- P-07 full-range proof remains limited: @tailwindcss/typography declares tailwindcss peer range >=3.0.0 || >=4.0.0 || insiders. Node semver cannot parse the insiders dist-tag token. The stable arms independently satisfy tailwindcss@4.3.5, and no waiver is applied to the raw range.
- P-07 environment evidence remains limited: the matrix ledger records env_overrides=null for install, config, and graph commands and effective config shows strict enforcement, but no full install-time environment snapshot was captured.

## Evidence files

- `followup.json`
- `followup.md`
- `followup.SHA256SUMS`
- `followup.mjs`

