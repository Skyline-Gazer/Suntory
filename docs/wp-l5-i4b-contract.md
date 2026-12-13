# WP-L5-I4B contract — navigation accessibility, URL icons and dark-mode link colors (2026-12-13)

Frozen acceptance contract for `WP-L5-I4B`, bound 1:1:1 to `GATE-L5-I4B` and `REV-L5-I4B`.
Base: Suntory `dev` `289f40dc52cf15a5595cb15fc0af5bcccff856b1`.
Owner authority: D-4 extension answer of 2026-12-13 (all 13 applicable adoption fixes from the
38-candidate register), grouped into bounded WPs; this is group B, first part.

Upstream provenance: `CuteLeaf/Firefly`, baseline pin `5de25c40`. Adopted fixes: PR #743
(`553e9e1f8d73e71ee01ea2afa1475c41ccc26919`, open), PR #423
(`46efb0514d9957c3c65348688c406fbc7edec581`, closed), PR #650
(`8db76585624b99f7d418d09f5dea31763143667f`, closed). PR #736 (tablet sidebars) is **not** in
this WP; it is `WP-L5-I4B2`.

---

## 1. Scope

Exactly these paths may change, plus new test and fixture files:

- `src/components/common/DropdownItem.astro`
- `src/components/common/DropdownItem.svelte`
- `src/components/common/TabNav.svelte`
- `src/components/layout/DropdownMenu.astro`
- `src/components/layout/NavMenuPanel.astro`
- `src/types/navBarConfig.ts`
- `src/utils/nav-icon-utils.ts` (new; the shared icon resolver)
- `src/styles/main.css`
- `docs/wp-l5-i4b-contract.md` (this file, byte-identical)
- new files under `scripts/`, `src/components/features/`, `tests/`
- `package.json` (`scripts` entries only) and `.github/workflows/build.yml` (additive only) if a
  new suite must run in CI

Any other path is a scope violation. In particular `src/config/navBarConfig.ts` must not change:
the default navbar's visible output stays exactly as it is.

---

## 2. Atomic requirements

### F. Dropdown and tab accessibility (upstream PR #743)

- **F1.** A dropdown item rendered as a `button` carries `type="button"`. In
  `DropdownItem.astro` this is conditional on the item having no `href`; in
  `DropdownItem.svelte` it is always `type="button"`. Link items stay `<a>`.
- **F2.** In `TabNav.svelte` the active tab carries `aria-current="true"`; inactive tabs carry no
  `aria-current` attribute.
- **F3.** The closed dropdown menu is hidden from layout and from the tab order: the menu rule
  carries `visibility: hidden` (`invisible`), and it becomes visible (`visible`) only when the
  container is hovered or holds a trigger with `aria-expanded="true"`, selected with
  `:has([aria-expanded="true"])`. The existing `pointer-events` behavior is retained.
- **F4.** When focus leaves the dropdown container, the dropdown closes: a `focusout` handler
  closes it when `relatedTarget` is null or outside the container, and does nothing when focus
  moves within the container.
- **F5.** The product carries these rules twice — in `DropdownMenu.astro`'s `<style>` block and in
  `src/styles/main.css`. Both copies must change together and stay equivalent. A rule that exists
  in one and not the other is a defect.
- **F6.** Retained behavior: Enter/Space toggles, ArrowDown opens and focuses the first item,
  ArrowDown/ArrowUp cycle items, Escape closes and returns focus to the trigger, and a click
  outside closes. No keyboard path may regress.

### G. URL icons in navigation (upstream PR #423)

- **G1.** `NavBarLink` in `src/types/navBarConfig.ts` gains optional `iconurl?: string`.
- **G2.** One shared resolver in `src/utils/nav-icon-utils.ts` decides how an icon renders, and
  both `DropdownMenu.astro` and `NavMenuPanel.astro` use it. Resolution order: `iconurl` if
  present is an image URL; otherwise an `icon` beginning with `http://`, `https://`, `//` or `/`
  is an image URL; otherwise `icon` is an iconify name; an absent or empty icon resolves to no
  icon. Upstream duplicates this function in two components; this WP must not.
- **G3.** Every place the product renders a nav icon — the desktop dropdown trigger, dropdown
  children, a plain desktop nav link, the mobile panel's parent item and its children — renders an
  `<img>` for a URL icon and the existing `<Icon>` component for an iconify name, with the same
  sizing classes the existing icon has at that site.
- **G4.** An absent or empty icon renders nothing — no empty `<img>`, no broken image.
- **G5.** `src/config/navBarConfig.ts` is unchanged, so the shipped default navbar is visually
  identical. The `<img>` branch is therefore proven at component level, not from the live navbar;
  see §3.

### H. Dark-mode link and text colors on WebKit (upstream PR #650)

