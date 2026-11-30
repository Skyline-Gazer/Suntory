# R10 Static Audit — Firefly 5de25c40 vs Suntory Stage 2 1585aabf (VERIFIED_STATIC)

Read-only scout audit against checkout `/tmp/r10-firefly` @ `5de25c40` (CuteLeaf/Firefly master) and `/tmp/r10-stage2` @ `1585aabf` ("docs: build Suntory agent documentation system (#11)" — the Stage 2 snapshot the brief cites). `VS` = verified static from code; `IN` = inference (plugin internals not executed — neither tree had `node_modules` or `dist`).

**Provenance:** Stage 2 is Firefly 6.17.0 plus two baseline commits only — deploy-workflow restriction and removal of `public/pio/models` + `public/assets/music` (`/tmp/r10-stage2/AGENTS.md:5`, `README.md:11-13`). All inspected runtime source is line-for-line identical in both trees; the only frontend-visible delta is the pruned media (§9).

## 1. Client navigation (Swup)

### Firefly [VS]
- Swup via the Astro integration `@swup/astro` (`package.json:52`, `astro.config.mjs:9`). Resolved core **swup 4.9.2** (`pnpm-lock.yaml:5853`); integration bundles `@swup/a11y-plugin 5.2.1`, `head-plugin 2.3.1`, `preload-plugin 3.2.11`, `scripts-plugin 2.1.0`, `scroll-plugin 3.3.2`, `progress-plugin 3.2.0`, body-class/fragments/forms etc. (`pnpm-lock.yaml:8627-8648`).
- Declarative init, no hand-written `new Swup()`: `swup({...})` in `astro.config.mjs:122-153`.
- Options (`astro.config.mjs:123-151`): `theme:false`, `animationClass:"transition-swup-"`, six containers (`127-134`), `smoothScrolling:false` (`135`), `cache:true` (`136`), `preload:{hover:true,visible:true}` (`137-140`), `accessibility:true` (`141`), `updateHead:true` (`142`), `updateBodyClass:false` (`143`), `globalInstance:true` (`144`), identity `resolveUrl` (`146`), `animateHistoryBrowsing:false` (`147`), anchor-popstate skip (`148-151`). NOTE: unlike Suntory, Firefly passes these options in `astro.config.mjs` where the integration consumes them properly.
- Containers: `#banner-overlay-container`, `#banner-dim-container` (`WallpaperSection.astro:536,540`), `#swup-container` (`MainGridLayout.astro:132-136`), `#left-sidebar-dynamic` / `#right-sidebar-dynamic` (`SidebarColumn.astro:65-66` — explicitly **empty placeholders**, `:57-63`), `#floating-toc-wrapper` (`FloatingTOC.astro:26`).
- `globalInstance:true` → `window.swup`; app code calls `window.swup.navigate()` (`PageJump.svelte:70-72`, `BackToHome.astro:22-23`).
- Hooks registered once from the layout entry: `initLayout()` (`Layout.astro:596-599`) → `setupSwupTransitions()` (`layout-init.ts:42`) with one-time guard `window.__fireflyLayoutInit` (`layout-init.ts:29-30`). Hook registration: `link:click` (`swup-transitions.ts:69`), `content:replace` (`104`), `visit:start` (`136`), `page:view` (`215`), `visit:end` (`292`); fallback waits for `swup:enable` (`303-310`).
- Transition CSS 120 ms driven by Swup's `html.is-changing/is-leaving/is-animating` classes (`transition.css:8-23,37-54`); progress bar via WAAPI (`swup-transitions.ts:20-55`).

### Stage 2 [VS]
Identical files/anchors; Stage 2's own doc restates the same options (`docs/architecture.md:17-22`).

### Stage 2 delta
**None** in navigation architecture — it is the same Swup SPA.

