# B2-W4-SP05 Verification Report — RSS/Atom Stable URN Identity & Feed Collisions (`poc.7.tgz`)

- **Executed at (UTC)**: 2026-12-06T14:34:35.312Z
- **Base Commit**: `45aa07481ea0df21d04dd5ea98ef17d13d396f09` (`origin/qualification/r2-qpkg-poc7`)
- **Target Artifact**: `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.7.tgz`
- **Tarball SHA-256**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` (49050 bytes)
- **Result**: **PASS** (15/15 passed, 0 failed)
- **Round-1 Inheritance**: None (0% — all probes executed empirically in `/tmp` against installed immutable `poc.7.tgz`)

## Scope Covered

- **OUT-0389**: RSS `<guid isPermaLink="false">` and Atom `<id>` emit RFC 8141 E-R2-002 v1.1 URNs (`urn:post:<id>:<locale>`).
- **OUT-0408**: Slug rename updates `<link>` while keeping RSS `<guid>` and Atom `<id>` byte-identical.
- **OUT-0409**: Cross-locale feed isolation with locale-scoped URNs (`:en` vs `:ja`).
- **OUT-0414**: Same-locale exact and percent-encoding-equivalent URN collisions fail closed with `FEED_URN_COLLISION`.
- **OUT-0049 Conflict History Preserved**: Prior Round-1 URL-based GUIDs broke feed reader deduplication across slug/domain renames; resolved via E-R2-002 v1.1 (THEB-40 accepted) requiring explicit frontmatter `id:`, rejecting legacy `declaredId:` fallback, forbidding URL-based GUIDs, and enforcing `isPermaLink="false"`.
- **Negative Controls**: 10 explicit fail-closed negative controls (`sp05-neg-01` through `sp05-neg-10`).

## Empirical Assertions

| Assertion ID | Status | Detail |
|---|---|---|
| `sp05-tarball-integrity` | **PASS** | poc.7.tgz verified sha256=361ea113b984 size=49050B |
| `sp05-out-0389-rss-atom-urn-identity` | **PASS** | en(3) & ja(2) feed items emit E-R2-002 urn:post:<id>:<locale> in RSS <guid isPermaLink="false"> and Atom <id> |
| `sp05-out-0408-slug-rename-stability` | **PASS** | slug rename identity-one -> identity-two updated <link> while keeping RSS <guid> and Atom <id> = urn:post:stable-identity:en (OUT-0408) |
| `sp05-out-0409-locale-scoped-isolation` | **PASS** | en and ja feeds strictly isolated with locale-suffixed URNs (OUT-0409) |
| `sp05-out-0049-conflict-history-preserved` | **PASS** | E-R2-002 v1.1 (THEB-40) resolution of OUT-0049 verified: explicit id only, legacy declaredId ignored, URN replaces URL GUID |
| `sp05-neg-01-missing-explicit-id` | **PASS** | feed-eligible post without id: rejected with FEED_DECLARED_ID_MISSING |
| `sp05-neg-02-legacy-declaredId-rejected` | **PASS** | legacy declaredId: without explicit id: rejected with FEED_DECLARED_ID_MISSING |
| `sp05-neg-03-whitespace-only-id` | **PASS** | whitespace-only id rejected with FEED_DECLARED_ID_MISSING |
| `sp05-neg-04-surrounding-whitespace-id` | **PASS** | surrounding whitespace in id rejected with FEED_URN_INVALID (declaredId_has_surrounding_whitespace) |
| `sp05-neg-05-unescaped-colon-id` | **PASS** | unescaped colon in id rejected with FEED_URN_INVALID (unescaped_colon_in_declaredId) |
| `sp05-neg-06-invalid-percent-encoding` | **PASS** | invalid percent encoding bad%2Gid rejected with FEED_URN_INVALID (invalid_pct_encoding_in_declaredId) |
| `sp05-neg-07-forbidden-chars-in-id` | **PASS** | forbidden unencoded chars (' ', '?') in id rejected with FEED_URN_INVALID |
| `sp05-neg-08-same-locale-exact-collision` | **PASS** | same-locale exact id collision rejected with FEED_URN_COLLISION (OUT-0414) |
| `sp05-neg-09-pct-equivalence-collision` | **PASS** | percent-encoding equivalence collision (item%2Fone vs item%2fone) rejected with FEED_URN_COLLISION (OUT-0414) |
| `sp05-neg-10-nonpublic-excluded-from-feeds` | **PASS** | all 6 non-public states (draft/private/unlisted/noindex/scheduled/expired) absent from en+ja RSS and Atom feeds |
