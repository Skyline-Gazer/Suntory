# WP #154 task 5.3 supplement: isolated Node suites

## Scope and identity

- Scope: task 5.3 supplement only. Only `scripts/base-path.test.mjs` and `scripts/llms-exports.test.mjs` were run, sequentially.
- Archive commit: `f8dd11bee79f8a2a87aec9aca1fedb129d07343e`
- Archive tree: `1570e59c634be8f23089383ca351290141dff52d`
- Archive tar SHA-256: `41e6ca53a6d69056527999cbb96cffdf46e42ef8da9d8bdba49b4eae5dbc50f1`
- Archive contains no `.git` directory and no source edits were made.
- Script SHA-256:
  - `scripts/base-path.test.mjs`: `af26185f147efa0ee099d00a53711d4078ac4e63cb784683ca30119a07bfcabd`
  - `scripts/llms-exports.test.mjs`: `4b34937f297df0e219232735466100325e88107f103441f4a994dd942381acfc`

## Runtime and isolation

- Node: `v24.22.3` (Node 24 only).
- pnpm: actual `12.23.0` executable on `PATH`, SHA-256 `7bcda7cb0dceafa61d36b9921055f3d7443a6414d8454aaefd343e0d09d39d55`.
- npm: `11.19.1`.
- Registry: `https://registry.npmjs.org/` confirmed for both npm and pnpm.
- Dependencies: isolated archive `node_modules` with absolute read-only symlinks to the frozen top-level and scoped package directories, plus `.bin` symlinks to the frozen shims. No `.pnpm` symlink was present during the test runs.
- Isolation: local `TMPDIR`, XDG cache/data/config, npm cache, Node compile cache, and pnpm home; `ASTRO_TELEMETRY_DISABLED=1`; `PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false` to prevent pnpm install checks against the linked frozen graph.
- Capacity: `/tmp` had 12,827,750,400 bytes free before setup and 12,339,081,216 bytes free after both runs; the archive footprint is 370 MiB. Available capacity remained above the 4 GiB bound throughout. Peak usage was not sampled.

## Sequential execution

Both commands were run from the isolated archive root under `strace -f -e trace=execve` for observation only:

| Script | Command | Exit | Tests | Pass | Fail | Skip | Node duration | Wall time |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `scripts/base-path.test.mjs` | `node --import tsx --test scripts/base-path.test.mjs` | 0 | 5 | 5 | 0 | 0 | 106.03s | 106.14s |
| `scripts/llms-exports.test.mjs` | `node --import tsx --test scripts/llms-exports.test.mjs` | 0 | 11 | 11 | 0 | 0 | 86.91s | 87.03s |

Total: 16 tests, 16 passed, 0 failed, 0 skipped, both exit codes 0. Wall times include `strace` overhead.

## Actual nested builds

Observed from successful `execve` calls in the two traces:

- `base-path`: 2 Astro builds via `pnpm exec astro build --force --outDir <local temp>`, one at `BASE_URL=/` and one at `BASE_URL=/blog/`. The two output directories were distinct local `node_modules/.suntory-base-path-*` directories and were removed by test cleanup.
- `llms-exports`: 1 theme package build from `npm pack` prepack (`node scripts/build-theme-package.mjs`), producing the retained `dist/` (11 files), plus 3 packed-consumer Astro builds: `BASE_URL=/`, first `BASE_URL=/blog/`, and repeat `BASE_URL=/blog/` for the R7.5 determinism assertion. The consumer scratch directory was removed by test cleanup.
- Combined: 5 Astro builds and 1 theme package build, 6 nested builds total. The repeat `/blog/` build is the test's required determinism control.
- Each of the 3 packed-consumer Astro builds also spawned `pagefind_extended --service` (3 Pagefind service processes total). No browser, Playwright, Chromium, Firefox, or WebKit processes were observed.
- `dist/` was retained in the isolated archive root for follow-up; `.astro/` remained local; no `.suntory-base-path-*` or `r7-*` temporary directories remained.

## Diagnostics and limitations

- Existing fixture diagnostics during the packed-consumer builds: 28 OG-image warnings for missing fixture assets (`assets/images/avatar.avif` and `/favicon/firefly-32.png`) and 84 takumi system-font fallback messages. Both test scripts exited 0 and both captured stderr files were empty.
- Setup recovery: the first `base-path` invocation failed at loader startup with `ERR_MODULE_NOT_FOUND` for `tsx` before any test ran, because the initial local dependency links had been rewritten to relative `.pnpm` paths. The isolated `node_modules` was rebuilt with absolute read-only links to the frozen package directories, and the recorded test run above passed. The failed loader attempt is preserved as `base-path.setup-failure.*` and is not counted as a test execution.
- Dependency-store isolation incident: an initial pnpm configuration probe, before pre-run verification was disabled and the temporary `.pnpm` link removed, allowed pnpm to run an install check through that link into the shared dependency store. Files under the shared `.pnpm` tree were observed with new mtimes. The shared `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, and `.npmrc` are byte-identical to `f8dd11be`; no shared source files were edited. After the fix, a pre-run marker check confirmed no shared dependency-store writes during either recorded test run.
- Only the two assigned test scripts were executed; no other test suites were run. No I4C/I4D/I4E/ML1 suites, no other known covered tests, no browser execution, no historical replay, no commits, no GitHub writes, no activation or cutover, no integration, and no Stage-2 work were performed.
