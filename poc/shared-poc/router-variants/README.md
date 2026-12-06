# C3 Four-Router Experimental Variants (`poc.7`)

Four isolated experimental router variants built atop identical frozen `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`) and identical consumer content/config fixtures:

- `variant-a-swup/` — Swup persistent-shell client router (`swup` + `containers: ["main"]`, lifecycle hooks, a11y focus & route announcer, reduced-motion guard)
- `variant-b-astro-vt/` — Astro `<ClientRouter />` / View Transitions (`astro:transitions/client` + `data-astro-transition-persist="site-header"`, `astro:after-swap` / `astro:page-load` hooks)
- `variant-c-mpa/` — Pure MPA baseline (zero client router JS, zero transition CSS)
- `variant-d-hybrid/` — MPA + CSS `@view-transition { navigation: auto; }` cross-document View Transitions (zero client router JS)

None of these variants modify `poc/shared-poc/theme/**` or the frozen tarball.

> **PoC Isolation Note (`astro:build:done` vs `astro dev`)**: Because `poc.7` theme views (`Base.astro`) are frozen and must not be modified in this experiment, `variant-a-swup`, `variant-b-astro-vt`, and `variant-d-hybrid` inject their `<link rel="stylesheet">` / `<head>` tags / `data-astro-transition-persist` attribute via an `astro:build:done` post-processing hook (respecting `config.base`). That hook runs on `astro build` (static output) and does **not** run during `astro dev`. If any router architecture is adopted in production under `ICR-OD-10`, those tags and attributes move directly into `Base.astro` so both `astro dev` and `astro build` work identically.
