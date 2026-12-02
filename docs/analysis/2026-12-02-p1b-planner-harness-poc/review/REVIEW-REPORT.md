# B2-P1-B — Independent Benchmark Preparation Acceptance Review

- Reviewer: Suntory Reviewer agent (independent of the GLM preparation author; no self-approval).
- Review target: branch `research/p1b-planner-harness-poc` @ `9778142145475b6c8b8773cc31e8498ed0780152` (remote SHA verified via `git ls-remote` during this review).
- Review worktree: branch `review/p1b-planner-harness-preparation` (this file). The preparation branch was not modified.
- Authority: #28 comments 7332988422 (MC-19), 7333660230 (PREP-02 preflight), 7334342024 (delivery); #15 comment 7332868258 (BLK decisions); issue #31. Authorization REVIEW_ONLY: no inference, no benchmark runs, no scope expansion.
- Date: 2026-12-02.

## Overall status: `P1B_PREPARATION_CONDITIONAL`

Preparation is accepted as review-ready. Three execution-gating corrections (F1, F2, F4) and one scoring-caveat (F3) must be applied before any benchmark arm runs. None require rework of frozen inputs, protected refs, or the sealed input-pack design.

## Verification performed (independent, zero inference)

| Check | Result |
|---|---|
| `git ls-remote origin refs/heads/research/p1b-planner-harness-poc` | `9778142145475b6c8b8773cc31e8498ed0780152` — matches claimed SHA |
| All six frozen SHAs via `scripts/verify-gate-a.sh` (fetch + `git cat-file` + manifest cross-check) | exit 0, 6 PASS / 0 FAIL |
| `git ls-remote` cross-check of `main` (`9df2a1a2…`), `dev` (`f3f1c085…`), `research/round2-neon-planning` (`57ad83fd…`) | all match frozen ledger |
| Candidate commit scope (`git show --stat 97781421`) | single commit, 26 files, 1052 insertions, 0 deletions; only `docs/analysis/2026-12-02-p1b-planner-harness-poc/`; parent = dev head `f3f1c085`; no protected ref touched |
| `sha256sum -c SHA256SUMS` | 25/25 OK |
| Snapshot comments 7331400326/7314688741/7313976904/7306041920 vs live GitHub bodies | verbatim MATCH (4/4) |
| Snapshot `created_at` vs cutoff `2026-12-02T01:32:56Z` | all 4 pre-cutoff (01:10:35Z, 12-01 14:42:16Z, 12-01 14:16:21Z, 12-01 08:58:44Z) |
| Cutoff instant independently verified | #28 comment 7332625940: "`01:32:56Z → 01:32:57Z` … wall clock 22m 51s" |
| Frozen-ref commit timestamps vs cutoff | `f3f1c085` 12-01T06:29Z, `921d3ec1` 12-01T06:12Z, `9897f5a4` 12-01T14:41Z — pre-cutoff; `57ad83fd` 12-02T02:11Z — post-cutoff (forbidden, correctly excluded from input pack) |
| Dev tree `f3f1c085` grep for Neon/N1–N7 analysis docs | none (image filename hits only); Neon planning lives only on the forbidden branch |
| `build-input-pack.sh` smoke run | exit 0; no `.git` in either tree; read-only files; expected layout incl. `inputs/round1` (8 closeout files) + `inputs/observations` (4 snapshots) |
| Leakage grep over built pack (`neon|BLK-0|N1-`) | hits only (a) operator notes inside the copied prompt file (F1), (b) pre-cutoff snapshot text (F3); no Neon conclusions, no N1–N7, no post-cutoff BLK decisions |
| Sandbox baseline `run-tests.sh` | 8 tests run, 8 errors pre-implementation — matches delivery claim; hidden tests absent from branch |
| JSON manifests/schemas parse | all 3 parse; `jsonschema` validates against `planner-output.schema.json` |
| Independent OMP 19.4.0 readback (this review runtime, unrelated DevBox) | `omp --version` → `omp/19.4.0`; `omp models` confirms `codex/gpt-6.2-sol` (500K ctx, thinking low..max) and `codex/gpt-6.2-astra` (272K) — matches `runtime-capability-matrix.tsv` exactly |
| Overlay keys vs Owner preflight readbacks (7333660230) | `retry.modelFallback/fallbackOn/usageAwareFallback/usageReservePct`, `prewalk.enabled/auto` — same keys the preflight observed globally; overlays disable fallback/prewalk without touching globals |

## Findings and disposition matrix

