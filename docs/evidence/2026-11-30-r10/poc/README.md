# R10 PoC — methodology, environment, reproduction

Issue #15 / R10. All PoC work is disposable: production code was never modified on any product branch; variant builds live only in throwaway worktrees under `/tmp`.

## Environment

| Item | Value |
|---|---|
| OS | Linux (this workstation), headless |
| Node | v24.22.3 |
| pnpm | 11.28.2 |
| Playwright | 1.65.1 (`@playwright/test` from the repo), Chromium only (see limitations) |
| Browser | Chromium stable channel (≥ 126 ⇒ native cross-document VT supported) |
| Canonical product baseline (closeout) | `9df2a1a` (Firefly lineage; runtime rerun in §3.9 of the report) |
| Prior-art four-scheme baseline | `923da07e` (legacy Shirone lineage; A–D variants below) |
| Comparison trees | Firefly `5de25c40` (`/tmp/r10-firefly`), Stage 2 `1585aabf` (`/tmp/r10-stage2`) |

## Variants and ports

| Variant | Worktree | Server | Port | Patch |
|---|---|---|---|---|
| A. Current (Swup @swup/astro 1.8.0) | `/tmp/r10-src` @ 923da07e | `astro preview` | 4390 | none (baseline) |
| B. Astro ClientRouter + lifecycle adapter | copy of A with `patches/01-clientrouter+adapter.patch` | static server | 4391 | 01 |
| C. Plain MPA (Swup removed, no router) | copy with `patches/02-mpa.patch` | static server | 4392 | 02 |
| D. MPA + native cross-document VT | copy with `patches/03-mpa-native-vt.patch` | static server | 4393 | 03 |

Each variant used its own dist directory, port and (per-run) fresh browser context; no profile or cache was shared with other worktrees. Fixture pages: `/` (home), `/archive/`, `/posts/admonitions/`, `/about/`.

## Canonical closeout rerun (9df2a1a, Swup baseline only)

The closeout rerun uses the canonical product tree, not the legacy `923da07e` tree.

| Item | Value |
|---|---|
| Worktree | throwaway detached worktree at `9df2a1a` (`Suntory-research/r10-canonical`, not committed) |
| Install/build | `pnpm install --frozen-lockfile` then `pnpm build` (astro build + prune-pio-assets + subset-fonts + minify-inline-scripts + run-pagefind), exit 0 |
| Serve | `scripts/static-server.mjs dist 4394` |
| Resolved stack | swup `4.9.2`, `@swup/astro` `1.8.0`, a11y `5.2.1`, head `2.3.1`, preload `3.2.11`, scroll `3.3.2`, scripts `2.1.0`, astro `7.4.13` |
| Fixtures | `/` (home), `/archive/`, `/posts/code-examples/` |
| Navigation target | `a.category-pill[href="/archive/"]` — the closed navbar dropdown link is not hit-testable; synthetic `.click()` still bubbles to Swup's document handler (verified before the run) |

| Script | Purpose | Output |
|---|---|---|
| `scripts/measure-canonical.mjs` | same harness as `measure-suntory-baseline.mjs` on 4394: payload, hover+click nav payload, 8-cycle post↔archive and home↔archive leak probes, scroll restore, theme, no-JS, reduced motion, axe, mobile, keyboard focus, 4× CPU nav timing | `results-canonical-9df2a1a.json` |
| `scripts/canonical-leak-attribution.mjs` | 3 post↔archive cycles; groups document/window listeners by (type, script identity, line:col) via CDP `Debugger.scriptParsed`/`getScriptSource` and prints the handler source context | `results-canonical-attribution.json` |
| (inline, same run) axe detail | violation rule ids, node counts and sample targets | `results-canonical-axe.json` |

Reproduce:

```sh
git worktree add --detach /home/<user>/workspace/Suntory-research/r10-canonical 9df2a1a
cd /home/<user>/workspace/Suntory-research/r10-canonical
pnpm install --frozen-lockfile && pnpm build
node <evidence>/poc/scripts/static-server.mjs dist 4394 &
node <evidence>/poc/scripts/measure-canonical.mjs results-canonical-9df2a1a.json
node <evidence>/poc/scripts/canonical-leak-attribution.mjs results-canonical-attribution.json
```

Note: `pnpm add -D @axe-core/playwright@4.14.0` was added to the throwaway worktree only (not to any committed tree) because the canonical tree does not ship it.

## Patch semantics

