# P-01 through P-26 and P17 mapping

**Boundary.** This is an evidence and gap map for candidate `a8bbb30e3f58a4df48a367c47e36264880d94108`. It is not a qualification verdict, Gate verdict, or acceptance claim.

**Controls bundle scope.** The bundle contains independent-of-matrix direct controls for P13, P14, P15 wiring and guard behavior, P16 restoration, P17 static enumeration, P01 to P03 input integrity hashes, P25 input integrity hashes, dirty-file archive exclusion, and sanitized capacity readings. It does not contain installs, builds, installed consumer graphs, MDX renders, regression suites, or candidate-bound CI runs.

**Role labels.**

- `Continuing product requirement` means the predicate remains binding for the product.
- `Current qualification` means candidate-bound execution evidence is required.
- `Independent review` means independent verification is required.
- `Historical fact` means an earlier baseline, selection, or receipt may be cited only as history and cannot transfer a verdict to this candidate.

## P-01 through P-26

| ID | Controls-bundle evidence | Remaining evidence or gap | Role |
|---|---|---|---|
| P-01 | None. The P13 fixture exercises declared peer checks but does not resolve the admitted range in an installed consumer. | Candidate-bound resolution over the admitted range and per-version peer check. | Continuing product requirement, current qualification, independent review |
| P-02 | None. | Manifest diff and the written invariant for any bounded range. | Continuing product requirement, current qualification, independent review |
| P-03 | None. P13 uses declared `astro` and `@astrojs/markdown-satteri` values as direct check inputs. | Resolved versions and peer declarations for both packages from installed consumer evidence. | Continuing product requirement, current qualification, independent review |
| P-04 | None. No npm install was run. | Strict npm install from the packed tarball with exit 0, raw command, exit status, and output. | Continuing product requirement, current qualification, independent review |
| P-05 | None. No pnpm install was run. | Strict pnpm install from the packed tarball with exit 0, raw command, exit status, and output. | Continuing product requirement, current qualification, independent review |
| P-06 | None. No npm or pnpm graph was captured for this candidate. Prior candidate `300b08f147da1848eef3e969a14713360a092f17` six-record residue is historical evidence only and is not transferred. | Fresh strict npm and pnpm graphs at this candidate. Zero theme-attributable `invalid`, `missing`, or `extraneous` peer diagnostics under active v3 §2.3 and P-06. | Continuing product requirement, current qualification, independent review, historical fact for the prior candidate only |
| P-07 | None. | Full per-manager evidence set covering package-manager version, effective configuration, environment, command, exit, raw diagnostics, graph, peer declarations, resolved versions, and machine-verifiable result. | Continuing product requirement, current qualification, independent review |
| P-08 | None. | Candidate-bound classification table for all non-theme diagnostics with retained raw records and hashes. | Continuing product requirement, current qualification, independent review |
| P-09 | Partial static scan. P17 enumeration scanned 9 files and found no suppression or force flags. `.npmrc` is unchanged and contains no peer-suppression setting. `package.json` has no resolver keys. | Full manifest, lockfile, and workflow scan plus independent no-manufacturing proof. Graph classification of the retained `katex` override remains open. | Continuing product requirement, current qualification, independent review |
| P-10 | None. No build was run. | Candidate-bound npm and pnpm builds at `/`. | Continuing product requirement, current qualification, independent review |
| P-11 | None. No build was run. | Candidate-bound npm and pnpm builds at `BASE_URL=/blog/`. | Continuing product requirement, current qualification, independent review |
| P-12 | None. No MDX render was run. | Rendered output assertions for frontmatter content, an imported or supported component, and a fenced code block in both consumers. | Continuing product requirement, current qualification, independent review |
| P-13 | Direct archived check source `scripts/check-dep-peer-compat.mjs` SHA-256 `0e8718e871b045105382b53a8a4ca2c4ac2eace0ab04b7eabf2dbfb00c2ecba2`. Direct unsatisfied peer evaluation and admitted-range rejection are recorded in `controls-evidence.md`. | Candidate-bound failing run in an installed or CI environment and independent verification. | Continuing product requirement, current qualification, independent review |
| P-14 | Four distinct fail-closed diagnostics observed for unsatisfied peer, missing or unparseable evidence, prohibited resolver configuration, and unproved range invariant. | Candidate-bound four failure demonstrations in the applicable environment and independent verification. | Continuing product requirement, current qualification, independent review |
| P-15 | Static wiring present in `.github/workflows/build.yml` lines 220 through 222. Guard present at lines 170 through 183. All referenced paths exist. Isolated guard harness recorded three cases in `controls-evidence.md`. | No candidate-bound CI run showing the check. Invocation and guard removal failure is not locally provable and requires CI mutation and run or independent workflow-diff review. Prospective v3.1 is not active and is not evaluated. | Continuing product requirement, current qualification, independent review |
| P-16 | NC-1, NC-2, and NC-3 fired. Six restoration records include pristine, negative-state, and restored SHA-256 values. Check source remained unchanged. Positive check succeeded after each restoration. | Independent verification in the candidate-bound environment or CI. The controls use isolated fixtures and do not replace installed consumer controls. | Continuing product requirement, current qualification, independent review |
| P-17 | Static enumeration of 9 files found 2 `katex` override entries at `pnpm-workspace.yaml:9` and `pnpm-lock.yaml:185`. No suppression or force flags and no named peer override entries. Static diff against `b6eec48002f4f186b0afa840c81d1a737a90c020` shows the workspace override and lockfile override block are unchanged. | All five activation duties remain open. Per-entry graph classification, peer non-participation for `astro`, `@astrojs/mdx`, and `@astrojs/markdown-satteri`, and proof that compatibility does not depend on the retained override. | Continuing product requirement, current qualification, independent review, historical fact for the baseline override |
| P-18 | None. The P17 static diff is not a range justification. | Declaration diff and written justification for any range widening. | Continuing product requirement, current qualification, independent review |
| P-19 | None. No regression suite was run. | Candidate-bound R7, R8, and R9 regression results. | Continuing product requirement, current qualification, independent review |
| P-20 | None. | Suite inventory and diff showing existing applicable suites were reused without a new broad framework. | Continuing product requirement, current qualification, independent review |
| P-21 | No Family B evidence. Family A selection is historical governance context. | Family B regression evidence is required only if Family B is selected. Independent review verifies the selection. | Historical fact, independent review |
| P-22 | None. | Gate statement and regression set showing no frozen requirement is carried as a limitation. | Continuing product requirement, current qualification, independent review |
| P-23 | Partial archive hygiene evidence. The four dirty worktree files were excluded from the archive. Clean control scripts match committed blobs. | Candidate `git diff --name-status` against the applicable baseline and independent write-scope review. | Continuing product requirement, current qualification, independent review |
| P-24 | Candidate commit and tree are recorded. Baseline `b6eec48002f4f186b0afa840c81d1a737a90c020` and tree `12a1dcdfd74375906357e23fb3cd3f72faf45722` were verified. Worktree HEAD was unchanged. | Dispatch baseline record and independent re-verification. The baseline is historical fact. | Continuing product requirement, current qualification, independent review, historical fact |
| P-25 | P25 input hashes were unchanged before and after the controls. This is integrity evidence only. | R9 receipt digests unchanged and no DEP artifact in R9 evidence. Original R9 receipts remain historical facts. | Continuing product requirement, current qualification, independent review, historical fact |
| P-26 | Sanitized capacity readings show 28 GiB available at 77% used before and after the controls. | Capacity readings before and after each applicable install and build, including peak usage. | Continuing product requirement, current qualification, independent review |

