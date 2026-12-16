# WP #154 task 4.2 projection prototype

## Scope

- Scratch only under `/tmp/s154-5-browser`.
- No suite, build, browser run, install, shared dependency write, product pnpm, or source edit.
- Source worktree remains at `300b08f147da1848eef3e969a14713360a092f17` with its three pre-existing modified files unchanged.
- The earlier 715-line `sanitize.mjs` and `placeholder.jpg` are retained only as disposable diagnostics. They were not executed or adopted for this result.

## Prototype

- `/tmp/s154-5-browser/project.mjs` (140 lines), `/tmp/s154-5-browser/verify.mjs` (213 lines), and `/tmp/s154-5-browser/zip.mjs` (45 lines).
- `/tmp/s154-5-browser/evidence/projection.json` (21,759 bytes) is an allowlisted structural projection. It copies validated enums, short identifiers, trace entry categories and sizes, event sequence and timings, network method/status/type/byte counts, stack counts, test status/retry/error lengths/locations, and attachment metadata marked `retained: false`.
- The projection excludes raw DOM/HTML, headers, cookies, query values, request/response bodies, console and log text, error messages, embedded source, private paths, trace zip bytes, error-context markdown, failure screenshot bytes, and screencast frames.
- `/tmp/s154-5-browser/evidence/verification.json` records positive checks, negative controls, counts, limitations, and the proof boundary.

## Verification

- Command: `node verify.mjs --fixture <captured-canary> --out /tmp/s154-5-browser/evidence --canary <fixture-canary>`. Exit 0.
- 18/18 positive checks pass. 14/14 negative controls pass.
- Captured canaries raw to projected counts: base 35 to 0; query 11 to 0; header 2 to 0; DOM 7 to 0; console 5 to 0; store 2 to 0; failure 8 to 0.
- Private path occurrences: 50 raw to 0 projected.
- Structural parity: 14 trace entries, 85 trace events, 1 network resource, 2 stack files, 8 stacks, and 8 frames preserved. Test count, one attempt, zero retries, and stats are preserved.
- Raw image artifacts: 5 (3 unique hashes). Projected image artifacts: 0.
- Negative controls cover the base and six canary categories, absolute paths, forbidden raw fields, screenshot-retention overclaims, placeholder and removed-image non-retention, and fail-closed projection of unknown event payloads.

## Capacity

- Before (`/tmp/s154-5-browser/capacity-before.txt`): 118G total, 67G used, 52G available, 57%.
- After (`/tmp/s154-5-browser/capacity-after.txt`): 118G total, 72G used, 46G available, 62%.
- Scratch total is 73,374 bytes; the changes on the shared filesystem include unrelated work.

## Proof boundary

- The allowlisted projection is a viable narrow diagnostic for structural failure metadata, and it does not leak the captured canaries or private paths.
- It does not satisfy task 4.2 failure screenshot retention. No screenshots or trace images are retained, and replacing or removing images is not screenshot sanitization. A placeholder or removed image does not count as retained failure evidence.
- Verification is structural against the captured fixture. No Trace Viewer rendering, visual inspection, browser execution, or arbitrary unknown-secret proof was performed.
- Allowlisted identifiers such as test file, title, and project name remain short validated strings. If those fields can contain untrusted secrets, they need separate handling.
- This is not an integrated Playwright or CI change. Task 4.2 remains open on failure screenshot retention and browser-level integration proof.
