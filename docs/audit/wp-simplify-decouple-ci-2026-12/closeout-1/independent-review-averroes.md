# Averroes independent closeout review — I4E recovery and DEP-COMPAT P-06

## Scope and identity

- Review mode: independent read-only verification for the incumbent Gate Owner.
- Routing: `group/free-deepseek` only. No routing failure was observed.
- No candidate, backup, contract, workflow, protection, or existing evidence file was modified. No qualification was rerun.
- Candidate commit `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36`.
- Candidate archive `candidate-300b08f1.tar` has SHA-256 `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d`.
- All four supplied `SHA256SUMS` manifests verified under `/tmp/s154-i4e-recovery-curie`, `/tmp/s154-i4e-recovery-lagrange`, `/tmp/s154-dep-p06-gibbs`, and `/tmp/s154-dep-p06-godel`.

## Verdict summary

| Area | Verdict | Basis |
|---|---|---|
| 1. Primary targets and backup provenance | **PASS** | Exact originals recovered from the retention backup with contract-matching SHA-256s. |
| 2. Receipt, contract, RED/GREEN, Round-2, commit, final RED, classification map | **PASS** | Exact chain and all original/derivative/missing/inaccessible distinctions verified. |
| 3. Prior task 5.3 historical-identity block | **PASS** | Recovered primary identities resolve that block without replacement qualification. Historical Gate acceptance is not inherited. |
| 4. Active DEP-COMPAT P-06 and v3.2 need | **BLOCKED** | Active v3 has no conditional-acceptance or waiver route. Theme-attributable reading requires an approved and activated narrow v3.2 delta. v3.2 is proposal-only. |
| 5. Six-record attribution, strict installs, pnpm runtime | **PASS / BLOCKED** | Attribution and both strict installs/graphs pass. The pnpm packed-consumer build exits 1. |
| 6. Absence of genuine dependency or runtime failure | **BLOCKED** | The pnpm packed-consumer build failure disproves the Owner condition. |

## 1. Primary targets and provenance — PASS

- `i4e-baseline-352e4388e.txt`, SHA-256 `23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7`, is an exact original at `$HOME/backups/workspace-retention-20261214-222015/suntory-continuity/receipts/captures/i4e-baseline-352e4388e.txt`.
- `i4e-baseline-probe.mjs`, SHA-256 `46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700`, is an exact original at `$HOME/backups/workspace-retention-20261214-222015/suntory-continuity/scratch/i4e-baseline-probe.mjs`.
- Both backup files and the sanitized preserved copies under `/tmp/s154-i4e-recovery-curie/exact` independently re-hash to those values. `/tmp/s154-i4e-recovery-lagrange/report.md` correctly records that neither target is a Git blob in any accessible object store and that no reconstructed artifact was accepted.

## 2. Historical chain and classification map — PASS

### Exact originals

- Original contractor receipt `receipts/wp-l5-i4e-contractor-receipt.json` has SHA-256 `170e389923544f12cbe6bf6340f0b3d6e3c08b5a6490583060c0707264b23b6f`. It is the round-1 receipt and records contract `6e349b8a...`, RED `a4d0ab00...`, and GREEN `c298dc54...`. Those are earlier revisions, not the final round-2 pairing.
- Round-2 receipt `receipts/wp-l5-i4e-round2-receipt.md`, SHA-256 `bb7ed14491d5835d23428e1f8f528881a7d279fe17b6a1bfa4e3a2a1c2da9167`, pairs contract v1.1 `docs/wp-l5-i4e-contract.md` (`31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968`) with RED `receipts/captures/wp-l5-i4e-red.txt` (`11b3d707...`) and GREEN `receipts/captures/wp-l5-i4e-green.txt` (`3b86e018...`).
- Commit `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84` exists in `MAIN`, is unreachable from current refs, has parent `58143c5bff1af75c9fb725159de7516734bd87b5` and tree `0ff120c8667ddb7a4c172e2783230a2240631a2a`, and adds the exact round-2 Gate receipt (`e266e61747d39b27632fb62aeb4e96a52da0a6d4e69779a1606251e7953bb0b6`) and verdict (`61f025916781fa4a31d0706f98d1f65c3a1799c19d5e135b34e19d4fd0cc602a`).
- Commit `df107ea064aceacf48711b569a5d1315422f2ed7` retains the final clean-RED capture `receipts/captures/wp-l5-i4e-clean-red-352e4388e.txt` at SHA-256 `2f9aef0a051e96281c0ad40fac8b1bd2e96eafea99fd6836ffc27fa22734346b`, candidate GREEN `d2e286c3...`, round-3 receipt `f88ee968...`, and predicate captures `070e4f71...` and `4547c42b...`.

