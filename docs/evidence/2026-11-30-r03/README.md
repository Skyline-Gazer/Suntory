# R3 evidence — Declarative Configuration (2026-11-30)

Produced by the R3 research run against frozen baseline refs (see report §0). All artifacts committed on `research/r03` only.

## Inventory

| File | Kind | Evidence grade | Content |
| --- | --- | --- | --- |
| `E1-firefly-config-module-classification.csv` | CSV | VERIFIED_STATIC (counts derived from G2 `A-code-inventory.csv` 450 config rows, SHA below) | 25 inventory module rows → Firefly file, leaf count, R3 class, migration target, notes; 450/450 leaves mapped |
| `E2-astro-latest-stable.md` | MD | VERIFIED_RUNTIME (npm registry, git ls-remote, docs fetches, PoC) | Astro 7.4.13 latest-stable verification + official doc facts + runtime PoC findings |
| `E3-precedents.md` | MD | VERIFIED_STATIC (paths/SHA pinned) + web fetches dated | Shirone overlay mechanism (old product), Hugo config model, Starlight glue, Fuwari |
| `E4-poc/` | dir | VERIFIED_RUNTIME | R3 isolated PoC (see below) |

## Inputs referenced (not copied)

- `docs/evidence/2026-11-29-g2-product-alignment/A-code-inventory.csv` (G2, `9df2a1a` tree): 450 `area=config` rows (381 schema keys + 69 instance rows) — the Matrix v2 config-leaf input.
- `docs/analysis/2026-11-30-matrix-v2-closeout-errata.md` @ `a1732e98` — config-related errata (F-71 key-path, default drifts, ci.yml naming).
- Firefly pinned `5de25c40cf3778451107dd2508e869536dac27ad` (upstream), Suntory Stage 2 `1585aabf`, G1-frozen product `9df2a1a` — all read from the main repo clone's object store (`~/workspace/Suntory`), file lists verified identical (`src/config/` 26 entries incl. `index.ts`, `README.md`, `FooterConfig.html`).
- Old-product Shirone mechanism files @ local main `923da07e` (lineage of markd3ng/Suntory 759853f8) — quoted in E3.

## E4 PoC — minimal plain-data config consumer on Astro 7.4.13

Disposable, isolated (`/tmp/r03-poc`, run 2026-11-30). No new config framework: `yaml@2.9.1` + `ajv@8.20.0` (2020-12 dialect) + zod for collections only.

Files: `index.mjs` (theme integration: load → validate → deep-merge → virtual module + injectRoute + addWatchFile), `suntory.schema.json` (generated from TS types, required stripped, additionalProperties closed), `schema.mjs` (theme-exported zod postSchema), `demo.astro`, consumer `astro.config.mjs` (one integration call), consumer `content.config.ts` (imports theme schema), 4 YAML fixtures, `test-loader.mjs` + `p2p3-results.log` (P1–P3), `p4-build.log` + output HTML (P4 success), `p4-badconfig.log` (P4 failure).

Results summary:
- P1 TS types → JSON Schema (`ts-json-schema-generator@2.10.0`): root props site/features/nav, `nav.items: string[]`, enum `provider` preserved. (tsj run with `skipTypeCheck: true` — plain `tsc --noEmit` was clean; generator's internal program options diverge; documented, non-blocking.)
- P2 validation diagnostics: unknown key `site: unknown key 'ttle'`; enum violation at `features.comment.provider`; empty value `site.title: must be string` — all with key paths, build-blocking.
- P3 merge semantics: object deep-merge (nested + sibling keys preserved), arrays whole-replace, null explicit, absent = default. All 4 assertions true.
- P4 packed consumer: `npm install suntory-mini@file:...tgz` + `astro@7.4.13` → build OK, `/suntory-demo` output contains user YAML values (`我的博客` / `zh-CN` / nav list), content collection renders via theme-exported schema; unknown key → `astro build` exit 1 with diagnostic.

Environment: Node v24.22.3, npm 10.34.9. Caveats: single-locale, static output only; `addVitePlugin` absent on 7.4.13 (docs-consistent); pnpm consumer parity NOT tested here (covered by old-product tarball pipeline evidence + shared #15 PoC later); `ts-json-schema-generator` `--additional-properties` flag parsed inconsistently in CLI mode (API mode used; schema closed manually — recheck at implementation).

## SHA-256 (E4 files)

```
2407af88c3f036657f8f3c64208bf9e4cea745f917921e0114a1c9066b5ed0d4  suntory.schema.json
498e36a2ec64ef3b2d8ce9c6edc7b8cbb92a8125014811e85b5de8767ab5ab91  index.mjs (theme integration)
28d1bc542f30ac6e0cd0edf679c419f001c6d2f4beeec403ec9fa23271de915d  demo.astro
e17260b15cd812ddefc4bf536aaa5f16f476c0c0377e3f4485b6314dbcbfd702  schema.mjs
587f9f4811a61e81ac5bd10dd9a8710a47f732e27624840a1d8f0fedba893f42  valid-suntory.yaml
633276ff778c53565f3d7988e87187ef8719eb854b704637562515ba36385dbe  astro.config.mjs (consumer)
324aa631c393e786316b3f1bf11cbe9abc6255963ec33976cd734cda62e9d80d  consumer-content.config.ts
d623cf151a390548a342f06a533e6f9a2b06428801c68125970d9d143dbba963  p2p3-results.log
6ed1280438acccaa74d33b291100a16bd8c105af031bddf31c22585b7d569f61  p4-build.log
816b814cbc5d2f4eede20b99894c37ee96ef208601fa9e38f5a16ce9fbcbf69e  p4-badconfig.log
```

(Theme tarball itself not committed — rebuildable from `index.mjs`/`schema.mjs`/`demo.astro`/`suntory.schema.json`/`package.json` in this directory.)