## P17 activation duties

The five duties are recorded in `docs/contract-activation-dep-compat-2026-12-14.md` and retained by prospective v3.1.

| Duty | Controls-bundle evidence | Gap | Role |
|---|---|---|---|
| 1. Complete enumeration of pre-existing overrides across applicable manifests, workspace configuration, lockfiles, and package-manager configuration | 9 files scanned, 2 override entries at `pnpm-workspace.yaml:9` and `pnpm-lock.yaml:185`, zero suppression or force flags | Independent review must confirm the scanned file inventory is complete for the applicable scope. | Continuing product requirement, current qualification, independent review |
| 2. Per-entry classification supported by dependency-resolution evidence | Both entries are statically classified as `requires_graph_classification` | Actual strict dependency graphs and machine-checkable classification evidence are required. | Continuing product requirement, current qualification, independent review |
| 3. Evidence that retained overrides do not participate in `astro`, `@astrojs/mdx`, or `@astrojs/markdown-satteri` peer resolution | No static name match to the three peers | Graph-path proof is required. Static name inspection does not establish non-participation. | Continuing product requirement, current qualification, independent review |
| 4. Evidence that this WP did not introduce, modify, replace, relocate, or repurpose an override | `pnpm-workspace.yaml` is unchanged. The `pnpm-lock.yaml` override block is unchanged. No package resolver keys or suppression flags were introduced in the scanned diff. | Independent review of the complete change set and lockfile context. | Continuing product requirement, current qualification, independent review |
| 5. Evidence that compatibility does not depend on a pre-existing override | None | Actual strict graphs and comparison or removal analysis are required. | Continuing product requirement, current qualification, independent review |

## Evidence roles summary

| Role | Predicates or duties |
|---|---|
| Continuing product requirement | P-01 through P-20 and P-22 through P-26, plus all five P17 duties |
| Current qualification | P-01 through P-20 and P-22 through P-26, plus P17 duties 1 through 5, subject to the gaps above |
| Independent review | P-01 through P-20 and P-22 through P-26, plus P17 duties 1 through 5 |
| Historical fact | P-06 prior-candidate residue, P-17 baseline override, P-21 Family A selection, P-24 baseline identity, and P-25 original R9 receipts |

No row in this table constitutes acceptance.
