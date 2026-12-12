# Independent Gate Owner assignment — GATE-L5-PKG revalidation (2026-12-12, r3)

You are the **one independent Gate Owner** for `GATE-L5-PKG`. You did not implement this work and
you must not modify the candidate product tree. You issue one consolidated verdict for the gate.
Runtime is Owner-mandated: Codex `gpt-6.3-astra`, High reasoning effort. No fallback.

## 0. Scope

- Work package `WP-L5-PKG`; sole gate `GATE-L5-PKG`. No new gate, WP or review role.
- Frozen contract: `/home/ian/workspace/suntory-continuity/dispatch/wp-l5-pkg-cbe-contract.md`,
  sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`. Verify before use.
- Baseline `9c37b6258ca350638e06474e722e28f36b4157af`; original candidate `19793cd0a` (rejected);
  round-2 candidate `d50d7d1` (FAIL: P-04, P-12, P-13); **round-3 candidate
  `05396d44385501714beb5bfa99c4a67bb0a6e6a6`, tree `6e4b2d32eba89433e0127ed5e5bb0ea739f0d07f`**,
  branch `l5-pkg`, PR #127 (base `dev`).
- Read: the contract (§2 E3–E5, §3.3, §3.6, §5 P-01…P-14, §10–§11, §14–§15), the round-2 gate
  receipt `receipts/wp-l5-pkg-gate-receipt-2026-12-12-r2.json` (its three findings are what round 3
  remediates — verify them, do not inherit the verdict), the round-3 remediation receipt
  `receipts/wp-l5-pkg-remediation-2026-12-12-r3.json` (claims to verify, not evidence), and the
  historical PASS receipt (do not inherit it).

## 1. Workspace (fail closed)

- Worktree: `/home/ian/orca/workspaces/Suntory/l5-pkg-gate`, branch `l5-pkg-gate`.
- `git fetch canonical l5-pkg`, then check out `05396d44385501714beb5bfa99c4a67bb0a6e6a6` detached
  in your own worktree. Assert `git rev-parse HEAD` and `HEAD^{tree}` = `6e4b2d32…`; record both.
- Do not commit, amend, push or edit the candidate tree. Scratch only under
  `/home/ian/workspace/l5-pkg-gate-scratch/gate-r3/`; export `TMPDIR`, `TMP`, `TEMP` there.
- `devbox-disk-check` first. If capacity prevents a mandatory check, mark it BLOCKED and the
  overall verdict cannot be PASS; never skip silently. Reuse the worktree's existing dependency
  trees; installs only through `devbox-install`. Do not clean anything outside `gate-r3/`.
- The round-2 scratch dependency trees were removed after that gate finished; its logs, receipts
  and digests remain. Do not rely on them as re-runnable fixtures.

## 2. Verify the three round-3 fixes (your own fixtures, packed package)

1. **P-12 quoted visibility keys.** Reproduce the leak at `d50d7d1` (fresh scratch worktree from
   your clone) with a public bundle whose frontmatter is `"draft": true` and separately
   `'private': true`: the attachment is planned and copied. Then at `05396d4` confirm through the
   packed artifact under **both npm and pnpm** consumers that the same fixtures copy zero protected
   bytes and the build does not publish them. Also exercise: space before colon (`draft : true`),
   `draft: "true"` (string → protected), anchors/aliases resolving to false (public), explicit
   `!!bool false` (public), flow mapping, duplicate keys, `draft: false` (public), and a public
   control. Fail-closed means no protected bytes anywhere in consumer output, not just a non-zero
   exit.
2. **P-13 existing empty content root.** At `05396d4`, packed package, npm and pnpm: an existing
   empty content directory (no `allowEmptyContent`) emits `CONTENT_ROOT_EMPTY` and the build
   completes. Controls: non-empty root unchanged; missing root without `allowEmptyContent` fails
   with `CONTENT_ROOT_MISSING`; missing root with `allowEmptyContent: true` builds.
3. **P-04 dependency classification.** At `05396d4`: `package.json` no longer declares
   `@iconify/utils`; `pnpm-lock.yaml` has no other version/resolution change; a packed consumer
   build with hoisting disabled for that name still resolves it through `astro-icon` and builds;
   `yaml` remains declared and used; no deploy adapter in any declaration mechanism or in the
   tarball inventory.
4. Confirm the round-2 E5 fixes are intact: cross-bundle symlink and nested protected bundle fail
   with `ATTACHMENT_PROTECTED_SOURCE`; same-bundle, ordinary nested directory, public-to-public
   symlink and nested public child still publish; external-root symlink still fails with
   `ATTACHMENT_SYMLINK_ESCAPE`. Verify actual output bytes and paths.

## 3. Full gate at the new candidate

Independently execute **P-01 through P-14** against `05396d4`, as the contract defines them. Do not
treat P-04/P-12/P-13 alone as sufficient and do not reuse any historical PASS. At minimum:

- your own `npm pack` at the candidate; record tarball sha256, member count and the
  `package/dist/integration/index.js` digest; confirm the containment and YAML visibility code ship
  in the bundled dist;
- clean `npm` and `pnpm` consumer installs in isolated directories (no workspace link, no
  pre-existing build output); starter build against the packed tarball; upgrade/rollback hashes;
  config-root and base-path checks; diagnostics; provenance audit over the tarball inventory;
- the retained security/visibility fixtures (E3–E5) and the containment positive/negative cases
  through the packed package;
- negative controls must fail for their intended predicate; record the observed failure;
- reuse test infrastructure and fixtures, not historical verdicts; preserve existing
  evidence-backed dispositions of nonblocking findings; do not reopen unrelated findings without
  new material evidence.

Treat the remediation receipt's recorded limitations as claims to check: the red final lacked dist
prerequisites before `prepack`; a stale `@iconify/utils 3.1.8` edge appeared in a scratch pnpm
consumer lock; npm emitted an existing `@astrojs/mdx` peer warning. Confirm none of these masks a
real failure and that the delivered lock and tarball are clean.

## 4. Required CI

Confirm every required check at `05396d44385501714beb5bfa99c4a67bb0a6e6a6` is green. If a check is
still running (at dispatch time "Astro Build for Node.js 22" was IN_PROGRESS), wait and re-check
within your budget; do not accept checks from another SHA. Report each check by name, status and
conclusion.

## 5. Verdict and receipt

Issue **one** consolidated verdict: `PASS`, `PASS_WITH_LIMITATIONS` (only if the frozen contract
permits the recorded limitations and every mandatory condition holds), or `FAIL`. A gate PASS does
not confer merge authority; PR #127 remains on HOLD.

Write outside the repository:
- `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r3.json`
- `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-gate-summary-2026-12-12-r3.md`

with candidate commit/tree, your tarball sha256 and members, per-predicate fixture/command/output/
exit, negative controls and observed failures, the three fix verifications, CI results,
limitations, findings and your session identity. Do not modify earlier gate receipts, the
Contractor receipts or any accepted evidence.

## 6. Prohibitions

- No GitHub writes (no PR comment, review, label, merge, branch update), no merge, publication or
  deployment.
- No edits to the candidate tree, contract, receipts, binding or accepted evidence; no new
  gate/WP/REV.
- No force-push, CI or branch-protection bypass, paid services, custom adapters or model fallback.

## 7. Report back to GC

Verdict; candidate/tree; your tarball sha256 and member count; the three fix verifications; the
complete P-01…P-14 table; CI per check; limitations; receipt path; anything that prevents a PASS.
State plainly if a mandatory predicate could not be executed.
