# Issue 154 · Scoped qualification at e2b1a4ae

The delivery candidate is `e2b1a4ae47684fac51dd3716cba8b425ddfed830` with tree `3ba4681b27ca387902423de7d392a005fca70f3e`. PR #175 remains a draft. Review the [Owner decision](https://github.com/Skyline-Gazer/Suntory/blob/3c1caf5b7fc5ff0868f681dc39ca51c296ed0395/docs/audit/wp-simplify-decouple-ci-2026-12/owner-g21/decision.md) for the limited npm observations. Neither aggregate failure has been removed.

## Evidence verified by Kierkegaard and accepted by Euclid

- [Run 50025692453](https://github.com/Skyline-Gazer/Suntory/actions/runs/50025692453) executed strict fresh npm and pnpm consumers. P-04, P-05 and the four P-14 failure classes passed. Preserve the earlier P-15 finding.
- [Qualification job 154210432223](https://github.com/Skyline-Gazer/Suntory/actions/runs/50025692453/job/154210432223) recorded 27 package-boundary checks, 9 publication checks and 12 matching user-tree snapshots. R9 transitions, distinct artifacts, exit codes and severities passed. Raw log SHA-256 `8cda8a820e8d16c51ab0be392470401c95f10231ce7b1c34fc539fcdf6a5b5fa`.
- P-17 passes for this candidate. The independent review details all five duties. No finding transfers automatically to another revision.

## Disposition

Task 5.2 remains open. R9 §3 Outcome 1 requires guarded calls in build.yml. The separate qualification job has no active authorization to replace them. The three amendment digests match [the approved snapshot](https://github.com/Skyline-Gazer/Suntory/blob/43ff878452cde0899900c26301d3fb353c1b0477/docs/audit/wp-simplify-decouple-ci-2026-12/apply-3/amendments.sha256). Approval and activation are separate. Preserve the limited P-15 authorization.

Outstanding evidence includes P-07 manager output, P-09 runtime details, independent P-16 restoration, rendered subpath evidence and P-22. No integration, enforcement change, release, deployment or Stage-2 action is authorized.
