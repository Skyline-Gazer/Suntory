# Shared PoC Candidates (C0/C1/C2) — disposable

This directory contains the **disposable** Shared PoC candidate architecture, not product code.
It exists to produce one immutable primary tarball (C1) and one upgrade/rollback version (C2)
for the Shared PoC gates. It must never be merged into `dev`/`main`, published to a registry,
or treated as an implementation of the Integrated SPEC.

## Layout

- `theme/` — C0 source; packed as `suntory-theme@0.0.0-poc.1` (C1).
- `c2/overrides/` — the only files that differ in C2; `scripts/build-c2.sh` copies C1 and overlays them.
- `consumer/` — a user-owned consumer project: content, config, `src/content.config.ts`, one user page.
- `fixtures/` — negative fixtures (legacy encrypted, duplicate id, reserved slug, unknown config key).
- `scripts/` — reproducible build and verification recipes.
- `artifacts/` — committed immutable tarballs, provenance and checksums.

## Candidate choices (unapproved, recorded for the PoC)

- All locales are URL-prefixed (`/en/...`, `/ja/...`); `/` redirects to the default locale.
  ICR-OD-02 (locale layout) remains OPEN.
- The theme is an Astro integration that injects routes; the consumer owns content, config
  and `src/content.config.ts`. Content never lives in the package.
- Lifecycle is one shared filter (`src/lifecycle.js`); every HTML/feed/llms/mirror surface consumes it.
- Protected content is title-only; no body is rendered or exported. Legacy `:::encrypt`
  containers fail closed at build time; no decrypt or downgrade exists.
- The package is `private: true` with a `files` whitelist and `publishConfig` (SEC-R11-12 present).

## Reproduce

```sh
bash scripts/build-c1.sh
bash scripts/verify-c1.sh
bash scripts/build-c2.sh
bash scripts/verify-c2.sh
```

All scripts use a fresh `mktemp -d` work directory and install the tarball by absolute path.
They never link a workspace and never modify product code.
