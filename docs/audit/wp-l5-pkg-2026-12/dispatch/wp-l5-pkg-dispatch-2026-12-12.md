# WP-L5-PKG implementation dispatch record — 2026-12-12

Recorded by GC after the Owner's explicit implementation authorization in the `WP-l5` room.
This record is coordination metadata; it does not modify the frozen contract bytes or the
binding record.

## 1. Owner authorization, verbatim (excerpt)

> **ISSUE_5_IMPLEMENTATION_DISPATCH: AUTHORIZED**
>
> Execute Suntory Issue #5, `WP-L5-PKG`, under Contract-Based Engineering (CBE).
>
> The approved frozen contract and its normative references are the authoritative execution
> specification. Do not recreate or redesign the SPEC, PLAN or acceptance contract.
> …
> Dispatch one accountable Contractor in a fresh session.
> …
> After delivery, dispatch one independent Gate Owner in a separate session.
> …
> One WP = One Gate: `WP-L5-PKG` ↔ `GATE-L5-PKG`.
> Exactly one accountable Contractor and one independent Gate Owner.
> …
> No additional gates, unnecessary abstraction or governance frameworks.
> No paid features.
> No public package publishing or production deployment.
> No unauthorized cleanup.
> …
> A gate PASS does not independently confer merge authority.

The full authorization is the room message of 2026-12-12 in group `WP-l5`.

## 2. Identity verification before dispatch

| Identity | Value | Verified by | Result |
|---|---|---|---|
| Contract sha256 | `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418` | `sha256sum dispatch/wp-l5-pkg-cbe-contract.md` | match |
| Approval record sha256 | `e234726bbdd28048b49fa8636e2a3fa06920c49792a80a0817291286053cab10` | `sha256sum dispatch/wp-l5-pkg-owner-approval-2026-12-12.md` | match |
| Contract status | `APPROVED` | `wp-l5-pkg-cbe-contract.json` `contract_status`, `owner_approval.approved_contract_sha256` | match |
| Baseline commit | `9c37b6258ca350638e06474e722e28f36b4157af` | `git ls-remote canonical refs/heads/dev`; `l5-pkg` HEAD | match |
| Baseline tree | `f48fefab99fc55d182f12afed500eda28428445d` | `git rev-parse HEAD^{tree}` in `l5-pkg` | match |
| Binding record | `wp-l5-pkg-baseline-2026-12-12-r3` | `workspace-binding/workspace-binding.v1.json` | match |
| Binding sha256 | `abb44699b0305113212a3a65e807f99cd2a3ad4cfedad948bc4c69d4473e0e54` | `sha256sum` | match |
| Worktree | `/home/ian/workspace/suntory-worktrees/l5-pkg` | exists, clean, branch `l5-pkg`, tracks `origin/dev` | ready |

No mismatch. Baseline drift check: remote `refs/heads/dev` still resolves to the baseline commit
at dispatch time.

## 3. Dispatch

- Item: Orca item 54 (WP-L5-PKG).
- Contractor: one supervised worker, runtime `cursor`, requested model `cursor/composer-2.5`,
  worktree `l5-pkg`. Fresh session; may use parallel subagents inside the WP with controlled
  write scopes and one consolidated delivery.
- Gate Owner: dispatched only after delivery, in a separate session and isolated verification
  workspace, under the sole gate `GATE-L5-PKG`. Must not modify the candidate product tree.
- State at dispatch: `ISSUE_5_CONTRACT: APPROVED`; `ISSUE_5_IMPLEMENTATION_DISPATCH: AUTHORIZED`;
  `GATE-L5-PKG: NOT_EVALUATED`.

## 4. Boundaries that remain in force

No `main` merge, no npm publication, no deployment, no lifecycle acceptance, no Issue #24
execution, no Firefly-Docs merge, no dependency version change, no new numbered WP or second
gate, no force-push, no change to accepted historical evidence or receipts, no unauthorized
cleanup. A gate PASS does not confer merge authority.

## 5. Result (2026-12-12)

- Implementation candidate: `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91`, tree
  `8f2cd208fe7dc60654cc6ee61c403b023862a6de`, branch `l5-pkg`, PR #127 (base `dev`, head candidate).
  15 commits on the frozen baseline `9c37b625`; baseline is an ancestor; remote `dev` unchanged.
- Packed artifact: `suntory-theme-6.17.0.tgz`, sha256
  `5f6eb8b7171addf63bca02d9f39ea02db0b15f316eb156146793fbc7a1881528`, 301 members; recomputed by GC
  and independently by the Gate Owner.
- Contractor receipt: `receipts/wp-l5-pkg-contractor-receipt-2026-12-12.json`, sha256 `92069741…`.
- **`GATE-L5-PKG`: PASS** — independent Gate Owner `dispatch:ctx_54dca3a5403e`, P-01…P-14 all
  executed and passed, receipt `receipts/wp-l5-pkg-gate-receipt-2026-12-12.json` (sha256 `807f1c51…`).
- Limitations recorded: P-09 uses a synthetic predecessor tarball; the P-14 git-archive repack
  reused the worktree `node_modules` via symlink after `devbox-install` refused at 96% disk (digest
  still matched); local verification on Node v24.22.3 only, with PR CI green on Node 22 and 24.
- No merge, publication or deployment performed. PR #127 remains open; integration is an Owner
  decision. Disk at closeout: root 95.41% used (5.4 GiB available), tmp quota 92.62% critical;
  no cleanup performed.