| ID | Dimension | Severity | Evidence (file:line) | Blocks |
|---|---|---|---|---|
| F1 | R2 Blindness | HIGH (execution gate) | `scripts/build-input-pack.sh` step 5 copies `planner-benchmark-prompt.md` wholesale, including the "Notes for the operator" section that names the prior Neon plan, BLK-01/02 and the scoring key; `runbooks.md` EXP-01 pipes the whole file: `-p "$(cat planner-benchmark-prompt.md)"` | Future experiment execution, not preparation acceptance |
| F2 | R4 Comparability | MEDIUM (execution gate) | `runbooks.md` EXP-02 Arm B omits `--no-skills --no-rules`; EXP-03 Arm C omits `--no-context-files` (and the same two) — violates the arms-identical-flags contract the spec itself states | Future experiment execution |
| F3 | R2/R3 | MEDIUM (scoring caveat) | `input-pack/observations/7331400326.md` (line 25) already enumerates the round-1 DAG defects ("WP-08 candidate omission, WP-07/WP-10 dependency conflict, 13 numbered slots vs 12") — part of the part-3 key is printed in the identical inputs both arms see | Scoring-key design (before EXP-01 scoring) |
| F4 | R1 Manifest integrity | MEDIUM (execution gate) | `frozen-input-manifest.json` is a JSON *schema* only; no instance exists, so the required `forbidden_inputs` list (schema `minItems: 6`) is enumerated nowhere machine-checkable — only in prose | Future experiment execution (§0/§6 checks have no artifact to diff against) |
| F5 | R2 | LOW (accepted residual risk) | `sandbox/src/identity.py` + `sandbox/README.md` publicly encode the BLK-02 accepted URN scheme (`urn:post:<declaredId>:<locale>`) on a public branch — the expected answer shape for planner part 2 is publicly visible before arms run | Mitigated by sealed-workspace isolation (no prep branch, no `.git`, no live GitHub in arms); if any participant exposure occurs → OBSERVATIONAL per protocol §6 |
| F6 | R6 | LOW | `overlays/benchmark-mode.yml` sets `retry.fallbackOn: "none"`; global readback observed only `"any"` — the accepted enum for "none" is unverified by config readback | Pre-run readback (add to §0 checklist) |
| F7 | R5 | NONE (informational) | Matrix rows `oauth_route_selection`, `effort_acceptance`, `multica_omp_adapter_passthrough`, `multica_session_resume` are correctly UNVERIFIED/REQUIRES_RUNTIME_TEST; no Multica-support inference from OMP CLI support — consistent with MC-19 rule | Already tracked as B1–B4 |

No FAIL findings. No preparation-blocking findings.

## Dimension verdicts

| Dimension | Verdict | Basis |
|---|---|---|
| R1 Frozen input integrity | **PASS** (F4 aside) | All six SHAs remotely verified; checksums 25/25; cutoff independently substantiated; snapshot verbatim match; lineage complete; no frozen-input mutation |
| R2 Benchmark blindness | **CONDITIONAL** | Channels closed by construction (plain-tree export, fresh profile, no-context, B5 out-of-project dispatch), but F1 leaks operator notes into the model prompt as written; F3/F5 recorded; F1 must be fixed before any arm is labeled CONTROLLED |
| R3 Scoring validity | **PASS** | Separated planning vs execution/handoff subscores; 8 hard DQs outside averaging; blind source-derived key; Neon explicitly not ground truth; F3 caveat must be encoded in the key |
| R4 Comparability | **CONDITIONAL** | Design is sound (identical pack/prompt/effort/tests/limits); runbook flag drift (F2) breaks the arms-identical contract as written |
| R5 Runtime & harness claims | **PASS** | Matrix evidence-classes honest; Sol/Astra catalog claims independently reproduced on a separate 19.4.0 install; runtime-dependent items correctly deferred (B1–B4) |
| R6 Quota & cost controls | **PASS** (F6 aside) | Overlays disable fallback/prewalk without touching globals; UNKNOWN quota stays UNKNOWN; unpriced ≠ zero cost (N6) encoded in results schema; recovery design forbids same-pool-as-recovery escalation |
| R7 Reproducibility | **PASS** | All deterministic checks re-run by this reviewer with matching results (table above); no inference invoked |
| R8 Release safety | **PASS** | EXP-01..06 documented-unexecuted with per-experiment Owner release and stop conditions; #31 remains a deferred ledger, not a new product Gate; no protected refs touched; no automatic dispatch on quota reset |

## Required corrections before any arm runs (none are preparation rework)

1. **F1**: emit a participant prompt containing ONLY the fenced task block (strip operator notes) in `build-input-pack.sh` step 5, and change runbook EXP-01/03 commands to use that file. One-line-class change.
2. **F2**: harmonize executor flags across Arms A/B/C (`--no-context-files --no-skills --no-rules` identical on all).
3. **F3**: encode in the scoring key that DAG defects named in snapshot 7331400326 are input-visible; citing them is evidence use, not independent discovery.
4. **F4**: add a manifest *instance* (validated against the schema) enumerating `forbidden_inputs` ≥ 6, or convert the schema consts into the instance alongside the schema.
5. **F6**: pre-run `omp config get` readback of overlay files (accepted-value check for `fallbackOn: "none"`), added to runbooks §0.

## Distinction recorded

- **Preparation readiness**: ACCEPTED (CONDITIONAL verdict above). Artifacts, freeze, isolation design, capability audit honesty, reproducibility and release-safety controls meet the Gate Contract.
- **Experiment authorization**: NOT granted by this review. Release remains blocked on Owner quota-availability confirmation, explicit per-experiment Owner release, F1–F6 corrections, and blockers B1–B6. No benchmark run, no premium inference, and no automatic dispatch on quota reset is authorized or scheduled by this review.

## Reproduction

```bash
git fetch origin research/p1b-planner-harness-poc review/p1b-planner-harness-preparation
git ls-remote origin refs/heads/research/p1b-planner-harness-poc   # expect 9778142145475b6c8b8773cc31e8498ed0780152
git checkout 9778142145475b6c8b8773cc31e8498ed0780152
cd docs/analysis/2026-12-02-p1b-planner-harness-poc
sha256sum -c SHA256SUMS          # 25/25 OK
bash scripts/verify-gate-a.sh    # exit 0
bash sandbox/run-tests.sh        # 8 errors (baseline)
TMP=$(mktemp -d) && bash scripts/build-input-pack.sh "$TMP/ws"   # exit 0, no .git
```
