# WP-L5-PKG r4 — Owner scope amendment and attachment corrections — Contractor assignment

You are the **one accountable Contractor** for `WP-L5-PKG` r4. Runtime is Owner-mandated: Codex
`gpt-6.3-astra`, High reasoning effort. No fallback, no Cursor substitution, no paid API.

Same work package and sole gate: `WP-L5-PKG` / `GATE-L5-PKG`. No new WP, Gate, review stage or
approval layer. The previous r3 PASS at `05396d4` is historical and is not inherited.

## 0. Normative documents (read before acting)

- Frozen base contract: `/home/ian/workspace/suntory-continuity/dispatch/wp-l5-pkg-cbe-contract.md`,
  sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`. Unchanged; do not edit.
- **Owner scope-amendment delta (normative for this round)**:
  `/home/ian/workspace/suntory-continuity/dispatch/wp-l5-pkg-contract-delta-r2-2026-12-12.md`,
  sha256 `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3`. Read it in full. It
  is the amended SPEC, PLAN and acceptance basis for this round.
- Owner decision quoted in that delta (room message `b46baac1-4030-4d28-9b77-d3ae601498f8`).
- Current candidate: `05396d44385501714beb5bfa99c4a67bb0a6e6a6`, tree
  `6e4b2d32eba89433e0127ed5e5bb0ea739f0d07f`, branch `l5-pkg`, PR #127.
- Worktree: `/home/ian/workspace/suntory-worktrees/l5-pkg`, clean at the current candidate.
  `git fetch canonical l5-pkg`; assert HEAD and tree. Do not touch `l5-pkg-gate` or any other worktree.
- Scratch: `/home/ian/workspace/l5-pkg-scratch/r4/` (create it). Export `TMPDIR`, `TMP`, `TEMP`
  there. `devbox-disk-check` first; reuse the worktree's `node_modules`; installs only through
  `devbox-install`. Do not clean anything outside `r4/`.

## 1. Required product changes

### 1.1 Remove the article `private` publication status (delta §3.1–3.2)

- Remove the supported `private` article field, its default, public types, schema entry, every
  visibility/preview branch, and its documentation. Sites include at least: `src/collections.ts`
  (`PostData` and schema), `src/utils/content-utils.ts` (`isPubliclyListed` and comments),
  `src/pages/posts/[...slug].astro`, `src/pages/posts/[...slug].md.ts`, `src/integration/theme-sitemap.mjs`,
  `src/plugins/remark-wiki-link.js` (`isHiddenMeta`), `src/integration/public-projection.ts`, and tests
  that assert `private`.
- Keep `draft`, `unlisted`, `noindex` semantics exactly. Keep `package.json` `private: true`, the
  server-only boundaries, credential protection and unrelated language-level private members.
- Add minimum legacy rejection: any resolved top-level `private` frontmatter key, regardless of value,
  fails the build before public output with an actionable file-and-field diagnostic. For values that
  meant private (including `true`, quoted keys, aliases, tags, any non-`false`) suggest explicit
  migration to `draft: true`; for resolved `false` suggest manual removal. No auto-mutation. The
  attachment publisher must also refuse to publish bytes for a bundle carrying the key.
- Preserve the existing legacy encryption rejection (`password`, `passwordHint`, `encrypted`).

### 1.2 Remove `devPrivatePreview` (delta §3.3)

- Remove it from `src/integration/config-schema.ts`, `SuntoryConfig`, `src/integration/public-projection.ts`
  (`preview.private`), generated schema/type output and docs.
- Treat it as a recognized removed configuration key under the existing P-13 policy: actionable
  warning naming the key, its removal and the migration step; no runtime effect; no privacy preview.
  It must not error as unknown and must not silently take effect.

### 1.3 Attachment correction 1 — visibility source (delta §3.5.1)

The current `src/integration/yaml-parser.ts` is a repository-native YAML parser shim (createRequire
with a `.pnpm` repository fallback) and the attachment publisher uses it to decide post-frontmatter
visibility. Replace it with the canonical content frontmatter parsing and the single canonical
visibility predicate. Do not introduce a second policy. Where the integration cannot consume
schema-parsed entries, derive visibility with the same parser semantics and predicate as the content
layer; disagreement fails closed (protected). No repository-native parser fallback path.

### 1.4 Attachment correction 2 — route identity (delta §3.5.2)

GC reproduced at the current candidate, packed consumer: a public nested bundle
`content/posts/group/chapter/index.md` with `lang: zh-CN` and `note.bin` publishes the file to
`dist/posts/zh-cn/group/chapter/note.bin`, while the page is `dist/posts/group/chapter/index.html`
and links `href="note.bin"` → `/posts/group/chapter/note.bin`, which does not exist. The same
mismatch occurs for a top-level localized bundle. Default-locale nested bundles currently match.

Make the destination equal the article's actual route identity: `posts/<routeSlug>/<reference>`
where `<routeSlug>` is exactly the slug `src/pages/posts/[...slug].astro` uses
(`removeFileExtension(entry.id)`; entry id = declared `slug` or path relative to the collection base
minus extension and trailing `/index`). Preserve locale identity in the collision key and
diagnostics without breaking the page-relative URL. Keep lexical/realpath containment, collision
protection and stale-output safety.

### 1.5 Attachment correction 3 — classification (delta §3.5.3)

GC reproduced: `content/posts/mdtest/index.markdown` with `note.bin` publishes
`dist/posts/mdtest/note.bin`, but the collection glob is `**/*.{md,mdx}` so no route/page exists.
Classify leaf bundles with exactly the collection's supported extensions (`index.md`, `index.mdx`);
`.markdown` is not supported and must publish nothing. Markdown files are never attachments.

### 1.6 Documentation

Update `docs/content-guide.md` (including the obsolete encryption sections), `docs/features.md`,
`docs/upgrade.md`, `docs/configuration.md`, `docs/README.md`, `README.md`, `docs/ci.md` and any other
doc describing `private`, `devPrivatePreview` or encryption. Identify necessary Firefly-Docs
follow-up in the receipt; do not modify or merge another repository.

### 1.7 Contract delta in the tree

Commit the delta byte-identically at `docs/wp-l5-pkg-contract-delta-r2.md` in the **same commit** as
the implementation (repository documentation). Its sha256 must be `883ba11c…` as above.

## 2. TDD and evidence (genuine RED at `05396d4`, then GREEN)

For each item, capture command, output, exit code and the observable failure at the current
candidate before the fix:
1. legacy `private` plain, quoted key, alias, tag and explicit `false`: currently accepted/hidden or
   published instead of rejected; `devPrivatePreview` currently accepted without the removed-key
   warning.
2. visibility shim: a test that fails at the current candidate and demonstrates the shim is used for
   post visibility / resolves a repository-native parser; after the fix the canonical path is used
   and disagreement fails closed. If a genuine RED cannot be constructed, report that as a finding;
   do not fabricate one.
3. route identity: the packed-consumer nested+localized and top-level+localized fixtures above;
   page-relative link resolves to the published file after the fix.
4. classification: the `.markdown` fixture publishes nothing and creates no route after the fix.
5. `private: false` on a public bundle publishes nothing and fails with the actionable diagnostic.

Also verify through the packed artifact under both npm and pnpm consumers:
- ordinary articles and attachments publish correctly; a public nested bundle's link resolves;
- drafts emit zero public content and attachment bytes in production and keep the approved dev
  preview; unlisted and noindex keep their per-surface semantics;
- legacy private and encryption inputs are rejected without public disclosure;
- protected, escaping and colliding attachment sources remain fail-closed;
- author-owned content unchanged; package publication protection enabled.

## 3. Deliverables

- New candidate commit and tree on `l5-pkg`, pushed to `canonical`; PR #127 head updates; no merge,
  no force-push, no CI or branch-protection bypass.
- `npm pack` from the clean candidate: tarball path, sha256, member count, `package/dist/integration/index.js`
  sha256.
- RED/GREEN transcripts, packed npm and pnpm logs, full test suite result, lockfile proof if it changes
  (no dependency-version change; no new runtime dependency — if the canonical parser cannot be used
  without one, stop and report instead of adding it).
- Receipt: `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-remediation-2026-12-12-r4.json`
  with every claim, command, exit code, digest and limitation, and the Firefly-Docs follow-up list.
- Verify every digest against the file on disk before reporting it.

## 4. Prohibitions

- No contract edit of the frozen base document, no historical receipt rewrite, no new WP/Gate/REV,
  no scope beyond the delta, no test weakening, no dependency-version change, no new runtime
  dependency, no model fallback, no paid services.
- No main merge, publication, deployment, version bump or Stage-2 admission; PR #127 stays on HOLD.
- No GitHub writes other than pushing commits to `l5-pkg`; no PR comment, review, label or merge.
  No edits outside the candidate tree and `r4/` scratch.

## 5. Report back

Candidate commit/tree; per item: RED evidence, fix, GREEN evidence, packed-consumer result; tarball
sha256 and members; member digest; test totals; docs changed; Firefly-Docs follow-up; receipt path;
anything that prevents a clean revalidation. State plainly if a mandatory step could not be executed.