## 2. Astro islands / hydration [VS both]
- Only Svelte installed (`astro.config.mjs:2-6`, `svelte()` at `238`); no React/Vue/Preact/Solid. 27 `.svelte` components.
- Directives: **`client:load`** and exactly one **`client:visible`** (`widget/Dynamic.astro:37`). No `client:only`/`idle`/`media`.
- Eager chrome: `Search` (`Navbar.astro:203-206`), `LightDarkSwitch` (`230`), `DisplaySettings` (`241`), `PageJump` (`Pagination.astro:90,152`), `AdvancedSearch` (`pages/search.astro:14`), bangumi grid (`bangumi.astro:290`), bilibili (`bilibili.astro:111`).
- Svelte 5 runes (`$state` at `LightDarkSwitch.svelte:32-33`).
- Stage 2 delta: none.

## 3. Client state [VS both]
`localStorage`: `theme` (`Layout.astro:369`; `setting-utils.ts:172,262`), `hue` (`Layout.astro:403`; `setting-utils.ts:72,85`), `wallpaperMode` (`Layout.astro:437`; `setting-utils.ts:469,491,496`), `fullscreenLayout` (`Layout.astro:419,422`; `setting-utils.ts:317,320,360`), `overlayOpacity` (`setting-utils.ts:525,614`), `overlayBlur` (`543,625`), `overlayCardOpacity` (`Layout.astro:410`; `setting-utils.ts:561,636`), feature toggles `wavesEnabled`/`gradientEnabled`/`bannerTitleEnabled`/`sakuraEnabled`/`bannerCarouselEnabled`/`cardBorderEnabled`/`cardFollowThemeEnabled` (anchors in `Layout.astro:462,470,478,548`, `SakuraEffect.astro:547`, `WallpaperSection.astro:206`, `setting-utils.ts:668-952`), `postListLayout` (`PostPage.astro:67,104`; `DisplaySettingsIntegrated.svelte:514,563`), `music-player-volume` (`MusicManager.astro:114-115,470`).
`sessionStorage`: encrypted-password cache `pw:<slug>` (`EncryptedContent.astro:86,188,196,201`).
No language key; language is build-time (`siteConfig.ts:7 SITE_LANG`; `Layout.astro:119-123,160`).
Custom events: `theme-change` dispatched **only** by the system-theme listener (`setting-utils.ts:218`) — manual switches don't dispatch it; WavesEffect compensates with a MutationObserver (`WavesEffect.astro:239-252`). Plus `layoutChange`, `fullscreenLayoutChange`, `wallpaperModeChange`, `sakuraToggle`, `bannerCarouselChange`, `immersiveReadingChange`, `firefly:page:loaded` (`swup-transitions.ts:278`), `pagefindready`/`pagefindloaderror` (`Navbar.astro:445,453`; `search.astro:33,36`), `fontsLoaded`, `bg-player-toggle`, `bg-player-state-change`, `password:decrypted`, `dynamic-gallery:ready`, `dynamic-theme-change`, `floating-panel:close`.
Stage 2 delta: none.

## 4. Listener / observer / timer lifecycle [VS both]
Guarded one-time registration (main Swup-leak defense): global init guard (`layout-init.ts:29-30`), CategoryBar `:417-418`, Typewriter `:164-165`, CoverImage `:272-273`, FloatingTOC `:191-192`, BackToHome/BackToComment/BackToTop `:48-55`, Advertisement `:182-183`.
Observers pooled/reused: icon loader reuses one body observer and disconnects old (`icon-loader.ts:96-99`; per-icon `:70,83`); floating panels keyed by element (`floating-panel-utils.ts:6,182-186,203-212`); TOC disconnect-before-observe and in `cleanup()` (`toc-utils.ts:328,362`); waves cleans resize/DPR/visibility/theme listeners (`WavesEffect.astro:275-294`).
Long-lived page-lifetime: referrer-policy observer (`Layout.astro:323-336`), BrowserChrome theme observer (`BrowserChrome.astro:35-38`), Giscus/Artalk observers (`Giscus.astro:60`, `Artalk.astro:45`).
Timers: Swup `page:view` 300/600 ms callbacks (`swup-transitions.ts:222,240`), `visit:end` 200 ms (`296`); icon loader 5 s/100 ms (`icon-loader.ts:81-90`); Spine idle `setInterval` never cleared (`SpineModel.astro:375`; duplicate `widget/SpineModel.astro:316`) but disabled by default (`pioConfig.ts:7`).
**Leak (real): Twikoo** — inline script with no `data-swup-ignore-script` and no init guard; each execution during client navigation adds another `swup.hooks.on("content:replace", …)` to the global instance (`Twikoo.astro:72-84`); repeated post↔post navigation accumulates hooks. Other inline scripts outside containers carry `data-swup-ignore-script` (analytics `GoogleAnalytics.astro:10`, MusicManager `:61`, Navbar `:432`, WallpaperSection `:192,472`, Calendar, Advertisement) or are guarded; `MusicPlayerView` intentionally re-runs with own cleanup (`MusicPlayerView.astro:10,947-949`).
Stage 2 delta: none.

