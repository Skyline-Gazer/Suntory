# Evidence — Baseline Quality Audit

- **Created:** 2026-11-28
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Source baseline:** `ea3372de72f51e5680771345892cfc844dc1e434`（original audit reference; product-source equivalent `2a91f32510384f7c26dfa5984ab47721a836ecf2`, verified by Git tree comparison）
- **Related:** [Baseline quality audit](../../audits/2026-11-28-baseline-quality-audit.md)

## Available evidence and limitations

| ID | Evidence | Status | Source |
| --- | --- | --- | --- |
| E001 | Static findings 1–30 | NOT_VERIFIED (reported static findings; not independently reverified here) | Audit report, source paths and line references |
| E002 | npm pack dry run | NOT_VERIFIED (reported execution; raw output unavailable) | Audit #14: packed 61,152,764 bytes; unpacked 70,613,757 bytes |
| E003 | Ten-locale key and placeholder comparison | NOT_VERIFIED (reported execution; raw output unavailable) | Audit report, excluded candidates section |
| E004 | Astro check, TypeScript, Biome, Playwright, Node tests and package manifest checks | NOT_VERIFIED | Audit report, 未检查 section |
| E005 | Runtime memory, navigation, modal and storage verification | NOT_VERIFIED | Audit findings #26–30 |

No raw command output, screenshots, runtime traces or environment metadata were supplied to this migration. Do not treat this index as newly executed evidence. Future runs must record the actual source SHA, environment, command, exit status and output; retain failed and successful runs separately. Add evidence subdirectories only when real files exist.
