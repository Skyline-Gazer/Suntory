# R10 Web Research — Astro / View Transitions / Swup / Pagefind / WCAG (2026-11-30)

Conducted by read-only scout against primary sources (npm registry, GitHub API, official docs, W3C/WHATWG, MDN BCD, caniuse data). Labels: `VERIFIED_STATIC` = source/bytes read at primary origin; `INFERRED` = reasoned from cited facts; `NOT_VERIFIED` = no primary confirmation available. Fetched 2026-11-30.

Local baseline cross-checks (this repo): `package.json:88` astro `7.4.13` pinned; `package.json:85` `@swup/astro ^1.8.0`; `package.json:130` `@swup/scroll-plugin 4.0.0` (devDependency, types only); `package.json:99` `pagefind ^1.6.0`; engines `node >=26.13.0`; dev `vite ^8.3.8`. No View-Transitions config anywhere in `src/` (grep `viewTransitions|clientPrerender|browserPrerender|ClientRouter|experimental` → 0 matches).

## 1. Astro 7.4.13 and `<ClientRouter />`

### 1.1 Version, release, date — VERIFIED_STATIC
- `https://registry.npmjs.org/astro/latest` → `"version": "7.4.13"`.
- GitHub release `astro@7.4.13` published `2026-11-18T17:33:44Z` (API `/repos/withastro/astro/releases/tags/astro@7.4.13`); body: patch changes only (dev-toolbar a11y audit, content-collection bundling, i18n fallback, `<Font preload>`, dev-server background detection, allowedDomains, hydration sparse props).

### 1.2 Node and Vite — VERIFIED_STATIC
- astro@7.4.13 metadata: `engines: { node: ">=22.23.4", npm: ">=9.6.5", pnpm: ">=7.1.0" }`; dependency `vite: "^8.3.8"`. Installed `node_modules/astro/package.json:155` = `"vite": "^8.3.8"`, `:198-199` engines `node >=22.23.4`.
- Repo engines (Node ≥26.13.0) and Vite 8.3.8 satisfy this. Vite 8 is Astro 7's default (`docs.astro.build/en/guides/upgrade-to/v7/` §"Vite 8").

### 1.3 `<ClientRouter />` stability — VERIFIED_STATIC
Stable in Astro 7. `docs.astro.build/en/guides/view-transitions/` documents `import { ClientRouter } from "astro:transitions"` with no experimental badge; the v7 upgrade guide removes only deprecated `astro:transitions` internals (`TRANSITION_*` constants, `isTransition*Event()`, `createAnimationScope()`), not the component. Confirmed present in installed `node_modules/astro/dist/transitions/vite-plugin-transitions.js` (`ClientRouter.astro`, `navigate`, `supportsViewTransitions`, `swapFunctions`).

### 1.4 Browser support and fallback — VERIFIED_STATIC (docs)
Router "works best in browsers that support View Transitions (i.e. Chromium browsers)". `<ClientRouter fallback="...">`: `animate` (default: simulate VT via custom attributes), `swap` (no animation), `none` (full page navigation on non-supporting browsers). `initial` animation is not simulated. Astro publishes no browser-version list (NOT_VERIFIED as official matrix; see §2 for web-standard data).

### 1.5 Forms and hash links — VERIFIED_STATIC
Forms: GET/POST intercepted; POST defaults to `multipart/form-data`; `enctype="application/x-www-form-urlencoded"` for browser parity; `data-astro-reload` opts out (docs §"Transitions with forms"; fetch code `node_modules/astro/dist/transitions/router.js:296-333`).
Hash: same-page hash (and back to a page with hash) short-circuits before any VT — `router.js:290-296` → `moveToLocation` sets `history.scrollRestoration="auto"`, assigns `location.href`, lets the browser scroll (`router.js:135-183`); cross-page fragment preserved through redirects (`:332-339`). No focus transfer for fragment navigation (code inspection — INFERRED absence).

### 1.6 Focus management — VERIFIED_STATIC (code)
Default swap pipeline: `deselectScripts → swapRootAttributes → swapHeadElements → saveFocus() → swapBodyElement → restoreFocus()` (`@astrojs/runtime@0.1.2 dist/internal/transitions/swap-functions.js:304-313`). `saveFocus` preserves focus only inside `transition:persist` subtrees (`:217-245`). Otherwise focus is **not** moved — no route-level focus reset target. A separate `aria-live="assertive"` route announcer reads `<title>` → first `<h1>` → pathname (docs §"Route announcement").

### 1.7 Scroll handling — VERIFIED_STATIC
`history.scrollRestoration = "manual"` on every navigation (`router.js:281-284`); top for new pages; `history.state.scrollX/Y` restored on traverse; browser handles hashes (`router.js:135-203`); `astro:after-swap` is the documented override point.

