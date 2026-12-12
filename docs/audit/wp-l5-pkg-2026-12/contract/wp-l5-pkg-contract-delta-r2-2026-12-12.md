# WP-L5-PKG — Owner scope amendment and contract delta r2 (2026-12-12)

| Field | Value |
|---|---|
| Delta version | `wp-l5-pkg-cbe-contract-delta-r2-2026-12-12` |
| Base frozen contract | `dispatch/wp-l5-pkg-cbe-contract.md`, sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418` — unchanged, not rewritten |
| Product baseline | `dev` @ `9c37b6258ca350638e06474e722e28f36b4157af`, tree `f48fefab99fc55d182f12afed500eda28428445d` |
| Superseded candidate | `05396d44385501714beb5bfa99c4a67bb0a6e6a6` (r3 gate PASS; no longer the acceptance object once the amendment lands) |
| Work package / Gate | `WP-L5-PKG` / `GATE-L5-PKG` — one each, unchanged |
| Issued | 2026-12-12 |
| Authority | Owner Decision — Remove Private Article Status and Complete WP-L5-PKG (room message `b46baac1-4030-4d28-9b77-d3ae601498f8`), APPROVED here |
| Status | Scope amendment approved; implementation and independent revalidation pending |

This delta amends the acceptance basis for `WP-L5-PKG` only. It does not rewrite the frozen contract, the SPEC, the
PLAN, any historical receipt or any archived record. Where this delta and the frozen contract differ, this delta
governs for `WP-L5-PKG` after the Owner approval quoted in §1.

---

## 1. Owner decision (verbatim, normative excerpt)

> **AUTHORIZED. Execute immediately under Contract-Based Engineering.**
>
> ## 1. Explicit product scope amendment
>
> REMOVE the article-level `private` publication status and `devPrivatePreview` configuration, including any associated
> preview or runtime behavior.
>
> KEEP the approved semantics of `draft`, `unlisted`, and `noindex`.
>
> Article encryption, password protection and decryption remain removed.
>
> No replacement privacy feature, compatibility alias or automatic migration mechanism.
>
> This removal applies only to the article publication status. Preserve npm `package.json` `private: true`, server-only
> configuration boundaries, credential protection, language-level private members and unrelated security controls.
>
> ## 4. Removal and migration safety
>
> Remove the supported `private` article field, its default, public types, configuration, preview behavior and obsolete
> conditional branches.
>
> Retain only the minimum legacy rejection logic necessary to prevent accidental publication.
>
> Any resolved top-level legacy `private` frontmatter key, regardless of value, must fail closed with an actionable
> file-and-field diagnostic before public output is emitted.
>
> For previously private articles, suggest explicit author-controlled migration to `draft: true`. For `private: false`,
> suggest manual removal of the obsolete field.
>
> Do not automatically mutate, move, delete or publish author-owned content.
>
> Treat `devPrivatePreview` as a recognized removed configuration key under the existing P-13 diagnostic policy:
> actionable warning, no runtime effect, no privacy preview.
>
> Preserve the existing rejection of legacy encryption fields.
>
> ## 5. Complete the outstanding r4 remediation
>
> Fix the confirmed or independently reproduced in-contract attachment defects:
>
> - Repository-native YAML parser shim incorrectly used for post-frontmatter visibility.
> - Nested bundle attachment destination and actual route identity mismatch.
> - Bundle classification inconsistent with supported content extensions.
>
> Derive the correction from authoritative content and route contracts.
>
> Preserve valid attachment behavior, locale identity, lexical and realpath containment, collision protection and
> stale-output safety.
>
> Use the existing canonical visibility implementation. Do not introduce parallel policy systems or unnecessary
> abstraction.
>
> Update affected Suntory documentation, including obsolete encryption instructions. Identify necessary Firefly-Docs
> follow-up, but do not modify or merge another repository without authorization.
>
> ## 6. TDD and independent acceptance
>
> Use genuine RED/GREEN tests. … Require a fresh independent execution of all amended P-01 through P-14 predicates
> against the exact new candidate and tarball. No inherited PASS. No weakened retained predicate. Required CI must be
> green.
>
> ## 7. Closeout
>
> Archive the Owner Decision, versioned contract delta, implementation evidence and independent Gate receipt under the
> existing audit-and-analysis policy. … PR #127 remains on HOLD pending final Owner integration authorization.

---

## 2. Scope mapping against the named normative references

The original decision records (OD-03, OD-07, ICR-OD-16, ICR-OD-05) are historical and are **not** rewritten. Their
current normative expression in the candidate is the code and comments cited below; this delta records the amendment
against them.

| Reference | Current normative expression (candidate) | Amendment |
|---|---|---|
| `OD-03` (canonical public discovery predicate) | `isPubliclyListed` in `src/utils/content-utils.ts`; `src/collections.ts`; `src/integration/theme-sitemap.mjs`; `src/pages/posts/[...slug].astro` | Remove `private` from the status set. `draft`, `unlisted`, `noindex` keep their approved semantics exactly. One canonical predicate remains the only visibility implementation. |
| `ICR-OD-16` (canonical publication visibility) | same sites, plus `src/plugins/remark-wiki-link.js` `isHiddenMeta` and `src/integration/public-projection.ts` | Same removal; the parallel raw-frontmatter visibility check must not re-introduce a second policy. Legacy `private` is rejected, not interpreted. |
| `OD-07` (dev-only preview configuration, as named by the Owner) | `devPrivatePreview` in `src/integration/config-schema.ts`, `src/integration/public-projection.ts` (`preview.private`), `SuntoryConfig` type, generated schema/type output, docs | Remove the configuration, its default, its public type, its projection and every conditional branch. It becomes a recognized removed key: actionable warning, no runtime effect, no privacy preview. |
| `ICR-OD-05=A` (Leaf Page Bundle attachment publication) | `src/integration/attachment-publisher.ts`, `src/lib/attachment-containment.ts`, `src/integration/index.ts` build wiring | Destination must equal the article's actual route identity; bundle classification must equal the collection's supported content extensions; visibility must come from the canonical implementation, not a repository-native YAML shim. Containment, collision and stale-output protections are unchanged. |
| `SPEC` a.2/a.3, Issue #15/#19, E3–E5, P-04/P-12/P-13 | frozen contract rows and predicates | Amended only as stated in §3–§4; every other clause is unchanged. |

---

## 3. SPEC delta

### 3.1 Article publication statuses

The supported status set is exactly `draft`, `unlisted`, `noindex`. `private` is not a supported article status.

- `draft`: unchanged approved semantics. Development preview only where already approved; production emits zero public
  content bytes and zero attachment bytes.
- `unlisted`: unchanged; direct URL renders, excluded from listings/feeds/indexes.
- `noindex`: unchanged; renders and appears in on-site listings, excluded from sitemap/feeds/LLM surfaces.
- `private`: removed. No replacement status, alias, default, compatibility mode or automatic migration.

### 3.2 Legacy `private` rejection (minimum, fail-closed)

- Any resolved top-level `private` frontmatter key, **regardless of value**, fails the build before public output is
  emitted, with an actionable diagnostic naming the file and the field.
- The diagnostic distinguishes the migration step: a value that previously meant private (including `true`, quoted
  keys, YAML aliases, tags and any non-`false` resolved value) suggests explicit author migration to `draft: true`;
  an explicit resolved `false` suggests manual removal of the obsolete field.
- The publisher must also refuse to publish any bytes for a bundle carrying the legacy key (defense in depth), and the
  content schema must reject it. Neither path may silently strip, coerce, ignore or auto-migrate the key.
- Author-owned content is never mutated, moved, deleted or published by the build.

### 3.3 Configuration

- `devPrivatePreview` is removed from the config schema, the `SuntoryConfig` type, the public projection
  (`preview.private`), generated schema/type output and docs.
- It is a recognized removed key under the existing P-13 policy: an actionable warning naming the key, its removal and
  the migration step (delete it; drafts are development-previewed through `draft`), with no runtime effect and no
  privacy preview. It must not be treated as an unknown key, and it must not silently take effect.
- Unknown configuration keys still fail. The removed-key set remains grounded in the approved configuration contract;
  no new mapping is invented.

### 3.4 Encryption

Article encryption, password protection and decryption remain removed. The existing rejection of legacy `password`,
`passwordHint` and `encrypted` frontmatter is preserved unchanged. Documentation that still describes encryption is
obsolete and must be corrected.

### 3.5 Attachment publication (in-contract corrections)

1. **Visibility source.** Post-frontmatter visibility for attachment publication must use the canonical content
   frontmatter parsing and the single canonical visibility predicate. The repository-native YAML parser shim
   (`src/integration/yaml-parser.ts` and its `.pnpm`/repository fallback path) must not decide post visibility. Where
   the integration cannot consume schema-parsed entries, it must derive visibility with the same parser semantics and
   predicate as the content layer; disagreement fails closed (protected).
2. **Route identity.** The output destination must be `posts/<routeSlug>/<reference>`, where `<routeSlug>` is exactly
   the slug `src/pages/posts/[...slug].astro` uses (`removeFileExtension(entry.id)`; entry id is the declared `slug`
   or the file path relative to the collection base minus the extension and a trailing `/index`). A nested bundle's
   slug includes its nested path. A page-relative attachment reference must resolve to the published file. Locale
   identity is preserved in the collision key and diagnostics; it must not be added to the destination path in a way
   that breaks the page-relative URL.
3. **Classification.** A leaf bundle is a directory whose index file is `index.md` or `index.mdx` — exactly the
   collection's supported extensions (`**/*.{md,mdx}`). `.markdown` is not a supported content extension and must not
   be classified as a bundle or produce attachment output. Markdown files are never attachments.
4. **Preserved behavior.** Same-bundle and ordinary nested-directory attachments, public-to-public references,
   lexical and realpath containment, external-root rejection, cross-bundle/nested protected-source rejection,
   collision protection, missing-file rejection, output-collision protection and stale-output safety are unchanged.

---

## 4. PLAN delta

Affected work items (write scope extended only for these):

- Content schema and types: `src/collections.ts` (remove `private`; add legacy rejection; keep encryption rejection).
- Canonical visibility: `src/utils/content-utils.ts`, `src/pages/posts/[...slug].astro`, `src/pages/posts/[...slug].md.ts`,
  `src/integration/theme-sitemap.mjs`, `src/plugins/remark-wiki-link.js`, `src/components/**` where the status is
  branched, `src/components/features/PublicationSurfaces.spec.ts`.
- Configuration: `src/integration/config-schema.ts`, `src/integration/public-projection.ts`, generated schema/type
  output, `src/integration/index.ts` (removed-key warning).
- Attachments: `src/integration/attachment-publisher.ts`, `src/lib/attachment-containment.ts`,
  `src/integration/yaml-parser.ts` (remove or replace), `src/integration/index.ts` wiring.
- Tests: `scripts/attachment-containment.test.mjs`, `scripts/config-schema.test.mjs`, `scripts/config-defaults.test.mjs`,
  `scripts/package-boundary.test.mjs`, security/publication suites and any test asserting `private` or
  `devPrivatePreview`.
- Documentation: `docs/content-guide.md`, `docs/features.md`, `docs/upgrade.md`, `docs/configuration.md`,
  `docs/README.md`, `README.md`, `docs/ci.md` and any other doc describing `private`, `devPrivatePreview` or
  encryption.
- The contract delta itself is committed in the candidate tree in the same commit as the implementation
  (repository documentation), and archived separately.

Out of scope: another repository (including Firefly-Docs; identify the follow-up only), dependency-version changes,
main merge, npm publication, deployment, version bump, Stage-2 admission.

---

## 5. Amended acceptance predicates (delta to §5 of the frozen contract)

P-01, P-02, P-03, P-05–P-11, P-14 are unchanged. P-04 is unchanged and still governs dependency classification and the
adapter. The amended predicates are:

**P-12 — Retained-contract regressions (amended).** In addition to the frozen P-12 clause, the packed package must
show: legacy `private` frontmatter — plain, quoted key, YAML alias, explicit tag and explicit `false` — is rejected
with the actionable file-and-field diagnostic and zero protected bytes; legacy encryption keys remain rejected;
`draft` emits zero public content and attachment bytes in production and retains its approved development preview;
`unlisted` and `noindex` keep their per-surface semantics; a public nested bundle's page-relative attachment link
resolves to the published file; a localized post's attachment resolves at its actual route; `.markdown` bundles are
not classified and publish nothing; protected, escaping and colliding attachment sources remain fail-closed.

**P-13 — Diagnostics (amended).** In addition to the frozen P-13 clause, `devPrivatePreview` produces the recognized
removed-key warning with an actionable migration step, no runtime effect and no privacy preview; unknown keys still
fail; the empty-root, missing-root, alias, removed-key and unknown-key behaviors recorded at the r3 gate are
preserved. Legacy `private` rejection is a build error with the exact file and field, distinct from the config
removed-key warning.

Every other predicate keeps its frozen text and evidence requirements. A PASS is one consolidated verdict from the
sole independent Gate Owner against the exact new candidate, tree and tarball, with all required CI green at that
commit. No historical PASS is inherited.

---

## 6. Roles, runtime and sequencing

- One WP `WP-L5-PKG`; one Gate `GATE-L5-PKG`; exactly one accountable Contractor; exactly one independent Gate Owner.
  No new WP, Gate, review stage or approval layer.
- Runtime: Codex + `gpt-6.3-astra`, High reasoning effort, for the Contractor and the independent Gate Owner, in
  separate fresh sessions. Native subagents are permitted inside the Contractor scope. No silent fallback, no paid
  API usage, no Cursor substitution.
- The Contractor implements and delivers one candidate commit/tree and one tarball with RED/GREEN evidence and a
  receipt. The Gate Owner then executes the full amended P-01–P-14 independently against that exact candidate and
  tarball, confirms required CI, and issues one verdict.
- The previous r3 PASS at `05396d4` is historical and is not inherited.

---

## 7. Closeout

Archive under the existing `audit-and-analysis` policy: this Owner decision, this delta (with its sha256), the
Contractor receipt and evidence, the independent Gate receipt and summary, and the candidate/tarball digests. The
archive remains append-only; historical documents and receipts are preserved byte-identically.

Return one consolidated result: scope mapping, candidate SHA/tree, tarball SHA256, RED/GREEN evidence, the complete
Gate verdict, required CI, merge-readiness recommendation, and the Firefly-Docs follow-up. PR #127 remains on HOLD
pending final Owner integration authorization.
