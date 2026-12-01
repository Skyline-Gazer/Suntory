# Shared PoC Disposable Candidates — C0 / C1 / C2 (2026-12-01)

- **Status: CANDIDATE_ARTIFACTS_REVIEW_READY**

- Branch: `research/shared-poc-candidates`
- Independent worktree: `/home/ian/workspace/Suntory-shared-poc`
- Candidate root: `poc/shared-poc/`
- Frozen research: `2d3be761df75c10dbc72c2dbb0c8573941d47c70`
- Product baseline: `9df2a1a2ebe895c277ea267434476acff7758fd6`
- Authority: Issue #15 comment `7298974845` (AUTH-02/03/04, with AUTH-01/05/06/08 context)

> **SUPERSEDED by the closeout correction:** `docs/analysis/2026-12-01-shared-poc-candidates-closeout.md`.
> This file is the historical first delivery; its artifact versions and some candidate claims were corrected.

> This is disposable PoC construction, not product implementation. No candidate code was merged
> into `dev`/`main`, no package was published, no product file was modified, and no C3 or downstream
> acceptance gate was executed. Candidate evidence is not security acceptance.

---

## 1. Governance inputs and the rules applied

Read in full from the frozen research and the authorized delta:

| Input | Content used |
|---|---|
| `docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv` | Q-PKG row: C0/C1 general; C2 only for SP-08 |
| `docs/evidence/2026-11-30-scope-closeout-p4-b/integrated-authorization-ledger.tsv` | AUTH-02→AUTH-03→AUTH-04 prerequisites |
| `docs/evidence/2026-11-30-scope-closeout-p4-e/effective-dependency-model.tsv` | E011–E015: C0→C1→C2; no reverse edges |
| `docs/evidence/2026-11-30-scope-closeout-p4-e/effective-dependency-nodes.tsv` | `C0-AVAIL`, `C1-AVAIL`, `C2-AVAIL`, `Q-PKG` |
| `docs/evidence/2026-11-30-scope-closeout-p4-d/authorization-ledger.tsv` | AUTH-02/03/04 scope |
| Issue #15 comment `7298974845` | Owner authorization delta |
| `research/integrated-cross-review` → `shared-poc-protocol.md` | Artifact classes, provenance, isolation, gate definitions |

Rules carried into the construction:

1. **C1 is the general readiness artifact.** C1 availability is the prerequisite for SP-01..SP-12;
   C2 is required only for SP-08 and must not block independent C1-based experiments.
2. **Q-PKG C1 readiness is not SP-01 acceptance.** C1 existing with provenance and actual packed
   installation is readiness; SP-01 PASS would require the full install/init/packaging gate controls.
3. **Q-FIXTURE is separate and not satisfied here.** The candidate fixture set is a minimal contract
   set, not the frozen Q-FIXTURE tree.
4. **Q-SP is independent of C0/C1/C2.** No scanner qualification is executed or claimed.
5. **Authorization, readiness, execution and acceptance stay distinct.** This delivery performs
   AUTH-02/03/04 artifact construction only; it does not execute SP-01..SP-12.

---

## 2. C0 — the smallest viable candidate architecture

C0 is a fresh candidate tree, not a product branch:

```text
poc/shared-poc/
  theme/                    # candidate package source, packed as C1
    index.js                # Astro integration: injectRoute + config virtual module
    src/collections.js      # consumer-owned content.config.ts factories
    src/lifecycle.js        # one eligibility filter for every surface
    src/content-tree.js     # build-time duplicate/reserved/symlink/legacy fail-closed
    src/routes/             # HTML + sitemap/RSS/Atom/llms/mirror endpoints
    bin/cli.mjs             # validate CLI (exit 0/2/64)
  consumer/                 # user-owned content, config, content.config.ts, one user page
  fixtures/                 # negative fixtures
  c2/overrides/             # only the files C2 changes
  scripts/                  # build and verification recipes
  artifacts/                # immutable tarballs + provenance
```

### 2.1 Separation and native mechanisms

| Concern | Owner | Mechanism |
|---|---|---|
| Content (`content/posts`, `content/pages`, `content/data`) | Consumer | Astro content collections + native `glob()`/`file()` loaders |
| Config (`astro.config.mjs` options) | Consumer | Astro config; theme validates at `astro:config:setup` |
| Collection wiring (`src/content.config.ts`) | Consumer | Imports `postsCollection()` / `pagesCollection()` from the package |
| Routes, layouts, feeds, exports | Theme package | Astro integration `injectRoute` for every surface |
| Build-time config access | Theme | Vite virtual module `suntory-theme:config` (no file reads of theme-owned config) |
| Static output | Astro | `prerender: true`; no server runtime, no client framework |

