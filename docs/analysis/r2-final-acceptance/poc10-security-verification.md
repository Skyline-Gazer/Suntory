# Targeted `poc.10` Security Verification (`Track A`, Closure for PR #95 Sourcery Finding)

- **Executed at (UTC)**: 2026-12-07T02:14:24.916Z
- **Target Artifact**: `suntory-theme-0.0.0-poc.10.tgz`
- **Exact SHA-256**: `ae88f8e804b39ca39f93473d1bfc8d49623f26ce7f7fbaeaf54da92d66c1288e` (49383 bytes)
- **Result**: **PASS** (6/6 checks passed, 0 inherited PASS)
- **Scope**: Closes PR #95 Sourcery material finding `PRRT_kwDOWACT587Abjvq` (proving `poc.10`'s `src/config.js` & `src/respond.js` overlay preserves Q-SP v7 zero-leakage, `ICR-OD-05` Option A attachment containment, `RH-33` server-only config boundary positive/negative controls, `OUT-0387`, and `OUT-0361`).

## 1. Security Assertions (`poc.10.tgz`)

| Check ID | Status | Detail |
|---|---|---|
| `poc10-sec-01-digest-and-install` | **PASS** | poc.10=ae88f8e804b3 (49383B) installed cleanly |
| `poc10-sec-02-qsp-v7-leak-scan-and-attach-pagefind-off` | **PASS** | 40 dist files, 0 leaks across 7 canaries, hero attachment ok, private/draft 0B, _pagefind absent |
| `poc10-sec-03-qsp-v7-leak-scan-pagefind-on` | **PASS** | 74 dist files (34 _pagefind), 0 leaks across 7 canaries |
| `poc10-sec-04-attachment-containment-negative-controls` | **PASS** | 4/4 attachment escape negatives rejected fail-closed on poc.10 |
| `poc10-sec-05-rh33-server-boundary-positive-and-negative` | **PASS** | server positive=ok:Suntory Shared PoC:10; client canonical & ?raw rejected with RH-33 boundary error |
| `poc10-sec-06-out0387-out0361-and-feeds-limit-alias` | **PASS** | OUT-0387 prod fail-closed & OUT-0361 legacy encrypted fail-closed on poc.10 |

## 2. Executed Commands & Exit Statuses (`rules/quality.md` §3)

| Check ID | Command | Exit | Duration (ms) |
|---|---|---:|---:|
| `poc10-sec-01-digest-and-install` | `sha256sum poc.10.tgz && npm install poc.10.tgz astro@7.4.13 pagefind@1.6.0` | `0` | 9372 |
| `poc10-sec-02-qsp-v7-leak-scan-and-attach-pagefind-off` | `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z npm run build (pagefind OFF) + Q-SP v7 scan` | `0` | 3449 |
| `poc10-sec-03-qsp-v7-leak-scan-pagefind-on` | `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z npm run build (pagefind ON) + Q-SP v7 scan` | `0` | 3158 |
| `poc10-sec-04-attachment-containment-negative-controls` | `astro build negative probes (traversal, absolute, %2e%2e, symlink escape) on poc.10.tgz` | `0` | 4187 |
| `poc10-sec-05-rh33-server-boundary-positive-and-negative` | `astro build RH-33 positive (server-only) + negative (client canonical & ?raw) on poc.10.tgz` | `0` | 7755 |
| `poc10-sec-06-out0387-out0361-and-feeds-limit-alias` | `astro build with devPrivatePreview:true + legacy encrypted post on poc.10.tgz` | `0` | 3981 |
