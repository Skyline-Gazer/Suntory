# C3 — Four-Router Independent Comparison (Evidence)

- **Task**: THEB-20 · stable id `C3`
- **Graph**: `C3-START → C3-EXECUTED → C3-EVIDENCE → ICR-OD-10-EVIDENCE` (edges E063/E064/E065, E079, E094, E095)
- **Acceptance target**: `EVIDENCE_ACCEPTANCE` (not GATE_ACCEPTANCE, not OWNER_DECISION)
- **Product baseline**: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` (dev)
- **Task branch**: `c3-router-compare` (from `f3f1c085`)
- **Status of ICR-OD-10**: **OPEN / UNAPPROVED** — this evidence does not decide it.

## Headline result

The frozen inputs do **not** define four distinguishable router approaches.

1. The four fixtures `FX-ROUTER-A/B/C/D` (Q-FIXTURE `0e108359`) are **byte-identical
   in content and configuration**; they differ only by the `title` label and by
   `fixture_id`/`profile`/`router_variant` in `fixture.json`. `fixture-spec.md`
   states `fixture.json` is *"not consumed by the candidate"*, and nothing else in
   the frozen corpus reads `router_variant`.
2. The four ICR-OD-10 **mechanisms** are frozen in the decision register
   (`pre-poc-decision-register.tsv` ICR_25): *(a) keep Swup + fix guards;
   (b) ClientRouter + lifecycle adapter; (c) pure MPA; (d) MPA + native cross-doc VT*.
   But **no frozen fixture/execution-contract artifact binds `A/B/C/D` to
   `(a)/(b)/(c)/(d)`**. The task's stated definition basis (fixture + CANDIDATE
   behaviour) therefore leaves the variant→mechanism binding **NOT_DEFINED**, and
   the task forbids inventing it.
3. The frozen C1 candidate (`poc.5`) has **no client router** — native MPA only
   (`docs/analysis/2026-12-01-shared-poc-candidates.md`: *"No client router:
   Swup/ClientRouter/View Transitions are absent"*). The `C3-AVAIL` "four-router
   comparison artifact" does not exist in any branch or tarball.

A genuine four-mechanism comparison would require (i) a frozen binding of
`A/B/C/D`→mechanisms and (ii) four candidate router implementations. Both are
outside C3's frozen definition basis: (ii) is candidate/SPEC construction, and
SPEC/Gate B are downstream, unauthorised nodes (E097/E098).

## What was actually executed (real, reproducible)

All frozen inputs verified first (`frozen-inputs.tsv`): Q-FIXTURE tree
`3caa8c1e…` / SHA256SUMS `cc7b6dcf…`, C1 `6d45afad…` (17827 B), scanner
`8a0c9a07…`, product dev/main, research archive — all MATCH.

| Probe | Result (all four variants identical) |
|---|---|
| P1 — frozen C1 CLI `validate` on the fixture as-is | exit 2 · `[CONFIG_UNKNOWN_KEY]` (fixture dialect ≠ C1 schema) |
| P2 — build frozen fixture content under C1 | exit 1 · `[LEGACY_ENCRYPTED_FAIL_CLOSED]` (correct C1 legacy policy) |
| P3 — derived control (legacy quarantined, frontmatter mapped, faithful title) | exit 0 · 18 files |
| P4 — derived control, constant title + pinned build instant | exit 0 · **byte-identical tree `516008c8…`** for A/B/C/D |
| P5 — determinism repeat | identical tree |
| P6 — malformed YAML negative control | exit 1 · `[CONFIG_YAML]` |
| P7 — installed C1 vs frozen tarball | 4/4 files MATCH |

The neutral control (P4) neutralises the only non-router differences (title label,
wall-clock feed timestamp, legacy post). Under it, all four variants collapse to
the same 18-file output tree. This is the reproducible demonstration that the
fixture encodes **no** router behaviour.

## Verdicts (explicit, per the allowed vocabulary)

- `FX-ROUTER-A/B/C/D` build surface (OUT-0499..0502, CANDIDATE): **PARTIAL** —
  measured, but the variants are indistinguishable.
- Four-mechanism comparison (R10 dimensions: state replay, listener cleanup,
  scroll/focus/history, prefetch budget, no-JS, a11y, performance, browser
  coverage): **NOT_VERIFIED** — no implementations exist.
- `A/B/C/D`→mechanism binding and fixture-dialect→SPEC mapping: **NOT_DEFINED**.
- Binding acceptance assertions for C3: **0** (all four outcomes are
  `CANDIDATE_PROBE`; all four execution inputs are `CANDIDATE_PROBE_HANDOFF`).

## Remaining blockers / scope

- No C3 four-router artifact; C1 is native MPA only. A real comparison needs
  candidate router construction (out of C3's authorised definition basis).
- The frozen fixture provides no variant→mechanism binding; inventing one is
  forbidden by the task.
- **Scope violations: none.** No frozen ref modified; no push to main/dev; no
  force-push; no merge; no product integration; ICR-OD-10 not pre-judged.

## Files

`frozen-inputs.tsv`, `graph-refs.tsv`, `router-definition-coverage.tsv`,
`fixture-identity.tsv`, `experiment-matrix.tsv`, `output-coverage.tsv`,
`required-input-coverage.tsv`, `negative-controls.tsv`,
`missing-unsupported.tsv`, `assertion-results.tsv`, `environment.json`,
`logs/` (raw build/validate output), `harness/` (disposable, variant-neutral).
