# Independent review — task 5.2

Verdict: **BLOCKED for P-06 / §2.3 clearance**.

The candidate archive, tarball, strict npm install and four packed builds are internally valid and bound to candidate `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36`.

The strict install exited 0. All four builds exited 0, each produced 222 files, and the attachment-locale, base-path and non-English-default assertions passed.

`npm ls --all` exited 0 but retained six top-level extraneous problems:

- `@emnapi/core@1.11.3`
- `@emnapi/runtime@1.11.3`
- `@emnapi/wasi-threads@1.2.3`
- `@napi-rs/wasm-runtime@1.3.0`
- `@tybys/wasm-util@0.10.5`
- `tslib@2.9.1`

The dependency chain runs through `suntory-theme > @tailwindcss/vite > @tailwindcss/oxide > @tailwindcss/oxide-wasm32-wasi`. No invalid or missing peer range was observed, but the literal DEP-COMPAT §2.3/P-06 wording and the design instruction to reject theme-attributable extraneous diagnostics leave a genuine contract boundary. No waiver or Owner interpretation exists.

A bounded uncommitted classifier experiment preserved the raw diagnostics and rejected unknown or invalid cases, but it is not accepted P-06 evidence and cannot substitute for Owner interpretation or graph remediation.

No product code from that experiment is published on the evidence branch.