- **01 (ClientRouter)**: removes the `@swup/astro` integration from `src/integration/index.ts` (import + registration), adds `<ClientRouter />` to `Layout.astro` head, `transition:persist` on Snackbar and `#navbar-wrapper`, and a `script is:inline` lifecycle adapter that (i) re-emits `swup:visit:start`/`swup:content:replace`/`swup:visit:end`/`swup:page:view` from `astro:before-preparation`/`astro:after-swap`/`astro:page-load` so the ~25 existing theme listeners keep working unchanged, (ii) re-applies persisted root state (theme class/`data-theme`/`--hue`/motion/wallpaper + `body[data-current-page]`) after every swap, (iii) resets focus to `<body>` after swap (parity with `@swup/a11y-plugin`).
- **02 (MPA)**: only removes the Swup integration. No adapter. Everything is a full page load.
- **03 (MPA + native VT)**: 02 plus one inline `<style>` in head: `@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }`.

## Scripts (run from inside a variant worktree so `@playwright/test` resolves)

| Script | Purpose | Output |
|---|---|---|
| `scripts/measure-suntory-baseline.mjs` | payload per load, swup-nav requests, 8-cycle listener/heap leak probe, hash links, theme toggle, no-JS, reduced motion, mobile viewport, keyboard focus, axe (WCAG 2 AA + 2.2) | `results-suntory-baseline.json` |
| `scripts/measure-crt.mjs` / `measure-mpa.mjs` / `measure-vt.mjs` | identical harness against ports 4391/4392/4393 | `results-{crt,mpa,vt}.json` |
| `scripts/attr-growth.mjs` | per-visit `swup:content:replace` delta, theme via menu, duplicate-fetch check | `attr-growth.json` |
| `scripts/script-counts.mjs` | inline-script inventory diff between home and archive HTML | inline-scripts.json (in transcript) |
| `scripts/handler-ids.mjs` | attempt to attribute leaking handlers via CDP | negative result (handler objects not introspectable) — attribution done by code+count instead |
| `scripts/crt-parity.mjs` | nav active sync, body/container `data-current-page`, island persistence, banner title, scroll restore | `crt-parity.json` |
| `scripts/crt-click-growth.mjs` | targeted click-listener growth per navigation type (CRT) | stdout |
| `scripts/post-click-attr.mjs` | archive→post click delta under CRT | stdout |
| `scripts/theme-persist.mjs` | dark toggle → link nav → back/forward → full load, all 4 variants | stdout |
| `scripts/theme-flow.mjs` / `theme-observer.mjs` / `dark-signal.mjs` | locate *when/where* ClientRouter wipes theme (mutation log + event log) | stdout |
| `scripts/vt-detect.mjs` | native VT: `pageswap`/`pagereveal` `viewTransition` presence on forward/back, and under reduced motion | `vt-detect.json` |
| `scripts/final-flows.mjs` | scroll restore all variants, Pagefind search flow all variants, 4× CPU-throttled nav timings | `final-flows.json` |
| `scripts/static-server.mjs` / `static-server2.mjs` | isolated static servers (2 = production-like immutable cache headers for `/_astro/*`, `/pagefind/*`) | — |

## Reproduce

```sh
# baseline
git worktree add /tmp/r10-src 923da07e && cd /tmp/r10-src && pnpm install --frozen-lockfile && pnpm build
pnpm exec astro preview --port 4390 --host 127.0.0.1
# variants: copy, apply patches/0X*.patch, same install+build, serve per table
node scripts/measure-suntory-baseline.mjs   # from inside the worktree
```

## Device simulation

Desktop 1280×720 default context; mobile = 390×844, `isMobile`, `hasTouch`, DPR 3; reduced motion = `reducedMotion:"reduce"` context; slow CPU = CDP `Emulation.setCPUThrottlingRate 4×`. No physical devices were used (see limitations).

## What was NOT executed (NOT_VERIFIED here)

- Safari/WebKit and Firefox engines (only Chromium is installed on this workstation).
- Real mobile hardware, real 3G/4G network conditions (Lighthouse suites not run; Playwright network shaping not used).
- Screen-reader end-to-end (only axe-core + focus/aria DOM evidence + plugin docs).
- Encrypted-post/album client decryption across navigations; comment providers enabled (default `enable:false`); Umami configured; live2d/Spine; music playback across navigation.
- Firefly / Stage 2 builds (their trees ship no lockfile-installed checkout here; audit is static only).
- Canonical ClientRouter / MPA / native-VT variants were **not** rebuilt on `9df2a1a`: the closeout rerun covers the Swup baseline only (residual RH-27). The A–D comparison above remains a legacy-tree prior-art experiment.
- Production HTTP cache semantics for variants C/D measured with `static-server.mjs` (no `Cache-Control`); warm immutable-asset numbers measured separately with `static-server2.mjs` — see `poc/README` notes in the report.
