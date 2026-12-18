# Generation 23 performance observations

These observations are candidate-bound to `57579463a7b72a82cf66c1a3466f5973d5ea1685` on PR #175. Each fixture PR was based on `evidence/s154-g23-base` (`af2a2df8a2eebcc2365f945ac6d87e84190a8be0`), which is the candidate tree plus only the three workflow base-branch filters needed to trigger the measurement PRs.

| Class | Fixture PR | Head | Run | Created → updated | Wall time | Target | Result |
| --- | --- | --- | --- | --- | ---: | ---: | --- |
| Documentation | #182 | `7feacaad53d55982c003fbeae7d4fa1d693b8578` | [50253468098](https://github.com/Skyline-Gazer/Suntory/actions/runs/50253468098) | 08:04:42Z → 08:06:09Z | 87 s | under 60 s | MISS |
| Routine product | #183 | `af4a6504e9dde59a080c0c4f19091e4d1c2475e1` | [50253426841](https://github.com/Skyline-Gazer/Suntory/actions/runs/50253426841) | 08:04:27Z → 08:07:36Z | 189 s | under 180 s | MISS |

The timing boundary is Actions run creation to the final required successful workflow update. It includes runner queue and startup, dependencies, all required jobs, and cache save where recorded. No target was changed.

## Documentation fixture

- `scope`: 11 s. `audit / audit`: 9 s. `Astro Check`: 31 s. `Astro Build`: 31 s.
- The classification was `docs`. Production build, Playwright installation, Playwright inventory, browser tests and budget comparison were skipped.
- Both Check and Build installed the frozen dependency graph (`pnpm install --frozen-lockfile`), each measured as 8 s. P-15 preflight, capture and finalize still ran in Build with classification `NOT_APPLICABLE`.
- Mandatory Check suites remained active, including documentation links, security regression and the new workflow-performance/dep-compat-consumer guard tests.
- The first job started about 9 s after run creation. The `scope` and `audit` dependencies completed before the two 31-second final jobs.

## Routine product fixture

- `scope`: 13 s. `audit / audit`: 6 s. `Astro Check`: 35 s. `Astro Build`: 135 s.
- There was one production build, measured as 16.522 s. The routine Chromium installation ran once and measured 8 s. Playwright executed once with `65/65` cases in 73 s.
- Astro cache restore measured 3 s and post-save measured 2 s. Check and Build each installed frozen dependencies (6 s and 5 s respectively).
- The classification was `routine`. The frozen package-qualification batch and the qualifying two-build comparison were skipped. P-15 classification remained `NOT_APPLICABLE`.
- The first job started about 7 s after run creation. The Build critical path accounted for the final required completion.

## Implementer assessment

Singer, the exclusive implementer, assessed the remaining gaps and concluded `NO_SAFE_MINIMAL_FIX` under the active contracts and hard stops. The documentation path cannot skip Build or its installed dependency metadata because mandatory P-15 capture/finalize requires the frozen pnpm graph. Check must retain its security, link, safety and workflow-guard suites. The routine gap is dominated by mandatory production build, one full Playwright pass and browser installation. Caching or moving those checks without an approved trust/baseline design would weaken or bypass mandatory evidence. This is an implementation assessment, not an independent QA or Gate verdict.

## Files

- `pr-182.json` and `pr-183.json`: per-job and per-step timing evidence and run identities.
- `s154-pr182-build.log`, `s154-pr182-check.log`, `s154-pr183-build.log`, `s154-pr183-check.log`: hosted logs.
- `SHA256SUMS`: hashes for the measurement files copied from the capture directory.
