# Remediation Dependency Graph — Round 2（计划）

```mermaid
title="Round 2 Remediation Dependency Graph"
flowchart TD
    OD05[Owner: ICR-OD-05 裁决<br/>THEB-21 Brief 已发布] --> WP05[WP-05 附件 containment]
    OD10[Owner: ICR-OD-10 裁决<br/>THEB-23 Brief 已发布] --> WP08[WP-08 运行时导航]
    ODAUTH[Owner: 授权新候选 poc.7/poc.8] --> WP10[WP-10 重建+再冻结]
    WP12[WP-12 权威记录修正<br/>立即，无代码]
    WP01[WP-01 taxonomy+identity<br/>src/taxonomy.js, identity.js,<br/>content-tree.js, collections.js]
    WP02[WP-02 surface 谓词<br/>串行于 WP-01]
    WP04[WP-04 feed 身份 Option B]
    WP06[WP-06 config 诊断]
    WP07[WP-07 devPrivatePreview]
    WP09[WP-09 pagefind 集成]
    WP11[WP-11 fail-closed 镜像探针<br/>harness 侧]
    WP13[WP-13 性能预算冻结]
    WP05 --> WP10
    WP08 --> WP10
    WP01 --> WP02
    WP02 --> WP10
    WP04 --> WP10
    WP06 --> WP10
    WP07 --> WP10
    WP09 --> WP10
    WP11 --> RB[Wave B 重跑<br/>SP-01..08, 11, 12 binding 全量]
    WP10 --> RB
    WP13 --> RB11[SP-11 阈值行判定]
    RB --> G07{SP-07-BASE Gate}
    G07 -- PASS(GATE_ACCEPTANCE) --> INCR[SP-07-INCR 重跑<br/>E060 禁绕过]
    INCR --> OD08B[THEB-22 ICR-OD-08-BRIEF]
    OD08B --> OD08[Owner: ICR-OD-08 裁决]
    RB --> F2[THEB-6/15/17 三个最终 Gate<br/>各依赖对应 OD done]
    OD05 --> F2
    OD10 --> F2
    OD08 --> FINAL[THEB-24 FINAL-CONFIRM-COMBINE]
    F2 --> FINAL
    FINAL -- 非 PASS 或 不足 --> RB2[下一轮修复迭代]
    FINAL -- PASS + Owner 验收 --> STOP[ROUND1 后续: SPEC/GATE B 仍需独立 Owner 授权]
```

## 并行波次（最大化安全并行）

| 波次 | 内容 | 依赖 |
|---|---|---|
| W0 | WP-12 记录修正；WP-13 预算草案 | 无 |
| W1 | WP-01；WP-04；WP-06；WP-09；WP-11（THEB-21/23 裁决可同步进行） | Owner 新候选授权 |
| W2 | WP-02（串行于 WP-01）；WP-05、WP-08（各依赖对应 OD 裁决） | W1 + OD 裁决 |
| W3 | WP-10 重建 + Q-PKG 再认定 + Owner 重冻结 | W2 全部合并 |
| W4 | Wave B 全量重跑（各 SP 独立 worktree 并行） | W3 |
| W5 | SP-07-INCR → THEB-22 → ICR-OD-08；三个最终 Gate | W4 对应 gate PASS |
| W6 | THEB-24 FINAL-CONFIRM-COMBINE | W5 |

## 隔离与所有权约束

- 每 WP 独立 worktree + 分支（`fix/r2-wp-01` …），文件所有权见 `candidate-remediation-plan.md` §1。
- 共享文件：`src/content-tree.js` 仅 WP-01 可改（WP-02 从 WP-01 head 起）；打包脚本仅 WP-10。
- 合并顺序即 W3 汇聚点；W3 前 Owner 重冻结未发生时不得开始 Wave B。
