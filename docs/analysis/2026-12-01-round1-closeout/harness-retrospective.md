# Harness Retrospective — Round 1（Multica 实际表现评估）

评估对象：THEB-3..THEB-24 执行窗口（2026-12-01 08:1x–11:52Z）。证据：issue runs/comments JSON、GitHub #15 台账、本 Integrator 2026-12-01 的独立远端核验（`git ls-remote` 全量 54 refs、冻结 artifact 逐字节 sha256）。能力分级：VERIFIED / PARTIAL / NOT_VERIFIED。

## 1. 已验证能力

| 能力 | 分级 | 证据 |
|---|---|---|
| Canary | VERIFIED | SP-01 双重角色执行成功：冻结基线 `dev=f3f1c085` 消费、C1 digest 逐字节不变、worktree 隔离、Multica CLI 可用（THEB-4 执行/复审评论） |
| Task Dispatch | VERIFIED | 12 个根任务同批释放；6 个被依赖/OD 门控任务（THEB-6/12/15/17/22/24）全程 0 runs 0 comments，无误派发 |
| Dependency Release | VERIFIED | THEB-12/15/17/22/24 由 blocked_by/backlog 精确门控；依赖未满足时无自动启动（issue 最后活动停留在创建时刻） |
| Worktree Isolation | VERIFIED | Reviewer 均从冻结 refs 在新 scratch 重建并独立重算（SP-06 逐字节一致、SP-07 fresh scratch、SP-08 逐字节重算 C1/C2 blob）；本日远端核验全部 13 个实验分支 SHA 与记录一致 |
| Cross-Harness Review | VERIFIED | Executor `claude`/`free-deepseek[1m]` 与 Reviewer `omp`/`free-glm` 跨 provider 复审；评审独立复跑普遍成立 |
| Evidence Persistence | VERIFIED（含一处缺陷，见 §2） | 13 个 evidence 分支全部落盘 + SHA256SUMS；Reviewer 独立核验 sum 与字节 |
| Protected Ref Safety | VERIFIED | 本 Integrator 2026-12-01 `git ls-remote`：`main=9df2a1a2…`、`dev=f3f1c085…`、`audit-and-analysis=2d3be761…`、全部 `research/*` 与任务记录一致；C1 `6d45afad…`/C2 `8ad22bc6…` 逐字节一致；无 force-push 记录 |
| Failure Handling | VERIFIED | 7 个 Gate FAIL 全部如实落盘为负证据；Reviewer 明确拒绝"返工至 PASS"；blocked 语义被一致使用 |
| Owner Decision Wakeup（注册侧） | VERIFIED | THEB-21/22/23 各注册一次性 member-wakeup（`comment.created` + actor filter + 验证指令），enabled、fire_count=0、last_error=null |
| Negative Control Discipline | VERIFIED | 各 gate 负控独立复跑 DETECTED（SP-05 10/10、SP-08 5/5、SP-04 5/5 等） |

## 2. 部分验证 / 缺陷

| 项目 | 分级 | 证据与缺口 |
|---|---|---|
| Concurrency Control | PARTIAL | `max_concurrent_tasks=3` 生效（4 个 executor 09:10 创建、09:43–10:54 才派发，延迟 33–104 分钟）；未发现独立全局并发配置项；延迟未向 issue 侧暴露 |
| Token/额度/成本统计 | PARTIAL | `issue usage` 提供全量 token 计数（如 SP-01：cache_read 26.8M / input 952K / output 133K）；但 `cost_usd_ticks=0`、`uncosted_*` 全额 —— **成本未计价** |
| Run↔Comment 关联 | PARTIAL（缺陷） | 所有 run 的 `delivered_comment_ids: []`，而评论实际发布成功；关联只能经 `source_task_id` 反推 |
| THEB-18 评论持久化 | PARTIAL（缺陷） | Reviewer 判定（"交付复审通过；Gate FAIL 属实"）仅存在于 run `result.output`，无评论 artifact；issue 更新时间戳早于 Reviewer 完成（11:04:05 vs 11:04:18）—— 状态翻转与评审记录的时序异常 |
| Owner Decision Wakeup（触发侧） | PARTIAL | 注册成功但 fire_count=0：**裁决→验证→释放链路尚未端到端运行**，不能声称已验证 |
| Runtime 故障恢复 | PARTIAL | THEB-8 执行中 `/tmp` 配额耗尽 + 符号链接临时目录被 harness 拒绝，经 Monitor 通道恢复且无跨任务污染 —— 单例恢复成功，无系统性恢复机制证据 |
| 权威文档一致性 | PARTIAL | `execution-input-contract.tsv` 引用不存在的 `shared-poc-protocol.md §6`；Q-SP fixture-spec digest 引用 `68eee1ec…` vs 冻结 blob 实值 `9d8975bf…`（本日实测复核）；两处均被正确按"报告不自行解释"处理，但权威记录缺陷未修复 |

## 3. NOT_VERIFIED（规划能力 ≠ 已实现能力，如实分级）

| 能力 | 分级 | 说明 |
|---|---|---|
| 模型额度耗尽后的自动交接 | NOT_VERIFIED | 本轮 `error` 字段全 null，未发生额度耗尽事件；无交接机制被触发或演练 |
| 任务中断后的持久化 Checkpoint | NOT_VERIFIED | 无中断任务；未演练断点续跑 |
| 跨模型 Handoff（显式机制） | NOT_VERIFIED | 不同 seat 使用不同模型是配置事实，但"显式跨模型交接协议"未被单独验证 |
| Owner 回复不满足裁决条件时的 Wakeup 重注册 | NOT_VERIFIED | 尚无任何 Owner 回复；重注册分支未演练 |
| 全局失败归并与修复编排 | PARTIAL→本轮首次执行 | THEB-25（本文档）即首次全局归并演练；修复编排（Wave B）尚为计划 |
| 权威文档缺失与 digest 语义冲突的自动发现 | NOT_VERIFIED | 两处缺陷均由人工/Agent 复审发现，无自动校验闸门 |

## 4. 对下一轮 Remediation Bootstrap 的改进建议（暂不修改任何 Agent/Runtime 配置）

1. **派发延迟可观测**：executor 排队延迟（33–104 min）应在派发时写入 issue 评论或 run 元数据，供编排侧评估并行度设置。
2. **修复 `delivered_comment_ids`**：run 元数据应记录实际发布的评论 ID；THEB-18 类"仅 run output 存活"的评审结论必须有评论兜底（评审输出强制落评论）。
3. **成本计价**：`cost_usd_ticks` 接入或明确声明 token-only 计量，避免"免费额度掩盖成本视图"。
4. **权威记录自动校验**：Bootstrap 时对任务描述引用的 digest 与冻结分支实际 blob 做一次自动比对（本轮 2 类记录缺陷都可被该闸门拦截）。
5. **Wakeup 端到端演练**：在低风险任务上演练一次"Owner 回复→验证→done→下游释放"与"不合规回复→重注册"，将 OD 链路从 PARTIAL 升 VERIFIED。
6. **中断/额度演练**：显式演练一次任务中断后的 checkpoint 恢复与额度耗尽交接，再声明该能力。
