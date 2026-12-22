# Issue #8 release readiness · Option A · 2026-12-22

Status: **FAIL / HOLD**

This record reconciles the existing evidence for Issues #6, #8, #21, #22 and #23. It does not reopen Issues #154 or #165 and does not create a new work package or gate.

## Exact candidate

| Identity | Value |
| --- | --- |
| Candidate | `39ced4b3af1af27aa109247f7dc4dfaa123d383a` |
| Tree | `6e04a27f1f4b6a80f1970699d6d728fd6313a737` |
| Base `dev` | `36cf3a64d47bc18cc317d6a419fae52f784e88e4` |
| Branch | `release/r8-option-a` |
| Draft PR | https://github.com/Skyline-Gazer/Suntory/pull/193 |

The candidate was frozen for this review. No product implementation changed during the final reconciliation.

## Implementation evidence

The candidate implements the Option A consumer boundary:

- The npm tarball has a closed file allowlist, rejects governance and internal paths, preserves required licenses and exports, and publishes no install-phase scripts.
- The starter has a closed 16-file inventory, governance-path rejection, no install scripts, `astro check` support and a package-relative safe-path implementation.
- The canonical safe path is shared byte-for-byte with the starter.
- Theme route injection resolves package-relative paths.
- npm and hoisted-linker pnpm consumers have explicit installation and build coverage.
- The Node, Astro and package compatibility matrix has a machine-checked parity test for Issue #21.
- Theme and starter asset provenance checks run against the actual distribution inputs.
- Release readiness evidence is deterministic and binds the candidate and tree.

The hosted qualification workflow wires the Option A checks into the existing qualification job. A prior real failure at `b72d56cc056c5d83a7d45e27d7c8461e61330cc8` showed that the compatibility matrix ran before the generated schema existed. `39ced4b3` corrected that order.

## Hosted evidence

Run https://github.com/Skyline-Gazer/Suntory/actions/runs/50958690645 completed as **cancelled**.

Passed on the exact candidate:

- Resolve CI scope
- Code quality
- Asset provenance
- Astro Check for Node.js 24
- Option A artifact boundaries: safe path, starter and deterministic release readiness

Not completed:

- R9 consumer boundary and publication, P-15 native invocation
- DEP-COMPAT strict consumers
- Subpath production build probe
- Post-build compatibility matrix
- Remaining packed R8 predicates

The job remained in the R9 step for more than five minutes. Cancellation was requested, and the final run state was later confirmed as `cancelled`. A cancelled or partial job is not evidence of success. The earlier real failure and all historical runs remain preserved.

## Independent QA and Gate

- Independent Reviewer session `01a29bb5-76ca-7232-b36b-7652cdb202b2`: **FAIL**. See `independent-review.md`.
- Euclid, sole Gate Owner, session `01a29bb7-f9db-7141-a651-81a7c0c2f1bb`: **FAIL**. See `euclid-gate-verdict.md`.

Both sessions used the same model through `magpie / cursor/composer-2.5`, but remained isolated and retained distinct Implementer, Reviewer and Gate roles. GC did not issue or replace the Gate signature.

## Contract reconciliation

| Surface | Result |
| --- | --- |
| Issue #6 | The current packed artifacts have provenance checks. Historical public source and generated source archives remain an explicit limitation. No history rewrite or filtering claim is made. |
| Issue #8 | Option A implementation is present. The release gate is FAIL because mandatory hosted R9/P-15 and dependent predicates did not complete. |
| Issue #21 | Compatibility matrix and starter `astro check` path are implemented. Hosted completion of the late matrix predicate is UNVERIFIED for this candidate. |
| Issue #22 | Tarball allowlist and no-install-script boundary are implemented. This record does not claim broader R11 work or a full dependency-class closure. |
| Issue #23 | Starter safe-path and package eligibility are implemented. This record does not claim the optional init CLI or multilingual init work. |
| P-07 | Remains `OPEN_LIMITATION`. No waiver or PASS is claimed. |
| `GATE-L5-DEP-COMPAT` | Remains OPEN. No P-01 through P-26 PASS is claimed. |

## Release disposition

The candidate is **not RELEASE READY — AWAITING OWNER AUTHORIZATION**. It remains on HOLD. No merge to `main`, npm publication, release, deployment, formal lifecycle transition or Stage-2 unlock occurred.

The next admissible action is a fresh immutable release candidate with a complete hosted qualification run. Independent QA and Euclid must evaluate that exact identity. Missing mandatory evidence cannot be waived through documentation, partial green checks or local substitutes.

## Early Alpha admission

The earlier controlled local/private Personal Blog Pilot result remains valid for the accepted baseline. Public Early Alpha admission is **blocked** by this Issue #8 Gate FAIL and the open distribution gates. The project can continue private product validation, but it cannot claim public Early Alpha readiness.
