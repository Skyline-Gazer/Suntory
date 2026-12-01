# Shared PoC Candidates — disposable

This directory contains the **disposable** Shared PoC candidate architecture, not product code.
It produces immutable candidate tarballs for the Shared PoC gates. It must never be merged into
`dev`/`main`, published to a registry, or treated as an implementation of the Integrated SPEC.

## Artifact classes

| Candidate | Version | Role |
|---|---|---|
| C1 historical | `0.0.0-poc.1` | Original primary tarball; preserved byte-for-byte |
| C2 historical | `0.0.0-poc.2` | Original upgrade/rollback version; preserved byte-for-byte |
| C1 successor | `0.0.0-poc.3` | Corrected primary candidate for approved contracts |
| C2 successor | `0.0.0-poc.4` | Corrected upgrade/rollback version; C1 successor + overlay |

Historical hashes are pinned in `scripts/artifacts.lock`; successors are pinned there too.
Never overwrite a tarball or reuse a candidate identity for changed bytes.

## Layout

- `theme/` — C1 successor source (site-owned YAML config, public projection, identity, publication).
- `c2/overrides/` — only the files C2 successor changes; `scripts/build-c4.sh` copies C1 and overlays them.
- `consumer/` — user-owned YAML config, content, `src/content.config.ts`, one user page.
- `fixtures/` — negative fixtures (legacy password/encrypt, duplicate, reserved, unknown taxonomy,
  invalid/ambiguous time, secret-bearing YAML, unknown integration option).
- `scripts/` — build/verification recipes, artifact hash lock, time/publication self-tests.
- `artifacts/` — immutable tarballs, provenance and checksums.

## Approved-contract behavior exercised

- Site-owned declarative YAML (`suntory.config.yaml`), strict validation, Node/build-only effective config.
- Default-deny public projection; no importable server config; redacted config diagnostics.
- Default locale unprefixed; non-default locales prefixed; configurable default; en only as starter fallback.
- Path-derived `storageId`, locale-neutral `contentKey`, optional `declaredId`, independent
  `translationId`, URL-only slug, stable feed GUID (`isPermaLink=false`) and cacheKey.
- Taxonomy identity is the term id; label and slug are per-locale.
- One publication eligibility record with per-surface projections: noindex/unlisted direct-URL only,
  private/draft/scheduled/expired excluded from production, legacy protected/encrypted rejected.
- Deterministic build instant, site timezone, bare-date interpretation, explicit timestamp preservation,
  local end-of-day expiry.
- One shared public surface model for HTML, sitemap, RSS, Atom, llms and Markdown mirrors.

## Reproduce

```sh
bash scripts/build-c3.sh
SPOC_WORKDIR=/path bash scripts/verify-c3.sh
bash scripts/build-c4.sh
SPOC_WORKDIR=/path bash scripts/verify-c4.sh
```

`/tmp` on this host is a small tmpfs; use a workspace path for `SPOC_WORKDIR`.
