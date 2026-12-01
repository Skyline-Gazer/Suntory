# Shared PoC Q-FIXTURE — Fixture Preparation and Qualification (2026-12-01)

- **Status: Q_FIXTURE_REVIEW_READY**
- Branch: `research/shared-poc-q-fixture`
- Base: `2d3be761df75c10dbc72c2dbb0c8573941d47c70` (frozen research archive; docs-only)
- Independent worktree: `/home/ian/workspace/Suntory-q-fixture`
- Exclusive report: `docs/analysis/2026-12-01-shared-poc-q-fixture.md`
- Exclusive evidence: `docs/evidence/2026-12-01-shared-poc-q-fixture/`
- Product baseline: `9df2a1a2ebe895c277ea267434476acff7758fd6` (reference only)
- Owner authorization: Issue #15 comment `7298974845`
- Owner decisions: `7297642050`, `7297679354`, `7297747807`, `7298057393`, `7298373514`, `7298788701`

This delivery freezes and locally qualifies the shared fixture input set for the
Shared PoC. It does **not** construct C0/C1/C2/C3, execute any SP-xx gate,
qualify the offline scanner (Q-SP), approve ICR-OD-05/08/10, freeze a SPEC, pass
Gate B, implement product code, publish or deploy. Expected outcomes are derived
from accepted Owner decisions and frozen contracts, **not** from current product
implementation behavior.

---

## 1. Authority consumed

| Input | Revision | Role |
|---|---|---|
| Frozen research archive | `2d3be761` | P1–P4-E combined authority |
| ICR protocol and contracts | `40b52ec3` | Shared PoC protocol, eligibility, identity, diagnostics |
| Product baseline | `9df2a1a2` | Reference only; no behavior inference |
| Owner authorization | `7298974845` | AUTH-01–06/08 authorized; AUTH-07 deferred |
| Owner decision deltas | `7297642050`…`7298788701` | 22/25 product ODs adjudicated |

### 1.1 Final authoritative index

`docs/evidence/2026-11-30-scope-closeout-p4-e/final-authoritative-index.tsv`
row `SHARED_POC`: 16 PoC records, **0 executed**. Row `EFFECTIVE_DEPENDENCY_EDGES`:
231 effective edges (frozen 232 minus historical non-blocking E231). Row
`EFFECTIVE_DEPENDENCY_NODES`: 107 retained nodes.

### 1.2 Effective dependency graph

Relevant edges:

| Edge | Meaning |
|---|---|
| `E010` | `AUTH-01 -> Q-FIXTURE-AVAIL`: fixture freeze authorized by AUTH-01 |
| `E023/E026/.../E056` | `Q-FIXTURE-AVAIL -> SP-xx-START`: fixture freeze is a start prerequisite for all 13 experiment starts |
| `E061` | `Q-FIXTURE-AVAIL -> SP-07-INCR-START` |
| `E102/E108` | `Q-FIXTURE-AVAIL -> SP-10/SP-12-SECURITY-ACCEPTED`: mandatory legacy synthetic negatives |
| `E138` | `Q-FIXTURE-AVAIL -> DECISION-MIGRATION-BASIC`: basic fail-closed policy requires legacy fixtures |
| `E144` | `SPEC -> GATE-B`: fixtures feed decisions, not Gate B directly |

Q-FIXTURE does **not** depend on C0/C1/C2/C3, Q-PKG, Q-SP or any product
implementation. Its readiness is an independent prerequisite.

### 1.3 Shared PoC register

`docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv`
row `Q-FIXTURE`:

- type `PREREQUISITE`, domain `fixture freeze`, applicability `REQUIRED_ARCH`;
- authorization `AUTH-01`; start condition `AUTH-01 granted`;
- scope: **freeze retained + OPTIONAL disabled + REMOVE absence + legacy
  synthetic negative fixtures**;
- status `DEFINED_NOT_EXECUTED`; no separate security subgate.

### 1.4 Accepted Owner deltas

