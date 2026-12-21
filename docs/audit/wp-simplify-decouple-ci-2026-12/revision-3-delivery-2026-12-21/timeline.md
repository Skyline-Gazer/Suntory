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

Later repaired-candidate qualification and Build results must be appended when complete. This file must not be rewritten to imply that an unfinished or failed check passed.