- **H1.** `.btn-plain`, `.btn-regular`, `.dropdown-item`, `.text-90`, `.text-75`, `.text-50`,
  `.text-30` and `.text-25` must declare `color` in plain CSS rather than only through an
  `@apply`ed `dark:` color utility, and each must have a dark override keyed on `.dark` (or
  `:is(.dark, .dark *)`).
- **H2.** Values are preserved exactly: light `.btn-plain` `rgba(0,0,0,0.75)`, dark
  `rgba(255,255,255,0.75)`, hover and `:focus-visible` `var(--primary)`; `.btn-regular` light
  `var(--btn-content)`, dark `rgba(255,255,255,0.75)`; `.dropdown-item` light `rgba(0,0,0,0.75)`,
  dark `rgba(255,255,255,0.75)`; `.text-90/75/50/30/25` the matching black and white alphas.
- **H3.** No other selector's color semantics change. The diff in `main.css` must touch only the
  classes named in H1.
- **H4.** This fix changes no computed color in Chromium; the defect it addresses is a WebKit
  symptom that this environment cannot reproduce. It is therefore a mechanism fix, classified
  honestly (see §4), and the iOS symptom is recorded as unverified.

---

## 3. Acceptance surfaces and their level

| Req | Level | What must be shown |
| --- | --- | --- |
| F1 | production build HTML | a dropdown child without `href` renders `<button type="button"`; a child with `href` renders `<a` |
| F2 | browser (Playwright) | the active tab has `aria-current="true"`; every inactive tab has no `aria-current` |
| F3 | browser (Playwright) | with the dropdown closed, the menu is not visible and its items are not reachable by Tab; after opening with the keyboard, they are |
| F4 | browser (Playwright) | focus the trigger, open, Tab through the items and past the last one: `aria-expanded` returns to `false`; Tab between items keeps it `true` |
| F5 | structural | the two rule copies are equivalent: the same selectors and declarations in `DropdownMenu.astro` and `main.css` |
| F6 | browser (Playwright) | the retained keyboard paths listed in F6 still work |
| G1 | unit | the type accepts `iconurl` and type-check passes |
| G2 | unit | the resolver returns the right kind and source for: `iconurl` set; `http`, `https`, `//`, `/` icons; an iconify name; absent; empty string |
| G3 | component render | each of the five sites renders `<img src=…>` for a URL icon and `<Icon name=…>` for a name, at the same size. Prove this by rendering the components (Astro container API or an equivalent harness) or, if that is not workable in this project, by a structural assertion plus a recorded limitation — say which you did |
| G4 | component render or unit | absent and empty icons render nothing |
| H1 | structural | each named class has a plain `color:` declaration and a `.dark`-keyed override; no `@apply`-only dark color remains on them |
| H2 | browser (Playwright, dark and light) | computed `color` equals the values in H2 for each class, and `var(--primary)` on hover/focus |
| H3 | diff review | `main.css` touches only the H1 classes |

---

## 4. TDD classification

- F2, F3, F4, G2, G3, G4 are behavior changes and require genuine RED before GREEN: the failing
  assertion must fail for the intended predicate, and the capture retained.
- F1 is a rendered-markup change; prove it with a build assertion that fails before the change.
- H changes no computed color in Chromium. Classify as `NOT_VERIFIED_ORDER` with regression
  assertions on the computed values, and do not manufacture a RED. Record the iOS symptom as
  unverified.
- Every test needs a negative control that fires its own predicate: an inactive tab, focus that
  stays inside the dropdown, an iconify-name icon, an empty icon.

---

## 5. Prohibited

No version bump, no dependency or lockfile change, no `starter/` change, no
`src/config/navBarConfig.ts` change, no CI matrix change, no deployment or credentials change, no
unrelated refactor, no new configuration key, no `main` merge, no registry publication, no change
to the site's visible default navbar.

---

## 6. Retained obligations

Every existing suite stays green without a weakened assertion: `pnpm astro check`,
`pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`, `pnpm check:links`,
`pnpm build`, `pnpm exec playwright test`, `pnpm test:content-publication`,
`pnpm test:package-boundary`, `pnpm test:scheduled-discovery`, `pnpm test:wp-l5-i4a-schema`,
`pnpm test:links`. The existing `Accessibility.spec.ts` contrast checks must stay green — if the
color change alters measured contrast, stop and report rather than adjusting the threshold.

---

## 7. Evidence

For every requirement: command, exit code, log path under the worker's own scratch, and the digest
of the log computed after it is final.

---

## 8. Deliverables

One branch, one pull request against `dev`, this contract committed byte-identically at
`docs/wp-l5-i4b-contract.md`. The Contractor does not merge. `GATE-L5-I4B` accepts or fails the
exact candidate SHA; `REV-L5-I4B` reviews the gate. Integration follows under the same rules as
I4-A.
