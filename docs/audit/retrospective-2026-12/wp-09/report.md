# REA-WP-09 / REA-G09 report

Audit-07 motion-specific: F-66 dynamic equivalence at candidate `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` against Firefly `5de25c40cf3778451107dd2508e869536dac27ad`.

## Verdict distribution

| Dimension | Count |
| --- | --- |
| D1 | 8 |
| D2 | 6 |
| D3 | 4 |
| D4 | 8 |
| D5 | 4 |
| D6 | 4 |

| Verdict | Count |
| --- | --- |
| FAIL | 21 |
| REA_VERIFIED_PASS | 7 |
| UNVERIFIED | 6 |

## FAIL (21)

- `G09:D1:0001`: {}
- `G09:D1:0002`: {}
- `G09:D1:0003`: {}
- `G09:D1:0004`: {}
- `G09:D1:0005`: {}
- `G09:D1:0006`: {}
- `G09:D1:0007`: {}
- `G09:D2:0001`: {}
- `G09:D2:0002`: {}
- `G09:D2:0004`: duration_ms=0
- `G09:D2:0006`: opacity=0
- `G09:D3:0003`: {}
- `G09:D4:0001`: {}
- `G09:D4:0004`: {}
- `G09:D4:0005`: {}
- `G09:D4:0007`: {}
- `G09:D5:0002`: {}
- `G09:D5:0003`: unexpected VT references at B: {'startViewTransition': 0, 'view-transition': 1, '@view-transition': 0}
- `G09:D5:0004`: {}
- `G09:D6:0002`: {}
- `G09:D6:0004`: {}

## UNVERIFIED (6)

- `G09:D2:0003`: unhandled probe style_peak_state
- `G09:D2:0005`: durations=[]
- `G09:D3:0001`: baseline=None candidate=None
- `G09:D4:0002`: delta=9999
- `G09:D4:0003`: no in-page anchor in fixture post
- `G09:D4:0006`: delta=9999

## Limitations

- PR #113 implementation not inspected (OPEN at cutoff); expectations sourced from pinned B and Firefly baseline.
- Music sidebar continuity scoped NOT_APPLICABLE at B (F-63 REMOVE).
- View Transition API fallback path NOT_APPLICABLE at B (Swup retained; static absence evidenced).
