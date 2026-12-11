# Proposed next executable product WP — Issue #5 / L5-3 packaging (CBE)

> **PROPOSAL ONLY** — requires Owner dispatch authorization before implementation.

## Requirement source

- SPEC-L5 `docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md` — Single Package & Consumer Contracts (`#5`, `#16`–`#24`).
- Issue #5 — `suntory-theme` package + thin starter.
- Owner decision 2026-12-11 — resume product development after R01/R03 Delta; do not re-run L5-WP-07→11C.

## Effective SPEC/PLAN

- Frozen L5 revision `75e2350a23ff10fd765d4845882fe490d080a7d6` + Stage-1/2 closeout (#15 `7514999735`, `7516098844`).

## Owner authority

- Stage-2 execution unlocked (#1 `7516093113`).
- PRE-ALPHA lifecycle; no npm publish / main merge authorized in this proposal.

## Pre-condition

- Product `dev` @ `c8b3c13495d969da621df49d4135c0ec080cb7b3` (all 13 L5 WPs integrated).
- Workspace binding record readable (`workspace-binding.v1.json` per R01).
- Issue #24 **not** started until this WP post-condition met.

## Frozen Commit/Tree baseline

- `dev` `c8b3c13495d969da621df49d4135c0ec080cb7b3` / `7d226053cf518270ccd88b937584f142dbe6d09b`.

## Scope (writable paths — proposal)

- `package.json`, `exports` map, publish manifest guardrails.
- Starter template / `npx suntory-theme init` entry (per SPEC).
- Packaging docs under `docs/packaging-contract.md` (if in scope of dispatch).
- Tests: package boundary, `files` whitelist, consumer install smoke.

## Exclusions

- Issue #24 full A–J consumer acceptance (separate gate).
- Firefly-Docs repo merges (AUTH-07).
- `main` merge, npm publish, production deploy.

## Contractor / Gate

- **Contractor:** Owner-dispatched product session (not this governance Delta).
- **Gate:** New `GATE-L5-PKG` (PROPOSED) or Issue #5 acceptance checklist — Owner to confirm.

## Observable post-condition

- Clean package boundaries per SPEC; starter produces buildable site; CI package checks green on WP branch.

## Independent QA

- Separate session; no inheritance of GATE-R03 PASS.

## Evidence

- PR with merge SHA; QA receipt; negative controls on `private` flag / `files` whitelist.

## Dependencies / stop

- **Blocked by:** Owner approval of this CBE + write scope.
- **Blocks:** Issue #24.
- **Stop:** Post-condition met or Owner halt.