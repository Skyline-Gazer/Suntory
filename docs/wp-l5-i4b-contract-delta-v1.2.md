# WP-L5-I4B contract delta v1.2 — F1 acceptance level (2026-12-13)

Amends `docs/wp-l5-i4b-contract.md` (`9d997bf3…`) and delta v1.1 (`366797a4…`). Additive only.

## 1. The fact that forces this delta

Contract §3 sets F1 at "production build HTML" and §4 requires "a build assertion that fails before
the change". The shipped navbar cannot exercise the branch that matters: every dropdown child in
`src/config/navBarConfig.ts` carries a `url`, so `DropdownItem` renders `<a>` on every built page and
never renders its `<button>` branch. The only ways to force the button branch into built HTML are to
change `navBarConfig.ts` (§5 prohibits it) or to ship a test-only page into the product build (also a
visible change). The contract therefore asked for a proof the product cannot produce.

Round 2 answered with a source-text assertion on `DropdownItem.astro`. That is not a rendered-markup
proof either: it matches an exact expression in the template and would still pass if the template
stopped rendering that attribute.

## 2. F1 acceptance, restated

F1 is accepted when both of these hold:

- **F1a — link branch, production build HTML.** A built page that contains a real dropdown child
  renders that child as `<a` carrying its `href` and **no** `type` attribute. This is exercisable
  today and must be asserted against `dist/`, not against the template source.
- **F1b — button branch, rendered or structural with a recorded limitation.** Either render
  `DropdownItem.astro` through the Astro container API (`astro/container`) and assert the returned
  markup carries `<button` with `type="button"`, or, if that API is not workable under this project's
  toolchain, assert structurally that the template binds `Tag` to `"button"` when `href` is absent
  and sets `type="button"` on that branch — and record the limitation explicitly in the receipt as
  "button branch not exercised by any built page; proven at template level only".

The existing `DropdownItem.svelte` assertion stays as it is: that component always renders
`type="button"` and can be rendered directly.

## 3. What is not accepted

- A source-text match presented as a build or render proof. The round-2 F1 test asserts an exact
  template expression; it may stay as an additional guard, but it cannot be the acceptance evidence
  for F1a or F1b.
- A new fixture page under `src/pages/`, a change to `src/config/navBarConfig.ts`, or any other route
  into the shipped output.

## 4. Everything else stands

Delta v1.1 in full, and every requirement of the base contract not amended here. The gate evaluates
the candidate against the base contract plus v1.1 plus this delta. A candidate whose F1 evidence is
only a source-text match fails.
