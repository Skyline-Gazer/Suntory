# WP-L5-R9 — R9 closure contract (frozen at dispatch, 2026-12-13)

Committed verbatim with the implementation. Acceptance basis for `GATE-L5-R9`; changes require a delta.

## 1. Identities

| Field | Value |
|---|---|
| Repository | `Skyline-Gazer/Suntory` |
| Work package | `WP-L5-R9` |
| Gate / review | `GATE-L5-R9` / `REV-L5-R9` (1:1:1) |
| Base | `dev` at `d90c0e97a4c726f32178412b46ec7a6ca41f4295` |
| Branch | `feat/wp-l5-r9-consumer-contract` |
| Frozen SPEC/PLAN | `75e2350a23ff10fd765d4845882fe490d080a7d6` |
| Authority | Owner Directive 2026-12-13, §4.4 |
| Dependencies | WP-L5-R7 and WP-L5-R8 gated and reviewed (not merged) |

Integration is not authorized by this contract.

## 2. Requirement clauses (verbatim, frozen)

Issue #5: "Reuse prior SPEC/PoC, revise contracts to match retained functionality; one content layout/schema
across deployment modes." · "Site owns content/config/assets; theme supplies fallback; relative article media,
duplicate slug hard failure, upgrade/rollback without user data overwrite." · "Validate clean npm and pnpm
installation without legacy peer overrides; packed exports, dependencies, config roots, routes, search/feed,
and documented deployment. Link mode is development-only." · "Retain single package and one user-owned content
layout."

`01-draft-product-spec.md` @ `75e2350a`, F-34 / R9 §3–§5 as recorded in the L5 readiness pack: install, upgrade
and rollback must not overwrite user-owned content; diagnostics carry stable severity and exit codes; the
package content contract is explicit (`files`, `exports`, no install scripts, dependency split).

## 3. Required outcomes

1. **Contract tests run in CI.** `scripts/package-boundary.test.mjs` and
   `scripts/content-publication-consistency.test.mjs` execute in `.github/workflows/build.yml` through the
   existing `run_package_tests` shape, with applicability guards; a product-tree change that removes or breaks
   them fails CI. Additive workflow edits only.
2. **Clean consumer install, npm and pnpm.** From the packed tarball, in two clean consumer directories: `npm
   install <tarball>` and `pnpm add <tarball>` (no legacy peer overrides, no `--force`, no preinstall/postinstall
   scripts), then `astro build` succeeds at `/` and at `BASE_URL=/blog/`. Record both package managers'
   versions and the resolved dependency graph.
3. **Upgrade and rollback preserve user data.** Build a prior tarball from the base commit and a next tarball
   from the candidate. In one consumer: install prior, seed all user-owned paths (`content/`, `suntory.config.yaml`,
   `src/`, `public/`, `.env*` if documented, and the starter's own files as documented in `docs/upgrade.md`),
   upgrade to next, roll back to prior, and assert the user tree hashes are unchanged at every step and no
   package file overwrote a user file. No version bump; both tarballs keep the repository version.
4. **Diagnostics.** The `content-identity` exit codes (2/3/4/5) and the config schema's unknown-key failure /
   removed-key warning severities are asserted by tests that run in CI.
5. **Single package, user-owned layout.** Assert the tarball is exactly one package, contains no second
   package or nested `node_modules`, and that the documented user-owned content/config paths live outside the
   package and are never written by install.

## 4. Write scope

`scripts/` (tests, fixtures and helpers), `package.json` **scripts section only**, `.github/workflows/build.yml`
(additive test invocation), `docs/wp-l5-r9-contract.md`, and documentation under `docs/` needed to state the
verified consumer procedure. Forbidden: `pnpm-lock.yaml`, dependencies, version, `src/**` product behaviour,
`main`, `audit-and-analysis`, any other repository.

## 5. TDD and evidence

RED where behaviour or wiring is absent (outcome 1 is a wiring gap: show the CI step absent on base; outcomes
2–5 execute real installs and comparisons — a failing assertion on base is expected only where the property is
actually broken; do not manufacture RED for already-correct behaviour). GREEN on the candidate. Negative
controls: an install that would need a peer override must fail the test; a user-file overwrite must be detected;
a second nested package must be detected.

Evidence: exact commands and outputs for both package managers, tarball listings and digests, user-tree hash
manifests before/after upgrade and rollback, CI run links, and the regression set.

## 6. Gate criteria

An independent Gate Owner re-executes the installs and hash comparisons at the exact candidate SHA, verifies
the CI wiring from the workflow file and a run, checks scope, and returns one verdict with per-outcome evidence
and no unexecuted mandatory predicate.
