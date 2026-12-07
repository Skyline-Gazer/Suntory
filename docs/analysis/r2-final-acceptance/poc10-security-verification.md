# Targeted `poc.10` Security Verification (`Track A`, Closure for PR #95 Sourcery Finding)

- **Executed at (UTC)**: 2026-12-07T02:23:34.414Z
- **Target Artifact**: `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.10.tgz` (Git blob `05fa436e7d84cb8545b39398828b3be6693d6491`)
- **Exact SHA-256**: `ae88f8e804b39ca39f93473d1bfc8d49623f26ce7f7fbaeaf54da92d66c1288e` (49383 bytes)
- **Result**: **PASS** (6/6 checks passed, 0 inherited PASS)
- **Scope**: Closes PR #95 Sourcery material finding `PRRT_kwDOWACT587Abjvq` (proving `poc.10`'s `src/config.js` & `src/respond.js` overlay preserves Q-SP v7 zero-leakage, `ICR-OD-05` Option A attachment containment, `RH-33` server-only config boundary positive/negative controls, `devPrivatePreview` default `false` + `OUT-0387` prod fail-closed, `OUT-0361` `LEGACY_ENCRYPTED_FAIL_CLOSED`, `LEGACY_GALLERY_QUARANTINE` per-entry `WARN` non-publication, `feeds.limit` `CONFIG_DEPRECATED_KEY` alias, and `OUT-0488` `removed.music.enable` fail-closed).
- **Discoverability & CI Allowlist Note (Closes PR #95 `PRRT_kwDOWACT587Abjvu` & PR #96 `PRRT_kwDOWACT587Abz1R`)**: Indexed in [`final-shared-poc-acceptance-dossier.md` §0](./final-shared-poc-acceptance-dossier.md#0-evidence-directory-index-docsanalysisr2-final-acceptance). Root `docs/README.md` is intentionally not modified because `r2/final-poc-acceptance` enforces a strict CI path allowlist (`docs/analysis/r2-final-acceptance/**` only).
- **Execution Environment Disclosure**: Consumer build and negative-control probes ran in a clean temporary workspace against the immutable Git-committed `poc.10.tgz` (`ae88f8e8...`). On `r2/final-poc-acceptance`, GitHub Actions `R2 candidate tests` enforces the `docs/analysis/r2-final-acceptance/**` allowlist, validates non-empty artifacts, and runs theme selftests (`time-selftest.mjs`, `publication-selftest.mjs`); it does not install `poc.10.tgz` consumer builds without modifying workflow/branch allowlists.

## 1. Security Assertions (`poc.10.tgz`)

| Check ID | Status | Detail |
|---|---|---|
| `poc10-sec-01-digest-and-install` | **PASS** | poc.10=ae88f8e804b3 (49383B) installed cleanly |
| `poc10-sec-02-qsp-v7-leak-scan-and-attach-pagefind-off` | **PASS** | 40 dist files, 0 leaks across 7 canaries, hero attachment ok, private/draft 0B, _pagefind absent |
| `poc10-sec-03-qsp-v7-leak-scan-pagefind-on` | **PASS** | 74 dist files (34 _pagefind), 0 leaks across 7 canaries |
| `poc10-sec-04-attachment-containment-negative-controls` | **PASS** | 4/4 attachment escape negatives rejected fail-closed on poc.10 (traversal=ATTACHMENT_TRAVERSAL, absolute=ATTACHMENT_ABSOLUTE, pct-encoded=ATTACHMENT_ENCODED, symlink=CONTENT_SYMLINK) |
| `poc10-sec-05-rh33-server-boundary-positive-and-negative` | **PASS** | server positive=ok:Suntory Shared PoC:10; client canonical & ?raw rejected (canonical=CONFIG_CLIENT_IMPORT_BOUNDARY, query-raw=CONFIG_CLIENT_IMPORT_BOUNDARY) |
| `poc10-sec-06-quarantine-preview-and-config-compat` | **PASS** | devPrivatePreview default=false & prod fail-closed; LEGACY_ENCRYPTED_FAIL_CLOSED; LEGACY_GALLERY_QUARANTINE WARN (0B published); feeds.limit CONFIG_DEPRECATED_KEY; OUT-0488 removed.music.enable fail-closed |

## 2. Executed Commands, Exit Statuses & Key Outputs (`rules/quality.md` §3)

| Check ID | Command | Exit | Duration (ms) | Key Output / Diagnostic |
|---|---|---:|---:|---|
| `poc10-sec-01-digest-and-install` | `sha256sum poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.10.tgz && npm install --no-audit --no-fund <poc.10.tgz> astro@7.4.13 pagefind@1.6.0 && ./node_modules/.bin/suntory-theme --version` | `0` | 9392 | `ae88f8e804b39ca39f93473d1bfc8d49623f26ce7f7fbaeaf54da92d66c1288e  suntory-theme-0.0.0-poc.10.tgz; cli=0.0.0-poc.10` |
| `poc10-sec-02-qsp-v7-leak-scan-and-attach-pagefind-off` | `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z ASTRO_TELEMETRY_DISABLED=1 npm run build` | `0` | 3540 | `40 dist files, 0 leaks across 7 canaries, hero attachment ok, private/draft 0B, _pagefind absent` |
| `poc10-sec-03-qsp-v7-leak-scan-pagefind-on` | `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z ASTRO_TELEMETRY_DISABLED=1 npm run build # astro.config.mjs pagefind:true` | `0` | 3249 | `74 dist files (34 _pagefind), 0 leaks across 7 canaries` |
| `poc10-sec-04-attachment-containment-negative-controls` | `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z npm run build # x4 negative fixtures: ../outside.png, /etc/passwd, %2e%2e/outside.png, symlink` | `0` | 4187 | `traversal=ATTACHMENT_TRAVERSAL; absolute=ATTACHMENT_ABSOLUTE; pct-encoded=ATTACHMENT_ENCODED; symlink=CONTENT_SYMLINK` |
| `poc10-sec-05-rh33-server-boundary-positive-and-negative` | `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z npm run build # server-probe.txt.ts + bad-client.astro (canonical & ?raw)` | `0` | 8116 | `pos=ok:Suntory Shared PoC:10; canonical=CONFIG_CLIENT_IMPORT_BOUNDARY; query-raw=CONFIG_CLIENT_IMPORT_BOUNDARY` |
| `poc10-sec-06-quarantine-preview-and-config-compat` | `node -e loadSiteConfig(default) && npm run build # devPrivatePreview:true, encrypted, gallery, feeds.limit, removed.music.enable` | `0` | 11481 | `default=false; OUT-0387=blocked; LEGACY_ENCRYPTED_FAIL_CLOSED; LEGACY_GALLERY_QUARANTINE; CONFIG_DEPRECATED_KEY(feeds.limit); OUT-0488(removed.music.enable)` |