The package contains no content, no consumer fixtures and no `dist`. The tarball whitelist and
`private: true` are enforced; see `SEC-R11-12` in §5.

### 2.2 Candidate interfaces that exercise the frozen contracts

| Contract area | Candidate interface | Exercised by |
|---|---|---|
| SP-01 package boundary | `exports`, `files`, `peerDependencies`, `engines`, no lifecycle scripts | C1 tarball boundary checks |
| SP-02 content/schema | strict post/page schemas; duplicate/reserved/symlink/legacy build checks; CLI | negative builds, CLI exit 2 |
| SP-03 i18n identity | locale-root ids; `translationKey`; hreflang pairs; solo locale has no fake alternate | C1 assertions |
| SP-04 routing/taxonomy | per-locale post, tag, archive (paginated) and page routes; canonical | C1 assertions |
| SP-05 sitemap/feed/SEO | per-locale sitemap, RSS, Atom; canonical/hreflang; robots meta | C1 assertions |
| SP-06 LLM export | per-locale `llms.txt`, `llms-full.txt`, Markdown mirrors | C1 assertions |
| SP-07 determinism | static output; two builds byte-identical | `c1-determinism.diff` |
| SP-08 upgrade/rollback | C2 removed-key diagnostic; user-file hash invariance | C2 assertions |
| SP-09 runtime | native MPA HTML; no client router, no decrypt replay | built HTML |
| SP-10 security | title-only protected cards; no body in any export; legacy fail-closed | secret scan, negative builds |
| SP-11 a11y/perf | minimal semantic HTML only; **not measured** | gap, §6 |
| SP-12 diagnostics | config/content diagnostics; CLI 0/2/64; unknown key fatal | negative logs |

### 2.3 Candidate choices that remain unapproved

These are recorded as candidate choices, not decisions:

- **Locale layout (ICR-OD-02 OPEN):** every locale is URL-prefixed (`/en/...`, `/ja/...`); `/`
  redirects to the default locale with a base-aware 301.
- **Config format (ICR-OD-01 OPEN):** options passed to the integration in `astro.config.mjs`;
  no `suntory.config.*` file format is claimed.
- **Taxonomy identity (R5):** tags are per-locale slugs; shared cross-locale term identity is not
  implemented.
- **LLM export policy (OD-03/OD-04 OPEN):** `noindex` content is present in `llms.txt`/mirrors
  (listed) but excluded from the sitemap; protected content is title-only in `llms.txt` and absent
  from `llms-full.txt`/mirrors.
- **Archive pagination:** page 1 only in the sitemap; later pages are self-canonical but not listed.
- **No client router:** Swup/ClientRouter/View Transitions are absent; SP-09's four-router
  comparison is C3 and out of scope.

---

## 3. C1 — primary immutable tarball

Built only from the committed C0 source; `build-c1.sh` refuses a dirty theme tree.

| Field | Value |
|---|---|
| Package | `suntory-theme@0.0.0-poc.1` |
| Tarball | `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.1.tgz` |
| SHA-256 | `b4389b4f6968dce41160699435dca31b02cf2d76215a09a9a12b57a727afcc22` |
| Bytes | 11062 |
| Source commit | `a4cabba1bdbd84672bfb83279ec074281f176e78` (theme tree identical to C0 `cd57417d`) |
| Source tree SHA | `c423da002d23eac5210bf34b615fb21b29a7e9db` |
| Package manifest SHA-256 | `fb127e95c15fea70a87991f97148b83ce70d6650c309046a61a9df96552ca230` |
| Build command | `npm pack --json --pack-destination artifacts` |
| Runtime dependencies | none |
| Peer dependency | `astro ^7.4.13` |
| Engines | `node >=22.23.4` |
| Packed entries | 24; `index.js`, `index.d.ts`, `src/**`, `bin/cli.mjs`, `package.json` |
| npm lockfile SHA-256 | `f1479b4a2928f515b30fac5b22fd8d072902ed0a4c6f3e4da5d4d9ccd45c3fa6` |
| pnpm lockfile SHA-256 | `979137d445426401412b8b0d6bda7976f86c26fb9a13e5e06e57889bd540b5f9` |

