# P1B Blockers and Release Checklist

Status: `P1B_BENCHMARK_PREPARATION_REVIEW_READY` — CONDITIONAL. Preparation deliverables are complete; the items below gate any benchmark execution. No item here blocks preparation review.

## Open blockers (UNVERIFIED / REQUIRES_RUNTIME_TEST)

| ID | Blocker | Evidence | Needed for | Zero-inference resolution path |
|---|---|---|---|---|
| B1 | Multica OMP adapter pass-through of `--model/--thinking/--config/--session-dir/--resume` unknown; native same-session handoff (resume + model switch) unproven at 0.13.0 | runtime-capability-matrix.tsv `multica_omp_adapter_passthrough`, `multica_session_resume` | EXP-02 native path | Inspect installed adapter implementation/docs; if absent, use direct OMP path (handoff-sandbox-spec.md §3.2) and report the adapter limitation |
| B2 | Same-session model-switch mechanics (session lineage proof) | `session_fork_semantics` = VERIFIED_HELP_ONLY | EXP-02/03 | One bounded OMP sandbox session test (no premium model) after Owner release |
| B3 | Sol/Astra effort acceptance under the ChatGPT Plus OAuth route unverified | `oauth_route_selection`, `effort_acceptance` UNVERIFIED | EXP-01/04 | Owner-authorized 1-token preflight after quota reset (first release action) |
| B4 | Subscription quota/allowance not readable (`omp usage` has no codex-provider endpoint); token accounting equivalence across providers UNKNOWN | `usage_visibility` VERIFIED; N6 normalization rule | quota-aware scoring | Accept UNKNOWN quota columns; record reset window manually from Owner's account view |
| B5 | Residual context-injection channel: Multica attaches project/issue context to dispatched runs | benchmark-protocol.md §2 | CONTROLLED classification | Benchmark arms run via direct OMP/Codex CLI outside the Suntory Multica project; if any run must go through Multica, label OBSERVATIONAL |
| B6 | Hidden acceptance tests + scoring key are held outside this branch; custody procedure not yet exercised | scoring-rubric.md §4 | any scored run | Owner stores key; blinded handoff of outputs to scorer; exercised dry-run before EXP-01 |

## Release checklist (per experiment)

- [ ] Owner confirms quota reset + model availability + no-overage configuration
- [ ] B3 preflight run (Owner-authorized, minimal tokens)
- [ ] B1/B2 runtime qualification or explicit fallback to direct OMP path
- [ ] §0 leakage checklist passes for every arm
- [ ] Input pack built via `scripts/build-input-pack.sh`; SHA256SUMS recorded per arm
- [ ] `frozen-input-manifest.json` re-verified via `scripts/verify-gate-a.sh`
- [ ] Explicit Owner release for the specific experiment (never batch)
- [ ] Stop conditions armed (benchmark-protocol.md §7)

## Next release action

After independent review and explicit Owner release following quota availability confirmation: run the B3 preflight (Sol route, minimal tokens), then B1/B2 qualification, then EXP-01 Sol arm. No automatic dispatch on quota reset.
