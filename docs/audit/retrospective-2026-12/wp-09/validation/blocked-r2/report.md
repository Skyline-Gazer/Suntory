# REA-G09 r2 diagnostic stop

Checkpoint `d46658ee9e1a139b523b82f15baea2558c8349f1` descends from admission tip `029ab03acdac518ccf8c3a708c47a8a7c2da8a04`.
The scenario freeze was `e31ce28aff1a3ac3801d99cecc0a5294625dbdbb` with 34 scenarios.

## Gate blockers

- The checkpoint validator exited 1 in a clean detached worktree. It reported stored FAIL verdicts that recomputed as UNVERIFIED. The earlier validation receipt cannot establish verdict reproducibility at this checkpoint.
- G09:D1:0001 cites Firefly `astro.config.mjs` lines 209–216 for Swup container behavior. Those lines configure code rendering. The Swup container list at lines 122–134 explicitly includes `#left-sidebar-dynamic`, which the probe treats as persistent by comparing ID strings. Replacement nodes can have the same ID.
- G09:D5:0003 changed its match predicate after the initial captures. The amended check still cannot establish absence in the build. The diagnostic scan found the API symbol in the shipped Swup bundle. Presence in that bundle also cannot establish invocation on the navigation path.
- The checkpoint control only injects a failure in its own command-line branch. It does not remove a matrix row and exercise the coverage check. No valid full negative-control table or clean fixed-point receipt was established.

## Diagnostic rerun

The detached rerun reused the existing built Firefly and Suntory trees. Both Git pins resolve and both tracked trees are clean. Their ignored build, cache and dependency directories make them test inputs only. The inherited harness reused those directories and ports across shards. The probes do not collect the required timed keyframes, event order or full computed styles. Diagnostic logs are retained with digests. They do not substantiate product PASS or FAIL verdicts.

| Dimension | Fresh role captures | Product scenarios UNVERIFIED |
| --- | ---: | ---: |
| D1 | 14 | 8 |
| D2 | 12 | 6 |
| D3 | 3 | 4 |
| D4 | 0 | 8 |
| D5 | 0 | 4 |
| D6 | 0 | 4 |

Probe command failures, parse failures or explicit browser observation errors total 1.
Every affected scenario retains its original ID. The source of each expected behavior and the applicability of the unsupported-browser path require disposition before a new valid measurement round can establish equivalence.

G09 is blocked on audit evidence integrity. No replacement handoff or independent acceptance is claimed.
