# WP-L5-ML1 contract delta v1.1 — M8 restated as a verifiable comparison (2026-12-13)

Amends `docs/wp-l5-ml1-contract.md` (`609329012e…`). Additive only.

## 1. Why M8 as written cannot be met

M8 required: "With `locales.supported` containing one locale and no post declaring a different `lang`,
the built output is byte-identical to the build of the base commit. Prove it by building both trees
and comparing `dist/` recursively, excluding nothing."

That is unsatisfiable, and the round-2 candidate proved it rather than hiding it. Two consecutive
builds of the **base** commit, with the same `SUNTORY_BUILD_INSTANT`, differ in 36–52 paths. GC
reproduced this directly on the retained artifacts: `dist-base-dd404b35` against `dist-ml8-base`
differs in 52 entries and `dist-ml1-base` against `dist-ml8-base` in 36. The cause is in the product,
not in this WP: the home banner picks its subtitle with `Math.random()` during the build
(`setRandomSubtitle`), so every build of the same commit emits different text.

A second, independent obstacle: M8's own scope requires moving page bodies into shared components
(§4 M1). That changes Astro's scoped-style identifiers, so `data-astro-cid-*` attributes and the CSS
chunk names and hashes change by construction. Any correct implementation of M1 breaks byte equality
even if the banner were deterministic.

This delta replaces M8 with three checks that are verifiable and that prove the property M8 was
reaching for: a single-locale site gains no route and its pages do not change for a reader.

## 2. M8 restated

- **M8a — route-set invariance.** In a single-locale build, the set of generated route paths is
  identical to the base build's: every directory containing an `index.html` at base exists at the
  candidate and no new one appears. Report the two sets and their difference, which must be empty.
  This is the operative guarantee — a single-locale site gains no URL.

- **M8b — rendered-content equivalence.** For every route present in both builds, the visible text
  and the set of `href` targets are identical to base after normalisation: collapse whitespace,
  ignore the banner subtitle value (the `#banner-subtitle` text node and its `data-subtitles`
  attribute are unchanged by this WP and are the only random token), and ignore attribute values
  that carry build-generated identifiers (`data-astro-cid-*`, hashed `_astro/` filenames). Report the
  comparison method and its result. Any route whose text or links differ is a finding, not noise.

- **M8c — nondeterminism recorded.** Record, with its own evidence, that the build is not
  byte-reproducible at base: two builds of the same commit with the same `SUNTORY_BUILD_INSTANT`
  differ, and name the differing token. This belongs in the receipt as a limitation of the
  environment, not as a candidate defect.

## 3. What does not change

Everything else in the contract, including M1's single-code-path requirement and M9's per-locale
visibility assertions. A candidate that changes a route set or a page's visible content for a
single-locale site still fails.

## 4. Acceptance effect

The gate evaluates M8 through M8a, M8b and M8c. A candidate that reports a raw `diff -r` as its M8
evidence, in either direction, has not met this requirement.
