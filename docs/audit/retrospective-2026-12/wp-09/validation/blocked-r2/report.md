# REA-G09 r2 diagnostic stop

Checkpoint `d46658ee9e1a139b523b82f15baea2558c8349f1` descends from admission tip `029ab03acdac518ccf8c3a708c47a8a7c2da8a04`.
The scenario freeze was `e31ce28aff1a3ac3801d99cecc0a5294625dbdbb` with 34 scenarios.

## Gate blockers

- The checkpoint validator exited 1 in a clean detached worktree. It reported stored FAIL verdicts that recomputed as UNVERIFIED. The earlier validation receipt cannot establish verdict reproducibility at this checkpoint.
- G09:D1:0001 cites Firefly `astro.config.mjs` lines 209–216 for Swup container behavior. Those lines configure code rendering. The Swup container list at lines 122–134 explicitly includes `#left-sidebar-dynamic`, which the probe treats as persistent by comparing ID strings. Replacement nodes can have the same ID.
- G09:D5:0003 changed its match predicate after the initial captures. The amended check still cannot establish absence in the build. The diagnostic scan found the API symbol in the shipped Swup bundle. Presence in that bundle also cannot establish invocation on the navigation path.
- The shipped coverage control injects a failure through its command-line flag. It leaves the matrix intact. The diagnostic controls below mutate copies of the checkpoint inputs.

## Diagnostic rerun

The detached rerun reused the existing built Firefly and Suntory trees. Both Git pins resolve and both tracked trees are clean. Their ignored build, cache and dependency directories make them test inputs only. The inherited harness reused those directories and ports across shards. The probes do not collect the required timed keyframes, event order or full computed styles. Diagnostic logs are retained with digests. They do not substantiate product PASS or FAIL verdicts.
Completed diagnostic shards: S1, S2. Per-shard diagnostic matrices record the raw harness labels for troubleshooting.

| Dimension | Fresh role captures | Product scenarios UNVERIFIED |
| --- | ---: | ---: |
| D1 | 14 | 8 |
| D2 | 12 | 6 |
| D3 | 8 | 4 |
| D4 | 0 | 8 |
| D5 | 0 | 4 |
| D6 | 0 | 4 |

Probe command failures, parse failures or explicit browser observation errors total 2.
Every affected scenario retains its original ID. The source of each expected behavior and the applicability of the unsupported-browser path require disposition before a new valid measurement round can establish equivalence.

### Capture errors

- `G09:D3:0002` returned `TimeoutError: locator.click: Timeout 30000ms exceeded.`. [S2/capture-G09_D3_0002-baseline.json](S2/capture-G09_D3_0002-baseline.json)
- `G09:D3:0002` returned `TimeoutError: locator.click: Timeout 30000ms exceeded.`. [S2/capture-G09_D3_0002-candidate.json](S2/capture-G09_D3_0002-candidate.json)

## Diagnostic validator controls

| Mutation | Check | Detected |
| --- | --- | --- |
| empty-evidence | evidence_nonempty | Yes |
| missing-id | scenario_id_required | No |
| duplicate-row | duplicate_scenario | Yes |
| missing-capture | evidence_path_resolves | Yes |
| dropped-scenario | coverage_complete | Yes |
| missing-handoff | handoff_present | Yes |
| changed-digest | handoff_digest_binding | Yes |
| changed-verdict | verdicts_reproduce | Yes |

The checkpoint also fails the unmodified verdict reproduction check. Its changed-verdict control therefore cannot establish a green-to-red transition.

Regeneration on the checkpoint changed 11 tracked artifacts. The fixed-point check failed.

G09 is blocked on audit evidence integrity. No replacement handoff or independent acceptance is claimed.
