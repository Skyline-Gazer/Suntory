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

All sites use `build_instant = 2026-12-01T00:00:00Z`. Scheduled and expired
fixtures are evaluated against that instant. Time semantics follow ICR-OD-03:
site timezone is configurable (UTC default), bare dates use the site timezone,
explicit timestamps preserve the instant, expiry is at local end-of-day.

## Configuration keys used by fixtures

```yaml
site:
  title: string
  base: string            # "/" or "/blog/"
  defaultLocale: string   # configurable; package starter default is en
  locales: [string]       # default locale unprefixed
  timezone: string        # UTC in all fixtures
content:
  root: string            # "content"
features:
  <name>: false           # disabled features
```

## Content frontmatter keys used by fixtures

`title`, `published`, `expiresAt`, `draft`, `unlisted`, `noindex`, `private`,
`encrypted` (legacy), `password` (legacy), `passwordHint` (legacy),
`description`, `tags`, `category`, `cover`, `id` (declaredId), `slug`,
`translationKey`, `alias`.

`id` is optional. `slug` is URL-only. `translationKey` is independent of both.
`encrypted`/`password` are legacy metadata only; OD-E rejects or quarantines
them and never decrypts.

## Fixture families

| Family | Meaning |
|---|---|
| `locale` | single-language, multilingual, default-locale and prefix behavior |
| `content` | single-file Markdown, page bundle, nested path |
| `identity` | declaredId, slug edit, file move, duplicate identity |
| `taxonomy` | shared slug with labels, ja-only term, free tag, collision, reserved, empty |
| `cjk` | zh/ja content, search isolation, XML escaping |
| `state` | publication states and restrictive combinations |
| `legacy` | legacy encrypted article, gallery metadata, protected assets |
| `attachment` | containment, traversal, absolute/encoded paths, symlinks |
| `base` | `/blog/` deployment |
| `feed` | stable feed identity and rename/move behavior |
| `transition` | rename/delete/unpublish snapshots |
| `determinism` | repeated build and corrupt cache scenarios |
| `diagnostics` | config/schema/CLI negative inputs |
| `secret` | synthetic secret boundary |
| `sentinel` | surface-specific positive and negative leak markers |
| `upgrade` | user-data preservation across C1/C2/C1 |
| `agent` | agent task definitions and minimal-diff expectations |
| `scale` | 300 posts, 50 ja, 10 images |
| `router` | four router variants on identical content |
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

## Authority status

| Status | Meaning |
|---|---|
| `APPROVED` | accepted Owner decision or frozen contract |
| `CANDIDATE` | ICR-OD-05/08/10 scenario or agent-task proposal; not approved |
| `CONFLICT` | frozen matrix and Owner decision disagree; Owner decision governs, SPEC must resolve the residual wording |

## Symlinks and unreadable inputs

- Allowed internal symlink: `attach-symlink-in`, `attach-ok`.
- Escaping symlink (target outside content root but inside the site root):
  `attach-symlink-out`.
- Root symlink: `attach-root-symlink`.
- Symlinked content entry: `diag-symlink-content`.
- `diag-unreadable` is committed readable; `provision_unreadable.sh` creates a
  disposable copy with mode 000 because Git cannot store that mode.

No symlink target is absolute and no fixture follows a symlink outside its site
root. Symlink fixtures require a checkout that preserves symlinks (Linux/macOS,
or Git for Windows with symlink support); a checkout that materialises them as
plain files makes those fixtures INCOMPLETE, never PASS.

## Synthetic data rules

- Secrets are `POC_SECRET_*` strings; they are not valid credentials.
- Sentinels are `POC_SENTINEL_POS_*` and `POC_SENTINEL_NEG_*` strings.
- Assets are deterministic synthetic SVG/PDF/base64 bytes.
- No real personal data, private content, tokens, keys or account identifiers.