## 5. Pagefind [VS both]
Build: `pagefind --site <real site root>` via `scripts/run-pagefind.ts:12-19`; exclusions `pagefind.yml:1-5` (KaTeX, `[data-pagefind-ignore]`, search panels); build order includes it after minify (`package.json:13`).
Runtime: production-only lazy loader in Navbar inline script — `HEAD` probe, dynamic `import()`, `pagefind.options({excerptLength:20})`, `window.pagefind`, then `document` `pagefindready`/`pagefindloaderror`; idempotent via `window.__pagefindLoading` (`Navbar.astro:431-464`). It is `data-swup-ignore-script`, lives in the persistent navbar, and is **not re-initialized on Swup navigation** — correct, because Pagefind attaches to `window`.
Consumers: `Search.svelte:38-50` calls `window.__loadPagefind?.()` on panel open/focus; listens `pagefindready/loaderror` and REMOVES listeners in cleanup (`:156-171`); `AdvancedSearch.svelte:95-103` same.
Defect: duplicate loader on `/search` dispatches `window` events (`search.astro:33,36`) while consumers listen on `document` — harmless only because the Navbar loader is the one normally used.
Stage 2 delta: none.

## 6. Theme / language / nav state [VS both]
Theme flash prevention: pre-render inline `<head>` script applies `dark`, `data-theme`, `--hue`, card opacity, wallpaper mode, fullscreen layout, feature flags (`Layout.astro:344-481`); body-start script flips `wallpaper-transparent` before first paint (`:500-513`); init guard suppresses layout transitions (`:448-455`); BrowserChrome recomputes `theme-color` and observes (`BrowserChrome.astro:8-38`); `setTheme`→`applyThemeToDocument` (`setting-utils.ts:161-180,95-158`); system mode media-query listener with cleanup (`:184-252`); `initThemeListener` re-attach (`:275-288`).
Language: build-time only; no switcher, no storage key, no `<html lang>` mutation. `<html lang>` SSR only (`Layout.astro:160`).
Nav active sync: CategoryBar recalcs on `astro:page-load`, `swup:contentReplaced`, proactively on `visit:start` (`CategoryBar.astro:419-445`); mobile drawer sets `data-active` + `aria-expanded/inert/aria-hidden` (`NavMenuPanel.astro:397-435`); **desktop navbar links have no `aria-current`/active state** (grep `Navbar.astro`/`DropdownMenu.astro`: not found).
Stage 2 delta: none.

## 7. Motion & reduced motion [VS both]
Swup transitions fixed 120 ms (`transition.css:8-23,37-54`); `will-change` only during navigation (`28-35`). Theme view-transition CSS defined (0.5 s, `main.css:99-128`) but no `document.startViewTransition` caller in `src` (grep: not found) — dead styling. `html { scroll-behavior: smooth }` (`main.css:53`) with **no reduced-motion override** (no `prefers-reduced-motion` block in `main.css`). JS respects reduced motion: waves (`WavesEffect.astro:80-84,236-256`), floating lyrics (`FloatingLyrics.astro:58`), panel close delay (`floating-panel-utils.ts:102-108`). CSS overrides only in select components (`ClientPagination.svelte:168`, `NavMenuPanel.astro:263`, `Advertisement.astro:205`, `expressive-code.css:315`, `dynamic.css:621`) — no global reset.
Stage 2 delta: none.

