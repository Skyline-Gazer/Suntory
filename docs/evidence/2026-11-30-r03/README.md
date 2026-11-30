# R3 evidence — Declarative Configuration (2026-11-30; closeout correction applied)

Produced against frozen base `a1732e98` / product baseline `9df2a1a`, committed only on `research/r03`. E1–E4 are the original R3 report evidence; E1b + E5 are the closeout-correction artifacts (D1–D7). SHA256SUMS covers every file.

## Inventory

| File | Kind | Grade | Content |
| --- | --- | --- | --- |
| `E1-firefly-config-module-classification.csv` | CSV | VERIFIED_STATIC | 25-module **aggregate summary** (450 leaves total); not a per-key mapping |
| `generate-leaf-mapping.mjs` + `E1b-firefly-config-leaf-mapping.csv` + `E1b-notes.md` | script/CSV/MD | VERIFIED_STATIC | **450/450 per-leaf records** with `R3-Lnnn` uid, class (PUBLIC-VALUE 225 / PUBLIC-DATA 130 / TRIM-DEPENDENT 92 / FRAMEWORK-GLUE 1 / SECRET 2), channel and candidate target; deterministic from frozen G2 CSV |
| `E2-astro-latest-stable.md` | MD | VERIFIED_RUNTIME | Astro 7.4.13 latest-stable verification + official docs facts + runtime PoC findings |
| `E3-precedents.md` | MD | VERIFIED_STATIC + web fetches | Shirone overlay mechanism, Hugo config model, Starlight glue, Fuwari |
| `E4-poc/` | dir | VERIFIED_RUNTIME | original isolated PoC (P1–P4), retained for continuity; superseded by E5 for reproduction |
| `E5-poc/` | dir | VERIFIED_RUNTIME | fresh-directory locked-dependency PoC v2: complete theme + consumer sources, lockfiles, TS/zod schema sources, schema generator, 14 fixtures, assertion suites (loader/merge/YAML/whitelist, schema routes A/B/C, path-safety guard), pack/install/build scripts, raw logs; `bash repro.sh` → exit 0, 51 PASS, 0 NOT_VERIFIED |

## Inputs referenced (not copied)

- `docs/evidence/2026-11-29-g2-product-alignment/A-code-inventory.csv` (frozen Matrix v2 G2 record): 450 `area=config` rows = 381 schema keys + 69 instance rows.
- `docs/analysis/2026-11-30-matrix-v2-closeout-errata.md` @ `a1732e98`.
- Firefly `5de25c40`, Stage 2 `1585aabf`, product `9df2a1a`; old-product Shirone `923da07e`.

## E5 PoC (reproduction authoritative)

`cd docs/evidence/2026-11-30-r03/E5-poc && bash repro.sh [OUT]` — wipes a fresh directory (path-guarded: the output root is a private `mktemp -d` staging dir or an explicit `REPRO_ALLOWED_ROOT`; arbitrary caller paths are refused with exit 64, proven by `repro-safety.mjs`, 8 assertions), `npm ci` both packages from committed lockfiles, generates both JSON Schemas from the TS source, `npm pack` → tarball, installs into the consumer, runs 24 loader/merge/YAML/whitelist assertions (incl. the `features.demoPage:false` internal switch), 8 path-safety guard assertions, 9 schema-route (A/B/C) assertions, and the packed build + leak + hash + dev-restart + route-suppression verifications. Recorded run: `poc-run.log` (exit 0, 51 PASS, 0 NOT_VERIFIED, REPRO_OK).

Key corrections proven: overlay schema strips required only in config maps while entity array items keep required; effective schema keeps completeness required; astro dev restart verified via `astro dev logs`; synthetic secret absent from dist/logs/errors; user file hash unchanged; zod `strictObject` vs `z.object` typo behavior measured.

Original E4 results (retained): packed consumer build green on astro 7.4.13; `addVitePlugin` absent (use `updateConfig({vite:{plugins}})`); E4 caveat list remains valid except dev restart, now VERIFIED in E5.

## SHA-256

Canonical list: `SHA256SUMS` at this directory root (generated over all files except itself). Individual E4 hashes previously published in this README are superseded by `SHA256SUMS`.
