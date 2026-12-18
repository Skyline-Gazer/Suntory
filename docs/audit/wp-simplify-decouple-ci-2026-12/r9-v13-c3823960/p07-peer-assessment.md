# P-07 upstream peer-range assessment

Recorded by Codex GC on 2026-12-18 for #154. This assessment preserves the raw
upstream declaration and does not manufacture compatibility or issue a waiver.

## Raw declaration

The installed `@tailwindcss/typography@0.5.20` package declares for
`tailwindcss`:

`>=3.0.0 || >=4.0.0 || insiders`

The token `insiders` remains in the raw declaration. It was not removed,
suppressed or rewritten into repository metadata.

## Parseability and stable compatibility

- The full raw range is **not** parseable by Node semver because `insiders` is
  neither a version nor a accepted range token.
- The `>=3.0.0` arm parses independently and is satisfied by the resolved
  `tailwindcss@4.3.5`.
- The `>=4.0.0` arm parses independently and is satisfied by the resolved
  `tailwindcss@4.3.5`.
- The combined stable-only expression `>=3.0.0 || >=4.0.0` parses and is
  satisfied by `tailwindcss@4.3.5`.
- These stable-arm results do not constitute a full-range Node-semver proof.

## Actual resolution and runtime evidence

The existing candidate-bound peer follow-up records:

- `tailwindcss@4.3.5` resolved under both npm and pnpm;
- strict npm and pnpm consumer installs completed successfully;
- the strict consumer builds at `/` and `/blog/` completed in the prior
  product-identical candidate evidence;
- `@astrojs/mdx`, `@astrojs/markdown-satteri` and the remaining peer graph
  resolve; P-06 and P-08 are `PASS` in the follow-up;
- the six npm root diagnostics are non-theme optional bundled hoisting residue,
  and no theme-attributable peer diagnostic remains;
- P-17 remains `PASS`: consumer configs introduce no override, resolution,
  suppression or forced-install setting, and the single pre-existing `katex`
  override does not participate in astro/MDX/satteri peer resolution.

The exact candidate `c3823960` changes only two documentation files relative to
the `57579463` product tree. Its own hosted qualification is captured separately
and must be used for Layer B acceptance; this document does not transfer the
prior host receipt as if it were a new candidate verdict.

## Active contract analysis

Active DEP-COMPAT Revision 3 is binding:

- §6.2 and predicate P-09 forbid manufacturing compatibility through overrides,
  resolver exceptions, suppressions, forced installs or consumer patches.
- P-07 requires, for each manager, a full machine-verifiable result in addition
  to versions, effective config, environment, commands, exits, raw diagnostics,
  graphs and resolved peer declarations.
- §9 states that every mandatory predicate must be evidenced and no predicate may
  be waived or carried by `PASS_WITH_LIMITATIONS`; only a classified failed
  install under 2.2 has an Owner-escalation route.

The partial install-environment record mitigates the earlier missing-environment
issue for the recorded variables, but it does not make `insiders` parseable and
does not cure the P-07 raw-range proof gap.

## Classification and required decision

Disposition: **`OPEN_LIMITATION`**. Actual install, graph and runtime evidence
supports compatibility with the resolved stable release, while the raw upstream
peer range cannot receive a complete Node-semver proof. The active DEP-COMPAT
contract provides no waiver or `PASS_WITH_LIMITATIONS` route for P-07.

Neither GC nor the Gate may silently delete the token, edit upstream metadata,
suppress the parse failure or declare P-07 `PASS`. A contract-preserving closeout
requires an Owner policy decision about how this upstream non-semver token is
adjudicated. Any acceptance of the limitation would require a prospective,
versioned contract clarification or amendment with exact-byte review; it cannot
be applied retrospectively or issued as an informal waiver.
