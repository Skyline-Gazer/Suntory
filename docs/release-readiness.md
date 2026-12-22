# Release readiness (Issue #8, Option A)

This document records how Suntory separates **engineering source** from **curated consumer distributions** without claiming release authorization.

## Distribution model (Owner 2026-12-15, Option A)

- **Source branches:** `dev` (integration) and `main` (stable) retain the full reproducible tree, including governance, CI, OpenSpec, and audit material. Merges are normal protected PRs; paths are not filtered at merge time.
- **Consumer artifacts:** the npm theme tarball (`suntory-theme` via `npm pack`) and the copied `starter/` site template. Allowlists are enforced on **actual artifact inventories**, not on git history.
- **Not consumer artifacts:** public git history and GitHub-generated source archives remain source distributions. Filtering consumer tarballs does **not** make engineering-only files private.

### Issue #6 — historical source exposure (explicit, not filtered)

Option A only curates **forward** consumer artifacts (`npm pack` inventory and the
closed `starter/` tree). It does **not** rewrite, redact, or license-filter
**public git history** or GitHub-generated **source archives**. Engineering
commits may still contain demonstration assets or paths that are not approved
for redistribution; `node scripts/check-asset-provenance.mjs` governs what ships
in the **theme tarball**, not what ever appeared in repository history.

Release qualification therefore records **current-tree** provenance passes on
packed artifacts while **preserving** any documented #6 historical licensing
limitation for Owner acceptance on npm publication. Consumer docs repeat this
boundary in `docs/consumer-install.md` § “Source distribution vs consumer artifacts”.

## Machine verification

| Command | Purpose |
| --- | --- |
| `node scripts/sync-safe-path.mjs` | Copy `src/lib/safe-path.canonical.mjs` into `starter/scripts/lib/safe-path.mjs` |
| `pnpm run test:safe-path-distribution` | Byte parity and API parity for safe-path |
| `pnpm run test:starter-distribution` | Closed `starter/` inventory, forbidden governance paths, package eligibility |
| `pnpm run test:release-compatibility-matrix` | #21 engines, peer pins, starter `astro check` path, docs matrix parity |
| `pnpm run test:package-boundary` | npm tarball allowlist, LICENSE/NOTICE/README, no install scripts, consumer install (R9) |
| `node scripts/check-asset-provenance.mjs` | Theme `public/` and `src/assets/` licensing ledger |
| `node scripts/check-starter-asset-provenance.mjs` | Starter ships no unledgered binary assets |
| `pnpm run check:release-readiness` | Deterministic JSON evidence for the current candidate and tarball digest |

Release-readiness JSON uses schema `suntory-release-readiness/v1`, binds `candidate.commit` and `candidate.tree`, and includes tarball and inventory digests. It intentionally omits wall-clock timestamps so repeated runs on the same tree match.

## Applicable gates without waiver (P-07 / DEP-COMPAT)

Release-readiness automation does **not** substitute for independent gate verdicts.

- **P-07** (`WP-L5-DEP-COMPAT` §2.4): remains **`OPEN_LIMITATION`** — full per-package-manager evidence sets are not claimed complete by repository scripts alone.
- **`GATE-L5-DEP-COMPAT`:** remains **open**. No DEP-COMPAT P-01 through P-26 PASS is claimed, and `check:release-readiness` does not assert compatibility gate closure.
- **P-15** (native qualification enforcement): `.github/workflows/release.yml` (`workflow_dispatch`, read-only) natively invokes `pnpm test:wp-l5-dep-compat` (`SUNTORY_DEP_COMPAT_E2E=1`) and `pnpm test:package-boundary` (`SUNTORY_R9_CONSUMER_E2E=1`) behind `release-qualification-gate`, verified by `scripts/wp-l5-dep-compat.test.mjs`; release-readiness does not bypass qualification workflows.

See also `docs/audit/s154-revision3-closeout.md` and `docs/contract-activation/activation-dep-compat-v3.1.md`.

## What this does not authorize

Running these checks does not approve merge to `main`, tagging, npm publish, deployment, or lifecycle advancement. Those require separate Owner authorization on Issue #8 and related release prerequisites (#6, #21–#24, etc.).