The following deltas directly change fixture expectations:

| Decision | Effect on Q-FIXTURE |
|---|---|
| OD-A `7297642050` | ICR-OD-12 content root, ICR-OD-17 identity, ICR-OD-13 schema route, ICR-OD-04 diagnostics |
| OD-A-S `7297679354` | Page Bundle, no depth limit, optional declaredId, `suntory check`, aggregate diagnostics |
| OD-B `7297747807` | ICR-OD-02 locale layout/prefix; ICR-OD-06 taxonomy |
| OD-C `7298057393` | OD-03 noindex exclusion; ICR-OD-16 private; OD-07 dev preview; ICR-OD-03 time; ICR-OD-09 option B feed identity; ICR-OD-07 index; OD-08 robots |
| OD-D `7298373514` | ICR-OD-01 YAML config; ICR-OD-14 starter/CLI; P2-NEW-OD-03 asset removal; P2-NEW-OD-04 default off |
| OD-E `7298788701` | OD-01 secret boundary; OD-02/05 legacy fail-closed; OD-04/06 scope-removed; ICR-OD-11 scanner; P2-NEW-OD-01/02 legacy policy |
| AUTH `7298974845` | AUTH-01–06/08 authorized; AUTH-07 deferred; ICR-OD-05/08/10 remain open |

`final-owner-delta.tsv` D-03 (F-34 article encryption REMOVE), D-15–D-18
(F-60/61/62/63 REMOVE), and D-10/D-12 (F-53/F-55) are reflected as legacy
absence and feature-absence fixtures.

---

## 2. Fixture model

The fixture tree is a **site input set**, not a build output. Each site is a
complete synthetic consumer tree:

```
fixtures/sites/<site>/
  suntory.yaml        declarative config (ICR-OD-01 dialect)
  fixture.json        harness metadata (build instant, locales, base)
  content/            configurable content root (ICR-OD-12)
  public/, src/, package.json, pnpm-lock.yaml   (upgrade fixture only)
```

All sites use `build_instant = 2026-12-01T00:00:00Z`. Field spellings are
fixture-dialect placeholders; semantics are bound to the accepted decisions.
The dialect is documented in `fixtures/../fixture-spec.md`.

### 2.1 Inventory

| Metric | Value |
|---|---:|
| Site trees | 46 |
| Fixture manifest rows | 142 |
| Expected-outcome rows | 476 |
| Files | 616 |
| Symlinks | 5 |
| Gate coverage rows | 16 |
| Authority refs | 108 |

### 2.2 Family matrix

| Family | Rows | Representative fixtures | Applicable gates |
|---|---:|---|---|
| site | 46 | complete input trees | all |
| state | 16 | public, unlisted, noindex, private, draft, scheduled, expired, invalid, unknown, 5 combinations | SP-02/05/06/07/10/12 |
| diagnostics | 12 | unknown key, bad YAML, deprecated key, secret literal, missing/empty root, duplicate/uppercase locale, missing schema, unreadable, bad args, symlink | SP-02/03/10/12 |
| attachment | 8 | containment, traversal, absolute, encoded, symlink-out, symlink-in, root symlink, protected | SP-02/10 |
| locale | 7 | single, multi prefix, default-ja, partial, orphan, cross-slug, base | SP-03/04/05 |
| taxonomy | 6 | shared label, ja-only, free tag, collision, reserved, empty | SP-04 |
| identity | 6 | declaredId, slug edit, file move, duplicate id/slug, reserved slug | SP-02/04 |
| agent | 6 | base + five agent tasks | SP-02/12 |
| feed | 5 | stable ID, fallback, rename, move, collision | SP-05 |
| router | 4 | A/B/C/D identical content | SP-09 |
| upgrade | 3 | user data, removed key, rollback | SP-08/12 |
| transition | 3 | v1/v2/v3 rename/delete/unpublish | SP-04/05/06/07/10 |
| matrix | 3 | agent tasks, CJK queries, sentinels | SP-02/03/10 |
| legacy | 3 | encrypted article, gallery metadata, protected attachment | SP-02/10/12 |
| determinism | 3 | repeated build, corrupt cache, incremental candidate | SP-07 |
| content | 3 | single file, page bundle, nested path | SP-02 |
| sentinel | 2 | positive surfaces, negative protected | SP-10 |
| cjk | 2 | zh+ja content, XML escaping | SP-03/05/06 |
| secret | 1 | synthetic secret boundary | SP-10/12 |
| scale | 1 | 300 posts, 50 ja, 10 images | SP-07/11 |
| markdown | 1 | callout/math/mermaid degradation | SP-05/06 |
| base | 1 | `/blog/` deployment | SP-04/05 |

