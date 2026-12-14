# WP-L5-I4E round 2 — contractor receipt

- **Gate:** `GATE-L5-I4E` (round 2, judged afresh)
- **Branch:** `feat/wp-l5-i4e-attachment-locale`
- **Base:** `352e4388e5ee061baf090021f2416002f0d04023`, tree `4048854eab0fed325cc4780b0ee11f4472f36459`
- **Last code commit (before this batch):** `654ab0e7c48d0b733a3a3b8c809f8ee09d50518d` (round-1 tip)
- **Round-2 code changes:** regression S5 (predicate 7), contract v1.1 bytes in `docs/wp-l5-i4e-contract.md`
- **Contract v1.1 digest:** `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968` (`docs/wp-l5-i4e-contract.md`)
- **Delta v1.1 digest:** `afad21efca5b58029007e00c4757ace5e857d91fbf19b2ad4dd8f664a712d8ba`

## Implementation (unchanged core from round 1)

`publishBundleAttachments` passes `defaultLocale` into `planBundleAttachments`. Destinations use `attachmentRoutePrefix(qualifiedId, routeSlug, defaultLocale)` so non-default locales gain a `/<locale>/` prefix before `posts/<routeSlug>/`.

Round 2 fixes relative to round-1 review:

- **A2:** `attachment-containment.test.mjs` `entry()` supplies production-shaped unqualified `routeSlug` and builds `qualifiedId` from `lang` (no `routeSlug: qualifiedId` masking).
- **A1:** `scripts/wp-l5-i4e-attachment-locale.test.mjs` drives `publishBundleAttachments` end-to-end (enumeration + copy).
- **Predicate 7:** S5 exercises `defaultLocale: "zh-CN"`.

## Commands (round 2 evidence session)

| Label | Command | Exit |
| --- | --- | --- |
| regression_green | `TMPDIR=<workspace>/.scratch/tmp node --import tsx --test scripts/wp-l5-i4e-attachment-locale.test.mjs` | 0 (6 pass) |
| regression_red | same test with baseline `attachment-containment.ts` + `attachment-publisher.ts` at `352e4388e` | 1 (4 fail: S1,S3,S4,S5; S2+S3-neg pass) |
| attachment_suite | `node --import tsx --test scripts/attachment-containment.test.mjs` | 0 (31 pass) |
| content_publication | `node --import tsx --test scripts/content-publication-consistency.test.mjs` | 0 |
| security | `node --import tsx --test scripts/security-regressions.test.mjs` | 0 |
| packed_consumer | `node scripts/build-theme-package.mjs`; `npm pack --ignore-scripts`; extract to `suntory-round2/consumer`; `BASE_URL=/blog/ astro build` | 0 |
| astro_build | `node_modules/.bin/astro build` | 0 |
| symlink_check | `find mizuchi/node_modules -maxdepth 2 -type l -lname '*logperch*'` | 0 (34 matches — see scrutiny) |

## Captures

| Path | sha256 |
| --- | --- |
| `receipts/captures/wp-l5-i4e-red.txt` | `11b3d707bd7707e1ffc0befc2bea2b6d59625cf78565695ae34fbf2776ec8464` |
| `receipts/captures/wp-l5-i4e-green.txt` | `3b86e0180151111ec99faf9badf4ef410dc2ea6b3779cd27c21fd23fd950336b` |
| `receipts/captures/wp-l5-i4e-packed-consumer.txt` | `ed95760e0e126a2ddcdc0259bd25c66e312f331bf89e93b0c5a996f7e1a88090` |

Packed tarball: `suntory-theme-6.17.0.tgz` under `.scratch/pack/` (sha256 recorded in packed-consumer capture header).

## Scrutiny

**Shared `node_modules` find:** 34 symlinks under `mizuchi/node_modules` have link targets containing the substring `logperch/node_modules` (pnpm layout when the shared store path is spelled through the logperch worktree name). This worker did not run `pnpm` or any installer. `logperch/node_modules` remains `-> ../mizuchi/node_modules`.

## Not verified here

- Independent Gate re-run of RED at a clean `352e4388e` checkout (RED used baseline implementation files overlaid on candidate worktree per harness note in capture).
- Predicate 3 HTML byte-resolution on demo `dist/` for zh-cn fixture (round-1 inline publisher evidence still applies).