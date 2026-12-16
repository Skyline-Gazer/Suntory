# WP-SIMPLIFY-DECOUPLE-CI 4.4 local parity (check3)

- Scope: task 4.4 local parity only, `group/free-deepseek`; no paid or cross-group fallback.
- Input: `git archive ce382607` (`ce382607999c948cb463cfff64ca15de17ebc860`) into `/tmp/suntory154-check3`.
- Runtime: Node `v24.22.3`, pnpm `12.23.0`.
- Boundaries: no source edits, no build, no commits, no remote actions, no contract activation, no CI cutover, no settings edits, no delegation, no replay of other covered tests.

## Environment notes

- The shared dependency tree was read-only for Astro cache writes. The isolated copy used `.deps/node_modules` with symlinks to shared top-level entries and local writable `.astro` and `.vite` directories.
- `pnpm_config_verify_deps_before_run=false` was used to avoid pnpm's unrelated pre-run install lock check.
- The sandbox blocked `scripts/quarantine-safety.test.mjs` fixture setup with `spawnSync cp EPERM`. Only that file was rerun with scoped escalation.
- `dist/` was absent for the Check group and no-dist router check. The verified clean site output was copied afterward (319 files, 52 directories); no build was run.

## Predicted vs actual

| Check | Predicted | Actual | Exit |
| --- | --- | --- | --- |
| Biome `./src` | 301 files, no fixes | 301 files checked, no fixes; existing schema advisory (CLI 2.6.9 vs config 2.6.3) | 0 |
| Biome `./scripts` | 75 files, no fixes | 75 files checked, no fixes; 1 existing info finding (`scripts/build-theme-package.mjs:95`, `lint/style/useTemplate`); same schema advisory | 0 |
| Astro check | 0 errors, 0 warnings | 266 files: 0 errors, 0 warnings, 2 hints | 0 |
| Check group (4 files) | 52 tests: 52 pass, 0 fail, 0 skip (`plantuml-source` 6, `quarantine-safety` 6, `config-schema` 9, `attachment-containment` 31) | 4/4 files green. `quarantine-safety` rerun: 6/6 exact after escalation. Other three passed at file level with no skip/todo and declared counts 6/9/31 (46 cases); the multi-file reporter emitted file-level pass only for them. | Initial combined 1 (sandbox EPERM); escalated rerun 0 |
| Router without `dist` | Raw 5 pass, 2 skip; expected-count gate rejects | 7 tests: 5 pass, 0 fail, 2 skipped. Gate rejected: `expected pass=7 fail=0 skipped=0; observed pass=5 fail=0 skipped=2` | Raw 0; gate 1 (expected rejection) |
| Build group (5 files) | 65 tests: 65 pass, 0 fail, 0 skip (`config-defaults` 4, `router-budget` 7, `build-fingerprint` 23, `perf-budget-gate` 25, `wp-l5-i4e-attachment-locale` 6) | 65 pass, 0 fail, 0 skip. `build-fingerprint` observed 23 (14 static + 9 dynamic mutation cases). | 0 |
| Asset provenance positive | exit 0, verified | `Candidate asset provenance verified.` | 0 |
| Asset provenance negative PNG | nonzero exit, exact missing-entry diagnostic | `Missing provenance entry: public/provenance-negative-check3.png`; probe removed afterward | 1 (expected) |

## Logs

Sanitized log references are in `/tmp/suntory154-check3/logs/`: `biome-src.log`, `biome-scripts.log`, `astro-check.log`, `check-group.log`, `quarantine-safety-escalated.log`, `router-no-dist.log`, `router-no-dist-gate.log`, `build-*.log`, `audit-positive.log`, and `audit-negative.log`.

## Remaining gaps and limitations

- No build was performed; the Build group used the copied verified clean site `dist/`.
- Exact per-subtest totals for `plantuml-source`, `config-schema`, and `attachment-containment` were not emitted by the multi-file reporter. Their file-level passes, declared counts (6/9/31), and absence of skip/todo match the expected 46 cases; only `quarantine-safety` was rerun with an exact 6/6 count after the sandbox escalation.
- No source or workflow changes were made.
- No qualification wiring, activation, cutover, or protection changes were made.
- Other covered suites were not replayed (`security`, links, `type-check`, root/R8/browser/packed, or other qualification coverage).

## Coordinator follow-up

The missing subtest totals above were subsequently captured with individual Node 24 TAP reports for those three suites in the same fixture. See check-cases.txt for 46 unique passing cases (6, 9, 31), zero skips, failures or todos. Together with the six quarantine cases this confirms all 52 Check cases. This is isolated evidence only.
