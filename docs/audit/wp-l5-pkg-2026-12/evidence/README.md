# WP-L5-PKG evidence archive (2026-12-12)

This directory holds **text-only** execution logs and helper scripts from independent gate verification and contractor delivery. It is not a substitute for the gate verdict; see `../receipts/` and `../README.md`.

## Evidence sets

| Set | Path | Files | Bytes (approx.) | Role |
| --- | --- | ---: | ---: | --- |
| Independent gate | `evidence/gate/` | 104 | 347456 | Gate Owner predicate runs (`GATE-L5-PKG`, P-01…P-14) at candidate `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91` |
| Contractor | `evidence/contractor/` | 103 | 377079 | Contractor delivery checks at the same candidate commit |

## Supplemental text files (2026-12-12 follow-up)

Top-level evidence roots also archive these small text artifacts (previously omitted by the first-pass extension filter):

| File | `evidence/gate/` | `evidence/contractor/` |
| --- | --- | --- |
| `npm-user-tree-previous.status` | yes | yes |
| `npm-user-tree-upgrade.status` | yes | yes |
| `npm-user-tree-rollback.status` | yes | yes |
| `pnpm-user-tree-previous.status` | yes | yes |
| `pnpm-user-tree-upgrade.status` | yes | yes |
| `pnpm-user-tree-rollback.status` | yes | yes |
| `tarball.sha256` | yes | yes |
| `suntory.config.yaml` | yes | yes |

**Extension set** for direct-root evidence copies: `.log`, `.exit`, `.json`, `.md`, `.sh`, `.py`, `.mjs`, `.txt`, `.status`, `.yaml`, `.yml`, `.sha256`. Still excluded: `*.tgz`, `*.bin`, all subdirectories (`node_modules`, fixtures, `dist`, caches).


## Deliberately not archived

The following were excluded per centralized archive policy (reproducible caches and binary payloads):

- `node_modules/`, per-fixture install trees (`npm/`, `pnpm/`, adapter trees), and build `dist/` outputs
- Packed tarball `suntory-theme-6.17.0.tgz` and other `*.tgz` / `*.bin` artifacts
- Synthetic predecessor tarball used for P-09 upgrade scenarios
- Extracted fixture content directories beyond the top-level log/script snapshot

## Regenerating fixtures from the candidate commit

