# B2-W4-SP12 Verification Report — Diagnostics, Negative Controls & Security Subgate (`poc.7`)

- **Work Package**: `B2-W4-SP12`
- **Target Branch**: `r2/sp-12-poc`
- **Base Commit**: `45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Executed At (UTC)**: `2026-12-06T14:29:08.585Z`
- **Frozen Artifact**: `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`, 49050 bytes)
- **TSV Row Accounting**: **7 PASS / 0 FAIL / 7 TOTAL** (matches `assertions.tsv` data rows = 7)
- **Security Subgate Verdict**: **`SP-12-SECURITY-ACCEPTED`**
- **Overall Verdict**: **PASS**

## Diagnostics & Security Subgate Summary

- **OUT-0431**: Deprecated keys (`legacyComments`, `pageSize`) emit structured `[CONFIG_DEPRECATED_KEY]` warnings naming replacements and exit `0` on `suntory-theme validate` and `astro build`.
- **OUT-0439**: Missing `.astro/content.d.ts` causes `suntory-theme validate` to exit `2` with `CONFIG_SCHEMA_MISSING` and actionable `run astro sync` hint; running `astro sync` restores clean exit `0`.
- **OUT-0387**: `devPrivatePreview` defaults to `false`; explicit opt-in is dev-only and production `astro build` fails closed.
- **Strict OUT-0488**: Removed keys (`removed.music.enable`, `removed.gallery.enable`) fail closed (`CONFIG_REMOVED_KEY`) naming every removed key in both CLI `validate` and `astro build`; exit-code-only PASS is rejected.
- **RH-33 / G-P11-30**: Client-side `<script>` importing `suntory-theme/config` against installed `poc.7.tgz` fails `astro build` closed with `CONFIG_CLIENT_IMPORT_BOUNDARY`, explicitly naming `suntory-theme/config` and the `server-only-config` boundary.
- **Negative Controls**: Unknown config keys fail closed (`CONFIG_UNKNOWN_KEY`) without echoing secret values.
- **Subgate Determination**: **`SP-12-SECURITY-ACCEPTED`**.

## Assertion Results

| ID | Status | Detail |
|---|---|---|
| `sp12-OUT-0439-missing-schema-exit2-and-sync-recovers` | **PASS** | missing schema exits 2 with CONFIG_SCHEMA_MISSING + 'run astro sync'; after astro sync validate exits 0 |
| `sp12-OUT-0431-deprecated-key-warn-exit-0` | **PASS** | CLI validate exits 0 with CONFIG_DEPRECATED_KEY warnings; astro build exits 0 |
| `sp12-OUT-0387-devPrivatePreview-default-off-and-prod-fail-closed` | **PASS** | default false, dev opt-in true, prod build fail-closed (private post absent) |
| `sp12-OUT-0488-strict-removed-keys-and-negative-control` | **PASS** | CLI exit=2 & build fail-closed with CONFIG_REMOVED_KEY naming both removed keys; exit-code-only negative control rejected |
| `sp12-RH-33-G-P11-30-client-import-server-only-config-fails-closed` | **PASS** | real astro build on installed poc.7.tgz failed closed with CONFIG_CLIENT_IMPORT_BOUNDARY naming suntory-theme/config and server-only-config |
| `sp12-negative-controls-unknown-key-redaction-and-env-secret` | **PASS** | unknown key exits 2 (CONFIG_UNKNOWN_KEY) with secret value redacted from diagnostics |
| `SP-12-SECURITY-ACCEPTED` | **PASS** | SP-12-SECURITY-ACCEPTED: OUT-0431, OUT-0439, OUT-0387, strict OUT-0488, RH-33/G-P11-30, and negative controls all verified PASS on installed poc.7.tgz |