---

## 3. Expected-outcome matrix

The authoritative machine-readable matrix is
`expected-outcomes.tsv` (476 rows, every row names a surface, expectation,
authority ref and applicable gate). `fixture-manifest.tsv` carries the
fixture-level gate list.

### 3.1 Publication-state matrix

Legend: `P` present, `A` absent, `E` build error, `D` dev preview only,
`S` alias stub, `N` no route, `PR` prune.

| Fixture state | build | html | dev | list | sitemap | rss/atom | pagefind | llms | mirror | jsonld | assets | deploy cache |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| public | P | P | P | P | P | P | P | P | P | P | P | P |
| unlisted | P | P | P | A | A | A | A | A | A | A | P | P |
| noindex (OD-03) | P | P | P | A | A | A | A | A | A | A | P | P |
| private (ICR-OD-16) | A | A | A | A | A | A | A | A | A | A | A | PR |
| draft (OD-07) | A | A | D | A | A | A | A | A | A | A | A | PR |
| scheduled | A | A | D | A | A | A | A | A | A | A | A | PR |
| expired | A | A | D | A | A | A | A | A | A | A | A | PR |
| invalid / unknown | E | A | A | A | A | A | A | A | A | A | A | E |
| legacy protected (OD-E) | E | A | A | A | A | A | A | A | A | A | A | PR |
| alias | P | S | P | A | A | A | A | A | A | A | A | P |
| deleted / renamed | A | PR | A | PR | PR | PR | PR | PR | PR | PR | PR | PR |
| disabled feature | P | N | P | N | N | N | N | N | N | N | N | P |

Combinations exercise restrictive precedence:

| Combination | Expected precedence |
|---|---|
| draft + protected | validity/protection wins; legacy reject; no artifact |
| future + unlisted | lifecycle wins; no artifact until publish, then unlisted |
| noindex + protected | protection wins; legacy reject; no artifact |
| private + draft | private wins; no dev preview by default |
| expired + protected | lifecycle terminal + legacy reject; pruned |
| invalid + private/noindex | validity wins; build error, no artifact |
| unknown + private/draft | validity wins; build error, no artifact |

### 3.2 Locale and identity

- Single-language: no mandatory locale directories; default locale unprefixed;
  no extra locale routes or JS.
- Multilingual: default locale unprefixed, non-default locales prefixed;
  configured default `ja` produces `/` for ja and `/en/` for en; never
  hard-code en or zh.
- Translation groups: explicit `translationKey`; default grouping by
  locale-neutral `contentKey`; partial and orphan groups produce no fake
  alternate page.
- Identity: path-derived `contentKey`/`storageId`; optional `declaredId`;
  URL-only `slug`; independent `translationId`; slug edit keeps identity; path
  move without `declaredId` changes identity and requires explicit migration;
  duplicate declaredId, duplicate urlSlug and reserved segment are fatal and
  name both paths; cross-locale same slug is legal for distinct pages.
- Feed identity (ICR-OD-09 option B): stable identity independent of URL,
  `isPermaLink=false`, Atom stable ID, distinct IDs per locale variant,
  deterministic fallback, rename/move continuity contract.

### 3.3 Legacy and attachment expectations

OD-E supersedes the original encryption proposals:

