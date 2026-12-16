# Owner decision required — DEP-COMPAT P-06

The six extraneous npm graph records arise inside the theme's transitive dependency closure through `@tailwindcss/oxide-wasm32-wasi`. They are not invalid or missing peer ranges, but they remain root-level extraneous diagnostics under `npm ls --all`.

Owner disposition is required before P-06 can be credited:

1. provide a written contract interpretation accepting the exact optional-hoisting residue with explicit residual-risk treatment; or
2. require graph remediation and fresh strict npm/pnpm evidence.

No waiver or reclassification has been applied.