### Derivatives, missing, and inaccessible

- `i4e-gate-clean-red-preserved.txt` at SHA-256 `7a8eaaa310f3209e7f09f8050fb310637e18b62ffc5506e3059e07dbddd1d607` is correctly classified as a derivative of the missing ORCA scratch file. It is not the committed clean-RED capture `2f9aef0a...`.
- Redacted round-2 audit artifacts at `dfb33424...` and `40a8bd60...` are correctly classified as derivatives.
- The round-3 Gate receipt (`987ccf80...`), round-3 verdict (`8a723ac9...`), ORCA original scratch capture, and cownose-related records remain missing or inaccessible. They must not be replaced by derivatives or used to inherit a historical Gate verdict.

## 3. Task 5.3 historical-identity block — PASS

The recovered original capture and probe identities match the contract §1 references and the backup provenance is independently verified. The capture records baseline `352e4388e...`, and the recovered probe drives the real `publishBundleAttachments` publisher, covering the A1/A2 enumeration requirement.

This resolves the prior task 5.3 historical-identity block without requesting replacement qualification. Preserve every predicate and historical record. Do not claim a recovered round-3 Gate verdict, and do not carry the former missing-identity block forward. The overall closeout remains blocked by the independent DEP-COMPAT items below.

## 4. Active DEP-COMPAT P-06 — BLOCKED

- Active contract `docs/wp-l5-dep-compat-contract-v3.md` has SHA-256 `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64`.
- Active activation record `docs/contract-activation-dep-compat-2026-12-14.md` has SHA-256 `975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8`.
- v3.1 at `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782` is prospective and has no separate activation record.
- Active v3 §2.3 requires no theme-attributable `invalid`, `missing`, or `extraneous` diagnostic. §9 makes P-06 mandatory. §10 and §11 allow no unexecuted mandatory predicate and no `PASS_WITH_LIMITATIONS` route outside §2.2.
- The six npm records arise through `suntory-theme -> @tailwindcss/vite -> @tailwindcss/oxide -> optional @tailwindcss/oxide-wasm32-wasi`. On a theme-attributable reading, active P-06 does not permit conditional acceptance. A candidate-bound non-theme classification under §2.5 or an approved and separately activated narrow v3.2 delta is required.
- The v3.2 proposal at `/tmp/s154-dep-p06-gibbs/wp-l5-dep-compat-contract-delta-v3.2-proposal.md` has SHA-256 `d38f13743e523c18ef54d09e2cb280c55e30498dafeba7f1df902af1aa1b1171`. It is `PROPOSAL_ONLY` and not in force. This review neither accepts nor rejects it for the Owner.

## 5. Attribution, strict installs, and pnpm runtime — PASS / BLOCKED

- npm strict install exits 0. `evidence/npm-strict/npm-ls-all.json` (`28df3638...`) exits 0 and reports exactly six root `extraneous` records, with zero `invalid`, `missing`, `peerMissing`, or `overridden`. `package-lock.json` (`fbfd9964...`) marks the root records optional and the six nested copies optional and bundled. The theme chain attribution is established.
- pnpm strict install (`evidence/pnpm/install.stdout`, `03f350e9...`) exits 0. Official-registry `pnpm list --depth Infinity --json` (`88a70d2a...`) exits 0 with zero `invalid`, `missing`, `extraneous`, or `overridden` flags. Physical bundled copies under the optional oxide-wasm package match Table A.
- The fresh pnpm packed-consumer build at `/tmp/s154-dep-p06-godel/evidence/builds/pnpm/zh-default-root` exits 1. Its stderr (`485091f7...`) reports that `@takumi-rs/core` cannot load the native Linux binding and that the WASM fallback is missing. The native package directory and symlink exist in the installed consumer, so this is a genuine packed-consumer runtime failure, not merely an absent installed package. No causal link to the six npm records is established.

## 6. Owner condition and remaining blockers — BLOCKED

The Owner's condition of absence of a genuine dependency or runtime failure is **not satisfied**. The pnpm packed-consumer build exited 1 and did not complete a successful rendered MDX fixture. That blocker is independent of the six npm records and of any P-06 interpretation.

Remaining blockers:

1. Resolve P-06 attribution through a valid Owner determination under active v3 or an approved and activated candidate-bound v3.2 delta. Do not treat the proposal as active.
2. Obtain a successful pnpm packed-consumer build and the remaining pnpm base/default-locale and MDX evidence.
3. Preserve the missing/inaccessible round-3 Gate records as such. Do not inherit or reconstruct a Gate verdict.
4. Keep the recovered I4E primary identities and task 5.3 historical-identity resolution recorded without transferring a historical Gate PASS.

No final Gate Owner verdict is issued by this review.