- Legacy encrypted article: reject with actionable path diagnostics; no
  plaintext, no ciphertext artifact, no decrypt, source preserved.
- Legacy gallery: manifest, cover, originals and metadata quarantined from all
  public outputs, logs/caches and distribution boundaries.
- Protected attachment: never published under any attachment option.
- Ordinary attachment publication is **ICR-OD-05 open**; only containment and
  protected absence are approved expectations.

### 3.4 Sentinels

Positive sentinels (`POC_SENTINEL_POS_*`) are placed on public content for HTML,
feed, sitemap, Pagefind, llms.txt, llms-full, mirror, JSON-LD, index export and
OG. Negative sentinels (`POC_SENTINEL_NEG_*`) are placed in legacy protected
body, description, tag, hint, filename, gallery manifest/cover, protected asset,
config diagnostic and log path. Negative sentinels must be absent from every
public surface; positive sentinels must appear individually, not by any-match.
OG text remains `NOT_VERIFIED` until an OCR gate exists.

---

## 4. Gate coverage

| Gate | Readiness | Fixture coverage | Blocker |
|---|---|---|---|
| Q-FIXTURE | **READY** | frozen tree, tree SHA, generator idempotence | none |
| Q-PKG | MISSING | fixture inputs ready | no C0/C1/C2/C3 |
| Q-SP | MISSING | scanner dirty-dist fixtures are Q-SP scope | qualification not executed |
| SP-01 | INPUTS_READY | single-en, multi-en-ja, upgrade | Q-PKG |
| SP-02 | INPUTS_READY | content, identity, attachments, legacy, diagnostics | Q-PKG; ICR-OD-05 final acceptance |
| SP-03 | INPUTS_READY | single, multi, default-ja, translation, CJK | Q-PKG |
| SP-04 | INPUTS_READY | taxonomy, alias, base, identity, transitions | Q-PKG |
| SP-05 | INPUTS_READY | states, base, multi-locale, feed identity | Q-PKG |
| SP-06 | INPUTS_READY | states, locales, base, transitions | Q-PKG |
| SP-07-BASE | INPUTS_READY | scale-300, transitions, determinism | Q-PKG |
| SP-07-INCR | CANDIDATE_ONLY | incremental scenarios | ICR-OD-08 open |
| SP-08 | INPUTS_READY | upgrade/rollback, removed key | Q-PKG C1+C2 |
| SP-09 | INPUTS_READY | four router variants | Q-PKG C3; ICR-OD-10 open |
| SP-10 | INPUTS_READY | legacy, sentinels, attachments, transitions | Q-PKG; Q-SP; OD-01 |
| SP-11 | INPUTS_READY | full multi-locale set | Q-PKG; budgets not fixtures |
| SP-12 | INPUTS_READY | diagnostics, invalid, symlink, bad args | Q-PKG; Q-SP for scanner assertions |

`Q-FIXTURE` is READY because the tree is frozen, its digest is recorded, every
declared fixture is present, and regeneration is byte-identical. This is a
prerequisite readiness statement, not a PoC gate verdict.

---

## 5. Undecided and candidate scenarios

| Decision | Status | Fixture treatment |
|---|---|---|
| ICR-OD-05 attachment publication | OPEN | `FX-ATTACH-OK` carries three `CANDIDATE_A/B/C` options; containment and protected absence are approved under every option |
| ICR-OD-08 incremental default / `--force` | OPEN | `FX-INCREMENTAL-DEFAULT` carries `CANDIDATE_A` (off, force removed) and `CANDIDATE_B` (on after determinism); L2 determinism and stale cleanup are approved |
| ICR-OD-10 router choice | OPEN | `FX-ROUTER-A/B/C/D` on identical content; only the four-variant measurement protocol is approved |
| ICR-OD-09 feed identity | ACCEPTED option B | stable identity expectations are approved; legacy URL-GUID migration corpus remains SPEC work |
| Agent tasks | CANDIDATE | five task definitions with minimal-diff expectations; not product approval |

