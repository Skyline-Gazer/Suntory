# WP #154 Task 4.2 — Qualifying Unified Browser Run

## Scope and identity

- Candidate HEAD: `03fa434f5b65af6fda2a3e8876153c75a3ea9aaf`
- Candidate tree: `c982795063277be323b86bea99d29ad710493b70`
- Approved evidence commit: `43ff878452cde0899900c26301d3fb353c1b0477`
- Concurrent shared-worktree observation at finish: HEAD `f8dd11bee79f8a2a87aec9aca1fedb129d07343e`, clean status. The isolated archive and all evidence remain bound to `03fa434f`.
- Mode: `SUNTORY_PLAYWRIGHT_MODE=qualifying`
- Stage-2 status: locked. No activation, cutover, GitHub writes, integration, active-contract edits, or commits.

## Isolated fixture and build

- Source copied with `git archive HEAD`; frozen `node_modules` linked from the assigned worktree.
- Runtime: Node `v24.22.3`, pnpm `12.23.0`, Astro `7.4.14`, Playwright `1.65.2`, Chromium channel `chromium` (revision 1255).
- Registry setting: `https://registry.npmjs.org/`. No dependency installation was performed.
- Build: one fresh production build, exit `0`, `42973 ms`.
- Build network fixture: `block.mjs` used for the build only; `2` local card responses and `0` denied network attempts.
- Pre-build `dist`: absent. Post-build `dist`: present and retained for follow-up.

## Dist integrity

- Inventory: `319` files, `51` directories, `0` symlinks, `16871987` bytes.
- Pre-run aggregate SHA-256: `71800ee8da46039f15ac56e47dfdaa092cc269101b1237f29998c6b61424162e`
- Post-run aggregate SHA-256: `71800ee8da46039f15ac56e47dfdaa092cc269101b1237f29998c6b61424162e`
- Result: identical before and after the browser run.

## Unified qualifying run

- Runs: `1` qualifying run against the single isolated build. No historical or duplicate browser executions.
- Result: exit `0`, `140460 ms` wall time (`138888.309 ms` Playwright report duration).
- Execution settings: `1` worker, `0` retries, `channel: "chromium"`, `screenshot: "only-on-failure"`, `trace: "retain-on-failure"`.
- Preview: `1` web server definition and `1` preview start (`astro preview` on the configured local port).
- Counters: `71` passed, `0` failed, `0` skipped, `0` flaky, `71` attempts, `0` retries.
- Projects: `features` 37, `wp-l5-i4a` 2, `wp-l5-i4b` 21, `r8` 5, `i4c` 6.
- Exact IDs: `71` executed and `71` unique; `0` duplicates; `0` missing or extra IDs against archived `union.list` and `browser-results.json`. Ordered IDs also match `union.list`.
- Archived evidence hashes verified: `union.list` SHA-256 `561e7a2e846a2b27a09e90c45b6f8bed7d63424c368b229b13f178110ce69000`; `browser-results.json` SHA-256 `2f2efd3e37e7ae4c2d9d69597abd11f6c1087b8df8c7ca8926e18b07c7e9fdd4`.

## R12 controls

- R12 tests: `6` executed, `6` passed, `0` failed, `0` skipped.
- Eligible controls verified against the built output: on-site listings, taxonomy indexes, pagination set, `9` feed/export surfaces plus sitemap, Markdown mirrors, Pagefind, robots metadata, and draft/unlisted coexistence controls all passed.
- The noindex fixture is absent from exports, sitemap, Markdown mirror, and Pagefind while the public control remains present on each asserted surface.

## Failure output sanitization

- The passing 71-case run produced no traces, screenshots, or video. Artifact directory contains only `.last-run.json` with `status: "passed"` and `failedTests: []`.
- A bounded one-test failure fixture was executed with no browser fixture and an empty browser path, so no browser launched.
- Raw bounded failure output contained secret-shaped canary values and the fixture path. The sanitizer replaced both with redaction placeholders.
- Sanitized bounded failure output contains no secret canary and no private path.

## Evidence

- `results.json` — sanitized counters, exact-ID comparison, R12 controls, dist digests, and sanitization evidence.
- `logs/build.log`, `logs/playwright.log`, `results/playwright.json` — retained raw run evidence.
- `logs/r12-controls.json`, `logs/sanitization-check.json` — control and sanitization summaries.
- `dist-before.manifest.txt`, `dist-after.manifest.txt` — matching dist manifests.

## Actual gaps and limitations

- This bounded assignment executed only the qualifying `71`-case mode. The routine `65`-case and default `60`-case modes were not executed here.
- The passing run produced no failure traces or screenshots; sanitization was verified with a separate one-test, no-browser failure fixture.
- This is isolated local evidence only. It is not a CI run, integration receipt, activation, or cutover.
- No browser replay, historical replay, remote action, contract edit, or repository edit was performed.
- The shared worktree HEAD advanced concurrently after the isolated archive was created. The archive and evidence remain bound to `03fa434f`.
- The isolated `dist` output remains available for follow-up.
