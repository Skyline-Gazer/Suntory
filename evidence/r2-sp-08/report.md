# B2-W4-SP08 Verification Report — Upgrade/Rollback (`poc.7 <-> poc.8`) & `G-P11-42` Re-Adjudication

- **Work Package**: `B2-W4-SP08`
- **Target Branch**: `r2/sp-08-poc`
- **Base Commit**: `45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Executed At (UTC)**: `2026-12-06T14:29:08.585Z`
- **Frozen Artifacts**:
  - `suntory-theme-0.0.0-poc.7.tgz`: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` (49050 bytes)
  - `suntory-theme-0.0.0-poc.8.tgz`: `daf31914c4e5e6960a9f931b798d25ad9ab63486be3822a034c6670fa973b3d7` (49226 bytes)
- **TSV Row Accounting**: **9 PASS / 0 FAIL / 9 TOTAL** (matches `assertions.tsv` data rows = 9)
- **G-P11-42 Re-Adjudication**: **PASS** (strict `OUT-0488` verified on both installed `poc.7.tgz` and `poc.8.tgz`; removed key names explicitly asserted in migration errors; zero exit-code-only PASS)
- **Overall Verdict**: **PASS**

## OUT-0486 / OUT-0487 / OUT-0488 / OUT-0489 Summary

- **OUT-0486 (Additive upgrade)**: `poc.7 -> poc.8` on both `npm` and `pnpm` builds cleanly with existing `feeds.limit: 20` config, emitting a structured deprecation warning pointing to `feeds.maxItems`.
- **OUT-0487 (Rollback)**: `poc.8 -> poc.7` on both `npm` and `pnpm` builds cleanly and reproduces a 100% byte-identical `dist/` tree matching the initial `poc.7` build.
- **OUT-0488 (Removed-key migration diagnostic)**: `removed.music.enable` and `removed.gallery.enable` fail closed on both `poc.7` and `poc.8` (CLI `validate` and `astro build`), with `CONFIG_REMOVED_KEY` explicitly naming both keys.
- **OUT-0489 (User content/config invariance)**: All user files (`suntory.config.yaml`, `astro.config.mjs`, `content/**`, `src/**`) maintain byte-identical SHA-256 digests across initial install, upgrade, and rollback on both `npm` and `pnpm`.

## Assertion Results

| ID | Status | Detail |
|---|---|---|
| `sp08-tarball-hashes-and-overlay-diff` | **PASS** | poc.7=361ea113b984(49050B) poc.8=daf31914c4e5(49226B) overlay=4 files |
| `sp08-npm-poc7-initial-build` | **PASS** | npm poc.7 build exit=0 dist_files=37 user_files=17 byte-identical |
| `sp08-npm-OUT-0486-upgrade-poc7-to-poc8` | **PASS** | npm upgraded to 0.0.0-poc.8, feeds.limit warned (-> feeds.maxItems), build exit=0, 17 user files byte-identical |
| `sp08-npm-OUT-0487-OUT-0489-rollback-poc8-to-poc7` | **PASS** | npm rolled back to 0.0.0-poc.7, dist/ 100% byte-identical (37 files), 17 user files byte-identical |
| `sp08-pnpm-poc7-initial-build` | **PASS** | pnpm poc.7 build exit=0 dist_files=37 user_files=17 byte-identical |
| `sp08-pnpm-OUT-0486-upgrade-poc7-to-poc8` | **PASS** | pnpm upgraded to 0.0.0-poc.8, feeds.limit warned (-> feeds.maxItems), build exit=0, 17 user files byte-identical |
| `sp08-pnpm-OUT-0487-OUT-0489-rollback-poc8-to-poc7` | **PASS** | pnpm rolled back to 0.0.0-poc.7, dist/ 100% byte-identical (37 files), 17 user files byte-identical |
| `sp08-npm-vs-pnpm-dist-parity` | **PASS** | npm and pnpm dist/ 100% byte-identical (37 files) |
| `sp08-OUT-0488-G-P11-42-removed-keys-named-poc7-and-poc8` | **PASS** | poc.7 & poc.8 CLI+build fail closed with CONFIG_REMOVED_KEY naming both removed.music.enable and removed.gallery.enable |
