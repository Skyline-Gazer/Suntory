**Preliminary Assessment**
No final verdict is issued.

The captured active rulesets show these effective branch rules:

| Rule | `dev` | `main` |
|---|---|---|
| Branch deletion blocked | Yes | Yes |
| Non-fast-forward blocked | Yes | Yes |
| Pull request required | Yes | Yes |
| Required approvals | 0 | 0 |
| Code-owner review | Off | Off |
| Last-push approval | Off | Off |
| Required review-thread resolution | Off | On |
| Extra approval for unattributed changes | On | On |
| Required checks | `quality`, `Astro Check for Node.js 24`, `Astro Build for Node.js 24` | Same |
| Required check producer | Integration ID `15368` | Integration ID `15368` |
| Strict/up-to-date policy | Off | On |
| Permitted merge methods | merge, squash, rebase | merge, squash, rebase |

Both rulesets are active repository rulesets for the expected branches. Repository settings show `dev` as default, auto-merge disabled, and merge commits allowed.

Subject to any bypass actors, these rules enforce PR-based integration, block deletion and history rewriting, require the three named checks from app `15368`, require main to be up to date, and require resolved threads on main. They do not require any human approval.

**Enforceability Limits**
The captures do not establish the integration boundary required by `openspec/changes/simplify-decouple-ci/design.md:46`:

- They bind the check contexts and app ID. They do not bind the reviewed workflow blob, protected ref, action pins, test inventory, or expected commands.
- A candidate can modify its workflow while its jobs continue publishing checks through the same app `15368`.
- `dev` has strict checking disabled, so a base-only advancement does not invalidate status through the captured rule.
- Main’s strict policy addresses branch freshness, while trusted workflow identity remains unenforced.
- No captured evidence demonstrates the required base-only advancement and candidate-deleted guard controls.
- Bypass actors are absent from these captures, so the evidence cannot establish that no bypass applies.

The required minimum Owner decision is therefore the choice already identified in `openspec/changes/simplify-decouple-ci/design.md:46`: either authorize a narrowly scoped native freshness and trusted-workflow protection mechanism after a concrete proposal demonstrates both controls without bypass, a new context, an external service, or an unauthorized rule edit, or retain existing execution and stop cutover. The current captures do not provide a mechanism satisfying that requirement.

**PlantUML Conflict**
There is a direct conflict in the approved plan:

- Documentation-class work must keep zero production builds at `openspec/changes/simplify-decouple-ci/design.md:29`, with zero-build acceptance at `openspec/changes/simplify-decouple-ci/tasks.md:60`.
- Check must run `scripts/plantuml-boundary.test.mjs` on every class at `openspec/changes/simplify-decouple-ci/design.md:86`.
- That file contains six source-level assertions and one built-output assertion at `scripts/plantuml-boundary.test.mjs:158`.
- The built-output assertion unconditionally requires `dist/` to exist at `scripts/plantuml-boundary.test.mjs:160`. A clean documentation job has no `dist/`, so the suite fails. Producing or retaining `dist/` solely for this test would violate the zero-build or fresh-output requirements.

The minimum Owner decision is a narrow execution-location clarification: keep the six source-level PlantUML boundary assertions in all-class Check, and run the built-output F-40 assertion in Build after the single production build on product, qualifying, and RC paths. This retains the substantive WP-02 built-output obligation and the all-class renderer safety checks while preserving zero builds for documentation. Because the approved design currently assigns the whole file to Check, that allocation needs explicit Owner approval before implementation.

No tests, edits, dispatches, protection operations, or network access were used.
