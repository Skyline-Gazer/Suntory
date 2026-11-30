# R3 evidence — Declarative Configuration (2026-11-30; closeout correction applied)

Produced against frozen base `a1732e98` / product baseline `9df2a1a`, committed only on `research/r03`. E1–E4 are the original R3 report evidence; E1b + E5 are the closeout-correction artifacts (D1–D7), and E5 also carries the P3/RH-33 harness corrections. SHA256SUMS covers every file.

## Inventory

| File | Kind | Grade | Content |
| --- | --- | --- | --- |
| `E1-firefly-config-module-classification.csv` | CSV | VERIFIED_STATIC | 25-module **aggregate summary** (450 leaves total); not a per-key mapping |
| `generate-leaf-mapping.mjs` + `E1b-firefly-config-leaf-mapping.csv` + `E1b-notes.md` | script/CSV/MD | VERIFIED_STATIC | **450/450 per-leaf records** with `R3-Lnnn` uid, class (PUBLIC-VALUE 225 / PUBLIC-DATA 130 / TRIM-DEPENDENT 92 / FRAMEWORK-GLUE 1 / SECRET 2), channel and candidate target; deterministic from frozen G2 CSV |
| `E2-astro-latest-stable.md` | MD | VERIFIED_RUNTIME | Astro 7.4.13 latest-stable verification + official docs facts + runtime PoC findings |
| `E3-precedents.md` | MD | VERIFIED_STATIC + web fetches | Shirone overlay mechanism, Hugo config model, Starlight glue, Fuwari |
| `E4-poc/` | dir | VERIFIED_RUNTIME | original isolated PoC (P1–P4), retained for continuity; superseded by E5 for reproduction |
| `E5-poc/` | dir | VERIFIED_RUNTIME | fresh-workdir locked-dependency PoC v2: complete theme + consumer sources, lockfiles, TS/zod schema sources, schema generator, 14 fixtures, assertion suites (loader/merge/YAML/whitelist, schema routes A/B/C, path-safety guard, fail-closed leak scanner, dev value-change probe, server-import probe), pack/install/build scripts, raw logs; `bash repro.sh` → exit 0, 66 PASS, 1 LIMITATION, 0 NOT_VERIFIED |

## Inputs referenced (not copied)

- `docs/evidence/2026-11-29-g2-product-alignment/A-code-inventory.csv` (frozen Matrix v2 G2 record): 450 `area=config` rows = 381 schema keys + 69 instance rows.
- `docs/analysis/2026-11-30-matrix-v2-closeout-errata.md` @ `a1732e98`.
- Firefly `5de25c40`, Stage 2 `1585aabf`, product `9df2a1a`; old-product Shirone `923da07e`.

## E5 PoC (reproduction authoritative)

`cd docs/evidence/2026-11-30-r03/E5-poc && bash repro.sh` — creates a fresh `mktemp -d` workdir inside a validated staging root (`${TMPDIR:-/tmp}`, or `REPRO_ALLOWED_ROOT=<existing safe dir>`); no caller `OUTPUT_DIR` and no `rm -rf` (unsafe roots refused with exit 64, proven by `repro-safety.mjs`, 11 assertions), `npm ci` both packages from committed lockfiles, generates both JSON Schemas from the TS source, `npm pack` → tarball, installs into the consumer, runs 24 loader/merge/YAML/whitelist assertions (incl. the `features.demoPage:false` internal switch), 11 path-safety assertions, 9 schema-route (A/B/C) assertions, then the packed build + fail-closed leak scan (with negative self-checks) + per-build hash invariant + route suppression + dev value-change probe + server-import probe. Recorded run: `poc-run.log` (exit 0, 66 PASS, 1 LIMITATION, 0 FAIL, 0 NOT_VERIFIED, REPRO_OK).

Key corrections proven: overlay schema strips required only in config maps while entity array items keep required; effective schema keeps completeness required; the user config is hashed immediately after each build (mutation would fail the run); leak scanning treats missing/unreadable targets and grep errors as failures, never as absence; dev restart is asserted on the changed value actually served (我的博客 → 重启后标题) with no NOT_VERIFIED escape hatch; a deliberate client page importing `virtual:suntory-config/server` leaks the synthetic credential — recorded as a LIMITATION for R11, not as isolation; zod `strictObject` vs `z.object` typo behavior measured.

Original E4 results (retained): packed consumer build green on astro 7.4.13; `addVitePlugin` absent (use `updateConfig({vite:{plugins}})`); E4 caveat list remains valid except dev restart, now VERIFIED in E5.

## SHA-256

Canonical list: `SHA256SUMS` at this directory root (generated over all files except itself). Individual E4 hashes previously published in this README are superseded by `SHA256SUMS`.
