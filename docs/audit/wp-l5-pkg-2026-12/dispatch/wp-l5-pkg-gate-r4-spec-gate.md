# Independent Gate Owner assignment — GATE-L5-PKG revalidation r4 (2026-12-12)

You are the **one independent Gate Owner** for `GATE-L5-PKG`. You did not implement this work and you
must not modify the candidate product tree. You issue one consolidated verdict. Runtime: cursor +
composer-2.5 (Owner switch). No other agent, no paid services.

## 0. Scope

- Work package `WP-L5-PKG`; sole gate `GATE-L5-PKG`. No new gate, WP, REV or review role.
- Frozen contract: `/home/ian/workspace/suntory-continuity/dispatch/wp-l5-pkg-cbe-contract.md`,
  sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`. Verify it before use.
- **Owner scope amendment (normative for this round)**:
  `/home/ian/workspace/suntory-continuity/dispatch/wp-l5-pkg-contract-delta-r2-2026-12-12.md`,
  sha256 `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3`; the same file is
  committed at `docs/wp-l5-pkg-contract-delta-r2.md` in the candidate and must be byte-identical.
- Baseline `9c37b6258ca350638e06474e722e28f36b4157af`; superseded candidates `19793cd0a` (rejected),
  `d50d7d1` (FAIL P-04/P-12/P-13), `05396d4` (r3 PASS, historical, **not inherited**); **r4 candidate
  `7b216e8a431c7d76054b84134e8e5c3474acc5ff`, tree `6d1c8ecfcc19b1afa012ce2547964feed3d7faa5`**,
  branch `l5-pkg`, PR #127 (base `dev`).
- Read: the contract §2 E3–E5, §3.3, §3.6, §5 P-01…P-14, §10–§11, §14–§15; the delta in full; the r3
  gate receipt and the r4 Contractor receipt
  `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-remediation-2026-12-12-r4.json`
  (claims to verify, never evidence).

## 1. Workspace (fail closed)

- Worktree `/home/ian/orca/workspaces/Suntory/l5-pkg-gate`, branch `l5-pkg-gate`.
  `git fetch canonical l5-pkg`, then check out `7b216e8a431c7d76054b84134e8e5c3474acc5ff` detached.
  Assert `git rev-parse HEAD` and `HEAD^{tree}` = `6d1c8ecf…`; record both. Confirm it equals
  canonical `refs/heads/l5-pkg` and the PR head.
- Do not commit, amend, push or edit the candidate tree. Scratch only under
  `/home/ian/workspace/l5-pkg-gate-scratch/gate-r4/`; export `TMPDIR`, `TMP`, `TEMP` there.
- `devbox-disk-check` first. Root was 84.33% and `/tmp` quota 92.62% (critical) at dispatch: keep all
  substantial data under the `/home` scratch, never `/tmp`. Reuse the worktree's dependency trees;
  installs only through `devbox-install`. Do not clean anything outside `gate-r4/`. If capacity
  prevents a mandatory check, mark it BLOCKED and the verdict cannot be PASS.

## 2. The amendment you are gating (verbatim from the delta)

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

### Amended acceptance predicates (delta §5)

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

## 3. Frozen predicates P-01…P-14 (verbatim from contract §5)

Every predicate states its fixture, expected result, the negative condition that must also be demonstrated, the
evidence required, and what a failure means. `PASS` requires every predicate to have actually executed; an unexpected
skip is a failure, not a pass.

| ID | Predicate | Fixture / input | Expected | Negative condition | Evidence | Failure means |
|---|---|---|---|---|---|---|
| P-01 | Tarball membership | `npm pack` of the candidate | every required member present (built entry points and schemas, source `.astro`/CSS, declarations, metadata); `starter/**` and every excluded path absent | a prohibited path (a dev source, a test, `.env*`, `public/gallery/**`, `docs/`, `starter/**`) is added to the fixture tree and must be absent from the tarball | `npm pack --dry-run --json` inventory + a path-by-path assertion script | boundary violated |
| P-02 | Export surface | consumer project with the **packed tarball installed**, importing each allowed subpath | each allowed subpath resolves and evaluates from the installed package | each undeclared subpath (e.g. `suntory-theme/src/integration/config-schema.ts`) fails to resolve; the `exports` keys equal the approved set exactly, so a retained legacy alias (`./integration`, `./config/public`) also fails | import matrix output | public API leak, missing export, or a frozen internal name |
| P-03 | No install-time scripts | packed `package.json`; clean install with scripts observable | no `preinstall`/`postinstall`/`prepare`; no script executes | a fixture package with a `postinstall` marker must be caught by the same check | install log + manifest assertion | supply-chain defect |
| P-04 | Dependency classification and deploy adapter | packed manifest **and tarball inventory**, across every declaration mechanism | runtime deps only what the theme imports; Astro/Svelte peer; `sharp`/`@astrojs/check`/`typescript` optional peer; **no deploy adapter declared in `dependencies`, `optionalDependencies`, `peerDependencies`, `peerDependenciesMeta` or `bundledDependencies`/`bundleDependencies`, and none present in the tarball inventory** (no vendored or `files`-included copy); starter default output is `static`; npm and pnpm resolve | remove an optional peer from the fixture and confirm the documented diagnostic, not a crash; each of these must fail the audit: the adapter added to `dependencies`, added to `optionalDependencies`, added to `bundledDependencies` with a bundled copy, and a vendored copy added to the packed tree; a consumer fixture that installs its own adapter must still build | manifest audit table + `npm pack --dry-run --json` inventory + install logs | consumer install broken, deployment imposed on the consumer, or the adapter shipped |
| P-05 | Clean npm consumer install | empty dir with no pre-existing build artifact and no workspace link, `npm install <tarball>` with **no deployment adapter installed**, then build | build succeeds from the packed artifact | install with the source linked instead must be rejected as evidence, not substituted | command transcript, exit codes | C1/C3 unproven |
| P-06 | Clean pnpm consumer install | empty dir with no pre-existing build artifact and no workspace link, `pnpm add <tarball>` with **no deployment adapter installed**, then build | build succeeds | same substitution control | command transcript, exit codes | C1 unproven |
| P-07 | Starter | in-repo `starter/` built against the **packed tarball** | a new consumer site builds with no theme-internal knowledge, consuming the theme only through its declared exports, and the starter documents how a consumer installs and configures its own deployment adapter | a starter import of an undeclared deep path must fail, and a path requiring an edit inside `node_modules` must fail | build transcript | C4 unproven |
| P-08 | Author-data boundary | consumer tree with content, config, data, public | upgrade modifies none of them | a deliberately conflicting file must produce a diagnostic, not a silent overwrite | before/after `git status` and hashes | D1 violated |
| P-09 | Upgrade / rollback preservation | consumer at version N, upgrade to N+1, roll back | user-tree hash identical at all three points, npm and pnpm | a file changed by the upgrade must be caught | hash transcripts | D3/D4 violated |
| P-10 | Config-root resolution | consumer build run from an unrelated cwd | resolves the site root correctly | a run from a directory containing a decoy `suntory.config.yaml` must not read the decoy | transcript | C6 violated |
| P-11 | Base path | consumer build with `BASE_URL=/blog/` | robots, rss, atom, sitemap, Pagefind and discovery `<link>`s are base-aware | a root-locked URL must fail the check | build output grep + assertions | C7/C8 violated |
| P-12 | Retained-contract regressions | the existing security and visibility fixtures, run through the packed package | visibility predicate, legacy `password` fail-closed, `public/gallery/**` guard, default-deny projection and attachment containment all fire | each must fail closed on its own bad fixture | control transcripts | E3–E5 violated |
| P-13 | Diagnostics | fixtures for each §3.6 condition, including a removed key and an unknown key | exact code, severity and message class, **and** the resulting build behaviour: unknown key fails the build, removed key warns with an actionable migration hint (naming the replacement or the step) and does not change runtime behaviour; the recognized-removed set is grounded in the approved config contract, with no invented mapping | an unknown key must not be silently stripped, and a removed key must not silently take effect; a key that is neither documented nor removed must be treated as unknown | control transcripts plus build exit status | B8/B9/D5 violated |
| P-14 | Provenance | `scripts/check-asset-provenance.mjs` over the tarball inventory | green for every shipped asset | an unlicensed asset added to the fixture must fail | audit output | A7 violated |

§3.6 (verbatim): Content side (determinate, SPEC a.3): unknown frontmatter key → error; duplicate
`storageId`/route/URL → error naming both paths; missing `declaredId` on a feed-eligible post → error
(`OUT-0342` family, exit 2); duplicate percent-decoded `(declaredId, locale)` → error
(`OUT-0342`/`OUT-0414`, exit 5); missing bundle asset → error; missing content root → error unless
`allowEmptyContent`; empty root → warning; deprecated alias → warning. Config side: see OD-PKG-05.

E3 (verbatim): R9–R11 consumer, runtime, content, trust and visibility contracts — visibility predicate implemented
(WP-10), must hold through the package. E4: Public-content eligibility and secret boundary; default-deny projection —
no secret may reach a consumer's client graph. E5: Attachment and asset containment (realpath, traversal, symlink) —
must hold when the walker runs from the package.

The consolidated result is one verdict from the sole Gate Owner. There is no partial gate and no "pass with
limitations" for a failed predicate that a consumer could act on.

## 4. Focus for this round (execute independently, do not inherit)

1. **Legacy `private`.** Packed package, npm and pnpm: plain, quoted key (`"private": true`, `'private': true`),
   YAML alias, explicit tag, explicit `false`, and `private` with a non-boolean value. Each must fail the build with a
   diagnostic naming file and field, and leave zero content and attachment bytes in the output. Confirm the schema
   path and the publisher path both reject. Confirm the migration text differs for `false`.
2. **`devPrivatePreview`.** Packed package: build with the key present emits the recognized removed-key warning
   (exact code), the build completes, no preview route/byte appears, and no `preview.private` field exists in the
   projection. Unknown key still fails; a non-removed unknown key is not silently stripped.
3. **Route identity.** Packed package: a public nested bundle with a non-default `lang` and a page-relative
   attachment link — the link must resolve at the page's actual route; the same for a top-level localized bundle and a
   default-locale nested bundle and a declared `slug`. No locale-prefixed attachment destination unless the page route
   itself has that prefix. Collision key still distinguishes locales.
4. **Classification.** `index.markdown` bundle publishes nothing and produces no route; `index.md`/`index.mdx` behave
   as bundles; a `.markdown` file inside a bundle is not treated as an attachment.
5. **Visibility source.** No repository-native YAML parser shim decides post visibility; the shipped code uses Astro's
   frontmatter parsing and the single routability predicate; a disagreement fails closed. Verify the bundled
   `package/dist/integration/index.js` contains the fix and not the removed shim.
6. **Draft preview.** In a development build a draft is previewable and its attachments are visible; in a production
   build it emits zero content and attachment bytes. `unlisted` renders at its URL but is absent from listings, feeds,
   sitemap and LLM surfaces; `noindex` renders and lists but is absent from sitemap/feeds/LLM surfaces.
7. **Retained controls.** Legacy encryption keys still rejected; containment positive and negative cases; collision;
   stale-output safety; author content unchanged (`git status` in the consumer tree); `package.json` `private: true`
   intact.
8. **Contract delta.** `git show 7b216e8a4:docs/wp-l5-pkg-contract-delta-r2.md` sha256 must be `883ba11c…`.

## 5. Required CI

Confirm every required check at `7b216e8a431c7d76054b84134e8e5c3474acc5ff` is green. At dispatch the checks were
starting (`Astro Check/Build Node 22/24`, `audit`, `quality` in progress; Vercel success). Wait and re-check within
your budget; do not accept checks from another SHA. Report each check by name, status and conclusion.

## 6. Verdict and receipt

One consolidated verdict: `PASS`, `PASS_WITH_LIMITATIONS` (only where the frozen contract and the delta permit the
recorded limitations and every mandatory condition holds), or `FAIL`. A gate PASS confers no merge authority; PR #127
remains on HOLD.

Write outside the repository:
- `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r4.json`
- `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-gate-summary-2026-12-12-r4.md`

with candidate commit/tree, your own tarball sha256 and member count, per-predicate fixture/command/output/exit,
negative controls and their observed failures, the eight focus checks, CI per check, limitations, findings and your
session identity. Do not modify earlier receipts, the Contractor receipt or accepted evidence.

## 7. Prohibitions

No GitHub writes of any kind (no comment, review, label, merge, branch update); no merge, publication, deployment,
version bump, dependency-version change or Stage-2. No edits to the candidate tree, contract, delta, receipts or
accepted evidence; no new gate/WP/REV. No force-push, CI or branch-protection bypass, paid services, custom adapters,
or model fallback.

## 8. Report back to GC

Verdict; candidate/tree; your tarball sha256 and members; the eight focus checks; the complete P-01…P-14 table; CI
per check; limitations; receipt path; anything that prevents a PASS. State plainly if a mandatory predicate could not
be executed.
