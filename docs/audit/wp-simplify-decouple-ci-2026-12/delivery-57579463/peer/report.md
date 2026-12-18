# #154 Generation 8 strict-consumer peer analysis

Status: BLOCKED
Generated: 2026-12-18T07:42:02.288Z
Runtime: Node v24.22.3; semver 7.8.6 (tree SHA-256 c1175506aa8602714942b8c4250fbb6d2547760bd213843714cb69bcdeb0625f)

## Predicate verdicts

| Predicate | Verdict | Evidence |
| --- | --- | --- |
| P-06 | BLOCKED | Theme-attributable or root-residue peer evidence requires review. |
| P-07 | PASS_WITH_LIMITATION | Manager versions, effective config, install commands and exits, raw graphs and diagnostics are captured and hash-verified; full install-time environment snapshot is absent (ledger env_overrides=null). |
| P-08 | BLOCKED | One or more non-theme diagnostics are unclassified. |
| P-17 | PASS | Pre-existing katex override is enumerated with file and line, nonparticipation in astro/MDX/satteri peer resolution is proven, and consumer configs contain no override, resolution, suppression, or forced-install setting. |

## Manager evidence

| Manager | Version | Install exit | Strict install | Graph exit | Graph nodes | Config strict | Raw diagnostics verified |
| --- | --- | --- | --- | --- | --- | --- | --- |
| npm | 11.19.1 | 0 | true | 0 | 1643 | true | true |
| pnpm | 12.23.0 | 0 | true | 0 | 1550 | null | true |

## Theme closure and peer resolution

- npm: theme 6.17.0; closure packages 497; theme peer declarations 37; optional absences 5; peer issues 1; root-residue peer supply 0; outside-consumer peer resolutions 0.
- pnpm: theme 6.17.0; closure packages 459; theme peer declarations 32; optional absences 5; peer issues 1; root-residue peer supply 0; outside-consumer peer resolutions 0.

Optional peer absences recorded:
- npm: @takumi-rs/core@2.22.1 optional peer csstype (*) absent
- npm: @takumi-rs/helpers@2.22.1 optional peer preact (^10.0.0 || ^11.0.0) absent
- npm: @takumi-rs/helpers@2.22.1 optional peer react (^18.0.0 || ^19.0.0) absent
- npm: @takumi-rs/wasm@2.22.1 optional peer csstype (*) absent
- npm: suntory-theme@6.17.0 optional peer @astrojs/check (^0.9.12) absent
- pnpm: suntory-theme@6.17.0 optional peer @astrojs/check (^0.9.12) absent
- pnpm: @takumi-rs/core@2.22.1 optional peer csstype (*) absent
- pnpm: @takumi-rs/helpers@2.22.1 optional peer preact (^10.0.0 || ^11.0.0) absent
- pnpm: @takumi-rs/helpers@2.22.1 optional peer react (^18.0.0 || ^19.0.0) absent
- pnpm: @takumi-rs/wasm@2.22.1 optional peer csstype (*) absent

## Root residue and nested bundle evidence

| Manager | Package | Root version | Root flags | Nested version | Range satisfied | Bundled | Peer supply |
| --- | --- | --- | --- | --- | --- | --- | --- |
| npm | @emnapi/core | 1.11.3 | extraneous=true, overridden=false | 1.11.3 | true | true | true |
| npm | @emnapi/runtime | 1.11.3 | extraneous=true, overridden=false | 1.11.3 | true | true | true |
| npm | @emnapi/wasi-threads | 1.2.3 | extraneous=true, overridden=false | 1.2.3 | true | true | false |
| npm | @napi-rs/wasm-runtime | 1.3.0 | extraneous=true, overridden=false | 1.2.2 | true | true | false |
| npm | @tybys/wasm-util | 0.10.5 | extraneous=true, overridden=false | 0.10.3 | true | true | false |
| npm | tslib | 2.9.1 | extraneous=true, overridden=false | 2.8.1 | true | true | false |
| pnpm | @emnapi/core | absent | extraneous=false, overridden=false | 1.11.3 | true | true | false |
| pnpm | @emnapi/runtime | absent | extraneous=false, overridden=false | 1.11.3 | true | true | false |
| pnpm | @emnapi/wasi-threads | absent | extraneous=false, overridden=false | 1.2.3 | true | true | false |
| pnpm | @napi-rs/wasm-runtime | absent | extraneous=false, overridden=false | 1.2.2 | true | true | false |
| pnpm | @tybys/wasm-util | absent | extraneous=false, overridden=false | 0.10.3 | true | true | false |
| pnpm | tslib | absent | extraneous=false, overridden=false | 2.8.1 | true | true | false |

## Diagnostic classification

- npm: raw diagnostics 18; classified 0; theme-attributable 12; unclassified 6.
- pnpm: raw diagnostics 0; classified 0; theme-attributable 0; unclassified 0.

## P-17 override and suppression audit

- Baseline: SHA-256 2888e3e9035db91314b3fc37adb74a2611ce633b73741555d44baa2c60f57ccc; repo verified true; overrides match baseline true; katex nonparticipation proven true.
- Repo overrides: pnpm-workspace.yaml:9 katex=^0.19.1, pnpm-lock.yaml:185 katex=^0.19.1.
- npm consumer config: overrides 0; katex overrides 0; suppression findings 0; prohibited resolver config 0; resolution hooks 0; direct katex dependencies 0.
- pnpm consumer config: overrides 0; katex overrides 0; suppression findings 0; prohibited resolver config 0; resolution hooks 0; direct katex dependencies 0.
- Astro/MDX/satteri katex peer participation: false.
- Installed katex versions: 0.16.47, 0.19.1.

## Pack binding

- Tarball SHA-256: 3c080c30bedfa97b64cfdd25f4eaa0c79a6ae9cc1f6a01760688173722317a43; matches expected: true.
- Tarball package.json SHA-256: 287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615; npm installed match: true; pnpm installed match: true.

## Gaps and limitations

- npm has 1 theme peer resolution issue(s).
- npm theme closure has 3 dependency issue(s).
- npm root residue supplies 2 peer resolution(s).
- npm has 6 unclassified diagnostic(s).
- npm has 12 theme-attributable diagnostic(s).
- npm install evidence has no full environment snapshot; the ledger records env_overrides=null and effective config shows strict enforcement.
- pnpm has 1 theme peer resolution issue(s).
- pnpm theme closure has 3 dependency issue(s).
- pnpm install evidence has no full environment snapshot; the ledger records env_overrides=null and effective config shows strict enforcement.
- Root residue supplies 2 peer resolution(s) across the consumer trees.
- Theme closure has 2 peer issue(s).
- Theme closure has 6 dependency issue(s).
- Theme-attributable graph diagnostics were found.
- Unclassified non-theme diagnostics: 6.
- Analysis is read-only against the supplied installed sites and existing matrix evidence. No install, build, network request, browser replay, or repository edit was performed.
- Raw diagnostics are sanitized path projections. Original captured hashes are recorded in results.json and SHA256SUMS.

## Evidence files

- `results.json`
- `report.md`
- `raw/*` sanitized raw diagnostics
- `SHA256SUMS`

