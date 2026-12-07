# 01 — 项目背景、证据与设计依据

## 1. Suntory 与 Multica 的关系

Suntory 是以 Astro 为基础的博客产品工程。仓库现行代码、冻结研究资料、候选 PoC 和后续产品开发不是同一个交付层级。Multica 原本用于编排多 Harness、多角色、依赖并行、独立复审及自动交接，避免业主手工传递任务。但实际使用表明，过度拆分外层工作流会增加协调、上下文重建、状态恢复和重复审批负担。

V3 不认定 Multica 无法使用，也不认定某个 Harness 必然更快；只改变外层管理粒度：Multica 的基本交付单位是完整 Work Package（WP）。内部执行交给 Harness。

## 2. 可追溯的历史证据（参考资料，非每包必载上下文）

| 事件 | 证据与设计结论 |
| --- | --- |
| CI 准入缺陷 | [PR #57](https://github.com/Skyline-Gazer/Suntory/pull/57) 曾有 Bash 通配符、字面路径匹配问题，基线 smoke 绿不代表所有目标准入正确；验收须覆盖真实入口和负向范围控制。 |
| 助手函数测试不等于真实运行 | [PR #58](https://github.com/Skyline-Gazer/Suntory/pull/58) 曾出现实际路由注册、序列化及 C2 模块解析 Review Findings，虽然候选 CI 曾绿；ATDD 应验证真实产品表面。历史缺陷不代表当前仍未修复。 |
| 归档与历史分支 | [#7 清理回执](https://github.com/Skyline-Gazer/Suntory/issues/7#issuecomment-7449707076) 记录 60 个分支的归档及删除和保护复核；不得按分支标题或旧报告直接推断当前可删除性。 |
| 宿主资源 | [已归档案例](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/4b9519372c18311b7a09ed38feff980aeff5d714/case-studies/multica-host-resource-and-dependency-lifecycle.md)；用户块配额和共享存储生命周期需纳入工作包资源管理。 |
| 行政操作意外启动 | [#28 事件更正](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7455656050)：历史状态更新后发表评论触发了非预期执行。必须分离报告、收敛与明确调度。不能据此推断所有安装版本都具有同一行为。 |
| 单业主治理摩擦 | [#28 记录](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7452944331)：个人仓库若机械要求独立人类审批可能形成结构性阻塞。遵守实际已接受的个人仓库 review policy，不新增不可能的人工审批。 |
| Standalone AGY 直接交付 | [独立执行授权](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7450162227)；[L3 冻结回执](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7458891698) 记录 W1–W3 验收与产物冻结。回执是该阶段的历史记录，不是本方案重新验证全部候选。没有受控对照实验，不声称 AGY 的定量性能优势。 |

## 3. 当前切入点（分时点观测，不是持续状态）

- **最终收敛时实时回读（2026-12-07）**：`#15` 独立产品授权已推进至 [#7474209721](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7474209721)（记录 Overall Shared PoC Acceptance、`SPEC_FREEZE / Gate B` 与 `PLAN_FREEZE` 绑定 [PR #67](https://github.com/Skyline-Gazer/Suntory/pull/67) HEAD `75e2350a23ff10fd765d4845882fe490d080a7d6`，base `audit-and-analysis` `2d3be761df75c10dbc72c2dbb0c8573941d47c70`，及 Wave 1A 释放）、[#7474831807](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7474831807)（5 个 Wave 1A 产品 PR `L5-WP-01/02/03/04/06` 已开启并指向 `dev`）以及 [#7476243723](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7476243723) / [#7476323335](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7476323335)（Owner 授权 Wave 1A 缺陷收口、集成验证、全部门禁通过后有条件合入 `dev` 及有条件释放 Wave 1B 编码；`L5-WP-05` 仍待 `#6` 资产最终选择；注意派发/授权记录不等于实际活跃 Run 证明）。PR `#67` 仍 OPEN 未合并（因 Ruleset `28763418` 限制 ref 更新返回 HTTP 405）。V3 不是 `#15` 产品开发的先决条件，绝不阻断、重复或重释已独立授权的 L5 工作。
- **历史快照保留**：早先观测包括 `#15` [L4 D/B/C #7468573713](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7468573713)、[W6B `poc.9`/`poc.10` 冻结 #7468943277](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7468943277)、[L4 交接 #7469344324](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7469344324)、[L5 准备 #7469491946](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7469491946)，以及 PR `#67` 历次草案快照 `5feae622`、`933271a1a`、`d6dbb081`。
- [历史 V3 报告 PR #44](https://github.com/Skyline-Gazer/Suntory/pull/44) 回读 CLOSED 且 `merged=false`；[原始 V3 候选 PR #91](https://github.com/Skyline-Gazer/Suntory/pull/91)（base `dev`，HEAD `1f4f1cee9a8385e7618f4386e72c0ba9571170d6`）由 `audit-and-analysis` 上的 [PR #97](https://github.com/Skyline-Gazer/Suntory/pull/97) 替代；Round 1 基线 `d9065ee139bac767d210e2c7c15a6cde7bf48e88` 已通过独立非作者设计级 QA（`FN-01` / `FN-02`），本轮在其上完成最终收敛。

## 4. 采用与不采用

采用分层编排（Hierarchical Orchestration）、SDD、ATDD、TDD、独立 QA、确定性云端质量门、版本化工作包、单一写入所有权和完整收尾；吸收 pstack/PyBot 的工程方法，参见章 10。拒绝默认引入新的外部调度引擎、常驻监控 Agent、按每条 Review Comment 建立任务、内层 Subagent 数量上限、人工中转每个常规修复。

工程管理的成功指标是实际合格交付、恢复能力、真实沟通成本、准确状态，而不是新工具、文档或 Agent 数量。指标来自真实产品交付，不能单独阻塞开发。
