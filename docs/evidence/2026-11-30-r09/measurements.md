# R9 — Measurements

All values are from this session (2026-11-30, Linux x64, Node v24.22.3, npm 11.19.1, pnpm shim 10.34.9, registry `npmmirror`). Runtime logs are in `logs/`.

| # | Measurement | Command / object | Result | Evidence | Class |
|---|---|---|---|---|---|
| M1 | Astro latest stable | `npm view astro dist-tags.latest`; GitHub tag | **7.4.13**; tag `astro@7.4.13` published 2026-11-18T17:33:44Z; npm modified 2026-11-19T01:15:31Z | `01-toolchain.txt` | VERIFIED_RUNTIME |
| M2 | Clean Astro minimal init | `npm create astro@latest ... --template minimal --no-install --no-git` | Templates copied; 9 files; no content collection | `03-install-build-ci.txt` | VERIFIED_RUNTIME |
| M3 | npm install (Astro minimal) | `npm install` in clean copy | **14.09 s**, 188 packages, **166 MB** `node_modules`, lockfile v3 | `03-install-build-ci.txt` | VERIFIED_RUNTIME |
| M4 | pnpm install (Astro minimal) | `pnpm install --no-frozen-lockfile` | **4.40 s**, 188 packages, **157 MB**, lockfile v9.0 | `03-install-build-ci.txt` | VERIFIED_RUNTIME |
| M5 | Minimal build | `npm run build` / `pnpm run build` | 1 page; 2.69 s / 3.38 s | `03-install-build-ci.txt` | VERIFIED_RUNTIME |
| M6 | Base path output | `base: "/my-blog"`; `import.meta.env.BASE_URL` | Relative link → `/my-blog/about/`; hardcoded `/about/` stays unprefixed; asset → `/my-blog/favicon.svg` | `03-install-build-ci.txt` | VERIFIED_RUNTIME |
| M7 | Dev server | `astro dev --port 4399`; `GET /my-blog/` | **HTTP 200**, `text/html`; Astro 7.4.13 toolbar injected | `05-dev-preview-check.txt` | VERIFIED_RUNTIME |
| M8 | Preview server | `astro preview --port 4398`; `GET /my-blog/` | **HTTP 200**, `text/html`; base-prefixed links preserved | `05-dev-preview-check.txt` | VERIFIED_RUNTIME |
| M9 | `astro check` prerequisites | `npx astro check` in minimal project | Fails: `@astrojs/check` and `typescript` required; cannot auto-install in CI | `05-dev-preview-check.txt` | VERIFIED_RUNTIME |
| M10 | Firefly frontmatter | Matrix v2 posts schema (`title`, `published`, `draft`, `tags`, `category`, `image: ""`) | Build succeeds | `04-content-diagnostics.txt` | VERIFIED_RUNTIME |
| M11 | Hugo frontmatter | `date`, `lastmod`, `categories` instead of `published`/`updated`/`category` | Build fails: `published: Required`; no auto-mapping | `04-content-diagnostics.txt` | VERIFIED_RUNTIME |
| M12 | Unknown frontmatter key | `typoKey` not in schema | Build succeeds; key absent from HTML; **no warning** | `04-content-diagnostics.txt` | VERIFIED_RUNTIME |
| M13 | Duplicate slug | Two files with `slug: same-slug`; two clean builds | One route only; winner **flipped** between `Dup B` and `Dup A`; **no warning** | `04-content-diagnostics.txt` | VERIFIED_RUNTIME |
| M14 | Locale-suffix filename | `hello.md` + `hello.ja.md` | Routes `/posts/hello/` + `/posts/helloja/` (dot removed); no translation relation | `04-content-diagnostics.txt` | VERIFIED_RUNTIME |
| M15 | Prior-art clean init | `node shirones/bin/cli.mjs init` in empty dir | 108 `shirones/` files + 120 public + 6 root; 65 content files; **1148 packages**, **745 MB**; corepack switched pnpm 10.34.9 → **12.18.0** | `02-shirones-init.txt` | VERIFIED_RUNTIME |
| M16 | Prior-art pnpm build (cold) | `pnpm run build` after init | **47 pages**, **1 m 55.30 s**, max RSS **3,425,148 KB**, `dist` **74 MB** | session observation; `07-shirones-pnpm-consumer.txt` records the warm run and same 47/74 | VERIFIED_RUNTIME |
| M17 | Prior-art pnpm build (warm) | `pnpm run build` after upgrade | **47 pages**, **36.49 s**, max RSS **2,076,208 KB**, `dist` **74 MB** | `07-shirones-pnpm-consumer.txt` | VERIFIED_RUNTIME |
| M18 | Prior-art `astro check` | `pnpm exec astro check` | **0 errors / 0 warnings / 0 hints** (46 files) | `07-shirones-pnpm-consumer.txt` | VERIFIED_RUNTIME |
| M19 | Prior-art npm install | `npm install shirones-0.1.6.tgz` | **1210 packages**, ~**54.5 s**, **814 MB**; `EBADENGINE` (requires `>=26.13.0`, current 24.22.3); npm 11 `install-scripts` warning for `esbuild` postinstall | `02-install-npm.txt` | VERIFIED_RUNTIME |
| M20 | Prior-art npm build | `npm run build` with declared peers | Fails after ~25.7 s: `Cannot find module .../@material/material-color-utilities/dynamiccolor/dynamic_color` (extensionless ESM) | `09-npm-peer-and-build.txt` | VERIFIED_RUNTIME |
| M21 | Missing declared peers | npm consumer without `astro`/`svelte`/`@astrojs/svelte`/`sharp` in `package.json` | Fails fast at `astro:config:setup` with a 4-item list and exact `npm install ...` command | `09-npm-peer-and-build.txt` | VERIFIED_RUNTIME |
| M22 | npm upgrade/rollback | `npm install shirones@0.1.5` → `0.1.6` | Version changes; **user-data hash unchanged** (`6955fd47…` before/after) | `08-shirones-npm-consumer.txt` | VERIFIED_RUNTIME |
| M23 | pnpm upgrade/rollback | `pnpm add shirones@0.1.5` → `0.1.6`; `init --update` | Version changes; **user-data hash unchanged** (`050255c8…`); `init --update` adds nothing and never overwrites | session observation; `07` records post-upgrade state | VERIFIED_RUNTIME |
| M24 | npm ci | `npm ci` with a cwd-generated lockfile; also sharp-only project | Fails: `Missing: @img/sharp-linuxmusl-x64@ from lock file`; `npm install` succeeds | `03-install-build-ci.txt` | VERIFIED_RUNTIME |
| M25 | pnpm frozen lockfile | `pnpm install --frozen-lockfile` | Succeeds (1.3 s) with a generated lockfile; adding a dependency without lock update → `ERR_PNPM_OUTDATED_LOCKFILE` with the exact missing specifier | `03-install-build-ci.txt` | VERIFIED_RUNTIME |
| M26 | Missing content base | Move `shirones/content/posts` away; `astro check` | `[WARN] [glob-loader] The base directory ... does not exist.`; check **exit 0** → empty collection can ship silently | `07-shirones-pnpm-consumer.txt` | VERIFIED_RUNTIME |
| M27 | Published `preinstall` guard | Fixture `preinstall: npx only-allow pnpm`, packed and installed | npm 11 warns and **skips** the script; pnpm 10 **ignores** build scripts by default; neither fails. Older npm runs preinstall and would fail. | `10-preinstall-guard.txt` | VERIFIED_RUNTIME |
| M28 | Package metadata mismatch | `shirones@0.1.6` registry metadata vs wiki | Published `engines.node >=26.13.0`; wiki says Node 22.12+; `init` generated consumer has **no `engines`** | `01-toolchain.txt`; wiki page | VERIFIED_STATIC / VERIFIED_RUNTIME |
| M29 | Product build pipeline | `Skyline-Gazer/Suntory@9df2a1a` `package.json` | 8-step build: GitHub cards → LQIPs → VNDB covers → `astro build --force` → prune pio → subset fonts → minify inline → Pagefind; `preinstall: npx only-allow pnpm`; `engines.node >=22.23.4`; pnpm `12.23.0` | static (`package.json`) | VERIFIED_STATIC |
| M30 | Product CI | `.github/workflows/build.yml` | Node 22/24 matrix; `pnpm install --frozen-lockfile`; `astro check`; `check:links`; `astro build`; Playwright code-group test on Node 22 | static | VERIFIED_STATIC |
| M31 | Product deploy | `deploy.yml`, `vercel.json`, `wrangler.jsonc` | GitHub Pages workflow is upstream-gated (`if: github.repository == 'CuteLeaf/Firefly'`) and uses `master`; Vercel static `dist`; CF Workers `dist` + `nodejs_compat`; `base: "/"` hard-coded in `astro.config.mjs` | static | VERIFIED_STATIC |

## Notes

- M16 cold build was the first full build after `init` (fonts/images uncached). M17 reused font/image caches. Cold timing is not a general benchmark.
- M19/M20 use the **prior-art** `shirones@0.1.6`, not `suntory-theme`. The npm build failure is package-specific until reproduced on `suntory-theme`.
- M24 is environment-specific (npm 11.19.1 + `npmmirror` + `sharp` optional packages). **Cause not fully isolated (D3)**: sharp-only reproduction rules out the project, but the npm-version and registry variables were not separated — treat as environment-related with unresolved cause until the #18 retest. `pnpm` is the reliable CI path in this environment; `npm ci` must be re-tested on npm 10 / upstream registry before being declared unsupported.