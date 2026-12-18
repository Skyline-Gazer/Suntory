# Issue 154 · Generation 23 candidate evidence at 57579463

This package records candidate-bound implementation, hosted CI, Task 5.2 mechanical evidence and performance observations for draft PR #175. It does not issue an independent QA or Gate verdict and does not transfer any historical verdict.

## Candidate

- Candidate: `57579463a7b72a82cf66c1a3466f5973d5ea1685`
- Tree: `b4f60fa73221e7962dcefbb68f558c9a0ef7ed59`
- Parent: `7444f6c19d6c602d2c70151c35b73d5ad83d6e54`
- Base: `b6eec48002f4f186b0afa840c81d1a737a90c020`
- Delivery branch: `ci/s154-delivery`
- Draft PR: #175
- Implementer: Singer / Cursor Composer 2.5, exclusively
- Coordinator: Codex GC
- Independent Reviewer: Kierkegaard
- Sole Gate Owner: Euclid for `GATE-SIMPLIFY-DECOUPLE-CI`

The worktree was clean at capture. OpenSpec validation passes in strict mode. The change set against the baseline contains 43 paths, including five `src/` paths, workflow and script changes, and the OpenSpec change.

## Hosted positive qualification

[Run 50248032352](https://github.com/Skyline-Gazer/Suntory/actions/runs/50248032352) completed successfully in 1,736 seconds. The pull-request test merge `16242a891e1d13ca00ee516e95dd9f2ec6c96c80` has tree `b4f60fa73221e7962dcefbb68f558c9a0ef7ed59`, matching the candidate.

| Job | Result | Time |
| --- | --- | ---: |
| `scope` | success | 15 s |
| `audit / audit` | success | 5 s |
| `qualification / qualification` | success | 1,426 s |
| `Astro Check` | success | 50 s |
| `Astro Build` | success | 274 s |
| `quality_release` | skipped for PR event | 0 s |

Qualification passed I4C/I4D `22/22`, base-path/llms `16/16`, package-boundary `27/27` and content-publication `9/9`. Build passed P-15 `24/24`, Playwright `71/71`, packed R8 `6/6`, packed ML1 `7/7`, root R8 `7/7` and the performance-budget gate.

The artifacts endpoint returned zero artifacts. The P-15 proof bundle was reconstructed from 25 hosted log chunks. Its gzip SHA-256 is `cece82c2370315219a345d5c09a5386d3f4ac689629d78d817475e2ae3746f78`; raw bytes are `2213174` and gzip bytes are `370773`. `hosted/` contains the raw logs, proof, bundle, run/job metadata and a zero-artifact response.

Hosted strict consumers recorded npm 11.21.3 with 1,643 nodes and graph `3be806db98e12ada36b1aca9bf31c326b0ad44d25624cd8ca7e3c9dd608177d8`, and pnpm 12.23.0 with 1,550 nodes and graph `675725e24be086d6419b89e03cb4e20a773c5dfe2cf3d2ed43f3ea0cdb880bf6`. Both used tarball `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7`.

## Task 5.2 evidence

- P-06, P-08 and P-17 are PASS in the candidate-bound peer follow-up. P-07 is `OPEN_LIMITATION`: the `@tailwindcss/typography@0.5.20` peer range contains an `insiders` token that Node semver cannot parse. The stable range arms independently admit the resolved Tailwind version, but no waiver is claimed.
- The separate install-environment capture is sanitized and limited. It does not alter the original matrix result or cure P-07.
- P-17 enumerates one pre-existing `katex ^0.19.1` override and its lock mirror, both unchanged from baseline and parent. It is not used in astro/MDX/satteri peer resolution. Strict consumer configurations contain no override, suppression or forced-install setting.
- GC mechanical receipts cover P-13, P-14, NC-1, NC-2, NC-3 and positive restoration with original hashes unchanged. They are explicitly not independent QA and do not create acceptance credit.
- A local strict consumer run passed `24/24` in 80.76 seconds under npm 11.19.1 and pnpm 12.23.0. Its npm graph matches hosted. Its pnpm graph differs, so no cross-run graph equivalence is claimed.
- The active R9 v1.2 §3 Outcome 1 still requires guarded package-boundary and content-publication invocation directly from `build.yml`. Current delegation through `qualification.yml` is a Gate/Owner contract conflict even though all delegated assertions passed. R9 v1.3 is approved but not active and may not be applied retrospectively.
- Task 5.2 remains open and OpenSpec progress remains `12/26`.

## Performance observations

The documentation fixture PR #182 and routine fixture PR #183 were based on `af2a2df8`, the candidate tree plus measurement-only workflow branch filters. Their runs are bound to their own head commits and the same workflow versions under test.

- Docs run `50253468098`: 87 seconds, MISS the 60-second target. Zero production builds and zero browser runs. Check and Build each installed frozen dependencies; mandatory P-15 preflight/capture/finalize remained active.
- Routine run `50253426841`: 189 seconds, MISS the 180-second target. One production build (16.522 seconds), one routine Chromium install (8 seconds), and one Playwright pass `65/65` (73 seconds).

Singer reported `NO_SAFE_MINIMAL_FIX` under the current contracts and hard stops. The product candidate remains unchanged. No performance target was relaxed.

## Negative controls and current boundary

PRs #184–#187 are isolated P-15 controls. All four runs completed with workflow failure at the intended first preflight diagnostic, followed by the expected secondary failure because browser execution did not run.

| PR | Head | Run | First diagnostic | Build log SHA-256 |
| ---: | --- | ---: | --- | --- |
| #184 | `0e9d3237c0c51e195dbaf461301aa6f5f8508efc` | `50254630433` | `P15_INVOCATION_MISSING` | `a88ecae856c828bfecbf829fa273d47bf2afc8f6cead18ead5774bf29c16b1f3` |
| #185 | `8fe928ee4be0192e75c27857f2d271cd512975cc` | `50254641151` | `P15_GUARD_MISSING` | `d5f3c496669fad75f66b1cd711b09762d008c70a412f674c17daefdb1637fa12` |
| #186 | `6f047fe758eff59b93dc958e898893cb5ba03f54` | `50254650850` | `P15_GUARD_BYPASSED` | `fb1109491570d337e20c8bf71353454e7945948a754ac564d83648e3a859527c` |
| #187 | `e6246be9f8988d5f497d0876eb2968a5d28f9540` | `50254660752` | `P15_FROZEN_STEP_BYPASSED` | `8a6538ff8ff8fcb24023006e3bcdc771d571cec1413705d8234785d49c1cfb9c` |

Raw Build logs and run/job metadata are under `negative-controls/`. These PRs are evidence only and must never merge. GC capture does not establish independent acceptance.

Independent QA and the sole Gate verdict remain pending until the assigned agents' quota renews. GC evidence is not substituted for either conclusion. The final unified qualification report must reconcile this package with the independent review and Gate receipt.

LOCKED: merge to `dev` or `main`, formal CI cutover, ruleset changes, contract relaxation, performance-target changes, release, deployment and Stage-2 unlock.