Product implementation is at commit `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91` (tree `8f2cd208fe7dc60654cc6ee61c403b023862a6de`, branch `l5-pkg`, PR #127). Reachability on this archive branch is pinned by tag `archive/wp-l5-pkg/tip-2026-12-12`.

1. Check out the candidate commit in a clean product worktree and install workspace dependencies (`pnpm install` / project-standard install). This recreates `node_modules` and enables `npm pack`, which are **not** stored in the archive.
2. **Contractor evidence** (see contractor receipt predicates): from the product tree at the candidate, create an empty evidence directory, copy the archived helper scripts from `evidence/contractor/` into it, then run the staged verifier and predicate helpers recorded in `receipts/wp-l5-pkg-contractor-receipt-2026-12-12.json`, including:
   - `bash verify-staged.sh <evidence-dir>` (pack + consumer installs; produces `pack.json`, `pack.log`, `boundary.log`, `npm.log`, `pnpm.log`)
   - `bash frozen-workflow.sh` (repository build, security, link, Biome, and related logs)
   - `python3 <evidence-dir>/artifacts.py <evidence-dir>`, `python3 <evidence-dir>/controls.py <evidence-dir>`, `python3 <evidence-dir>/upgrade.py <evidence-dir> …`, and other `.py` / `.mjs` helpers colocated in the evidence directory
3. **Gate evidence** (independent session): from a gate worktree also at the candidate, create an evidence directory, copy scripts from `evidence/gate/`, then run the gate driver and predicate helpers referenced in `receipts/wp-l5-pkg-gate-receipt-2026-12-12.json`, including:
   - `bash gate-verify-candidate.sh <evidence-dir>` (Gate Owner pack + install matrix)
   - The same predicate Python/shell helpers as the contractor set where predicates overlap

Exact command strings and expected log paths are preserved byte-for-byte in the JSON receipts under `../receipts/` (those receipts may contain historical absolute paths as part of their digest identity).

## Predicate → archived gate files

Mapping below lists only files **present** under `evidence/gate/`; paths are repository-relative. Keys are taken from the gate receipt `predicates` array.

### P-01
Fixture: npm pack of candidate tree and inventory mutation
Gate result: PASS

Archived files in `evidence/gate/`:
- `artifacts.log`
- `boundary.log`
- `pack.json`

### P-02
Fixture: Packed install export matrix on pnpm consumer fixture
Gate result: PASS

Archived files in `evidence/gate/`:
- `cli-export.log`
- `controls.log`
- `metadata-export.log`
- `packed-positive.log`

### P-03
Fixture: Packed manifest and clean installs
Gate result: PASS

Archived files in `evidence/gate/`:
- `boundary.log`
- `npm.log`
- `pack.log`
- `pnpm.log`

### P-04
Fixture: Manifest, inventory, lockfile, optional peers, consumer adapter
Gate result: PASS

Archived files in `evidence/gate/`:
- `adapter-build.log`
- `adapter-install.log`
- `boundary.log`
- `lock-audit.log`
- `optional-check.log`
- `sharp-tree.log`
- `typescript-tree.log`

### P-05
Fixture: Clean npm tarball install and build
Gate result: PASS

Archived files in `evidence/gate/`:
- `artifacts.log`
- `identity-controls.log`
- `npm.log`

### P-06
Fixture: Clean pnpm tarball install and build
Gate result: PASS

Archived files in `evidence/gate/`:
- `artifacts.log`
- `identity-controls.log`
- `pnpm.log`

### P-07
Fixture: In-repo starter against packed tarball
Gate result: PASS

Archived files in `evidence/gate/`:
- `adapter-build.log`
- `controls.log`
- `identity-controls.log`
- `npm.log`
- `packed-positive.log`
- `pnpm.log`

### P-08
Fixture: User-tree preservation and attachment collision
Gate result: PASS

Archived files in `evidence/gate/`:
- `npm-upgrade.log`
- `npm-user-tree-upgrade.json`
- `packed-attachment-collision.log`
- `pnpm-upgrade.log`

### P-09
Fixture: Synthetic 6.16.99 upgrade and rollback hashes
Gate result: PASS

Archived files in `evidence/gate/`:
- `npm-upgrade.log`
- `npm-user-tree-previous.json`
- `pnpm-upgrade.log`
- `pnpm-user-tree-rollback.json`

### P-10
Fixture: Config root via --root and decoy YAML
Gate result: PASS

Archived files in `evidence/gate/`:
- `npm.log`
- `packed-config-unknown.log`
- `packed-positive.log`
- `pnpm.log`

### P-11
Fixture: BASE_URL=/blog/ surfaces and Pagefind
Gate result: PASS

Archived files in `evidence/gate/`:
- `artifacts.log`
- `browser-search-final.log`

### P-12
Fixture: Retained security and visibility through package
Gate result: PASS

Archived files in `evidence/gate/`:
- `controls.log`
- `packed-attachment-escape.log`
- `packed-attachment-missing.log`
- `packed-gallery.log`
- `packed-legacy-password.log`
- `packed-positive.log`

### P-13
Fixture: Config and content diagnostics
Gate result: PASS

Archived files in `evidence/gate/`:
- `config-tdd.log`
- `content-root-allowed.log`
- `content-root-missing.log`
- `packed-config-removed.log`
- `packed-config-unknown.log`

### P-14
Fixture: Asset provenance on shipped inventory
Gate result: PASS

Archived files in `evidence/gate/`:
- `artifacts.log`
- `reproducibility.log`