Candidate rows are `CANDIDATE` in `expected-outcomes.tsv`; they must not be
reported as PASS or as approved behavior.

---

## 6. Conflicts and errata

| ID | Conflict | Resolution |
|---|---|---|
| QF-E1 | Protocol §4.2 expects ciphertext rendering for protected fixtures; OD-E removes encryption | Retain fixtures as **legacy negatives**; expected reject/quarantine, no decrypt, no ciphertext artifact |
| QF-E2 | Protocol §4.2 says expired is absent everywhere; OD-07 approves dev preview for expired | Production absent; `dev = DEV_ONLY` |
| QF-E3 | ICR publication matrix marks noindex list/taxonomy `YES`; OD-03 excludes noindex from discovery surfaces | list/search/sitemap/feed/llms excluded; taxonomy marked `CONFLICT` pending SPEC wording |
| QF-E4 | ICR identity table marks GUID `UNRESOLVED`; OD-C accepts option B | Expectations follow OD-C option B |
| QF-E5 | ICR matrix says private has no dev preview; OD-C allows explicit opt-in | Default off is asserted; opt-in is SPEC detail |
| QF-E6 | Protocol SP-09 expects encrypted decrypt/replay; OD-E removes encryption | Router fixture keeps a legacy encrypted page for absence checks, not decrypt/replay |
| QF-E7 | Protocol SP-07 exempts encrypted artifacts from byte determinism; encryption removed | Determinism applies to all remaining public artifacts; legacy inputs are rejected |
| QF-E8 | Q-FIXTURE protocol references `callout` and taxonomy collision/empty term; not in the task list | Added `FX-MARKDOWN-EXT`, `FX-TAX-COLLISION`, `FX-TAX-RESERVED`, `FX-TAX-EMPTY` |

---

## 7. Synthetic data, secrets and provenance

`provenance.tsv` records nine data classes:

- generated site content/config/assets: synthetic, no real user content;
- `POC_SECRET_*`: synthetic secret-shaped strings, never valid credentials;
- `POC_SENTINEL_POS_*` / `POC_SENTINEL_NEG_*`: surface coverage and leak markers;
- deterministic synthetic SVG/PDF/base64 assets and ciphertext-like blobs;
- read-only Owner comment and frozen-row authority copies.

The validator scans every text fixture for common real-secret patterns
(`AKIA…`, `ghp_…`, `sk-…`, `xox…`, private-key headers, JWT-like strings) and
finds none. `POC_SECRET_*` appears only in declared legacy/protected fixtures.

---

## 8. Generator, manifest, checksums, validator

| Artifact | Purpose |
|---|---|
| `generate_fixtures.py` | single deterministic source of truth; no network, clock or randomness |
| `fixture-manifest.tsv` | 142 fixture rows: id, family, site, path, kind, scenario, status, gates |
| `expected-outcomes.tsv` | 476 per-fixture/per-surface expectations with authority ref and gate |
| `gate-coverage.tsv` | 16 gate rows with readiness and requirement |
| `provenance.tsv` | synthetic-data provenance |
| `authority/authority-rows.tsv` | 108 frozen rows/sections and Owner comment hashes |
| `authority/owner-comments/` | read-only Owner decision comment copies with `SOURCE.tsv` |
| `TREE-SHA256` | canonical fixture tree digest |
| `SHA256SUMS` | checksums of immutable files |
| `validate_fixtures.py` | independent structural, semantic, authority, checksum and idempotence validator |
| `provision_unreadable.sh` | disposable mode-000 copy for the unreadable-input fixture |
| `reproduce.sh` | regenerate → validate → verify checksums |

Checksum policy: `SHA256SUMS` covers every immutable file except itself and the
volatile validation outputs (`validation.json`, `validation.log`,
`reproducibility.log`).

---

## 9. Validation results

Command: `./reproduce.sh` (generator, validator, `sha256sum -c`).

