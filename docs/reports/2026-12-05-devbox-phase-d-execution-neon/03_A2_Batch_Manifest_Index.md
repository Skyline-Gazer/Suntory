# A2 recovery manifest index

Status: REVIEW · Created/Updated: 2026-12-05 · Project: Suntory #28 · Baseline: [Frozen dispatch](https://github.com/Skyline-Gazer/Suntory/tree/5079d9a51510e7d4e6ac30c2c068afaad1725659/docs/reports/2026-12-05-devbox-phase-d-execution)

| Batch | SHA-256 of exact private manifest bytes | Result |
|---|---|---|
| A-01 live metadata and protected manifest | `d9dfbbedd475e621ffeaa41073fc8bf2084c19ecb5ac1bec97dd62ffd06d2899` | PROTECTED. Inventory SHA-256 `77c6d58829a15c043e96771946a0279d59f0ee0cb065955f86894d15e73d4abc`. Gross 1,467,920,384 B. Established reclaim floor 0 B. |
| A-01 inherited store packet | `adb1c541a46067fedf1c529e7f9de74a42a7f5563b0facfb1f598c610eaa0281` | Inherited claim downgraded to protected. One root-level entry, unproved writer exclusion and executor rejected. |
| A-02 inherited clone packet | `f49f8661f54e0bdb5dcc8f7fb4a51b05c3e4ae20546634aa7b91c01993ab20e2` | Protected. Ignored content and refs require retention proof. |
| A-03 inherited consumer fixture packet | `f1ce8f0e6463dba98f1a8ef4eef0c31f69f59f0742c70ba0ae6cf5b7aca54395` | Protected. Attribution and restore equality require proof. |
| A-04 inherited PoC packet | `272f1c0332116f30f47766b74b8de51f85869c49bb4fdceb8a516a18edacd9a6` | Protected. Missing worktree administration and external links. |

Inherited bytes stayed private. A SHA match establishes artifact identity. The inherited status fields and executor checkboxes confer no authority. A-05 had a partial-size archive observation and no frozen manifest at the sample. No approval digest exists for it. [Archive and negative controls](04_A2_Archive_Restore_and_Executor.md)