## 8. Focus / a11y on navigation [VS both]
Global `:focus-visible` baseline (`main.css:62-80`); real `<main id="swup-container">` + SSR `h1.sr-only` (`MainGridLayout.astro:132-138`); Swup `accessibility:true` via `@swup/a11y-plugin 5.2.1` (`astro.config.mjs:141`; `pnpm-lock.yaml:8628`) — plugin-internal focus/announcement **[IN]** (not executed). `<title>` via head plugin **[IN]**. App-level: floating panels restore focus to trigger on Escape and manage `aria-expanded`/`inert`/`aria-hidden` (`floating-panel-utils.ts:64-93,148-177`); dropdown roving focus (`DropdownMenu.astro:123-143`). No `.focus()` in `swup-transitions.ts`; **no skip link**; no static `aria-live` region in layouts.
Stage 2 delta: none.

## 9. Payload / third-party [VS both]
- Heavy `is:inline` usage: **40 source files** contain ≥1 inline script (e.g. `Layout.astro:344,500,540`). Astro does not minify inline scripts, so a post-build esbuild pass rewrites them (`scripts/minify-inline-scripts.ts:1-3,22-43`; build order `package.json:13`).
- One bundled layout entry (`Layout.astro:596-599` initLayout) + Svelte islands.
- Third-party conditional: GA/Clarity/Umami/La51 only if configured (`Layout.astro:166-190`; `analyticsConfig.ts:13-15`); comments only when `commentConfig.type !== "none"` (`comment/index.astro:35,54-59`), assets from jsDelivr/unpkg (`commentConfig.ts:18`; `Waline.astro:20-22`; `Artalk.astro:24-28`); pagefind loader PROD-only (`Navbar.astro:431`); dynamic sidebar visible-gated (`Dynamic.astro:37`); Spine/Live2D disabled by default (`pioConfig.ts:7,77`; unpkg URLs not fetched unless enabled `SpineModel.astro:44,177`); fonts via Astro Font API with selective preload (`FontSetup.astro:24-31,64-66`).
- Bundle sizes not measured: no `dist/` in either tree.
- **Stage 2 material regression:** `public/assets/music/` and `public/pio/models/` pruned (`README.md:13`) while default config still enables the navbar player with a local track (`musicPlayerConfig.showInNavbar:true`, `mode:"local"`; `musicConfig.ts:56-57`) pointing at deleted files → default UI offers a track that 404s on play [VS static; runtime 404 direct file-absence verified]. PIO configs still reference deleted paths but are disabled (`pioConfig.ts:7,77`) → no default request.

## 10. Pins [VS both]

| Dep | Firefly | Stage 2 |
|---|---|---|
| astro | **7.4.13** exact (`package.json:56`) | **7.4.13** exact (`:56`) |
| @swup/astro | ^1.8.0 (`:52`) | ^1.8.0 (`:52`) |
| swup resolved | 4.9.2 (`pnpm-lock.yaml:5853`) | 4.9.2 (`:5853`) |
| @swup/a11y-plugin | 5.2.1 (`pnpm-lock.yaml:2468`) | same |
| pagefind | ^1.6.0 (`:73`) | same |
| svelte | ^5.59.1 (`:90`) | same |
| @astrojs/svelte | 9.1.6 (`:35`) | same |
| typescript | ^6.0.3 (`:94`) | same |

Brief claim "both Firefly `5de25c40` and Suntory Stage 2 `1585aabf` pin Astro 7.4.13" — **confirmed exact** at `package.json:56` in both.

## Bottom line
Both trees are the same Swup SPA (swup 4.9.2 via `@swup/astro`, six containers, global instance, a11y/head/scripts/preload/scroll plugins). Mature parts: theme-flash inline bootstrap, guarded one-time listener registration, pooled observers, lazy Pagefind, conditional third-party loading, global `:focus-visible`. Liabilities: Twikoo hook accumulation under navigation; partial reduced-motion coverage (Swup transitions, `scroll-behavior:smooth`, theme VT CSS unguarded); no skip link; no app-level focus/title/lang management (delegated to plugins); desktop nav lacks active-route semantics; Stage 2 ships a broken default music player.