### 1.8 `prefers-reduced-motion` — VERIFIED_STATIC
Astro ships `@media (prefers-reduced-motion) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important } [data-astro-transition-scope] { animation: none !important } }` (`node_modules/astro/components/viewtransitions.css:56-66`); dev-mode warning `components/ClientRouter.astro:57`; docs: disables *all* animations including fallback.

### 1.9 Directives / lifecycle — VERIFIED_STATIC
`transition:name`, `transition:animate` (`fade|initial|slide|none`), `transition:persist`, `transition:persist-props`; runtime marker `data-astro-transition="forward|back"` on `<html>`. Events on `document`: `astro:before-preparation` → `astro:after-preparation` → `astro:before-swap` → `astro:after-swap` → `astro:page-load`; `astro:page-load` also fires on initial load; `astro:before-swap` exposes `newDocument` + replaceable `event.swap`.

### 1.10 Script behavior / limitations — VERIFIED_STATIC
Bundled module scripts execute once; inline scripts MAY re-execute; re-register listeners in `astro:page-load`; `data-astro-rerun` forces inline re-run. Both pages must render `<ClientRouter />` or the router aborts to full load (`router.js:348-352`). Router intercepts only plain left-clicks on same-origin `<a>/<area>` without modifiers/download/target (`ClientRouter.astro:60-100`). Docs explicitly note client routing adds "drawbacks, such as needing to manually reinitialize scripts or state after navigation". No official third-party-scripts section (grep: not found).

## 2. Browser-native cross-document View Transitions — VERIFIED_STATIC (MDN BCD + caniuse + Chrome docs)

`@view-transition { navigation: auto }` (cross-document, same-origin):

| Browser | First version | Evidence |
|---|---|---|
| Chrome | 126 | BCD `css/at-rules/view-transition.json` `version_added:"126"`; Chrome docs "supported in Chrome from Chrome 126" |
| Edge | 126 | Chrome docs support block; BCD edge mirror |
| Safari / iOS Safari | 18.2 | BCD `safari: 18.2`, `safari_ios` mirror; caniuse `18.2: y` |
| Firefox | **162** (NOT 144) | BCD `firefox: 162`; Firefox 162 release notes (beta ships **2026-12-08**): "Cross-document view transitions are now enabled by default on all channels" (bug 2088945, `cf_status_firefox162: fixed`, resolved 2026-11-05) |

- caniuse global usage cross-doc: `usage_perc_y: 87.73`, `usage_perc_a: 1.87`.
- Firefox 144–161 have same-document VT only (caniuse `a #2` = "only View Transitions Level 1") — as of 2026-11-30 stable Firefox (161) has **no** cross-doc VT; it arrives in 162 on 2026-12-08.
- Single-document VT (contrast): Chrome 111, Safari 18.0, Firefox 144 (`caniuse.com/view-transitions`).
- Chrome 126 specifics: main-frame navigations only; navigations > 4 s skip the transition (`TimeoutError`).
- Same-origin + no cross-origin redirects; `traverse`/`push`/`replace` with user interaction required; address-bar/bookmark/reload excluded (MDN `@view-transition`; Chrome cross-document docs).
- `pageswap` (outgoing) / `pagereveal` (incoming) fire on every same-origin cross-doc navigation with `event.viewTransition` present when a transition runs; `pagereveal` handlers should be parser-blocking (`blocking=render`); `pageswap` can `skipTransition()`.

## 3. Swup — VERIFIED_STATIC

- `swup` latest **4.10.0** (`registry.npmjs.org/swup/latest`), released 2026-09-03 (`github.com/swup/swup/releases/tag/4.10.0`): "Skip history animation if the browser ran a native visual transition"; failed-visit handling refactor. Cadence: 4.9.2 2026-06-12, 4.9.1 2026-06-10, 4.9.0 2026-05-08, 4.8.3 2026-02-24.
- Repo snapshot (2026-11-30 API): `pushed_at 2026-11-03`, `open_issues_count 2`, 5258 stars, MIT, not archived. Issues redirect to Discussions — treat counts as snapshot.
- Plugins (npm latest): `@swup/head-plugin 2.3.1` (2024-11-14; head diffing, `lang` update, canonical fix); `@swup/scroll-plugin 4.0.0` (2025-08-04 — note `@swup/astro` pins `^3.0.0`, installed 3.3.2); `@swup/preload-plugin 3.2.12` (2026-09-06); `@swup/a11y-plugin 5.2.2` (2026-11-29); `@swup/astro 1.8.0` (2026-02-14; deps a11y ^5, head ^2, scroll ^3, preload ^3, swup ^4).
- a11y plugin (swup.js.org/plugins/a11y-plugin): announces visits (first of `h1[aria-label]`, `h1`, `<title>`, URL), resets focus to `<body>` per navigation, focuses anchor targets for same-page links, skips animation/scroll under reduced motion; options `headingSelector`, `respectReducedMotion:true`, `autofocus:false`.
- Official common-issues (swup.js.org/getting-started/common-issues/): new-page scripts not executed / head not updated without Head+Scripts plugins; old and new containers never coexist (Parallel plugin needed); only swup-created history entries handled; container replacement resets internal scroll; third-party `transition-*` classes confuse timing; fails to hard-navigate when containers missing/ignored.

