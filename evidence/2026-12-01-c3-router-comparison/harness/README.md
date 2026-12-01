# C3 harness — scope and honesty notes

These files are **disposable experiment harness**, not frozen inputs and not router
definitions. They exist only to let the frozen C1 candidate consume the frozen
Q-FIXTURE sites far enough to measure the `build` surface.

- `map_fixture_config.mjs` — maps the Q-FIXTURE **placeholder** config dialect
  (`site.base/defaultLocale/locales/timezone`, `content.root`) to the frozen C1
  config schema. It is **variant-neutral**: it never reads `fixture.json` or
  `router_variant`, and emits the identical transform for A/B/C/D. It does not
  define, select, or implement any router.
- `normalize_frontmatter.mjs` — rewrites only placeholder frontmatter spellings
  (`id`→`declaredId`, unquoted ISO `published`→quoted string) to the frozen C1
  schema. Variant-neutral.
- `reproduce.sh` — rebuilds the harness from the frozen C1 tarball and frozen
  fixtures and reruns P1/P2/P4.

Because the Q-FIXTURE dialect is explicitly a placeholder ("Field spellings are
placeholders that downstream candidate construction must map to its SPEC"), any
build requires a mapping that is **not** part of the frozen C3 definition. The
mapping above is therefore reported as a derived control, not as a validation of
the frozen fixture. Its purpose is to show that, once the only non-router
differences (title label, wall-clock build instant, legacy post) are neutralised,
the four variants are byte-identical — i.e. the fixture encodes no router behaviour.
