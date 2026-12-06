# B2-W4-SP01 Verification Report — Packaging, Install & Distribution Boundary (`poc.7.tgz`)

- **Executed at (UTC)**: 2026-12-06T14:32:56.252Z
- **Base Commit**: `45aa07481ea0df21d04dd5ea98ef17d13d396f09` (`origin/qualification/r2-qpkg-poc7`)
- **Target Artifact**: `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.7.tgz`
- **Tarball SHA-256**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` (49050 bytes)
- **Result**: **PASS** (11/11 passed, 0 failed)
- **Round-1 Inheritance**: None (0% — all probes executed empirically in `/tmp` against installed immutable `poc.7.tgz`)

## Scope Covered

- **G-P11-40**: Package tarball `files` whitelist, `README.md` inclusion, zero lifecycle scripts, zero test/fixture leakage.
- **SEC-R11-12**: `private: true`, absence of `publishConfig`, explicit Node `exports` boundary, `peerDependencies` & `engines`.
- **OUT-0398**: Opt-in Pagefind post-build indexing with `pagefind@1.6.0` when enabled and zero extra burden when disabled.
- **OUT-0399**: Explicit fail-closed handling for integration options, `site` requirement, disabled Pagefind object config, and missing optional peer.
- **RH-33**: Server-only configuration boundary blocking client bundle imports of `suntory-theme/config`.
- **Negative Controls**: 5 fail-closed controls (unknown option redaction, unexported deep subpath, missing Pagefind peer, RH-33 client import, escaping config path).

## Empirical Assertions

| Assertion ID | Status | Detail |
|---|---|---|
| `sp01-tarball-integrity` | **PASS** | poc.7.tgz verified sha256=361ea113b984 size=49050B |
| `sp01-g-p11-40-package-boundary` | **PASS** | files=46, README.md present, lifecycleScripts=0, disallowed=0 |
| `sp01-sec-r11-12-disposable-guard` | **PASS** | private=true, publishConfig=absent, exports=11, peer=astro@^7.4.13 |
| `sp01-cold-npm-install-cli-build` | **PASS** | cold npm install + cli --version/validate + astro check + build PASS (dist=37 files, _pagefind=0 when off) |
| `sp01-out-0398-pagefind-optin` | **PASS** | pagefind@1.6.0 opt-in build PASS: subdir=_pagefind, languages=[en,ja], version=1.6.0 |
| `sp01-out-0399-explicit-handling` | **PASS** | CONFIG_SITE_REQUIRED enforced; pagefind:{enabled:false} succeeds with zero burden without pagefind peer |
| `sp01-neg-unknown-integration-option` | **PASS** | CONFIG_UNKNOWN_KEY thrown and secret value redacted |
| `sp01-neg-unexported-subpath` | **PASS** | Node ESM blocked suntory-theme/src/xml.js with ERR_PACKAGE_PATH_NOT_EXPORTED |
| `sp01-neg-pagefind-missing-peer` | **PASS** | pagefind:true without pagefind installed failed closed (undeclared consumer dependency), zero partial output |
| `sp01-neg-rh33-client-config-import` | **PASS** | Vite client bundle import of suntory-theme/config rejected with RH-33 server-only boundary error |
| `sp01-neg-escaping-config-file` | **PASS** | escaping/missing configFile ../outside.yaml rejected fail-closed (CONFIG_MISSING) |
