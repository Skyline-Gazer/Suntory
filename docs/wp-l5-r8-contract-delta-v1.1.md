# WP-L5-R8 contract delta v1.1 — outcome 7 only (2026-12-13)

Applies to `WP-L5-R8` contract `docs/wp-l5-r8-contract.md` sha256
`f9c5fb16a033f1fdac22ee6ed82e2d5f618f4f82a4d34bb730c72d97f353ad49`.

## What changes

Only outcome 7. Outcomes 1–6, §2 clauses, §4 write scope, §5 evidence and §6 gate criteria are unchanged.

**Outcome 7 (replaces the original text):**

> 7. **Taxonomy and pagination coverage** (REV-L5-R7 finding R2). Playwright asserts that `draft` and `unlisted`
>    posts are absent from the home page, pagination page 2 (`dist/2/index.html`), `/archive/`, `/categories/`
>    and `/tags/`. Because `private` is rejected at content-schema validation, it is asserted as a **build-time
>    rejection**: a fixture carrying `private` fails the build with the schema diagnostic, and is never a page
>    to inspect.

## Why

The original wording named `/categories/<x>/` and `/tags/<x>/`. Those routes do not exist: `dev` ships only
`src/pages/categories/index.astro` and `src/pages/tags/index.astro`, and `src/utils/url-utils.ts:51-66`
implements `ICR-OD-06`, which retires query-param filtering and routes every taxonomy link to those two static
indexes. Adding per-term routes would be new product scope, which neither the frozen SPEC nor this directive
authorizes. The correction makes the test assert the surfaces that actually exist; it removes no acceptance
predicate that the product can satisfy and adds none.

`private` is rejected in `src/collections.ts:79-88` before strict validation, so a `private` fixture cannot
reach a built page; asserting build rejection is the only executable predicate.

— GC, 2026-12-13
