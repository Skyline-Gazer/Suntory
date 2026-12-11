# REA-WP-08 (REA-G08) Audit-07 general runtime report

## Method

Principal harness `cursor` / `composer-2.5`. Admission base `git merge-base` ancestor of delivered tip from `2f7f1944f898f031d392583408660e2b321f8796`. Product tree read-only at `B=5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`; shards E1/E2/E3 with isolated scratch builds under `docs/audit/retrospective-2026-12/wp-08/.scratch/`.

## Derived performance budget

Effective option **B** with **ICR-OD-10=D** per `issue#15 comment 7468573713`, proposal pin `fa4716372dbdd7a44fa3428177d77025f21fb69f`.

## Coverage

Frozen denominator **115** criteria; disposition rows **115**. Verdicts: {'REA_VERIFIED_PASS': 106, 'NOT_APPLICABLE': 1, 'FAIL': 4, 'UNVERIFIED': 2, 'NOT_COMPARABLE': 2}.

## Disposition summary (non-PASS)

- **G08:a11y:003** — **UNVERIFIED**: Accessibility.spec.ts contains no skip-to-main assertion; criterion not executed in Playwright pass
- **G08:a11y:006** — **UNVERIFIED**: Accessibility.spec.ts does not invoke axe-core; no axe violation scan executed
- **G08:func:0003** — **FAIL**: L41:title: "Firefly",; L44:subtitle: "Demo site",; L47:site_url: "https://firefly.cuteleaf.cn",; L51:"Firefly 是一款基于 Astro 框架和 Fuwari 模板开发的清新美观且现代化个人博客主题模板，专为...
- **G08:func:F-73** — **NOT_APPLICABLE**: no runtime axis
- **G08:perf:001** — **NOT_COMPARABLE**: populations differ; sample_wall_seconds in receipt not used for PASS
- **G08:perf:003** — **FAIL**: named_chunks=['_astro/SwupPreloadPlugin.drkA5vW6.js', '_astro/Swup.modern.Ds7DjtjX.js', '_astro/Swup.wQpqpZlg.js', '_astro/SwupScriptsPlugin.KOkp8JHL.js', '_...
- **G08:perf:004** — **NOT_COMPARABLE**: router CSS gz delta not isolated in this pass; see perf:003 chunks
- **G08:perf:005** — **FAIL**: post_html_max_bytes=1072003; post_html_max_rel=dist/posts/markdown-mermaid/index.html; post_count=12; limit=153600
- **G08:perf:006** — **FAIL**: {"dist_manifest_identical_across_samples": false, "distinct_manifests": ["6dc2a6b68ed78272d0a4ab455c2766db430b59087803553451e042e1b6095571", "a58bdc0046bed07...

## G08:sec:011 (publication index)

`G08:sec:011` is dispositioned from **static build-output** evidence at B (`shards/E3/raw/publication-index-probe.json`, filter `src/utils/content-utils.ts` lines 12–23), not from `pnpm test:security`. The committed security transcript (`shards/E2/raw/security-test-transcript.log`) records an **audit-environment config-load crash** (`Tsconfig not found astro/tsconfigs/base` on OD-01/D5), not a publication-policy failure; that earlier runtime FAIL is superseded.

## Build determinism (G08:perf:006)

Repeated `pnpm build` at baseline B does **not** yield a byte-stable `dist/` manifest: `G08:perf:006` is **FAIL** because `dist_manifest_sha256` differs across the three committed root-build samples in `shards/E3/raw/build-metrics-root.json`. That product nondeterminism is why build receipts and raw metrics are committed once (`reproducible: false` on the observation row) while audit **verdicts** must still reproduce from those inputs via `finish.py --step regen` and the `verdicts_reproduce` validator check.

## Validation controls capture

`validation/tdd-transcript.txt` and `controls-results.json` name the git commit passed to `run_controls.py` — the tree at execution — which is usually the parent of the commit that stores those files; that is expected, not drift.

## Limitations

- F-66 motion equivalence deferred to REA-WP-09 (see `criteria/exclusions.jsonl`).
- Several E2 security/runtime and Playwright axe criteria remain UNVERIFIED in this producer pass; no UNVERIFIED row is treated as PASS.
- Firefly A/B browser recordings for Audit-07 were not re-run where G02 static anchors suffice; compare SHA `5de25c40` at read-only `rea-wp-02-test-firefly` when WP-09 consumes motion scenarios.

## Reproduce

```sh
git checkout $(git rev-parse HEAD)
python3 docs/audit/retrospective-2026-12/wp-08/scripts/finish.py
```
