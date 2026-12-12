# WP-L5-PKG — Candidate CBE contract (Issue #5, single `suntory-theme` package)

**Status: `FROZEN_PENDING_OWNER_APPROVAL` (material delta).** The Owner **conditionally approved** revision
`c84469dd…` on 2026-12-12, subject only to verifying that `OD-PKG-04` is fully represented by the acceptance predicates.
That verification found one bounded gap, described in §19 `OD-PKG-04`: the predicate enumerated `dependencies`,
`peerDependencies` and `peerDependenciesMeta`, but not `optionalDependencies` or `bundledDependencies`/`bundleDependencies`,
and it did not require the tarball inventory to be free of a bundled or vendored adapter; the starter's adapter
documentation was contract prose but not a predicate. §3.3, §2 A4, P-04 and P-07 now name every mechanism. This revision
(`9c0ffefd…`) is the material delta and **awaits Owner approval of that delta**; nothing else in the contract changed.
Implementation dispatch remains `NOT_AUTHORIZED`. **Implementation dispatch: `NOT_AUTHORIZED`.**
Nothing in this document authorizes implementation, a merge, npm publication or deployment.

| Field | Value |
|---|---|
| Work package | `WP-L5-PKG` (no existing numbered L5 identifier covers the package boundary; see §1.3) |
| Sole Gate | `GATE-L5-PKG` (Issue #5 acceptance criteria + approved SPEC obligations are the acceptance basis; no second gate) |
| Contract status | `FROZEN_PENDING_OWNER_APPROVAL` — `c84469dd…` conditionally approved 2026-12-12; this revision carries the `OD-PKG-04` predicate delta for approval |
| Contract revision | sha256 of this file, recorded in `wp-l5-pkg-cbe-contract.json` and re-verified by read-back (§20) |
| Product baseline | **`dev` @ `9c37b6258ca350638e06474e722e28f36b4157af`, tree `f48fefab99fc55d182f12afed500eda28428445d`** — the final merged `dev` after PR #116, #124, #121, #125 and #126, frozen and verified 2026-12-12 |
| Issued | 2026-12-11 |
| Author | GC (coordination), under the Owner Authorization "Post-REA Governance Convergence and Issue #5 CBE Contract Preparation" |

---

## 1. Provenance and source precedence

### 1.1 Precedence order (highest first)

1. **Owner authorization of 2026-12-11** (§0–§11, "Post-REA Governance Convergence and Issue #5 CBE Contract
   Preparation") and its Mandatory TDD section. It supersedes the earlier Delta authorization and is the only source
   that authorizes preparing this contract.
2. **Owner decisions recorded on GitHub**, latest superseding earlier: `7468573713` (L4 rulings `D`/`B`/`C`),
   `7469491946` (L5 forward dispatch), `7514999735` / `7516098844` (Stage-1 closeout, Stage-2 admission),
   `7516093113` (Roadmap milestone sync), `7501815503` (OD-ALPHA-01..07), `7298373514` (OD-D, accepting
   `ICR-OD-01`, `ICR-OD-14`, `P2-NEW-OD-03`, `P2-NEW-OD-04`), `7331400326` (`ICR-OD-05 = A`), `7456489450`
   (`OD-30..47`), `7332868258` (`C66`).
3. **Frozen SPEC-L5 and PLAN** at `75e2350a23ff10fd765d4845882fe490d080a7d6`
   (`docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md`,
   `02-draft-implementation-plan.md`, `03-first-stage-coding-packages.md`). SPEC header and gate-state block record
   `SPEC_FREEZE` / Gate B, `PLAN_FREEZE` and Wave 1A release as **approved and executed**.
4. **Issue #5** body and its Owner comments `7253613808`, `7253635212`, `7269339537`, `7300041401`, `7300096726`.
5. **Issues #16–#24** (all `OPEN`) as the originating requirement records, where they do not conflict with 1–3.
6. **Accepted Shared PoC evidence** at `2d3be761df75c10dbc72c2dbb0c8573941d47c70` and product baseline `9df2a1a2`,
   as qualified by `7300041401`.
7. **`docs/plans/r03-next-wp-cbe-proposal.md`** at `bbbd0ecfd` — a `PROPOSAL ONLY` document, `GATE-L5-PKG` marked
   `PROPOSED`. It supplies structure, not authority.

### 1.2 Verified source facts used below

- SPEC-L5 and PLAN exist **only** on `audit-and-analysis` and `docs/l5-implementation-readiness-2026-12-06`, not on
  `dev` (verified: `git rev-parse origin/dev:docs/specs/...` resolves to nothing; blob ids at `75e2350a` and at
  `audit-and-analysis` are identical — `a1953e8f…` for the SPEC, `eacf0877…` for the PLAN).
- The SPEC contains one **internal inconsistency**: the header (line 3) and gate-state item 3 record `FROZEN` with
  `PR #96` merged, while section (b) (lines 159–161) still says `PROVISIONAL — NOT FROZEN / NOT RELEASED` and
  `PR #96 PENDING`. Precedence: the header and gate-state block govern (they post-date the merge and are consistent
  with `7514999735`); section (b) is stale text, not an active restriction. Recorded, not repaired — the SPEC is frozen.
- `dev` has **no** `docs/specs/`, `docs/plans/` or `docs/ROADMAP.md`; 26 files under `docs/` are product documentation.

### 1.3 Why `WP-L5-PKG` is a new identifier and not a duplicate

The frozen PLAN decomposes L5 into exactly 13 packages — `L5-WP-01..10`, `L5-WP-11A`, `L5-WP-11B`, `L5-WP-11C`
(`03-first-stage-coding-packages.md`, "Package Matrix & Parallelism Topology (13 Packages)"). None of the 13 owns the
single-package boundary:

- `L5-WP-11A` is "Content/Feed Identity (`E-R2-002 v1.1`), Leaf Bundle Attachments (`ICR-OD-05=A`) & Publication/Feed/
  Index Alignment" — it does not own `exports`, `files`, dependency classes, the starter or consumer install.
- PLAN §4 describes the package boundary as a consequence of the `L5-2` transition ("Once `L5-2` transitions `dev` …
  to the single npm package `suntory-theme`") and names no package for it.
- `docs/plans/r03-next-wp-cbe-proposal.md` independently proposes `GATE-L5-PKG` for exactly this scope.

`WP-L5-PKG` is therefore the Owner-authorized identifier for work that is not yet assigned. It does not renumber,
reopen or duplicate any of the 13, and it creates no new numbered L5 WP.

---

## 2. §6 traceability — requirement groups A–F

Dispositions: `ACCEPTED_EXISTING` (implemented and independently accepted), `NEEDS_PKG_REGRESSION` (implemented but
must be re-proven through the packed artifact), `IN_GATE_L5_PKG` (must be built or completed here),
`DOWNSTREAM` (owned by a named external deliverable), `SUPERSEDED` (with justification), `OWNER_DECISION` (a decision
that was reserved to the Owner; all are now made — see §19).

"Current state" was verified against `dev` @ `2095b521` unless another revision is named. Between `2095b521` and the
frozen baseline `3e328435a`, `dev` gained only documentation, one `package.json` script (`test:workspace-binding`) and
the two verifier scripts — no `src/` or dependency change — so every product-tree statement below still holds at the
baseline. Where a row depends on `package.json`, it says so. A merge is not acceptance.

### A — Package and distribution boundary

| ID | Obligation | Authoritative source | Current state (verified) | Acceptance status | Accountable | Packaging impact | Disposition |
|---|---|---|---|---|---|---|---|
| A1 | One published package `suntory-theme`; no intermediate package | Issue #5 body; SPEC a.3 | `package.json` `name: "firefly"`, `version 6.17.0`, `private: true` | none | `WP-L5-PKG` / `GATE-L5-PKG` | rename; single manifest | `IN_GATE_L5_PKG` |
| A2 | `exports` map: `.`, `./collections`, `./config`, `./public`, `./MainGridLayout.astro`, `./Footer.astro`, `./styles/*`, `./bin/cli.mjs` | PLAN §4 | `exports` = `./config`, `./config/public`, `./integration`, `./package.json` only | none | `WP-L5-PKG` | the map in the SPEC differs from what is implemented | `IN_GATE_L5_PKG` (`OD-PKG-01` = A, Owner 2026-12-12) |
| A3 | `files` whitelist: built runtime, types, README/LICENSE, exported schema/templates only | Issue #22 §1; PLAN §4 | **no `files` field** — an `npm pack` would ship the repository | none | `WP-L5-PKG` | whole boundary | `IN_GATE_L5_PKG` |
| A4 | Dependency classes split: runtime / peer (Astro, Svelte) / optional peer (`sharp`, `@astrojs/check`, `typescript`) | Issue #22 §3; PLAN #22 | 67 entries in `dependencies`, including `astro 7.4.14`, `@astrojs/cloudflare ^14.4.10`, `sharp`, `typescript`, `@astrojs/check`, `svelte` | none | `WP-L5-PKG` | consumer install graph | `IN_GATE_L5_PKG` — the deploy adapter is settled (`OD-PKG-04`: consumer-owned; no entry in `dependencies`, `optionalDependencies`, `peerDependencies`, `peerDependenciesMeta` or `bundledDependencies`/`bundleDependencies`, and none bundled into the tarball); the split itself is a WP audit deliverable |
| A5 | No `preinstall`/`postinstall`/`prepare` in the published package | Issue #22 §2 | no install-phase script in `package.json`; `.npmrc` has only `manage-package-manager-versions = true`; `only-allow pnpm` is absent | not independently accepted | `WP-L5-PKG` | must be proven on the packed manifest | `NEEDS_PKG_REGRESSION` |
| A6 | The tested artifact is the installed artifact (membership and tested-byte identity) | Issue #24 §C/§F; §6.3 | no packed artifact has ever been produced or installed | `NOT_VERIFIED` | `WP-L5-PKG` | defines the evidence model | `IN_GATE_L5_PKG` |
| A7 | License and asset provenance for every shipped byte | Issue #6; `OD-REM-02`; PLAN §5.1 | `scripts/check-asset-provenance.mjs` and `asset-provenance.yml` exist; `docs/asset-provenance.md` present | accepted for `dev` distribution; **never run against a tarball** | `WP-L5-PKG` | tarball inventory | `NEEDS_PKG_REGRESSION` |

### B — Unified author-owned workspace

| ID | Obligation | Authoritative source | Current state (verified) | Acceptance status | Accountable | Packaging impact | Disposition |
|---|---|---|---|---|---|---|---|
| B1 | One canonical layout and schema, identical for repo use and packed consumption | Issue #5 `7253613808` | top-level `content/`, `suntory.config.yaml` schema in `src/integration/config-schema.ts` | implementation accepted (WP-11A) | `WP-L5-PKG` | the package must not introduce a second layout | `NEEDS_PKG_REGRESSION` |
| B2 | Author owns content, config, media, overrides; theme owns code | PLAN §4 table | matches the table on `dev` | accepted | `WP-L5-PKG` | membership split | `NEEDS_PKG_REGRESSION` |
| B3 | Theme fallbacks; one schema; no competing schema | SPEC a.3 (`ICR-OD-04/13`) | one schema module; `src/content.config.ts` on `dev` is the app's own, not a thin re-export | not packaged | `WP-L5-PKG` | consumer `src/content.config.ts` becomes a 3-line re-export | `IN_GATE_L5_PKG` |
| B4 | No required `node_modules` edits | SPEC §(e) 5, 6 | not applicable today | n/a | `WP-L5-PKG` | must hold after packaging | `IN_GATE_L5_PKG` |
| B5 | User data, theme code, caches and output are separate | `ICR-OD-08 = C` | `.astro/` and `node_modules/.astro/` cache paths already wired in CI | accepted for `dev` | `WP-L5-PKG` | caches must not land in the consumer's user tree | `NEEDS_PKG_REGRESSION` |
| B6 | Article media resolves relative to the article, locale-qualified, never colliding | `ICR-OD-05 = A`; `7331400326` | `src/integration/attachment-publisher.ts` exists; copies to a locale-qualified destination and **throws when the target exists** (no overwrite) | accepted (WP-11A) | `WP-L5-PKG` | must work from the packed package | `NEEDS_PKG_REGRESSION` |
| B7 | Stable identity, locale and URL semantics | `E-R2-002 v1.1` (`cf174c97`) | implemented in WP-11A | accepted | `WP-L5-PKG` | none beyond regression | `NEEDS_PKG_REGRESSION` |
| B8 | Duplicate slug / ID / route rejected, both paths named | Issue #16; SPEC a.3 | implemented (`OUT-0342`/`OUT-0414`) | accepted | `WP-L5-PKG` | diagnostic must still fire from the package | `NEEDS_PKG_REGRESSION` |
| B9 | Missing asset and missing schema are diagnosed, not silently ignored | Issue #16; SPEC a.3 | implemented | accepted | `WP-L5-PKG` | same | `NEEDS_PKG_REGRESSION` |

### C — Consumer installation and operation

| ID | Obligation | Authoritative source | Current state (verified) | Acceptance status | Accountable | Packaging impact | Disposition |
|---|---|---|---|---|---|---|---|
| C1 | `npm` and `pnpm` are both first-class, distinct, required install paths | Issue #18; Issue #24 §E | never exercised against a packed artifact | `NOT_VERIFIED` | `WP-L5-PKG` | two mandatory acceptance paths | `IN_GATE_L5_PKG` |
| C2 | No legacy peer overrides (`preinstall: only-allow pnpm`) | Issue #18; PLAN #18 | absent from `package.json` | not independently accepted | `WP-L5-PKG` | prove on the packed manifest | `NEEDS_PKG_REGRESSION` |
| C3 | Install the **actual packed artifact**, not a source link | Issue #24 §A; §6.3 | no tarball exists | `NOT_VERIFIED` | `WP-L5-PKG` | `npm pack` → install → build | `IN_GATE_L5_PKG` |
| C4 | Thin starter in this repository under `starter/`, excluded from the published package; `npx suntory-theme init` optional, never mandatory | Issue #23; SPEC a.3; PLAN §4; `ICR-OD-14` (`7298373514`) | no starter and no `bin` exist | none | `WP-L5-PKG` | P-01/P-02 | `IN_GATE_L5_PKG` (`OD-PKG-02` = A, Owner 2026-12-12) |
| C5 | A consumer site builds from the packed package | Issue #24 §A/§B | never exercised | `NOT_VERIFIED` | `WP-L5-PKG` | acceptance predicate P-05/P-06 | `IN_GATE_L5_PKG` |
| C6 | Config-root resolution; no `process.cwd()` theme lookups | SPEC a.3; PLAN #5 | `src/integration/index.ts` takes `root` and reads `configFile` relative to it; `attachment-publisher` resolves against the site root | accepted (WP-11A) | `WP-L5-PKG` | must hold from an arbitrary cwd | `NEEDS_PKG_REGRESSION` |
| C7 | Routing and base path fully parameterized | Issue #17; PLAN #17 | implemented in WP-04; `BASE_URL=/blog/` build in CI | accepted | `WP-L5-PKG` | must hold for a consumer build | `NEEDS_PKG_REGRESSION` |
| C8 | Search, feeds and deployment stay compatible | `F-13`, `F-67`, `F-68`, `F-69`; Issue #24 §H | implemented on `dev` | accepted for `dev` | `WP-L5-PKG` | Pagefind and feeds must work from the package | `NEEDS_PKG_REGRESSION` |
| C9 | Local link mode (`pnpm link`, workspace path) is distinct from a supported install and is never presented as one | §6.3; Issue #24 §A | n/a | n/a | `WP-L5-PKG` | evidence must name the mode it used | `IN_GATE_L5_PKG` |

### D — Upgrade, rollback and user-data preservation

| ID | Obligation | Authoritative source | Current state (verified) | Acceptance status | Accountable | Packaging impact | Disposition |
|---|---|---|---|---|---|---|---|
| D1 | No silent overwrite of author data | Issue #19; `7300096726` | `attachment-publisher.ts` throws on an existing target (verified at line ~310) | accepted (WP-11A) | `WP-L5-PKG` | must hold under upgrade | `NEEDS_PKG_REGRESSION` |
| D2 | Migration and compatibility mapping documented (Firefly, Hugo fields and URLs) | Issue #20; `F-73` `DOC_ONLY` | `docs/content-guide.md` still documents the removed `password` field (known debt, `#29 7516064962`) | not accepted | `WP-L5-PKG` for the packaging-affected part | docs deliverable | `IN_GATE_L5_PKG` |
| D3 | Upgrade and rollback behave non-destructively | Issue #19; Issue #24 §C | never exercised | `NOT_VERIFIED` | `WP-L5-PKG` | acceptance predicate P-09 | `IN_GATE_L5_PKG` |
| D4 | User-tree content hashes unchanged across upgrade and rollback | Issue #24 §C; PLAN #19 | never exercised | `NOT_VERIFIED` | `WP-L5-PKG` | hash evidence, npm and pnpm | `IN_GATE_L5_PKG` |
| D5 | Removed or unknown config keys are diagnosed, not ignored | Issue #19 (`OUT-0488`; "unknown keys fail loudly"); Issue #16 | unknown-key severity **is** specified by Issue #19: unknown → error, removed → `OUT-0488` warning with a migration hint | none | `WP-L5-PKG` | diagnostic contract | `IN_GATE_L5_PKG` — resolved by authority, §19 `OD-PKG-05` |
| D6 | Lockfile and install reproducibility | Issue #18; Issue #24 §J | never exercised against a packed artifact | `NOT_VERIFIED` | `WP-L5-PKG` | must not rewrite a consumer lockfile unexpectedly | `IN_GATE_L5_PKG` |

### E — Retained product contracts

| ID | Obligation | Authoritative source | Current state (verified) | Acceptance status | Accountable | Packaging impact | Disposition |
|---|---|---|---|---|---|---|---|
| E1 | R7 LLM discovery and export (`llms.txt`, `llms-full.txt`, `.md` mirrors) | `F-69`; SPEC a.3 | implemented | accepted | `WP-L5-PKG` | must emit from a consumer build | `NEEDS_PKG_REGRESSION` |
| E2 | R8 multilingual publishing, SEO/GEO, sitemap, feeds | `F-67`, `F-68`; `OD-B` | implemented | accepted | `WP-L5-PKG` | same | `NEEDS_PKG_REGRESSION` |
| E3 | R9–R11 consumer, runtime, content, trust and visibility contracts | R9–R11 research, frozen in #15; SPEC a.2/a.3 | visibility predicate implemented (WP-10) | accepted | `WP-L5-PKG` | must hold through the package | `NEEDS_PKG_REGRESSION` |
| E4 | Public-content eligibility and secret boundary; default-deny projection | `OD-01`; `OD-E`; `ICR-OD-11` | `public-projection.ts` + `env-boundary.ts` + `config-module-boundary.ts` | accepted | `WP-L5-PKG` | no secret may reach a consumer's client graph | `NEEDS_PKG_REGRESSION` |
| E5 | Attachment and asset containment (realpath, traversal, symlink) | `ICR-OD-05`; `SEC-R11-02/04/10` | implemented and regression-tested | accepted | `WP-L5-PKG` | must hold when the walker runs from the package | `NEEDS_PKG_REGRESSION` |
| E6 | Retained behaviour affected by the package boundary | SPEC a.3 | implemented | accepted for `dev` | `WP-L5-PKG` | feeds/sitemap/robots/Pagefind under `BASE_URL` in a consumer tree | `NEEDS_PKG_REGRESSION` |
| E7 | Native-first Astro architecture and reproducible tooling; a version check does not authorize an upgrade | SPEC a.3; §10 | `engines.node >= 22.23.4`, `astro 7.4.14` | accepted | `WP-L5-PKG` | dependency **versions** are frozen; no upgrade without Owner approval | `IN_GATE_L5_PKG` |

### F — Documentation and downstream acceptance

| ID | Obligation | Authoritative source | Current state | Acceptance status | Accountable | Packaging impact | Disposition |
|---|---|---|---|---|---|---|---|
| F1 | Documented consumer examples and the Firefly writing contract URLs | Issue #5 `7253613808`; Issue #9 | product docs exist; no packaged-consumer guide | not accepted | `WP-L5-PKG` | new docs under `docs/` | `IN_GATE_L5_PKG` |
| F2 | Firefly-Docs paired delivery | Issue #9; `DOCS-01..08` | PR #6 draft on `Skyline-Gazer/Firefly-Docs`; merges to that repo remain `LOCKED` | partial | downstream (`#9`) | none in this repo | `DOWNSTREAM` |
| F3 | Issue #24 §A–§J clean-consumer acceptance | Issue #24 | not started; requires the package to exist | `NOT_VERIFIED` | downstream (`#24`) | this WP produces the artifact #24 consumes | `DOWNSTREAM` |
| F4 | Issue #16–#23 responsibilities | Issues #16–#23 | folded into A–E above | — | — | — | `IN_GATE_L5_PKG` |

**Not equated with acceptance:** PoC success (`poc.9`/`poc.10`), source-level implementation, `dev` integration, a green
`dev` CI run, or the WP-11A integration existing in `src/integration/`. None of them is a packed-consumer verification.

---

## 3. Candidate SPEC — the package contract

### 3.1 Membership (`files`)

Approved membership (`OD-PKG-07` = A, Owner 2026-12-12): built `dist/` for package entry points and configuration
schemas, `.astro` components and CSS as source, type declarations where the public API needs them, and the metadata
files. The exact paths follow the implementation; the composition does not.

```
dist/**                     built integration entry, schemas, types
src/collections.{js,d.ts}   collection definitions
src/pages/**                routes injected into the consumer build
src/layouts/**              layouts the theme owns
src/components/**           theme components
src/styles/**               theme CSS
schemas/**                  JSON Schema for suntory.config.yaml
index.mjs, index.d.ts       integration entry + types
README.md, LICENSE, NOTICE
package.json
```

Explicitly excluded from the tarball: `starter/**` (Owner decision `OD-PKG-02`), `content/**`, `public/**` (other than
exported static assets if the approved membership says so), `docs/**`, `scripts/**`, `case-studies/**`, `research/**`,
`tests/**`, `src/**/*.spec.ts`, `.github/**`, `.env*`, `pnpm-lock.yaml`, `node_modules/**`, and anything under
`public/gallery/**`.

### 3.2 Exports

Approved surface, fixed by PLAN §4 (`OD-PKG-01` = A, Owner 2026-12-12):

```
"."                       integration entry (suntoryTheme())
"./collections"           collection definitions
"./config"                config schema + parse
"./public"                default-deny public projection
"./MainGridLayout.astro"  layout
"./Footer.astro"          layout
"./styles/*"              CSS
"./bin/cli.mjs"           optional init/check CLI (only if the WP ships it, `ICR-OD-14`)
"./package.json"          retained for tooling
```

Negative boundary: any subpath not listed must fail to resolve. A deep import such as
`suntory-theme/src/integration/config-schema.ts` must be refused by the `exports` map, not merely discouraged.

### 3.3 Dependency classes

- `dependencies`: packages the theme actually imports at runtime that are not supplied by the consumer's Astro project.
- `peerDependencies`: `astro` and `@astrojs/svelte`/`svelte` — supplied by the consumer's Astro project by construction.
- `peerDependenciesMeta.<pkg>.optional`: `sharp`, `@astrojs/check`, `typescript` — feature-gated, with a documented
  diagnostic when absent.
- The deploy adapter (`@astrojs/cloudflare`) **must not be declared for, or shipped to, a consumer by any mechanism**:
  not `dependencies`, `optionalDependencies`, `peerDependencies`, `peerDependenciesMeta`, nor
  `bundledDependencies`/`bundleDependencies`, and not bundled into the packed tarball by any other means (a vendored
  copy or an adapter path added to `files` counts as bundling). This is the exact predicate the Owner approved:
  "Do not retain `@astrojs/cloudflare` as a dependency required by theme consumers" and "must not directly declare or
  bundle `@astrojs/cloudflare` as a consumer dependency". A `devDependencies` entry is not installed for a consumer and
  therefore falls outside that predicate; whether this repository's own build still needs one is a repository-internal
  matter the WP reports, not a theme contract term. The requirement is not a prohibition on transitive dependencies or
  on Cloudflare-related tooling in development. Deployment is consumer-owned, with static output by default; the
  starter documents how a consumer adds and configures an optional adapter. Owner decision 2026-12-12 (`OD-PKG-04`),
  consistent with SPEC `F-72` "Static default + optional platform adapters".
- No version may change in this WP. A version bump is an Owner decision under §10.

### 3.4 Starter

Approved shape: a **thin starter in this repository under `starter/`**, excluded from the published `files` set
(`OD-PKG-02` = A, Owner 2026-12-12), consuming the theme only through its declared public export surface. An `init` CLI
is optional and must never be required for `astro dev`/`build`/`preview` (`ICR-OD-14`).

### 3.5 User data

The consumer owns and an upgrade must never modify: `content/**`, `suntory.config.yaml`, `data/**`, `public/**`,
`astro.config.mjs`, `src/content.config.ts`. The theme owns everything under its own package and the injected routes.
Upgrade is `npm install suntory-theme@<version>`; there is no theme command that rewrites the user tree.

### 3.6 Diagnostics

Content side (determinate, SPEC a.3): unknown frontmatter key → error; duplicate `storageId`/route/URL → error naming
both paths; missing `declaredId` on a feed-eligible post → error (`OUT-0342` family, exit 2); duplicate percent-decoded
`(declaredId, locale)` → error (`OUT-0342`/`OUT-0414`, exit 5); missing bundle asset → error; missing content root →
error unless `allowEmptyContent`; empty root → warning; deprecated alias → warning. Config side: see OD-PKG-05.

---

## 4. Candidate PLAN

| Phase | Work | Exit evidence |
|---|---|---|
| P0 | Verify the binding, the frozen baseline and the write scope; confirm no overlapping assignment | binding read-back, `git ls-remote`, baseline tree SHA |
| P1 | Write the boundary tests first from §5 predicates (RED against the current tree where the behaviour is absent) | test files committed; RED transcript with the actual failing predicate |
| P2 | Manifest: name, `exports`, `files`, dependency classes, no install scripts | `npm pack --dry-run --json` inventory |
| P3 | Build/entry wiring so the packed artifact resolves and the integration loads from `node_modules` | packed install + build |
| P4 | Starter or approved init path | buildable consumer site |
| P5 | Upgrade/rollback and user-tree hash preservation | hash transcripts, npm and pnpm |
| P6 | Diagnostics and retained-contract regressions | negative controls |
| P7 | Evidence bundle bound to one candidate commit and tree | receipt with digests |

One Contractor, one worktree, one gate. Parallel subagents are allowed **inside** this WP; no second top-level WP runs
concurrently.

---

## 5. Sole Gate `GATE-L5-PKG` — acceptance predicates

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

The consolidated result is one verdict from the sole Gate Owner. There is no partial gate and no "pass with
limitations" for a failed predicate that a consumer could act on.

---

## 6. Assignments

| Role | Assignment | Status |
|---|---|---|
| Accountable Contractor | exactly one, runtime `cursor`, requested model `cursor/composer-2.5`, dedicated session created in the subsequent authorized cycle, dedicated worktree `l5-pkg` | `NOT_DISPATCHED` |
| Gate Owner (`GATE-L5-PKG`) | exactly one independent reviewer, independent session, isolated verification workspace, did not produce the work | `NOT_DISPATCHED` |
| GC | coordination, evidence verification, dispatch preparation; **cannot issue the verdict** | active |

No future session id is invented here. A session id is recorded when the Owner authorizes dispatch.

---

## 7. Execution workspace and canonical binding

- Worktree: `~/workspace/suntory-worktrees/l5-pkg`, created only at the §5 freeze, never reusing `l5-wp-07`.
- Canonical binding: `~/workspace/suntory-continuity/workspace-binding/workspace-binding.v1.json`, updated and archived
  at freeze, sha256 recomputed from the final on-disk bytes.
- The verifier must pass with `--execution-ready --wp <id>` for the per-WP execution-baseline assertions, not only the
  generic identity check. `CHECK_OK:workspace_identity`, `CHECK_OK:execution_readiness`, `RECOVERY_READY` and
  `DEVELOPMENT_READY` are four distinct results and are reported separately.
- `DEVELOPMENT_READY: true` means the environment is ready. It is **not** Owner approval and not dispatch authority.

---

## 8. Frozen baseline

- Baseline = final merged `dev` after PR #126, read with `git ls-remote` at freeze time; commit and tree recorded in the
  binding and in this contract's addendum.
- **Frozen 2026-12-12 (re-frozen):** `dev` @ `9c37b6258ca350638e06474e722e28f36b4157af`, tree
  `f48fefab99fc55d182f12afed500eda28428445d`, after PR #116 (`2095b521`), PR #124 (`3f4dd470`), PR #121
  (`3e328435`), PR #125 (`fa89c950`) and PR #126 (`9c37b625`) merged in that order. Recorded as
  `per_wp_execution_baselines["WP-L5-PKG"]` in the binding (record `wp-l5-pkg-baseline-2026-12-12-r3`, sha256
  `abb44699b0305113212a3a65e807f99cd2a3ad4cfedad948bc4c69d4473e0e54`).
- Superseded freeze: `dev` @ `fa89c950c`, tree `de5f91fa`, taken before the GATE-R01 F-01 remediation merged.
- Superseded freeze: `dev` @ `3e328435a`, tree `7ced2376`, taken before the GATE-R01 round-4 repair merged.
- At drafting (superseded): `dev` @ `2095b521bd7f470d593385dc399b64efd24907ea`, tree `d8884bb877cff9a5ebb70af6063914cdbaf1f500`.
- `c8b3c134` (the R03 proposal's baseline) is provenance only.
- If the workspace, the binding or the baseline changes after verification, the verification is invalidated and rerun.

---

## 9. Preconditions and dependencies

1. `GATE-R01` Delta acceptance on the final #124 candidate; #124 merged. The F-01 remediation was accepted and merged
   under the same gate as PR #126 (§18.2).
2. `GATE-R03` acceptance recorded and #121 merged; the Roadmap revision effective.
3. The Issue #5 baseline frozen per §5 of the authorization.
4. Owner decisions `OD-PKG-01`, `-02`, `-04`, `-05`, `-07` decided by the Owner on 2026-12-12 (§19); this revision
   approved by the Owner.
5. No overlapping Contractor assignment on the same paths; write scope confirmed exclusive.

---

## 10. Authorized write scope (proposed)

```
package.json
index.mjs, index.d.ts
schemas/**
src/integration/**
src/collections.js, src/collections.d.ts
src/pages/**            (only where route injection requires it)
src/layouts/**, src/components/**, src/styles/**   (only for exports wiring)
bin/cli.mjs             (only if the WP ships the optional init CLI, ICR-OD-14)
starter/**              (approved: in-repo starter, `OD-PKG-02` = A, Owner 2026-12-12)
scripts/check-package-boundary.mjs, scripts/package-boundary.test.mjs
docs/packaging-contract.md, docs/consumer-install.md, docs/upgrade.md
```

Out of scope: `.github/workflows/**` (prefer the existing `pnpm test:*` hooks and the existing "frozen package checks"
step), `content/**` beyond a fixture, `public/**`, `audit-and-analysis`, any other repository.

---

## 11. Exclusions

No `main` merge, no npm publication, no production deployment, no lifecycle acceptance. No Issue #24 execution. No
Firefly-Docs merge. No dependency version change. No new numbered WP or second gate. No change to accepted historical
evidence or receipts. No force-push. No rewrite of `audit-and-analysis` history.

---

## 12. Observable postconditions

1. `npm pack` produces an artifact whose inventory equals §3.1 exactly.
2. A clean npm consumer and a clean pnpm consumer each install the tarball and build a site.
3. The starter (or approved init path) produces a buildable site.
4. Upgrade and rollback leave the user tree byte-identical.
5. Every retained contract in group E fires its negative control through the packed package.
6. Evidence is bound to one commit and tree, and reproduces from the printed commands.

---

## 13. Regression and negative controls

- Every predicate in §5 that can pass vacuously needs a fixture that makes it fail, and the failure must be observed.
- The existing suites are preserved: `test:security`, `test:code-groups`, `check:links`, the WP-02/03/04/… frozen
  package checks. A suite that reports a skip where a test is required is a failure.
- No test may be weakened to accommodate the packaging change. If an existing test cannot pass through the packed
  artifact, that is a finding, not a reason to relax it.

---

## 14. Evidence requirements and candidate binding

- One candidate commit and tree; every digest recomputed by the reviewer from the delivered tree.
- Commands, full output, exit statuses, and the tested revision for every predicate.
- The tarball's sha256 and the installed-byte identity check.
- Negative-control transcripts naming the fixture and the observed failure.
- No machine absolute path in any committed file; machine paths allowed only in the receipt outside the repository.
- A receipt that a command cannot reproduce is not evidence.

---

## 15. TDD requirements (mandatory engineering requirement, not a gate)

- Tests derive from §3 and §5 before implementation changes.
- RED must fail against the pre-change baseline for the intended contractual reason; GREEN is the smallest correct
  change; REFACTOR preserves behaviour and coverage.
- For behaviour that is already correct (for example the absence of install scripts), do not manufacture RED: classify
  `RETROSPECTIVE_REGRESSION` and show the rejection predicate actually firing on a bad fixture.
- Documentation-only changes get their own verification, not fabricated TDD evidence.
- The Contractor owns TDD execution; the Gate Owner independently verifies coverage, behaviour and evidence.

---

## 16. Failure and stop conditions (fail closed)

Stop and report, never reinterpret as a limitation:

1. A missing or unverifiable Owner approval.
2. Candidate revision mismatch between the receipt and the branch.
3. Workspace identity or execution-readiness failure; baseline drift.
4. An unauthorized concurrent assignment or overlapping write scope.
5. A missing, contradictory or ambiguous requirement that a predicate depends on.
6. An unauthorized scope or behaviour change.
7. A required build, packaging or consumer-install failure.
8. A required regression failure.
9. An `exports` or `files`-whitelist violation.
10. A dependency, user-data, security or provenance violation.
11. Invalid, missing or non-reproducible evidence.
12. A mandatory check skipped or not executed.
13. Loss of Contractor / Gate Owner independence.
14. Any unauthorized change to Issue #24, Firefly-Docs, `main`, publication or deployment.

---

## 17. Downstream obligations

| Obligation | Owner | Basis | Status | Closure condition |
|---|---|---|---|---|
| Issue #24 §A–§J consumer acceptance | `#24` | Issue #24 | not started | executed against the published package |
| Firefly-Docs paired delivery | `#9` | Issue #9, `DOCS-01..08` | draft PR #6 | merges in that repository, separately authorized |
| Asset provenance for public distribution | `#6` / `OD-REM-02` | Issue #6 | accepted for `dev` | green tarball audit at release |
| Release, publication, deployment | Owner | `#8` | `LOCKED` | separate Owner authorization |

---

## 18. Status (assigned values, not a vocabulary list)

| Subject | Status |
|---|---|
| Governance (PR #116 → #124 → #121 → #125 → #126) | `CONVERGED` — merged in that order, `2095b521` → `3f4dd470` → `3e328435` → `fa89c950` → `9c37b625` |
| Roadmap | `EFFECTIVE` — `docs/ROADMAP.md` on `dev` at the final merge |
| Execution baseline | `FROZEN` — `dev` @ `9c37b625`, tree `f48fefab`, recorded in the binding (`abb44699…`) |
| Workspace | `READY` — `l5-pkg` passes `CHECK_OK:workspace_identity` and `CHECK_OK:execution_readiness` |
| `RECOVERY_READY` | `true` — the recorded baseline matches the live remote ref |
| `DEVELOPMENT_READY` | `true` — all predicates pass and were rerun after the record was finalised |
| Issue #5 SPEC / PLAN | `FROZEN_PENDING_OWNER_APPROVAL` |
| `GATE-L5-PKG` | `DEFINED_PENDING_OWNER_APPROVAL` |
| This contract | `FROZEN_PENDING_OWNER_APPROVAL` — `c84469dd…` conditionally approved 2026-12-12; this revision carries the `OD-PKG-04` predicate delta (§19) for Owner approval |
| Implementation dispatch | `NOT_AUTHORIZED` |

`RECOVERY_READY`, `DEVELOPMENT_READY`, a complete candidate, Stage-2 admission and prior PoC acceptance are none of them
permission to dispatch.

### 18.1 GATE-R01 history, and why it closed on round 4

Round 3 returned `PASS_WITH_LIMITATIONS` on `958116df2`, but it verified **before** PR #124 merged. Running the merged
suite at the merged `dev` afterwards showed `tests 21 | pass 20 | fail 1 | skipped 0`, exit 1:

    ✖ §4.D legal feature branch: HEAD may differ from product dev with shared ancestry
      AssertionError: 1 !== 0   (scripts/verify-workspace-binding.test.mjs:252)

That test read live `refs/heads/dev` and asserted it was an ancestor of the `r01-context` worktree, whose tip was frozen
at the branch head. True while `dev` was `2095b521`; false at `3f4dd470` and `3e328435a`, which are descendants. The
suite was not deterministic under a moved `dev`, which round 3's scope required. The gate was reopened under the same
gate, not a new one.

Round 4 (`PR #125`, candidate `3a89f672`, tree `de5f91fa`) repaired it structurally: live `refs/heads/dev` is read
exactly once, in the `before()` hook, and that SHA is fetched into a fixture-owned bare repository that every later
lookup uses. The failing case now builds a child of the frozen SHA and asserts the verifier returns `EXIT.OK` with
`CHECK_OK:workspace_identity` — stronger than round 3, which stopped at the ancestry assertion without invoking the
verifier. All 21 tests are preserved, the exit 26 and exit 28 assertions verbatim; the only change of name is one case
that no longer refers to PR #124. Independent QA returned `PASS_WITH_LIMITATIONS` on the exact candidate with that rename
as the sole limitation and no findings. PR #125 merged as `fa89c950`, and the suite is green at the merged `dev`.

The lesson is recorded rather than fixed by policy: verify the merged evidence at the merged revision. A gate that runs
only on the candidate cannot see a defect that the merge itself creates.

### 18.2 GATE-R01 F-01 remediation (2026-12-12), under the same gate

A targeted independent verification confirmed one mandatory defect in the verifier at `fa89c950`: a failed
`git status --porcelain`, a failed ahead-count query or a failed upstream resolution was treated as evidence of
cleanliness, and `CHECK_OK:execution_readiness` was printed with exit 0. The second suspicion (F-02, the per-WP
`tree_sha` field) was **not** a mandatory defect: the field is optional under the approved text and a matching commit
already fixes the tree.

One Contractor fixed it under the existing gate; independent Delta QA issued **PASS** on candidate `e5772bde`
(tree `f48fefab`, verifier blob `3a4c956c`), receipt `receipts/wp-r01-f01-qa2-receipt-2026-12-12.json`. Three earlier
candidates were withdrawn before any receipt, so nothing was inherited. Merged as PR #126, `9c37b625`. The suite at the
merged `dev` is `tests 32 | pass 32 | fail 0 | skipped 0`, exit 0.

---

## 19. Owner Decisions (OD-PKG)

Status legend: `DECIDED` — an Owner decision is recorded here, with the Owner's words; `RESOLVED_BY_AUTHORITY` — an
approved source already fixes the answer; `OPEN` — material options remain and only the Owner can choose.

**All five are `DECIDED` by the Owner on 2026-12-12**, each answered against contract revision `5ecef961…`. The
authority citations below are retained because they are what the decisions rest on; they are no longer requests. The
Owner's answers select Option A in every case, and add acceptance requirements that are now carried into §5.

### OD-PKG-01 — Public export surface — `DECIDED` (Owner, 2026-12-12)

- **Owner decision, verbatim.** "**OD-PKG-01: APPROVED — Option A.** Adopt the PLAN export map as the canonical public
  export surface. Do not retain legacy names as compatibility aliases. Ensure consistency with OD-PKG-07 and verify the
  public exports through actual packed-artifact installation and consumer-side import tests, including negative controls
  for undeclared exports, under the sole acceptance gate `GATE-L5-PKG`."
- **Authority it rests on.** The frozen PLAN (`02-draft-implementation-plan.md` @ `75e2350a…`, §4 package/consumer split
  table): `exports`: `.`, `./collections`, `./config`, `./public`, `./MainGridLayout.astro`, `./Footer.astro`,
  `./styles/*`, `./bin/cli.mjs`.
- **Resolution: (A).** (C) contradicts the approved PLAN; (B) would freeze an internal name into the public contract for
  no consumer, since the package is `private: true` and has never been published. No aliases.
- **One addition, recorded as a technical necessity rather than a product choice:** `./package.json` stays exported for
  tooling. It is absent from the PLAN's list and present in today's map; dropping it would break tooling that reads the
  manifest through the package specifier.
- **Interaction:** the `./bin/cli.mjs` entry exists only if the WP ships an init CLI, which `ICR-OD-14` makes optional.
- **Affects** P-02, now carrying the packed-install import matrix and the undeclared-export negative control.

### OD-PKG-02 — Starter location and shape — `DECIDED` (Owner, 2026-12-12)

- **Owner decision, verbatim.** "**APPROVED — Option A.** Keep the starter in the existing Suntory repository under
  `starter/`, explicitly excluded from the published theme package. The starter must consume the theme through its
  declared public export surface. Acceptance must verify both the actual packed-artifact boundary and starter consumer
  compatibility under `GATE-L5-PKG`. Do not create a separate starter repository or introduce an additional acceptance
  gate."
- **Recorded conflict, now closed.** Issue #23 had left starter-repo vs init-CLI open and R9 recommended a separate
  repository; the Owner has chosen in-repo `starter/`. The decision supersedes both for this WP.
- **Consequences that remain technical, not decisions.**
  - `starter/**` is excluded from the published `files` set, and the acceptance fixture builds the starter against the
    *packed* artifact, not a workspace link.
  - `npm create astro --template <org>/<repo>` takes a repository; whether it accepts a subdirectory is not established
    by any approved source. The consumption path for an in-repo starter (a documented copy step, or an optional init
    CLI under `ICR-OD-14`) must be verified during implementation, not assumed.
  - A separate template repository, if wanted later, is a downstream publication obligation, not a second package and
    not part of this gate.
- **Constrains** P-07: the starter must consume the theme only through its declared exports.

### OD-PKG-04 — Deploy adapter ownership — `DECIDED` (Owner, 2026-12-12)

- **Owner decision, verbatim.** "**OD-PKG-04: APPROVED — Option A.** Deployment adapters are owned and configured by
  the consumer, not the Suntory theme package. Do not retain `@astrojs/cloudflare` as a dependency required by theme
  consumers. The starter must document the consumer-side adapter installation and configuration. Under the sole
  acceptance gate `GATE-L5-PKG`, verify that the packed theme can be installed and consumed without a deployment
  adapter, and that consumer-owned adapter integration works within the frozen acceptance scope. Do not introduce an
  additional acceptance gate or expand the implementation scope to certify unrelated deployment platforms."
- **Constraints the decision carries** (Owner authorization 2026-12-12 §6.1): preserve the single portable
  `suntory-theme` package; no mandatory coupling to `@astrojs/cloudflare`; consumers select and configure optional
  deployment adapters; preserve approved base-path behavior; preserve applicable deployment compatibility; provide
  appropriate starter or deployment documentation; do not introduce unnecessary custom deployment abstractions.
- **Consistency.** SPEC `F-72` reads "Static default + optional platform adapters". This decision does not authorize
  actual deployment.
- **Effect on the contract.** §3.3 now forbids the adapter in every declaration mechanism a consumer receives, and forbids bundling it; P-04 now carries the positive
  consumer-adapter control and the negative manifest control.
- **Identifier check.** The previously recorded `OD-PKG-04` had the same meaning; no conflicting record was overwritten.
- **Traceability against the predicates (reconciled 2026-12-12, Owner instruction).** Each element of the decision maps to
  a predicate, not only to prose:

  | Decision element | Predicate | Mechanism coverage |
  |---|---|---|
  | not declared as a consumer dependency | P-04 | `dependencies`, `optionalDependencies`, `peerDependencies`, `peerDependenciesMeta`, `bundledDependencies`/`bundleDependencies` |
  | not bundled to the consumer | P-04 (tarball inventory) | `npm pack --dry-run --json` file list; vendored or `files`-included copy |
  | packed theme works without an adapter | P-05, P-06 | clean install with no adapter installed |
  | consumer-owned adapter integration works | P-04 positive control | consumer fixture installs and builds with its own adapter |
  | starter documents consumer-side adapter configuration | P-07 | starter documentation plus a build following it |
  | no blanket prohibition | §3.3 | `devDependencies` and transitive dependencies remain permitted |

  Baseline evidence for the mechanism enumeration, read at `dev` @ `9c37b625`: `package.json` declares 67
  `dependencies` including `@astrojs/cloudflare ^14.4.10`; `peerDependencies`, `peerDependenciesMeta`,
  `optionalDependencies`, `bundledDependencies` and `bundleDependencies` are absent; `files` is absent; and
  `npm pack --dry-run --json` (npm 11.19.1) lists 478 files with no `node_modules` entry. So today the adapter reaches a
  consumer only through `dependencies`, and the other mechanisms are latent — which is why the predicate must name them.

### OD-PKG-05 — Config diagnostic severity — `DECIDED` (Owner, 2026-12-12)

- **Owner decision, verbatim.** "**APPROVED — Option A.** Unknown configuration keys must produce errors. Recognized
  removed configuration keys must produce warnings with actionable migration guidance and must not silently affect
  runtime behavior. Verify both diagnostic severity and actual build behavior through positive and negative controls
  under the sole acceptance gate `GATE-L5-PKG`. The distinction between unknown and removed keys must be grounded in the
  approved configuration contract. Do not invent historical compatibility mappings or introduce an additional
  compatibility framework."
- **Authority it rests on.** Issue #19 body, "Config compatibility": "single root config with `schemaVersion`; site must
  build with no config file (all defaults); **unknown keys fail loudly** (see #16); cross-major migration via documented
  mapping table". SPEC line 154 incorporates #19's `OUT-0488` removed-key diagnostics.
- **Resolution: (A)** — unknown config key → error; known-removed key → warning with a migration hint (`OUT-0488`);
  missing config file → error unless `allowEmptyContent`; empty content root → warning.
- **Conflict recorded, and now settled by the Owner.** R9's delivery summary (Issue #5 comment `7269339537`, item 5)
  recommends "未知键 / 缺内容目录 = warning 汇总" — option (B) for unknown keys. The Owner chose (A), which also matches
  Issue #19. The R9 recommendation is superseded for this contract.
- **Correction to the 2026-12-11 revision.** §2 row D5 previously read "unknown-key severity is **not** specified in any
  approved source". That was wrong: Issue #19 specifies it. D5 is corrected above.
- **Constrains** P-13: both the diagnostic severity and the resulting build behaviour must be exercised.

### OD-PKG-07 — What the tarball ships: built or source — `DECIDED` (Owner, 2026-12-12)

- **Owner decision, verbatim.** "**OD-PKG-07: APPROVED — Option A.** Adopt the hybrid packaging model: Ship built
  `dist` artifacts for package entry points and configuration schemas. Ship required `.astro` components and CSS as
  source. Include corresponding type declarations where required by the public API contract. Exclude the starter and
  other non-distribution assets according to the frozen packaging contract. Do not require consumer-side install
  scripts to generate missing package artifacts. … Acceptance under the sole gate `GATE-L5-PKG` must exercise the
  actual packed tarball in an isolated consumer environment, without relying on workspace links, unpublished repository
  files, or pre-existing build artifacts. Verify both required artifact inclusion and prohibited artifact exclusion."
- **Authority it rests on.** Issue #22 proposes "`files` whitelist: built runtime (`dist/`), types, README/LICENSE,
  exported schema/templates only. No dev sources…"; A5 forbids install-phase scripts, which excludes build-at-install.
- **Consequence.** `.astro` and CSS cannot be prebuilt, so they ship as source and Astro compiles them in the consumer
  build; entry points and schemas ship built. §3.1 states the resulting membership exactly.
- **Constrains** P-01, and tightens P-05/P-06: the consumer install must use the packed tarball in an isolated
  environment, with no workspace link, no unpublished repository file and no pre-existing build artifact.

---

## 20. Persistence and recovery

- Persisted at `~/workspace/suntory-continuity/dispatch/wp-l5-pkg-cbe-contract.md`, with a machine-readable binding at
  `wp-l5-pkg-cbe-contract.json` (contract sha256, baseline, status, decision records).
- This document contains no machine absolute path that a committed product file would inherit; it lives outside the
  product worktree.
- Read-back verification: the JSON records the sha256 of this file and the sha256 recomputed from the file on disk must
  match, and every commit, tree, issue and comment reference in it must resolve.
- A clean-context session recovers by reading `~/workspace/suntory-continuity/HANDOFF-INDEX.md`, then this contract,
  then the binding record — no conversation memory required.
- Deliberately **not** committed to `audit-and-analysis`: doing so would move the R03 acceptance subject after its
  verdict. If the Owner wants this contract under version control, that is a separate authorized write.
