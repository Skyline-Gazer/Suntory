# Next Bootstrap Requirements — Round 2 Remediation Bootstrap

下一轮启动的输入要求（本轮仅提出，不执行、不修改配置）：

## 1. Owner 前置裁决（全部阻塞项的解锁条件）

| # | 裁决 | 状态 | 解锁 |
|---|---|---|---|
| O-1 | ICR-OD-05（THEB-21 Brief） | 就绪，可直接裁决 | THEB-6/17 最终 Gate；WP-05 方案 |
| O-2 | ICR-OD-10（THEB-23 Brief） | Path A 可裁决；Path B 需绑定冻结+四实现 | THEB-15；WP-08 |
| O-3 | 新候选授权（poc.7 / poc.8，自 dev `f3f1c085` 重建，含 AUTH-08 修复面） | 需 Owner 追加授权（AUTH-03/04 仅覆盖 C1/C2） | 全部 Wave B 重跑 |
| O-4 | G-P11-42 路径确认（新候选修复 OUT-0488 或放宽要求） | SP-08 复审已列两选项 | SP-08 重跑口径 |
| O-5 | 性能预算冻结或"记录不判定"声明（RC-13） | 需 Owner 参与 | SP-11 阈值判定 |

## 2. 工程前置（非 Owner）

- WP-12 记录修正先行：#15/Q-SP fixture-spec digest 引用修正为 `9d8975bf…`（实测）；移除/补齐 `shared-poc-protocol.md §6`；related 探针入合同或标注 HARNESS_INFERRED。
- Wave B 重跑前确认级联 NOT_VERIFIED 行的逐行重执行清单（见 regression-coverage-matrix.tsv）。
- E060 约束保持：SP-07-INCR 仅在 SP-07-BASE GATE_ACCEPTANCE 后自动启动；ICR-OD-08 Brief 不得提前。

## 3. Harness 改进项（Bootstrap 配置阶段落实，见 harness-retrospective.md §4）

- 派发延迟写入元数据；`delivered_comment_ids` 修复 + 评审输出强制落评论；成本计价声明；引用 digest 自动校验闸门；OD 链路与中断/额度演练计划。

## 4. 下一轮验收口径

- Wave B 各 Gate 的 binding 行全量重执行后，按 THEB-24 §A–D 执行 FINAL-CONFIRM-COMBINE：不升格 EVIDENCE→GATE、不改写历史任务结论、冻结输入不变。
- 达成条件后最终状态进入 `ROUND_1_CLOSEOUT_REVIEW_READY` 之后的 Owner Review 流程；SPEC/Gate B/Release 仍需独立 Owner 授权（本文件不授权）。
