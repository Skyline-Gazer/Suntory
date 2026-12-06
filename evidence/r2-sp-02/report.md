# B2-W4-SP02 Verification Report — Content Model, Schema & Attachment Containment (`poc.7.tgz`)

- **Executed at (UTC)**: 2026-12-06T14:33:54.726Z
- **Base Commit**: `45aa07481ea0df21d04dd5ea98ef17d13d396f09` (`origin/qualification/r2-qpkg-poc7`)
- **Target Artifact**: `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.7.tgz`
- **Tarball SHA-256**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` (49050 bytes)
- **Result**: **PASS** (12/12 passed, 0 failed)
- **Round-1 Inheritance**: None (0% — all probes executed empirically in `/tmp` against installed immutable `poc.7.tgz`)

## Scope Covered

- **Content Model & Schema**: `postSchema` (including explicit `attachments: string[]`) and `pageSchema` strictness, `declaredId` derivation strictly from explicit `id`.
- **OUT-0342**: Explicit frontmatter `id:` enforcement for feed-eligible posts and same-locale `id` collision rejection (`FEED_DECLARED_ID_MISSING`, `FEED_URN_COLLISION`).
- **ICR-OD-05 Option A**: Leaf-bundle-only attachment containment and byte-identical publishing under the post output directory.
- **OUT-0368 / OUT-0369 / OUT-0371 / OUT-0373**: Private/draft attachment suppression and fail-closed rejection of parent traversal, absolute paths, percent-encoded traversal, escaping symlinks, non-bundle attachments, and missing files.

## Empirical Assertions

| Assertion ID | Status | Detail |
|---|---|---|
| `sp02-tarball-integrity` | **PASS** | poc.7.tgz verified sha256=361ea113b984 size=49050B |
| `sp02-post-schema-contract` | **PASS** | postSchema accepts explicit attachments & maps declaredId=id; strictObject rejects unknown keys |
| `sp02-out-0342-explicit-id-required` | **PASS** | unreconciled consumer (missing id / legacy declaredId) rejected with FEED_DECLARED_ID_MISSING (OUT-0342) |
| `sp02-out-0342-id-collision` | **PASS** | same-locale duplicate id: hello rejected with FEED_URN_COLLISION (cross-locale en+ja hello allowed in baseline) |
| `sp02-icr-od-05-leaf-bundle-publish` | **PASS** | leaf bundle attachments chart.svg & photo.png published byte-identically to dist/posts/bundle-demo/ |
| `sp02-out-0368-private-draft-attachment-containment` | **PASS** | private and draft leaf-bundle attachments excluded from dist/ in production build (OUT-0368) |
| `sp02-neg-out-0369-parent-traversal` | **PASS** | parent traversal ../outside.txt rejected fail-closed (OUT-0369) |
| `sp02-neg-out-0371-absolute-path` | **PASS** | absolute attachment path /etc/hosts rejected fail-closed (OUT-0371) |
| `sp02-neg-out-0373-percent-encoded-traversal` | **PASS** | percent-encoded traversal %2e%2e/outside.txt rejected fail-closed (OUT-0373) |
| `sp02-neg-escaping-symlink` | **PASS** | escaping symlink inside leaf bundle rejected fail-closed |
| `sp02-neg-non-bundle-attachment` | **PASS** | non-leaf-bundle post declaring attachments rejected fail-closed (ICR-OD-05 Option A) |
| `sp02-neg-missing-attachment-file` | **PASS** | missing referenced attachment ./does-not-exist.png rejected fail-closed |
