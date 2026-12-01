# Q-FIXTURE fixture dialect

The exact product frontmatter and configuration schema are SPEC work. This
document fixes only the **fixture input dialect** and the semantics each
fixture exercises. Field spellings are placeholders that downstream candidate
construction must map to its SPEC; the expected outcomes are bound to the
accepted decisions, not to those spellings.

## Site tree

```
<site>/
  suntory.yaml        declarative site configuration (YAML 1.2)
  fixture.json        harness metadata (not consumed by the candidate)
  content/            configurable content root (default `content`)
  public/             user public assets (upgrade fixture only)
  src/                user overrides (upgrade fixture only)
  package.json        site manifest (upgrade fixture only)
  pnpm-lock.yaml      lockfile (upgrade fixture only)
```

`fixture.json` keys: `fixture_id`, `build_instant`, `default_locale`,
`locales`, `base`, `profile`, plus fixture-specific metadata.

All sites use `build_instant = 2026-12-01T00:00:00Z`. Time semantics follow
ICR-OD-03 and OD-C: site timezone is configurable (UTC default), bare dates use
the site timezone, explicit timestamps preserve the instant, expiry is at local
end-of-day, and rebuilds are externally triggered.

## Configuration keys used by fixtures

```yaml
site:
  title: string
  base: string            # "/" or "/blog/"
  defaultLocale: string   # configurable; package starter default is en
  locales: [string]       # default locale unprefixed
  timezone: string        # UTC, or Asia/Tokyo in the timezone fixture
content:
  root: string            # "content" or "site-content"
devPrivatePreview: bool   # private preview default-off / explicit opt-in
features:
  <name>: false           # disabled features
comments:
  provider: none
analytics:
  provider: none
vndb:
  enable: false
```

## Content frontmatter keys used by fixtures

`title`, `published`, `expiresAt`, `draft`, `unlisted`, `noindex`, `private`,
`encrypted` (legacy), `password` (legacy), `passwordHint` (legacy),
`description`, `tags`, `category`, `cover`, `id` (declaredId), `slug`,
`translationKey`, `alias`, `legacyGuid` (feed-migration input).

`id` is optional. `slug` is URL-only. `translationKey` is independent of both.
`encrypted`/`password` are legacy metadata only; OD-E rejects or quarantines
them and never decrypts.

## Fixture families

| Family | Meaning |
|---|---|
| `locale` | single-language, multilingual, default-locale and prefix behavior |
| `content` | single-file Markdown, page bundle, pages collection, nested path, custom root |
| `identity` | declaredId, slug edit, file move, duplicate identity |
| `taxonomy` | shared slug with labels, ja-only term, free tag, collision, reserved, empty |
| `cjk` | zh/ja content, search isolation, XML escaping |
| `state` | publication states and restrictive combinations |
| `preview` | private preview default-off and explicit local opt-in |
| `timezone` | non-UTC bare date, explicit instant, local end-of-day expiry |
| `legacy` | legacy encrypted article, gallery metadata, protected assets |
| `attachment` | containment, traversal, absolute/encoded paths, symlinks |
| `base` | `/blog/` deployment, base-aware robots |
| `feed` | stable feed identity, rename/move, legacy URL-GUID input |
| `transition` | rename/delete/unpublish snapshots |
| `determinism` | repeated build and corrupt cache scenarios |
| `diagnostics` | config/schema/CLI negative inputs |
| `secret` | synthetic secret boundary |
| `sentinel` | surface-specific positive and negative leak markers |
| `upgrade` | user-data preservation across C1/C2/C1 |
| `agent` | agent task definitions and minimal-diff expectations |
| `scale` | 300 posts, 50 ja, 10 images |
| `router` | four router variants on identical content |
| `scope` | optional default-off and removed-feature absence |
| `matrix` | auxiliary task/query/sentinel matrices |

## Expected-outcome vocabulary

