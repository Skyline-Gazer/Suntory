# Suntory × Multica：工程交付体系 V3 完整审核报告

**版本：** Review v1.0 · 2026-12-04（UTC+08:00）  
**用途：** 第三方技术审核、Owner 复核与后续实施的统一入口  
**状态：** V3 设计已批准、冻结；执行 HOLD；本文档集不是实施完成证明。  
**范围：** 产品背景、选型、运行实证、失败及根因、学习来源、V3 设计、质量体系、部署、MCP、接管、度量与审核。

## 摘要

Suntory 是从 Astro 主题 Firefly 重建的独立产品，目标是提供内容优先、站点自有内容/配置/媒体、可升级回滚的单一 npm 主题包。开发过程需要跨模块审计、研究、候选包实验、独立复审、证据汇总和明确的 Owner 治理。原人工 Prompt 中转在并发实验与长期 Agent 会话下形成沟通、状态同步和恢复瓶颈。因此采用 Multica 作为异构 Agent 工程任务的原生控制面，GitHub 仍是产品合同、Git 版本、PR 与验收的持久权威，模型和 Harness 是执行资源，而非治理权威。

真实使用已验证任务分配、Worktree、部分自动回转、GitHub 证据治理、跨 Runtime 接管、实际 Composer 实现及独立 Reviewer 发现缺陷等能力。与此同时，观察到全局 Canary 串行化、信息依赖误当硬依赖、错误或缺失的 Wakeup、旧 Workflow Step 绑定、协调容量争用、模型/运行时归因不完整、agy 启动失败以及缺乏实际产品出口的验收测试。最严重的当前问题是 LOCKFIX R6 在 44/44 自测、5/5 parity、34/34 hash 通过的同时，独立审查仍发现 3 个 P1、2 个 P2；真正产品 W1 尚未开始。不能把运行次数、流程完成、局部测试、工具调用或模型评分当成有效交付。

V3 改为合同驱动的 Lane Delivery：Steward、Builder、Reviewer 为核心；Architect、Integrator 按需介入。吸收 PyBot/Legion 的交付单元、评价标准、Baseline/Candidate、真实集成和 Review First；吸收 pstack 的工程原则、可验证单元、实证修复、独立审查与项目 Verification Skill；通过 Multica 原生 Skill Binding 和 Squad/Workflow 执行，Git/CI/权限落实可确定性强制的规则。不给每次任务增加强制五角色串行链，不引入第二套调度器。

## 核心事实（截至 2026-12-04 06:27 UTC 读回）

| 项目 | 事实 |
|---|---|
| 产品仓库 | [Skyline-Gazer/Suntory](https://github.com/Skyline-Gazer/Suntory)；main 历史基线 9df2a1a2；dev 实读 f3f1c085 |
| 冻结规划 | 84e06ad5；W0 已验收，L2 条件授权仍受 LOCKFIX 硬前置约束 |
| Multica 看板 | 返回页 44 项：15 done / 16 todo / 4 backlog / 8 blocked / 1 in_review；页统计不是全局保证 |
| 当前关键路径 | THEB-38 blocked，无 active task（06:18 UTC）；PR #43 open/unmerged，HEAD e7a92142；W1 THEB-39–43、W2 44、W3 45 均 todo |
| LOCKFIX 消耗 | 37 terminal runs，30 metered，7 unreported；input 3,964,139 / output 274,371 / cache-read 46,934,317；费用未知 |
| V3 | OD-01 B、OD-02–04 C、OD-05 原则、OD-06 C 已批准；未部署、未创建后继 WP、未发布任何新 Run |
| 执行指令 | [Owner HOLD](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825)；下一步须 Owner 明确恢复，本文仅文档交付 |

## 审核结论（供审核者挑战，不是外部审计通过）

当前 V2 不适合作为长期默认流程，不能继续盲目迭代 R7。V3 有明确的设计依据，但尚无生产有效性证据；必须先解决 N7 独立权威、旧晋升路径失效、资源及原生语义验证，再用真实 LOCKFIX 和 W1 验证。任何实现不可行都必须显式指出，不以新增流程掩盖问题。允许一次明确批准的有界后继工作包，不允许旧 epoch 重置、epoch 4 或自动再生。

## 分册目录

| 文档 | 独立职责 |
|---|---|
| [01_Suntory_Product.md](01_Suntory_Product.md) | 项目目标、产品架构、现状与冻结范围 |
| [02_Multica_Use_Cases.md](02_Multica_Use_Cases.md) | 应用场景、采用理由、未来边界 |
| [03_Execution_History.md](03_Execution_History.md) | 时间线、V1/V2、实验与里程碑 |
| [04_Multica_Case_Study.md](04_Multica_Case_Study.md) | MC 观察台账、事件、归因与处置 |
| [05_Suntory_Case_Study.md](05_Suntory_Case_Study.md) | 产品与架构案例 |
| [06_LOCKFIX_Forensics.md](06_LOCKFIX_Forensics.md) | R1–R6 证据、失败、agy 与 N7 |
| [07_Prior_Art.md](07_Prior_Art.md) | PyBot、Legion、pstack 原理与取舍 |
| [08_V3_Architecture.md](08_V3_Architecture.md) | V3 角色、平面、Lane、调度与恢复 |
| [09_Quality_Architecture.md](09_Quality_Architecture.md) | Quality Contract、Deck、Verification、专业 Reviewer |
| [10_Role_Skills.md](10_Role_Skills.md) | pstack 逐角色 Trim、依赖、绑定及实际使用证据 |
| [11_Multica_Native_Deployment.md](11_Multica_Native_Deployment.md) | 官方文档、安装能力映射、操作方式及资源配置 |
| [12_Multica_MCP.md](12_Multica_MCP.md) | 网关、部署、认证、REST/MCP 用法及限制 |
| [13_Cutover_and_Implementation.md](13_Cutover_and_Implementation.md) | 冻结 OD-06、实施交付物、验收及回滚 |
| [14_Benchmark_and_Metrics.md](14_Benchmark_and_Metrics.md) | 真实数据、费用不确定性、后期题库 |
| [15_Review_and_References.md](15_Review_and_References.md) | 权威索引、审查清单、开放问题与证据等级 |
| [16_Evidence_Index.md](16_Evidence_Index.md) | 原始 Issue 评论的时间线索引（不复制敏感原始日志） |
| [17_PR_Review_Operations.md](17_PR_Review_Operations.md) | PR Review Steward 新扩展提案（待裁决） |

每册独立阅读，交叉引用不构成新 Gate。历史批准与当前状态冲突时，以更新的明确 Owner 记录和当前实际证据为准。报告新增文档不改变产品或部署权限。原始冻结合同仍在 [#15](https://github.com/Skyline-Gazer/Suntory/issues/15)；V3 权威索引见 [Final Baseline](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)。报告不包含账户私有库存、令牌、服务器路径或未经脱敏的运行日志。
