# WP-L5-PKG r4 — continuation on cursor + composer-2.5 (Owner runtime switch)

You are the **one accountable Contractor** for `WP-L5-PKG` r4. The Owner has switched the runtime to
**cursor + composer-2.5**; the previous Codex session stopped on its account usage limit. Continue
the same work package and the same candidate. Do not discard or rewrite what is already delivered.

## 0. State you inherit (verify, do not assume)

- Worktree `/home/ian/workspace/suntory-worktrees/l5-pkg`, branch `l5-pkg`, clean.
- Local tip `7b216e8a431c7d76054b84134e8e5c3474acc5ff`, tree
  `6d1c8ecfcc19b1afa012ce2547964feed3d7faa5`; parent `05396d4`.
- **Not pushed**: canonical `refs/heads/l5-pkg` is still `05396d44385501714beb5bfa99c4a67bb0a6e6a6`.
- No receipt yet at `suntory-continuity/receipts/wp-l5-pkg-remediation-2026-12-12-r4.json`.
- The commit already contains the product changes, docs and the delta at
  `docs/wp-l5-pkg-contract-delta-r2.md` (blob sha256 must be
  `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3`). Confirm with
  `git show 7b216e8a4:docs/wp-l5-pkg-contract-delta-r2.md | sha256sum`.
- Normative documents and the full assignment:
  `/home/ian/.orca/chat-scratch/694f1bbc69cebe83897441d61aaf5c27/wp-l5-pkg-r4-contractor-spec.md`
  and the delta at
  `/home/ian/workspace/suntory-continuity/dispatch/wp-l5-pkg-contract-delta-r2-2026-12-12.md`.
  Read both before acting; every requirement there still binds.
- Scratch: `/home/ian/workspace/l5-pkg-scratch/r4/` already holds the previous session's logs
  and fixtures. Reuse them where they are still valid; re-run anything you rely on. `TMPDIR`, `TMP`,
  `TEMP` point there. `devbox-disk-check` first; root was 84.33% at the switch. Do not clean
  anything outside `r4/`.

## 1. What remains

1. Finish the verification that was interrupted: packed-artifact npm and pnpm consumers for the
   amended behavior — legacy `private` rejection (plain, quoted key, alias, tag, explicit `false`),
   `devPrivatePreview` removed-key warning with no runtime effect, draft dev preview versus zero
   production bytes, unlisted/noindex per-surface semantics, nested and localized attachment route
   resolution, `.markdown` bundles publishing nothing, protected/escaping/colliding sources still
   fail-closed, author content unchanged, `package.json` `private: true` intact. Re-run any step
   whose transcript you cannot reproduce from the delivered tree.
2. Confirm the RED evidence was captured against `05396d4` for each item (legacy private acceptance
   or publication, `devPrivatePreview` accepted without warning, attachment route mismatch and
   orphan `.markdown` bytes, visibility source). A test that passes at `05396d4` is not RED; if a
   genuine RED was not captured, say so in the receipt rather than inventing one.
3. Run the full suite and the repository-native build once more on the final tree; record totals.
4. If any check fails, fix it in additional commits on the same branch; keep the delta file
   byte-identical and do not weaken tests.
5. `npm pack` from the clean candidate; record tarball path, sha256, member count and
   `package/dist/integration/index.js` sha256, each recomputed from disk.
6. Write the receipt
   `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-remediation-2026-12-12-r4.json`
   with per-item RED/GREEN commands, outputs, exit codes, digests, test totals, limitations and the
   Firefly-Docs follow-up list.
7. Push `l5-pkg` to `canonical` (fast-forward, no force). PR #127 updates itself; do not comment,
   review, label or merge.

## 2. Prohibitions (unchanged)

No contract edit of the frozen base document; no historical receipt rewrite; no new WP/Gate/REV; no
scope beyond the delta; no test weakening; no dependency-version change; no new runtime dependency;
no fallback beyond the Owner's cursor switch; no paid services. No merge, publication, deployment,
version bump or Stage-2 admission; PR #127 stays on HOLD. No edits outside the candidate tree and
`r4/` scratch.

## 3. Report back

Final candidate commit/tree and remote head; what you re-ran versus reused; per-item RED and GREEN
evidence; packed npm and pnpm results; tarball sha256 and members; integration digest; test totals;
receipt path; anything you could not reproduce or verify. State plainly if a mandatory step could
not be executed.
