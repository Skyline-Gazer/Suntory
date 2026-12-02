# P1B Handoff Sandbox Fixture

Standalone benchmark fixture. Not part of Suntory product.

## Layout
- `src/identity.py` — module under implementation. Requirements are in the planner/executor task text and the tests.
- `tests/test_public.py` — visible deterministic tests (subset).
- `run-tests.sh` — runs the visible tests with stdlib unittest.

## Task
Implement the missing functions in `src/identity.py` so that:

1. `make_urn(declared_id, locale)` returns `urn:post:<declaredId>:<locale>` with `declared_id` percent-encoded (uppercase hex, only unreserved characters left raw) and `locale` a BCP-47 lowercase tag (`en`, `zh-hans`, `pt-br`).
2. `make_urn` must also apply to the DEFAULT locale (no special casing).
3. `parse_urn(urn)` returns `(declared_id, locale)` decoded, raising `ValueError` on malformed input (wrong scheme, wrong segment count, invalid percent escape, empty segments).
4. `resolve_identity(declared_id, locale, url_derived)` returns the URN when `declared_id` is non-empty; otherwise returns `"url:" + url_derived` and reports the item as needing migration via the `needs_migration` flag in the returned dict.
5. Collisions: `register(items)` where two distinct declared ids normalize to the same URN must raise `ValueError("collision")`; identical duplicates raise `ValueError("duplicate")`.

Hidden acceptance tests cover edge cases: unicode declared ids, mixed-case locales, trailing/leading percent-encoding, empty url_derived, and duplicate/registration order.