## 4. Pagefind — VERIFIED_STATIC

- Latest **1.6.0** (published ≈ 2026-11-01, npm registry).
- **1.5.0 introduced the Component UI** replacing the Default UI (`pagefind-ui.js`/`PagefindUI`) — new assets `/pagefind/pagefind-component-ui.js`+`.css`, custom elements `<pagefind-modal>`, `<pagefind-searchbox>` (pagefind.app/docs banner + llms.txt).
- API pattern (pagefind.app/docs/api/): `const pagefind = await import("/pagefind/pagefind.js"); pagefind.init()` (lazy); `await pagefind.destroy(); await pagefind.init()` to re-read options/lang; `options({bundlePath})` must precede `init()`.
- **No official Swup / client-side-router re-initialization recipe exists** (grep over pagefind.app llms dumps: only keyboard-nav hits) — NOT_VERIFIED; documented primitives are dynamic `import()` + `init()`/`destroy()` only. [INFERRED] custom-element UIs re-upgrade automatically on swapped DOM, but a router hook must re-query/open the modal.

## 5. WCAG 2.2 criteria relevant here — VERIFIED_STATIC (w3.org quickref + Understanding pages)

| SC | Level | Requirement (one line) |
|---|---|---|
| 2.4.2 Page Titled | A | Descriptive titles (Astro's announcer reads `<title>` first) |
| 2.4.3 Focus Order | A | Keyboard order preserves meaning |
| 2.4.7 Focus Visible | AA | Visible keyboard focus indicator |
| 2.4.11 Focus Not Obscured (Min) | AA 2.2 | Focused element not entirely hidden by author content (sticky bars!) |
| 2.4.13 Focus Appearance | AAA 2.2 | ≥2 px perimeter, ≥3:1 contrast |
| 2.5.7 Dragging Movements | AA 2.2 | Draggable functions operable with single pointer |
| 2.5.8 Target Size (Min) | AA 2.2 | ≥24×24 CSS px pointer targets |
| 3.2.3 Consistent Navigation | AA | Same navigation order across pages |
| 3.2.4 Consistent Identification | AA | Same function → same identification |
| 3.2.6 Consistent Help | A 2.2 | Help mechanisms in same relative order |
| 3.3.7 Redundant Entry | A 2.2 | Auto-populate/re-enter previously entered data |

Accessible Authentication (3.3.8/3.3.9) n/a — no auth flow in scope.

## 6. Reduced motion × view transitions

- **Astro**: CSS forces `animation:none` on VT pseudo-elements and scopes under `prefers-reduced-motion`; DOM swap still happens (code+CSS — VERIFIED_STATIC). Interaction: no motion, route announcer still runs (INFERRED).
- **Swup**: a11y-plugin `respectReducedMotion:true` default disables animation + smooth scroll (docs — VERIFIED_STATIC).
- **Native cross-document**: NO normative reduced-motion rule in css-view-transitions-1/-2 (grep spec: 0 hits — NOT_VERIFIED); Google Modern Web Guidance wraps the opt-in in `@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto } }` (developer.chrome.com/docs/modern-web-guidance). Author-side guard required.

## 7. Astro experimental flags relevant to R10 — VERIFIED_STATIC

Authoritative: installed `node_modules/astro/dist/types/public/config.d.ts` (7.4.13).
- `experimental.viewTransitions` **does not exist** (grep dist: 0) — ClientRouter has no flag; importing the component is the only opt-in.
- `browserPrerender` **does not exist** (grep dist: 0).
- `experimental.clientPrerender` exists, still experimental (`config.d.ts:3279-3313`, `@default false`, `@version 4.2.0`, "uses the experimental Speculation Rules Web API"); requires `prefetch` config; falls back when unsupported. `prefetch` itself is stable top-level config.
- Full experimental block in 7.4.13: `clientPrerender`, `contentIntellisense`, `chromeDevtoolsWorkspace`, `svgOptimizer`, `collectionStorage`, `legacy.collectionsBackwardsCompat`, `incrementalBuild` (7.2), `redirectPage` (7.4), `parallelPrerender` (7.4).
- v7 upgrade guide: stabilized/removed flags none VT-related.

## 8. Gaps / NOT_VERIFIED

- Astro's own browser-version support list for ClientRouter: not published.
- Astro docs hash-link focus/scroll semantics and third-party-script guidance: not on the page (code-derived only).
- Pagefind official router re-init recipe: does not exist.
- caniuse lists Firefox 144–164 as partial (`a #2`) which conflicts with newer MDN BCD + release notes (162 full); MDN/release-notes preferred (dated 2026-12-08).
- No spec-mandated reduced-motion skip for native VT.
