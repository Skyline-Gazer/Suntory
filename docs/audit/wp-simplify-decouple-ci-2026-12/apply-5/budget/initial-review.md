# Averroes · applicability of the prior measurement

**Task 5.5 remains open. 5.5 is incomplete.**

- **Revision binding:** The report uses archive `03fa434f` (`14b002a6…`), while the assigned exact revision is `300b08f1` (tree `cbc117c6…`, archive `98cd68cd…`). The build scripts and lockfile match, but `.github/workflows/build.yml` differs (`e4bfaf58…` to `00849d6d…`). Revision `300b08f1` also injects `SUNTORY_BUILD_INSTANT` into the preceding production build. The evidence therefore cannot be bound to `300b08f1` without rebinding.

- **Budget methodology:** The contract defines cold builds as removing `.astro/`, `node_modules/.astro/`, and `dist`, and requires two cold builds for determinism. The report removes only `dist`, then reuses Astro caches between A and B. It also assigns cold build A's 43,845 ms to `scale300BuildWallMs`, although the workflow's budget build follows earlier production and `/blog/` builds and therefore uses warm caches. The local-unrecorded gate failure does not establish a native mandatory failure on the pinned hosted runner.

- **Dominant overhead:** The un-timestamped pre-Astro generators consume roughly 14 s in A and 11 s in B, principally sequential LQIP processing of 31 images. Within Astro, the 10.37 s A/B difference is mainly cold image optimization, 6.20 s versus 0.018 s, plus content/type warm-up, about 4.34 s.

- **Minimum admissible comparison:** Run the exact `300b08f1` budget sequence at its real cache position on the contract-pinned hosted runner, paired with a local run under identical cache state. Separately use two cold builds with both Astro cache directories removed to satisfy the determinism methodology.

The report's negative controls and separate `clock_leaks` semantics are useful, but its admitted coverage gaps remain.
