# Document Governance — Migration and Verification Report

- **Status:** COMPLETED（仓库文档迁移及 main 历史整理；Project 对齐待执行）
- **Created:** 2026-11-28
- **Updated:** 2026-11-28
- **Baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09`
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Related:** [Evidence](../evidence/2026-11-28-document-governance/README.md)

## Result

Owner explicitly authorized replacing the two consecutive documentation commits `ea3372de72f51e5680771345892cfc844dc1e434` and `3f13ad7c3068bebaa7c939058daa5c044bd6f982` on main. The replacement `923da07e4b897c3b0040c3647809bf9b6f302f09` has direct parent `2a91f32510384f7c26dfa5984ab47721a836ecf2` and the same entire Git tree `37b6f93fbcab09a3c45902a210868667fa6bc3dc` as the former main HEAD. Its diff changes only AGENTS.md and rules/project-rules.md. The update used an expected-SHA lease; no other branch refs were modified. This is a one-time owner-authorized history cleanup, not a change to the ordinary prohibition on rewriting history.

The document branch retained its independent history; audit, SPEC, PLAN and evidence index were preserved and aligned. The audit findings 1–30 were unchanged; metadata, evidence links and source-equivalent baseline were clarified. The PLAN remains REVIEW; code changes require the existing SPEC stop gates and explicit Owner authorization. Evidence not independently available remains NOT_VERIFIED.

## Remaining

- Project #3 items/links and status reconciliation: BLOCKED here (no Projects V2 editing action available). Delegate to an agent with gh Projects V2 permissions; do not create duplicates.
- CI: no run returned for replacement SHA at verification time. No build/test/npm publish/deploy executed here.
- Local checkouts: resynchronize with the rewritten remote main after safeguarding local work; not performed here.
- Old SHA object availability and tags: not verified globally. No claim of Git object deletion.
