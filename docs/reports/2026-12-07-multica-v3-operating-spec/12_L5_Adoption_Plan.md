# 12 — Suntory L5 真实工作包接入与实施计划

## 1. 现有产品权威和状态

源文件使用实际回读的 PR #67 HEAD（编制时 OPEN，未合并；内容明确草案）：

- [L5 Product SPEC (Raw)](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/5feae6226471bae6907d1dbb60d10dcbf9475a31/docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md)
- [L5 Implementation PLAN (Raw)](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/5feae6226471bae6907d1dbb60d10dcbf9475a31/docs/specs/2026-12-06-l5-implementation-readiness/02-draft-implementation-plan.md)
- [First-Stage Coding Packages (Raw)](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/5feae6226471bae6907d1dbb60d10dcbf9475a31/docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md)
- [OD-41..47](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7456489450)；[最新 L4 D/B/C 与执行澄清](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7468573713)。

**现有 L5 文档不是已冻结合同。** 原始草案含 provisional router/cache/budget 描述，最新 Owner 已选择 D/B/C，实际 W6B–W7 仍按其授权执行；OD-45 只允许 L5 readiness revision。总体 Shared PoC Owner acceptance、L5 SPEC_FREEZE/Gate B/PLAN acceptance、AUTH-07 和实际 dev 产品执行/发布仍需各自适用授权；资产 #6、F-55 待决/依赖必须按最新有效记录核验。不能让 V3 讨论或设计 PR 提前打开任何 gate。#67 的实际 review 需依据最新 head 全量处置，不用本方案取代其产品合同审查。

## 2. 接入方式：复用 11 个真实 WP，不制造实验任务

| 现有 WP | 原规划 | V3 接入复核重点（不是新产品要求） |
| --- | --- | --- |
| L5-WP-01 | security/tooling | 独立安全 QA 能力、实际 escaping/containment 负向验证和接口供下游使用；精确 writer |
| L5-WP-02 | PlantUML default-off/local-only | 候选首个可独立交付包之一；真实构建和外部服务禁止、禁用态、其他渲染回归、配套文档 |
| L5-WP-03 | optional defaults | 禁用态真实产物/网络/DOM；与配置/资产/布局下游语义边界 |
| L5-WP-04 | base path/robots | base/subpath 真实构建输出、RSS/Atom/URL helper、不可宣称未拥有的集成路径已完成 |
| L5-WP-05 | asset provenance | #6 明确选择/许可；与 WP07/09 共享 provenance、lqips 生成文件需排序和确认 writer，不能以“之后 rebase”代替冲突控制 |
| L5-WP-06 | CI/E2E/a11y | #53 及最新 D router；独立质量门变更授权、可信验收 oracle、实际 CI check/context；不能从旧 Swup/ClientRouter 假设生成最终条件 |
| L5-WP-07..10 | 顺序 trim | 保留既有 hub/shared file 顺序、WP01 等前置；删除范围与许可/安全、配套文档、共享依赖及真实集成 |
| L5-WP-11 | architecture/package | 仅在其真实依赖、W6B/W7/决策和 L5 stage gate 满足后释放；新冻结产物和 D/B/C contract parity |

不假定表中候选已可执行。实际重读最新 PR #67、#15、dev、其他运行、配套 docs 仓库、真实路径和验收要求，更新现有工作包合同与追溯表；只补 V3 必要字段/缺陷，禁止为 V3 重新规划已批准功能。原 WP 数量和路径可能随合法修订改变；不得用历史 “50 disjoint paths” 代替重新核验。若共享文档/生成文件/CI 未在 allowlist，先处理所有权和合法 scope，不隐式扩权。

## 3. 真实发包样例（WP02，未释放）

从原 WP02 提取既有 F-40、TRIM-TODO-01、路径、接口、负向控制及配套文档，不另造需求。冻结后 SPEC 引用实际 contract SHA；C 自主 PLAN。ATDD 需独立验证适用真实 build/默认禁用输出、现行合同禁止外部渲染、启用非法远端配置的规定结果、Mermaid/KaTeX/Expressive Code 非回归，以及实际 doc parity。具体 fixture、断言、错误码、构建/CI 命令和路径必须来自最终批准合同，模板中的例子不是授权。监理按真实构建产物和 cloud CI 验收，保留已有 unit tests/TDD 证据。若 WP02 不具备前提，选其他实际合法 WP；没有符合条件的 WP 则报告真实 gate，不启动人为任务。

## 4. 实施批次与输出

| 批次 | 内容 | 结果/验收 |
| --- | --- | --- |
| I：设计复审 | 固定候选 SHA 逐章、跨章、原生文档、AGENTS/授权及 L5 parity 复核 | 全部 blocking findings 修复；Owner 确认设计范围，不等于部署授权 |
| II：工程资产 | 冻结经批准 SPEC，实际模板和三个 Skill package；独立最小治理改动 PR，验证 docs/links/必要 CI 和 bot closure | 真实 files/revisions/digests、review evidence；不改在途产品 |
| III：配置与接入 | 章 11 只读现状、隔离配置、回滚 manifest，复用现有 L5 合同、验收与依赖 | 实际 native mapping/权限/绑定/触发条件可用；产品及 V3 释放授权 |
| IV：实际施工 | 直接释放真实 WP（并行仅在已验证的无冲突和资源范围），同一分包完成 TDD/QC/PR | 合格实际候选、独立 QA、适用实际授权交付、状态和收尾 |
| V：持续交付 | 扩展到后续真实 WP；风险和变更按既有机制 | accepted increments、真实 report、收敛证据；不以另开 Benchmark 作为前提 |

批次 I–III 是准备真实实施所必需的审查/资产/配置工作，不额外创建产品实验、重复 W0 或模型资格大赛。可以在不冲突且不影响现行交付的情况下准备设计资产；实际生产配置/产品调度需要独立授权。现行产品 critical path 不因 V3 方案尚未获批而停止。

## 5. 验收与迁移原则

V3 成功不能由“配置成功”“Skill 已安装”“Agent 已运行”单独证明。须在真实工作包看到完整合同追溯、合法一次实际启动、分包自治修复、独立精确候选验收、实际交付/收尾及 Issue/Project/Multica 收敛；真实发现作为 Case Study #28 增量记录，不发明对照指标。采用范围与扩大/回滚依据实际结果及授权。历史任务保留，未经授权不批量迁移、关闭、启动或删除。