Toolchain: Node `24.22.3`, npm `11.19.1`, Astro `7.4.13`; packed-consumer pnpm `10.34.9`
(the theme build shell resolved pnpm `12.23.0`; see `environment.json`).


Every install used the absolute tarball path in a fresh directory; no workspace link, no symlink
substitution. `node_modules/suntory-theme` was asserted not to be a symlink.

| Check | Result |
|---|---|
| npm install (C1 tarball + `astro@7.4.13`) | PASS |
| `astro build` | PASS (20 pages, 36 dist files; npm and pnpm file sets identical) |
| `astro check` | PASS (0 errors) |
| pnpm install + build | PASS (pnpm 10.34.9) |
| npm vs pnpm output file set | identical |
| Root base `/` | PASS |
| Subpath base `/blog/` | PASS (canonical, sitemap, feeds, llms, 301 all base-prefixed) |
| Two consecutive builds | byte-identical (`c1-determinism.diff` empty) |
| Protected body/secret scan | no occurrence in `dist` |
| Legacy encrypted fixture | build fails `LEGACY_ENCRYPTED_FAIL_CLOSED`, no artifact |
| Duplicate id fixture | build fails `CONTENT_DUPLICATE_ID` |
| Reserved slug fixture | build fails `CONTENT_RESERVED_SLUG` |
| Unknown config key | build fails `CONFIG_UNKNOWN_KEY` |
| Missing `site` | build fails `CONFIG_SITE_REQUIRED` |
| Unknown frontmatter key | build fails `InvalidContentEntryDataError` |
| CLI clean / legacy / duplicate / reserved / bad args | exit `0 / 2 / 2 / 2 / 64` |

Gate summary: **`C1_GATE: PASS (89 checks)`** — `verification/c1-assertions.tsv`.

### 3.2 Q-PKG C1 readiness

**Q-PKG-C1 readiness: READY (candidate artifact only).**

- C1 exists, is immutable for this run, and has recorded source SHA, tree SHA, manifest hash,
  tarball listing, tarball SHA-256, toolchain and build command.
- A real packed consumer installs and builds with both npm and pnpm, at root and `/blog/`.
- This is **not** SP-01 acceptance: init behavior, `--force` backup, lifecycle-script rejection,
  missing-peer diagnostics, and the full packaging gate controls were not executed.

---

## 4. C2 — second immutable version for upgrade/rollback only

C2 is derived from C1 plus the declared overlay; it never replaces C1.

| Deliberate difference | C1 | C2 |
|---|---|---|
| Version | `0.0.0-poc.1` | `0.0.0-poc.2` |
| `pageSize` config key | deprecated alias + warning | removed; `CONFIG_REMOVED_KEY` migration diagnostic |
| `feedLimit` config key | absent | optional integer 1..100, default 20; caps RSS/Atom |
| Routes/content/schema | — | unchanged |

| Field | Value |
|---|---|
| Tarball | `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.2.tgz` |
| SHA-256 | `8fbe7bf879bc16739b35a109186803029a483fab3284d5435ea81269a3d26484` |
| Bytes | 11084 |
| Source commit | `a4cabba1bdbd84672bfb83279ec074281f176e78` (theme tree identical to C0 `cd57417d`) |
| C2 tree SHA | `bd2d41733d86a08c0f34fda760cc8f4a4cc4bfe1` |
| Overlay tree SHA | `65e336911364dd8cb4b2c6ed9a3bef8a5c40c2e3` |
| Package manifest SHA-256 | `fc54d82e1169629eb39a5e09720319cb3a2a519b21f7abfb3a49b4f6c2228892` |
| npm lockfile SHA-256 | `fdc7e4e6f1297125973787a89008268df5faacaba96d9767b35254969fbc9736` |

Verification: **`C2_GATE: PASS (26 checks)`** — `verification/c2-assertions.tsv`:

- packed install/build/check of C2 PASS;
- `feedLimit: 1` yields exactly one RSS item and one Atom entry;
- `pageSize` fails with `CONFIG_REMOVED_KEY` and names the replacement;
- upgrade C1→C2 builds and changes no user content/config/source/tsconfig;
- rollback C2→C1 builds and changes no user files.

C2 is independent: the C1 verification ran in a separate work directory and did not require C2.

---

## 5. Security posture and AUTH-08

