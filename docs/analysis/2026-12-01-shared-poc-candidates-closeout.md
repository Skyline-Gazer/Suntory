# Shared PoC Candidate Closeout Correction (2026-12-01)

- **Status: CANDIDATE_ARTIFACTS_CLOSEOUT_REVIEW_READY**
- Branch: `research/shared-poc-candidates`
- Worktree: `/home/ian/workspace/Suntory-shared-poc`
- Reviewed prior delivery: `b9c68a5b6c4ea1088a1ed7d0e5004201ea96db72`
- Correction source commit: `c2d8bc364dd672e5ae963d91b9f67443c7506a15`
- Product baseline: `9df2a1a2ebe895c277ea267434476acff7758fd6`
- Frozen research: `2d3be761df75c10dbc72c2dbb0c8573941d47c70`
- Owner authority: OD-A `7297642050`/`7297679354`, OD-B `7297747807`, OD-C `7298057393`,
  OD-D `7298373514`, OD-E `7298788701`; authorization delta `7298974845`

> **SUPERSEDED for Q-PKG qualification** by
> `docs/analysis/2026-12-01-shared-poc-candidates-qpkg-final.md`.
> Historical `poc.1`–`poc.4` remain preserved; Q-PKG C1/C2 successors are `poc.5`/`poc.6`.

> Disposable candidate correction only. No product implementation, product branch change, research
> archive change, Issue/Project mutation, C3 execution, formal SP gate, Gate B, SPEC freeze, release,
> publish or merge. Candidate evidence is not security acceptance.

---

## 1. D1–D9 resolution

Full table: `docs/evidence/2026-12-01-shared-poc-candidates/closeout/d1-d9-resolution.tsv`.

| Item | Resolution |
|---|---|
| D1 Owner decisions | 33-row conformance matrix; accepted statuses use OD-A–E; only ICR-OD-05/08/10 remain `POC_DEPENDENT_OPEN`; scope-removed and merged records are explicit |
| D2 Security/legacy | Legacy password/encrypt fail closed; no title/description/tags/cover/attachment/metadata publication; one eligibility model with per-surface projections |
| D3 Config boundary | Effective YAML read in Node/build only; routes import a default-deny `suntory-theme:public` projection; unknown keys fail with redacted diagnostics; env secret absent from `dist` |
| D4 Immutable lifecycle | `poc.1`/`poc.2` preserved byte-for-byte; `poc.3`/`poc.4` separately versioned with provenance |
| D5 Packed parity | Fresh dirs, exact tarball, no source substitution, installed contents match tarball, npm/pnpm lockfiles, path and content parity |
| D6 Harness | PASS/FAIL/INCOMPLETE separated; self-tests prove failure→1 and missing/unreadable→3; artifact hashes checked before execution |
| D7 Build clock | One injected build instant; site timezone; bare dates in site timezone; explicit instants preserved; end-of-day expiry |
| D8 Packed CLI/upgrade | Installed CLI version/validate; C2 successor only from C1 successor + overlay; user data unchanged across upgrade/rollback |
| D9 Readiness | Historical vs successor artifacts, Q-PKG vs SP acceptance, C2 vs SP-08, C3 vs SP-09, AUTH-05/07/08, Q-FIXTURE/Q-SP all separated |

---

## 2. Owner Decision reconciliation

Full matrix: `closeout/owner-decision-conformance.tsv` (25 original ODs + 8 derived records).

| Class | Count | Effective status |
|---|---:|---|
| Original ODs accepted (including legacy fail-closed and scope-removed dispositions) | 22 | `ACCEPTED`, `ACCEPTED_LEGACY_FAIL_CLOSED`, `SCOPE_REMOVED` |
| Original ODs still pending candidate evidence | 3 | `ICR-OD-05`, `ICR-OD-08`, `ICR-OD-10` → `POC_DEPENDENT_OPEN` |
| Derived policy records accepted | 5 | `P2-NEW-OD-01/02/03/04/05` |
| Derived authorization record | 1 | `P2-NEW-OD-06` resolved by authorization delta `7298974845` |
| Derived alias / open TODO | 2 | `P2-NEW-OD-08` alias of `ICR-OD-07`; `P2-NEW-OD-07` `OPEN_TODO` |

Stale `UNAPPROVED` classifications are corrected in the matrix. No new Owner decision is invented.

---

## 3. Candidate corrections against approved contracts

| Contract | Before | Corrected candidate |
|---|---|---|
| Config | JS options in `astro.config.mjs` | Site-owned `suntory.config.yaml` (YAML 1.2), strict validation, Node/build-only effective config |
| Config exposure | Importable server-config virtual module | Default-deny `suntory-theme:public` projection; no server config import; redacted diagnostics |
| Locale layout | All locales prefixed (`/en/`, `/ja/`) | Default locale unprefixed (`/`, `/posts/...`), non-default prefixed (`/ja/...`); configurable default; en only as starter fallback |
| Identity | File path/URL id conflated | Path-derived locale-qualified `storageId`, locale-neutral `contentKey`, optional `declaredId`, independent `translationId`, URL-only slug, stable feed ID and cacheKey |
| Feed identity | URL-derived GUID, implicit permalink | Stable `urn:suntory:post:<id>:<locale>`; RSS `isPermaLink=false`; Atom stable `<id>`; locale variants distinct |
| Taxonomy | Slugified tag strings only | Term id identity with per-locale label and slug from `taxonomies.tags`; unknown term fails |
| Eligibility | `renderable/listed/indexed` booleans | One publication record with `html/list/sitemap/feed/llms/mirror/search` projections; noindex and unlisted direct-URL only; private/draft/scheduled/expired excluded from production |
| Legacy protection | Title-only protected cards | Legacy `password`/`encrypted`/`cipher`/`:::encrypt` rejected with `LEGACY_ENCRYPTED_FAIL_CLOSED`; no decrypt, downgrade or publication |
| Build clock | `new Date()` per surface | One `buildInstant` (env/config/default); site timezone; bare-date and end-of-day semantics; deterministic builds |
| CLI | Source-tree script | Installed `suntory-theme` binary with `validate`/`check`, JSON output, exit 0/2/64 |

