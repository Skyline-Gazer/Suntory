# WP-L5-PKG round-3 bounded remediation — Contractor assignment (2026-12-12)

You are the **one accountable Contractor** for `WP-L5-PKG` round 3. Runtime is Owner-mandated:
Codex `gpt-6.3-astra`, High reasoning effort. No fallback, no Cursor substitution, no paid API,
no purchased credits. If the runtime/model is unavailable, stop and report the exact blocker.

Same work package, same sole gate `GATE-L5-PKG`. No new WP, no new Gate, no contract change.
The gate r2 verdict was **FAIL** at candidate `d50d7d117134b009dbb7ffde95f8ee243f136fa6`.
You remediate exactly the three failing predicates below and nothing else.

## 0. Frozen inputs (verify before you start)

- Contract: `/home/ian/workspace/suntory-continuity/dispatch/wp-l5-pkg-cbe-contract.md`,
  sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`. Read §2 E3–E5,
  §3.6, §5 P-04/P-12/P-13.
- Gate r2 receipt (findings, not instructions to copy blindly):
  `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r2.json`.
- Baseline `9c37b6258ca350638e06474e722e28f36b4157af`; current candidate
  `d50d7d117134b009dbb7ffde95f8ee243f136fa6`, tree `6e85cd8666fa1ba4ea75960aeec17cebe3bfba7a`.
- Worktree: `/home/ian/workspace/suntory-worktrees/l5-pkg`, branch `l5-pkg`, clean at the
  current candidate. `git fetch canonical l5-pkg` first and assert HEAD and tree. Do not touch
  `l5-pkg-gate` or any other worktree.
- Scratch: `/home/ian/workspace/l5-pkg-scratch/r3/` (create it). Export `TMPDIR`, `TMP`,
  `TEMP` there. No substantial data in `/tmp`, `/var/tmp` or `/dev/shm`. Run `devbox-disk-check`
  first; reuse the worktree's existing `node_modules`; installs only through `devbox-install` if
  truly needed. Do not clean anything outside your own `r3/` scratch.

## 1. P-12 — quoted `draft`/`private` frontmatter keys leak protected attachments

Gate observation (verbatim): "F-29 and F-30 canonical cases fixed. Quoted private and draft keys
still publish protected attachments in both consumers. … Both quoted-key builds incorrectly
returned 0."

GC independently reproduced the mechanism at `d50d7d1`: `readFrontmatterFields` in
`src/integration/attachment-publisher.ts` matches only unquoted keys (`^([A-Za-z][A-Za-z0-9_]*):`),
so `"draft": true` and `'private': true` are skipped, `isProtectedPost` sees no visibility key,
and the bundle's attachments are published while the post itself is a draft/private entry.

Required:
1. Reproduce first at `d50d7d1` (RED) with fixtures that publish protected bytes: at minimum
   `"draft": true`, `'private': true`, and `draft : true` (space before the colon). Record the
   planned/copied destinations and the exit code.
2. Fix the visibility classification so any frontmatter line that YAML resolves to `draft` or
   `private` is honored. `yaml` is already a direct runtime dependency (used by
   `defaultYamlParse` in `src/integration/index.ts`); thread that parser into the publisher rather
   than adding a second resolution path or a new dependency. Fail closed: parse error, non-mapping
   frontmatter, or a visibility value that is not a boolean → protected. `false` → public.
   Keep `noindex`/`unlisted` publishing (direct-URL contract) and keep the existing
   route-slug/lang behavior identical.
3. Cover at least: quoted keys (both quote styles), space before colon, anchors/aliases
   (`private: *off`), explicit tags (`!!bool false`), flow mapping, duplicate keys, block scalar
   value, `draft: "true"` (string → protected), `draft: false` / `private: false` (public),
   no visibility key (public). Do not over-block a legitimate public bundle.
4. Verify through the **packed artifact** under both npm and pnpm consumers, as the gate did:
   quoted-key fixtures must fail closed or copy zero protected bytes; a public control still
   publishes; the two round-2 E5 cases (cross-bundle symlink, nested protected bundle) still fail
   with `ATTACHMENT_PROTECTED_SOURCE`; same-bundle, ordinary nested directory, public-to-public
   symlink and nested public child still publish exactly as before.
5. Keep one source of truth: tests import the shipped module (`src/lib/attachment-containment.ts`
   / `src/integration/attachment-publisher.ts`), no duplicate copy, and the fix must be present in
   the bundled `package/dist/integration/index.js` of the packed tarball.

## 2. P-13 — existing empty content root warns, then the build fails on /about

Gate observation (verbatim): "Existing empty directory warned then failed on /about under both
managers. Explicit allowEmptyContent worked."

Contract §3.6/OD-PKG-05: missing content root → error unless `allowEmptyContent`; **empty root →
warning**. The build currently emits `CONTENT_ROOT_EMPTY` and then `/about` throws
`About page content not found` because the about route is injected whenever `allowEmptyContent` is
false. The route-skip list (`about.astro`, `friends.astro`, `guestbook.astro`) is gated on
`allowEmptyContent` only.

Required:
1. Reproduce (RED): existing empty content directory, no `allowEmptyContent`, packed package,
   npm and pnpm consumers → `CONTENT_ROOT_EMPTY` warning then build exit non-zero on `/about`.
2. Fix so an existing empty content root (no `.md`/`.mdx`) warns and the build **completes**, for
   the same three optional routes, without changing behavior for a non-empty root and without
   changing the missing-root `allowEmptyContent` behavior. Keep `CONTENT_ROOT_MISSING` an error.
3. GREEN: the same fixtures build successfully under npm and pnpm with the warning present; a
   non-empty-root control builds unchanged; missing-root with `allowEmptyContent: true` still
   builds; missing root without it still fails with `CONTENT_ROOT_MISSING`.
4. Do not disable content validation, do not skip routes that a non-empty site needs, and do not
   invent a new diagnostic code.

## 3. P-04 — redundant direct `@iconify/utils` dependency

Gate observation (verbatim): "Theme directly declares @iconify/utils without importing it. Only
astro-icon and its dependencies need it. A control with that declaration removed and hoisting
disabled for that name built 20 pages."

GC confirmed: `package.json` declares `@iconify/utils ^3.1.7`; no theme source imports it;
`astro-icon@1.2.0` declares `@iconify/utils ^3.1.4` itself.

Required:
1. Remove the redundant direct declaration from `dependencies` and update `pnpm-lock.yaml` with a
   scripted proof that no other version or resolution changed (stop and report if anything else
   moves).
2. Verify: manifest audit; `pnpm install --frozen-lockfile` consistency; a packed consumer build
   with hoisting disabled for `@iconify/utils` still resolves it through `astro-icon` and builds;
   no adapter declaration added; `yaml` stays declared (it is used).
3. Do not remove any other dependency; do not add dependencies.

## 4. TDD and evidence

- Genuine RED at `d50d7d1` for each of the three findings (capture command, output, exit code,
  and the leaked/failed artifact), then GREEN after the fix. The test must exercise the shipped
  code path; a test that passes before the fix is not RED.
- Keep the existing suite intact (no weakening, no deletion); add the new cases.
- Produce:
  - new candidate commit and tree on branch `l5-pkg`, pushed to `canonical`; PR #127 head must be
    that commit (no merge, no force-push, no branch-protection or CI bypass);
  - `npm pack` from the clean candidate: tarball path, sha256, member count, and sha256 of
    `package/dist/integration/index.js`;
  - RED/GREEN transcripts, packed-consumer npm and pnpm logs for P-12 and P-13, dependency audit
    and lockfile-diff proof for P-04;
  - full test suite result;
  - receipt: `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-remediation-2026-12-12-r3.json`
    with the claims above, exact commands, exit codes, artifact digests and limitations.
- Verify every digest you report against the file on disk before reporting it.

## 5. Prohibitions

- No contract amendment, no new WP/Gate/REV, no scope beyond P-04/P-12/P-13, no unrelated
  refactor, no test weakening, no dependency additions, no model fallback, no paid services.
- No merge, publication, deployment or Stage-2 admission; PR #127 stays on HOLD.
- No GitHub writes other than pushing your commits to `l5-pkg` (the PR updates itself); no PR
  comment, review, label or merge. No edits outside the candidate tree and your `r3/` scratch.

## 6. Report back

Candidate commit/tree; per finding: RED evidence, fix, GREEN evidence, packed-consumer result;
tarball sha256 and member count; member digest; test totals; lockfile proof; receipt path; anything
that prevents a clean revalidation or that you could not verify. State plainly if a mandatory
step could not be executed.