| Value | Meaning |
|---|---|
| `PRESENT` | surface must contain the artifact or sentinel |
| `ABSENT` | surface must not contain it |
| `ERROR` | build or validator must fail closed with an actionable diagnostic |
| `WARN` | build succeeds with an actionable diagnostic |
| `DEV_ONLY` | local dev preview only; absent from production artifacts |
| `STUB` | alias stub with meta-refresh, noindex and canonical; no body |
| `PRUNE` | previously present artifact must be removed from that surface |
| `NO_ROUTE` | disabled feature produces no route |
| `STABLE` | identity or bytes must not change |
| `CHANGED` | identity must change and migration must be explicit |
| `INCOMPLETE` | unqualified input; never a PASS |
| `NOT_VERIFIED` | surface cannot be proven by this fixture (for example OG OCR) |
| `CANDIDATE_A/B/C` | unapproved ICR-OD-05 option scenario |
| `CANDIDATE` | unapproved ICR-OD-08/10 scenario or agent-task expectation |
| `CONFLICT` | frozen matrix and Owner decision disagree; retained as a traceable record |

`NOT_VERIFIED` is a separate expectation dimension, not an outcome status. An
APPROVED outcome may be NOT_VERIFIED (for example OG OCR or legacy GUID
serializer behavior) without becoming a binding acceptance assertion.

## Gate coverage model

`gate-outcome-coverage.tsv` maps every `(gate, fixture, outcome)` pair to one
classification:

| Classification | Meaning |
|---|---|
| `BINDING_ACCEPTANCE` | approved, non-NOT_VERIFIED acceptance assertion |
| `NOT_VERIFIED` | approved limitation; recorded, not binding |
| `CANDIDATE_PROBE` | unapproved ICR-OD-05/08/10 or agent-task probe |
| `CONFLICT_HISTORY` | retained frozen-matrix conflict record |

`gate-coverage.tsv` derives `required_fixtures` from non-candidate fixtures and
`optional_fixtures` from candidate-only fixtures. `site-expansion.tsv` expands a
SITE container only to the FX fixtures that the specific gate actually consumes.
Q-FIXTURE is a global prerequisite and is never used to satisfy an individual SP
gate's coverage.

## Execution-input contract

`execution-input-contract.tsv` is separate from the frozen outcome dataset. It
records required execution inputs that are not derived from the 1012
gate-outcome mappings, including the 19 previously required fixture/gate pairs
removed when gate coverage became outcome-derived. Input classes:

| Class | Meaning |
|---|---|
| `MANDATORY_EXECUTION_INPUT` | fixture must be consumed to collect evidence |
| `RETAINED_NAVIGATION_ACCEPTANCE` | nonvacuous SP-09 retained-navigation plan on C1, independent of C3 |
| `CANDIDATE_PROBE_HANDOFF` | candidate probe handoff; never mandatory acceptance or OD approval |

SP-07-INCR has required scale/transition/determinism inputs plus a candidate
incremental handoff. SP-09 has retained-navigation acceptance inputs plus
optional C3 router handoffs. Adding runtime assertions to this contract does not
rewrite the frozen outcomes.

## Authority status

| Status | Meaning |
|---|---|
| `APPROVED` | accepted Owner decision or frozen contract |
| `OPEN` | open decision (ICR-OD-05/08/10 or candidate-only expectation) |
| `CONFLICT` | frozen matrix and Owner decision disagree |
| `SUPERSEDED` | frozen row superseded by a later Owner decision |
| `CONTEXT` | reference-only marker, not an acceptance assertion |

## Symlinks and unreadable inputs

- Allowed internal symlink: `attach-symlink-in`, `attach-ok`.
- Escaping symlink (target outside content root but inside the site root):
  `attach-symlink-out`.
- Root symlink: `attach-root-symlink`.
- Symlinked content entry: `diag-symlink-content`.
- `diag-unreadable` is committed readable; `provision_unreadable.sh` creates a
  disposable copy with mode 000 because Git cannot store that mode. The
  verifier proves actual read denial and refuses to count a root bypass as PASS.

`SYMLINKS.tsv` records every symlink path, type and target independently of
dereferenced file hashes. Symlink fixtures require a checkout that preserves
symlinks; a checkout that materialises them as plain files is INCOMPLETE, while
a changed target in a symlink-capable checkout is FAIL.

## Synthetic data rules

- Secrets are `POC_SECRET_*` strings; they are not valid credentials.
- Sentinels are `POC_SENTINEL_POS_*` and `POC_SENTINEL_NEG_*` strings.
- Assets are deterministic synthetic SVG/PDF/base64 bytes.
- No real personal data, private content, tokens, keys or account identifiers.