Candidate choices that remain unapproved are recorded in the matrix: generated JSON Schema/editor
schema, starter/init, robots.txt, dev preview, rename/move continuity and optional features are gaps,
not silently claimed.

---

## 4. Artifact lifecycle

```mermaid
flowchart LR
  H1[poc.1 historical<br/>b4389b4f…] -->|preserved| H1
  H2[poc.2 historical<br/>8fbe7bf8…] -->|preserved| H2
  S1[poc.3 C1 successor<br/>6f43d3e9…] -->|+ overlay| S2[poc.4 C2 successor<br/>fe601eea…]
  S1 --> SP08[SP-08 upgrade/rollback only]
```

| Artifact | SHA-256 | Bytes | Source SHA | Role |
|---|---|---:|---|---|
| `poc.1` | `b4389b4f6968dce41160699435dca31b02cf2d76215a09a9a12b57a727afcc22` | 11062 | `a4cabba1` | historical C1 |
| `poc.2` | `8fbe7bf879bc16739b35a109186803029a483fab3284d5435ea81269a3d26484` | 11084 | `a4cabba1` | historical C2 |
| `poc.3` | `6f43d3e9702f72bf3871b6930ad14a2d68edc6cddf8b7a0d4a2da39927e24445` | 16914 | `c2d8bc36` | C1 successor |
| `poc.4` | `fe601eeaa9c3b38a5e0fa46eaff64a531c6a6bf750ae99b63cfc06edb450147d` | 18130 | `c2d8bc36` | C2 successor |

Provenance includes source/tree/overlay hashes, toolchain, manifest hash, packed-file list and the
`yaml@2.9.1` runtime dependency. Historical tarballs were not overwritten.

---

## 5. Packed-consumer and CLI evidence

- `C3_GATE: PASS (131 checks)` — `verification/c3-assertions.tsv`.
- `C4_GATE: PASS (36 checks)` — `verification/c4-assertions.tsv`.
- Fresh npm and pnpm consumers install the exact tarball by absolute path; `realpath` is outside the
  source tree; installed file hashes match the tarball.
- npm and pnpm produce identical normalized paths and content hashes.
- Installed CLI: `suntory-theme --version` → `0.0.0-poc.3` / `0.0.0-poc.4`; `validate --root . --json` → `ok:true`.
- Upgrade C1 successor→C2 successor and rollback leave `content/`, `src/`, `astro.config.mjs`,
  `suntory.config.yaml` and `tsconfig.json` unchanged; only manifests/lockfiles change.
- C2 successor adds `feeds.maxItems`; `feeds.limit` remains a deprecated alias with a warning.

---

## 6. Security evidence

`closeout/security-evidence.tsv`:

- **SEC-R11-12 PRESENT** in both successors (`private:true`, `files` whitelist, `publishConfig`).
- **SEC-R11-01 / basic legacy fail-closed PRESENT** as candidate behavior: legacy protected/encrypted
  entries are rejected, never title-only published, and never exported to HTML/feeds/llms/mirrors.
- **SEC-R11-02/04/16 ABSENT** and not claimed; no VNDB, new-post or scanner implementation exists.
- Secret-bearing YAML fails with `CONFIG_UNKNOWN_KEY` and does not echo the value; an environment
  secret is absent from `dist`.
- AUTH-08 product fixes are not present in candidate bytes. Any later fix needs a separately
  versioned derivative and affected-gate rerun.

---

## 7. Readiness

`closeout/readiness.tsv`:

| Record | State |
|---|---|
| Q-PKG C1 historical / successor | READY (candidate artifact only), not SP-01 acceptance |
| Q-PKG C2 successor | READY for SP-08 only; does not block C1 experiments |
| Q-FIXTURE | PENDING (independent correction/review) |
| Q-SP | NOT EXECUTED (independent of package availability) |
| SP-01..SP-12 | NOT EXECUTED; no PASS claim |
| C3 | NOT EXECUTED; separate AUTH-06 experiment |
| SP-09 minimum navigation | Does not depend on C3 |
| AUTH-05 | Authorized, not executed; actual prerequisites remain |
| AUTH-07 | DEFERRED |
| AUTH-08 | Authorized, not in candidate bytes |
| Gate B / SPEC / Release | NOT AUTHORIZED |

---

## 8. Remaining candidate gaps

- Generated JSON Schema/editor schema and the thin starter/init CLI are not implemented.
- No robots.txt route with `/_astro/` allow; robots meta and base-aware canonical/sitemap are present.
- Dev-server preview of draft/future/expired and explicit private preview are not executed.
- Rename/move/locale/GUID continuity beyond a slug edit is not fully tested.
- No attachments/album/gallery surface, so ICR-OD-05 and album quarantine are not exercisable.
- No incremental build/cache, stale cleanup, 300-post scale, Pagefind, client router or optional features.
- No browser/a11y/performance measurement.
- Q-FIXTURE and Q-SP remain pending/independent.

---

## 9. Changed paths and commit

Full inventory: `closeout/changed-paths.tsv`.

- Correction source commit: `c2d8bc364dd672e5ae963d91b9f67443c7506a15`.
- Delivery commit and remote branch SHA: reported in the delivery reply after the push.
- **STOP at CANDIDATE_ARTIFACTS_CLOSEOUT_REVIEW_READY.**
