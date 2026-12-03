# Baseline results — B2-W0-PERF-BASE

> Thresholds: **NOT_FROZEN**. Budget adjudication: **NONE**. These are measurements only.

Generated: 2026-12-03T02:23:47.186Z · baseline `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` · C1 `poc.5`

## Scale 30

| Target | Mode | Build wall (s) | Peak RSS (MB) | dist total (MiB) | HTML (B) | JS (B) | CSS (B) | Files |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| firefly | cold | 59.6 | 5246.2 | 23.82 | 17738980 | 1319049 | 633852 | 351 |
| firefly | warm | 59.5 | 5233.7 | 23.82 | 17738980 | 1319049 | 633852 | 351 |
| hugo | cold | 0.2 | 50.2 | 0.29 | 195574 | 0 | 458 | 67 |
| hugo | warm | 0.2 | 49.5 | 0.29 | 195574 | 0 | 458 | 67 |
| astro-minimal | cold | 2.9 | 418.2 | 0.15 | 155841 | 0 | 0 | 43 |
| astro-minimal | warm | 2.6 | 422.4 | 0.15 | 155841 | 0 | 0 | 43 |
| c1-poc5 | cold | 3.4 | 532.3 | 0.26 | 146386 | 0 | 0 | 83 |
| c1-poc5 | warm | 3.5 | 511.2 | 0.26 | 146386 | 0 | 0 | 83 |

Warm vs cold (indicative, n=1): firefly 0.1% · hugo 5.2% · astro-minimal 8.3% · c1-poc5 -1.2%

## Scale 300

| Target | Mode | Build wall (s) | Peak RSS (MB) | dist total (MiB) | HTML (B) | JS (B) | CSS (B) | Files |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| firefly | cold | 166.2 | 5370.7 | 133.36 | 120684842 | 1319049 | 633852 | 1195 |
| firefly | warm | 160.6 | 5330.8 | 133.36 | 120684842 | 1319049 | 633852 | 1195 |
| hugo | cold | 0.3 | 87 | 2.74 | 1899280 | 0 | 458 | 391 |
| hugo | warm | 0.4 | 86.7 | 2.74 | 1899280 | 0 | 458 | 391 |
| astro-minimal | cold | 3.8 | 542.4 | 1.34 | 1402290 | 0 | 0 | 313 |
| astro-minimal | warm | 3.1 | 503.3 | 1.34 | 1402290 | 0 | 0 | 313 |
| c1-poc5 | cold | 47.7 | 863.2 | 2.32 | 1357880 | 0 | 0 | 650 |
| c1-poc5 | warm | 46.7 | 757.7 | 2.32 | 1357880 | 0 | 0 | 650 |

Warm vs cold (indicative, n=1): firefly 3.4% · hugo -23.7% · astro-minimal 18.1% · c1-poc5 2.1%

## Runtime (headless Chromium, loopback, lab)

| Target | Scale | Page | LCP (ms) | CLS | FCP (ms) | TTFB (ms) | TBT (ms) | Resources | External requests |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| firefly | 30 | / | 352 | 0.0039 | 200 | 15.3 | 19 | 70 | 0 |
| firefly | 30 | /posts/post-029/ | 304 | 0.0002 | 136 | 3.9 | 30 | 74 | 0 |
| firefly | 300 | / | 384 | 0.0014 | 220 | 13.4 | 22 | 71 | 0 |
| firefly | 300 | /posts/post-299/ | 300 | 0.0002 | 140 | 4.3 | 18 | 74 | 0 |
| hugo | 30 | / | 68 | 0 | 68 | 15.2 | 0 | 1 | 0 |
| hugo | 30 | /posts/post-029/ | 60 | 0 | 60 | 6.5 | 0 | 1 | 0 |
| hugo | 300 | / | 60 | 0 | 60 | 13.8 | 0 | 1 | 0 |
| hugo | 300 | /posts/post-299/ | 52 | 0 | 52 | 5.8 | 0 | 1 | 0 |
| astro-minimal | 30 | / | 52 | 0 | 52 | 16.2 | 0 | 0 | 0 |
| astro-minimal | 30 | /posts/post-029/ | 60 | 0 | 60 | 6.4 | 0 | 0 | 0 |
| astro-minimal | 300 | / | 52 | 0 | 52 | 14.4 | 0 | 0 | 0 |
| astro-minimal | 300 | /posts/post-299/ | 44 | 0 | 44 | 4.4 | 0 | 0 | 0 |
| c1-poc5 | 30 | / | 52 | 0 | 52 | 15.4 | 0 | 0 | 0 |
| c1-poc5 | 30 | /posts/post-029/ | 60 | 0 | 60 | 6.6 | 0 | 0 | 0 |
| c1-poc5 | 300 | / | 72 | 0 | 72 | 15.7 | 0 | 0 | 0 |
| c1-poc5 | 300 | /posts/post-299/ | 52 | 0 | 52 | 6.2 | 0 | 0 | 0 |

External requests are aborted at the route layer; the count is a floor. Lab conditions:
no network/CPU throttling, 1280×800, 1.5 s settle, single run per page.

## Negative controls

Status: **ALL_PASS**

| Control | Result |
| --- | --- |
| out0399-clean-dist-zero-external | PASS |
| out0399-injected-external-script-and-font-detected | DETECTED |
| aggregate-clean-matrix-succeeds | PASS |
| aggregate-corrupted-timing-aborts-nonzero | DETECTED |
| aggregate-failed-build-aborts-nonzero | DETECTED |
| aggregate-missing-run-aborts-nonzero | DETECTED |

## Observed non-external request failures

These are same-origin 404s served by the built site, not external requests and not
benchmark failures. They are recorded for transparency.

| Target | Scale | Page | Status | URL |
| --- | ---: | --- | ---: | --- |
| firefly | 30 | / | 404 | `http://127.0.0.1:35351/assets/music/cover/109951169585655912.webp` |
| firefly | 30 | /posts/post-029/ | 404 | `http://127.0.0.1:35351/assets/music/cover/109951169585655912.webp` |
| firefly | 300 | / | 404 | `http://127.0.0.1:35451/assets/music/cover/109951169585655912.webp` |
| firefly | 300 | /posts/post-299/ | 404 | `http://127.0.0.1:35451/assets/music/cover/109951169585655912.webp` |

Comparability disclosures and limitations: see `METHODOLOGY.md` §9–§10.