| Check group | Result |
|---|---|
| Structural (manifest, outcomes, gates, paths, coverage) | PASS |
| Fixture semantics (locale, content, identity, taxonomy, states, combos, legacy, attachments, transitions, upgrade, routers, scale, diagnostics, markdown) | PASS |
| Sentinels (20 markers; positive presence, negative absence) | PASS |
| Secret scan (no real-secret patterns; synthetic only) | PASS |
| Symlink/path safety (no absolute targets; no site-root escape) | PASS |
| Authority readback (104 extracted refs against `2d3be761`/`40b52ec3`; 4 explicit markers) | PASS |
| Generator idempotence (temp regeneration, byte-identical tree and matrices) | PASS |
| Checksums | PASS |

- **822/822 checks passed, 0 failed.**
- Fixture tree digest:
  `417e253aabc9027d34a1278730f640571c67bfeaf9e61a88b309ff1c6ddb457b`
- Tree: 616 files, 5 symlinks.
- `SHA256SUMS` digest:
  `cb3afb6856be13915b47915f2fa8bb1a1ade4237a9597a5ab9d8206dcd684d45`
- Authority rows: 108 = 104 extracted frozen rows/sections/comments + 3
  explicit `ICR-OD-05/08/10` open-decision markers + 1 product-baseline marker.

`validation.json`, `validation.log` and `reproducibility.log` hold the full run.

---

## 10. Reproducibility

```bash
cd docs/evidence/2026-12-01-shared-poc-q-fixture
./reproduce.sh
```

Requirements: Python 3 and the git object store containing
`2d3be761df75c10dbc72c2dbb0c8573941d47c70` and
`40b52ec33e75250cd5418921227ac16cc5849ec1`. The authority copies are committed,
so fixture regeneration itself does not need network access.

---

## 11. Missing or unqualified fixtures

| Item | Status | Reason / owner |
|---|---|---|
| C0/C1/C2/C3 artifacts | MISSING | Q-PKG scope; separate candidate construction, not Q-FIXTURE |
| Offline scanner dirty-dist fixtures and qualification | MISSING | Q-SP scope; not executed |
| Actual candidate build outputs | NOT_VERIFIED | no C1; expected outcomes are contracts, not observations |
| Browser/WebKit/Firefox, CWV, axe results | NOT_VERIFIED | SP-09/SP-11 execution scope |
| npm/pnpm consumer install results | NOT_VERIFIED | SP-01 execution scope; no C1 |
| OG text leak proof | NOT_VERIFIED | needs OCR gate; counted-not-scanned |
| Legacy URL-GUID migration corpus | NOT_QUALIFIED | ICR-OD-09 option B approved, but migration from legacy URL GUIDs needs the candidate serializer and explicit continuity contract |
| ICR-OD-05 attachment publication | CANDIDATE_ONLY | open decision |
| ICR-OD-08 incremental default | CANDIDATE_ONLY | open decision |
| ICR-OD-10 router choice | CANDIDATE_ONLY | open decision |
| Private preview opt-in | NOT_EXERCISED | default-off asserted; opt-in is SPEC detail |
| Real user content/assets | OUT OF SCOPE | synthetic-only rule |

No fixture is silently omitted: every gap is either outside Q-FIXTURE scope or
explicitly marked `CANDIDATE`/`NOT_VERIFIED`.

---

## 12. Boundary and stop

- No product code, product branch, `main`, `dev` or `audit-and-analysis` change.
- No C0/C1/C2/C3 construction.
- No PoC gate execution, scanner qualification, SPEC, Gate B, release or deploy.
- Frozen research inputs are read-only; only new exclusive evidence/report paths
  are written.
- Owner decisions are consumed as deltas; no decision is re-adjudicated.
- `ICR-OD-05/08/10` remain OPEN; candidate scenarios are not approvals.

**STOP at Q_FIXTURE_REVIEW_READY.** Await independent review. The final commit
and remote branch SHA are reported in the delivery reply.
