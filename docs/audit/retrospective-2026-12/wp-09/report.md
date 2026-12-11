# REA-WP-09 / REA-G09 r3

Firefly `5de25c40cf3778451107dd2508e869536dac27ad` and Suntory `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` were compared using freeze `3a7271a2eae16392b606fef8dc5519a807695485`.
The targeted retry at `cc7d3fb85b17a8cdf5833c3bbf5743be44afb9dc` kept all 34 IDs. It replaced the absent keyboard link fixture under a recorded correction and retried three capture methods without changing their assertions.
The r1 producer handoff and r2 diagnostics are superseded. Their commits and the r2 blocker receipt are retained.

| Dimension | Pass | Fail | Unverified | N/A |
| --- | ---: | ---: | ---: | ---: |
| D1 | 7 | 0 | 0 | 1 |
| D2 | 5 | 0 | 1 | 0 |
| D3 | 4 | 0 | 0 | 0 |
| D4 | 7 | 0 | 1 | 0 |
| D5 | 4 | 0 | 0 | 0 |
| D6 | 4 | 0 | 0 | 0 |

Each browser observation uses two fresh contexts per role. Timings and geometry vary with browser scheduling. The evaluator requires agreement between repeated verdicts and with frozen tolerances. The exception records include paired values and measured spreads. The committed event and frame records preserve the full measurements.

D1 uses original-node identity, DOM mutations and theme samples. D2 uses Swup events and CSS and Web Animations effects. D3 uses panel bounds, compositor transforms and the scroll position at visit start. D4 uses browser history, final scroll positions and anchor offsets. D5 uses reduced-motion media emulation and counts API calls in supported and unsupported contexts. D6 records active elements, the tab sequence and keyboard activation.

## Findings and limitations

- `G09:D2:0003` UNVERIFIED. The mobile exit samples stayed at opacity 1 and translateY 0 in both products. Neither baseline pass captured the frozen exit effect. Evidence `EV-WP09-R3-D2-0003`. [Firefly capture](shards/r3/S2/raw/G09_D2_0003-baseline.log) and [candidate capture](shards/r3/S2/raw/G09_D2_0003-candidate.log).
- `G09:D4:0003` UNVERIFIED. Both products reached the heading without a container replacement. The target offset varied across repeats, so the offset comparison is unresolved. Evidence `EV-WP09-R3-D4-0003`. [Firefly capture](shards/r3/S3/raw/G09_D4_0003-baseline.log) and [candidate capture](shards/r3/S3/raw/G09_D4_0003-candidate.log).

Music continuity is excluded by the accepted F-63 removal. Independent G09 review remains separate.
