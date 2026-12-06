# C3 Four-Router Experimental Variants (`poc.7`)

Four isolated experimental router variants built atop identical frozen `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`) and identical consumer content/config fixtures:

- `variant-a-swup/` — Swup persistent-shell client router (`swup` + `containers: ["main"]`, lifecycle hooks, a11y focus & route announcer, reduced-motion guard)
- `variant-b-astro-vt/` — Astro `<ClientRouter />` / View Transitions (`astro:transitions/client` + `data-astro-transition-persist="site-header"`, `astro:after-swap` / `astro:page-load` hooks)
- `variant-c-mpa/` — Pure MPA baseline (zero client router JS, zero transition CSS)
- `variant-d-hybrid/` — MPA + CSS `@view-transition { navigation: auto; }` cross-document View Transitions (zero client router JS)

None of these variants modify `poc/shared-poc/theme/**` or the frozen tarball.