AUTH-08 is running concurrently on the product `dev` line. The candidate bytes are built from the
product baseline plus candidate-only files; no AUTH-08 product fix is included.

| Fix | C1 | C2 | Basis |
|---|---|---|---|
| SEC-R11-02 VNDB containment | ABSENT | ABSENT | no VNDB integration in the candidate; fix not claimed |
| SEC-R11-04 new-post argv traversal | ABSENT | ABSENT | no new-post command; fix not claimed |
| SEC-R11-12 packaging protection | PRESENT | PRESENT | `private: true`, `files` whitelist, `publishConfig`; tarball contains no consumer content |
| SEC-R11-16 scanner qualification | ABSENT | ABSENT | no scanner; Q-SP not executed |
| SEC-R11-01 protected body | PRESENT (candidate behavior) | PRESENT (candidate behavior) | title-only cards; no body in HTML/feeds/llms/mirrors |
| Basic legacy fail-closed | PRESENT | PRESENT | `:::encrypt`, `encrypted:`, `cipher:` rejected; exit 2 |

No security gate passed. If a later AUTH-08 fix must be exercised, create a separately versioned
derivative (`0.0.0-poc.3` or later) with its own provenance and rerun the affected gates. Never
replace C1/C2 or reuse their IDs for changed bytes.

---

## 6. Readiness, gaps and limits

### 6.1 Readiness

| Item | State |
|---|---|
| AUTH-02 C0 | CONSTRUCTED (disposable) |
| AUTH-03 C1 | CONSTRUCTED, immutable, packed-consumer verified |
| AUTH-04 C2 | CONSTRUCTED, immutable, upgrade/rollback verified |
| Q-PKG C1 readiness | READY (candidate artifact only) |
| Q-PKG C2 readiness | READY for SP-08 only |
| Q-FIXTURE | NOT SATISFIED (candidate fixtures are not the frozen tree) |
| Q-SP | NOT EXECUTED |
| SP-01..SP-12 | NOT EXECUTED / INCOMPLETE |
| AUTH-05, AUTH-06/C3, AUTH-08 | Not executed here |

### 6.2 Known candidate gaps

- No client router (Swup/ClientRouter/MPA+VT comparison); C3 is out of scope.
- No Pagefind/search, comments, analytics, widgets, albums, Memos, VNDB, or encrypted-content
  decryption. Removed features are absent, not implemented.
- No stale-artifact cleanup for delete/rename beyond a clean build; no incremental build/cache
  layer; no 300-post scale or L1/L2/L3 determinism layers.
- No Q-FIXTURE tree; the candidate fixture set is a minimal contract set.
- No performance, browser, a11y or WebKit/Firefox measurement (SP-11 not executed).
- Config is an integration options object, not the final `suntory.config.*` format (ICR-OD-01 OPEN).
- Locale layout is all-prefixed (ICR-OD-02 OPEN); shared taxonomy identity is absent.
- `astro check` runs on the consumer; the theme package's JS is not independently typechecked.
- pnpm version is directory-dependent on this host; the packed-consumer evidence records `10.34.9`.
- `musl`, Windows, WebKit and Firefox are `NOT_VERIFIED`.

---

## 7. Reproduction

```sh
cd poc/shared-poc
bash scripts/build-c1.sh
SPOC_WORKDIR=/path/to/work bash scripts/verify-c1.sh
bash scripts/build-c2.sh
SPOC_WORKDIR=/path/to/work bash scripts/verify-c2.sh
```

`/tmp` on this host is a small tmpfs; use a workspace path for `SPOC_WORKDIR`.

Artifacts are committed in `poc/shared-poc/artifacts/` and mirrored at
`/home/ian/workspace/Suntory-shared-poc-artifacts/` for subsequent worktrees.
Evidence checksums: `docs/evidence/2026-12-01-shared-poc-candidates/SHA256SUMS`.

---

## 8. Commit and stop

- C0 construction commit: `cd57417df648ac5ed55c4e3dc66c262ddaf11014`.
- Artifact source commit: `a4cabba1bdbd84672bfb83279ec074281f176e78` (C0 plus recipe fixes; theme tree `c423da00…` unchanged).
- Delivery commit and remote branch SHA: recorded in the delivery reply after the push.
- **STOP at CANDIDATE_ARTIFACTS_REVIEW_READY.** No C3, no SP execution, no Gate B, no SPEC freeze,
  no product merge, no publish.
