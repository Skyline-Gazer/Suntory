> **AUDIT DERIVATIVE — NOT THE ORIGINAL BYTES**  
> Source: `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84:receipts/gate-l5-i4e-verdict-r2.md`  
> Original SHA-256: `61f025916781fa4a31d0706f98d1f65c3a1799c19d5e135b34e19d4fd0cc602a`  
> Redaction: absolute user-home prefix replaced with `$HOME`; ephemeral probe roots collapsed.  
> Exact original bytes remain in the restricted source store and are not published.

# GATE-L5-I4E round 2 — verdict

**Overall: PASS** (candidate `58143c5bff1af75c9fb725159de7516734bd87b5`, tree `7b59c9fe57cf2acd8b395fd982c85660807950b7`).

Contract v1.1 digests match dispatch and `docs/wp-l5-i4e-contract.md`. All eleven §6 predicates are **PASS** with independent commands (see `receipts/wp-l5-i4e-gate-receipt-2026-12-14-r2.json`). Packed-consumer build at `$HOME/workspace/suntory-round2/consumer` succeeded after repacking the candidate theme.

**RED/TDD:** Clean checkout at `352e4388e` with the delivered regression test exits **1** (failures cite missing `zh-cn/` destination prefix and baseline `ATTACHMENT_COLLISION` on multilingual same-slug fixtures). Candidate exits **0** (6/6). Contractor overlay RED is disclosed and consistent; gate authoritative RED is the clean baseline worktree run.

**Limitations:** Non-default HTML link resolution used a scratch fixture build (`.scratch/i4e-gate-fixture-build`, astro locales patched in scratch only). Shared `mizuchi` `node_modules` symlink remediation is out of scope. Contractor `symlink_check` row (exit 0 with 34 matches) is a receipt hygiene issue, not a predicate failure at this gate session (0 logperch symlinks found from mizuchi).

**Round 2 scope:** Product locale publication unchanged from round 1; round 2 correctly adds S5, contract v1.1 bytes, and committed captures only.

Do not merge on this verdict alone — integration remains a separate Owner decision per contract §10.