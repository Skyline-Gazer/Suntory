# Observed delivery timeline

All timestamps are UTC unless otherwise stated.

| Time | Event |
|---|---|
| 2026-12-21T04:55 | Candidate `76a478cb` PR and RC workflows started. |
| 2026-12-21T05:10:37 | PR qualification succeeded after R9 consumer matrix. |
| 2026-12-21T05:10:57 | PR Build failed at independent P-15 verifier because `tsx` was absent on the docs path. |
| 2026-12-21T05:17:19 | Repaired candidate `8ac33475` PR workflow started. |
| 2026-12-21T05:22:04 | Valid docs performance run `50734668648` started. |
| 2026-12-21T05:22:58 | Valid routine performance run `50734782282` started. |
| 2026-12-21T05:23:21 | Docs run completed successfully in 77s, retaining `PERFORMANCE_MISS`. |
| 2026-12-21T05:25:57 | Routine run completed successfully in 179s. |

| 2026-12-21T05:39:31 | Repaired-candidate PR run `50734046761` completed successfully (qualification + Build). |
| 2026-12-21T05:40:59 | RC run `50737072057` started on exact candidate `8ac33475`. |
| 2026-12-21T06:03:15 | RC run `50737072057` completed successfully (qualification + Build). |
| 2026-12-21T06:38:23 | Activation candidate `c8f487af` committed. |
| 2026-12-21T06:39:30 | Exact-candidate PR run `50744678927` started. |
| 2026-12-21T06:40:18 | Exact-candidate RC run `50744792168` started. |
| 2026-12-21T07:06:45 | PR qualification completed successfully. |
| 2026-12-21T07:06:03 | RC qualification completed successfully. |
| 2026-12-21T07:09:54 | PR run completed successfully after Build and 71 Playwright cases. |
| 2026-12-21T07:09:14 | RC run completed successfully after Build and 71 Playwright cases. |
| 2026-12-21 | Pontus round 2 completed with `CONDITIONAL`; no Gate verdict and no task box authorization. |

This timeline preserves the observed sequence. It must not be rewritten to imply
that an unfinished or failed check passed.
