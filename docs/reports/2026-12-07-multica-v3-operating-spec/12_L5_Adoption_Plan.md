# 12 — Suntory L5 真实工作包接入与实施计划

## 1. 现有产品权威和状态

源文件按实际回读时点分层记录（历史快照保留，不以旧快照覆盖新状态）：

- **Round 1 修订时实时回读（PR #67 OPEN、未合并，HEAD `d6dbb08156b546dc8aef58283135bbb07de11dca`，base `audit-and-analysis` `2d3be761df75c10dbc72c2dbb0c8573941d47c70`）**：
  - [L5 Product SPEC (Raw @ d6dbb081)](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/d6dbb08156b546dc8aef58283135bbb07de11dca/docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md)
  - [L5 Implementation PLAN (Raw @ d6dbb081)](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/d6dbb08156b546dc8aef58283135bbb07de11dca/docs/specs/2026-12-06-l5-implementation-readiness/02-draft-implementation-plan.md)
  - [First-Stage Coding Packages (Raw @ d6dbb081)](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/d6dbb08156b546dc8aef58283135bbb07de11dca/docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md)
- **历史快照保留**：PR #67 初稿 `5feae6226471bae6907d1dbb60d10dcbf9475a31` 及中间修订 `933271a1a919db6ac15d5c76bd6c20f246774a4a`（现均已被 `d6dbb081` 替代，新草案将 Stage-2 拆分为 `L5-WP-11A`、`L5-WP-11B`、`L5-WP-11C`，共 13 个工作包）。
- **#15 权威决策与进展回读**：[OD-41..47](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7456489450)；[L4 D/B/C 选择](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7468573713)；[W6B `poc.9`/`poc.10` 精确摘要冻结](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7468943277)；[L4 最终交接档案](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7469344324)；[Owner 接受 Track A/C 与 L5 前置准备派发](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7469491946)。

**现有 L5 文档不是已冻结合同。** L4 W6B/W7 技术完成、`poc.9`/`poc.10` 精确摘要冻结及 #15 最新 L5 前置准备派发，与未决合规收尾（如资产 #6、F-55 及最终收口项）、L5 SPEC_FREEZE/Gate B/PLAN acceptance、AUTH-07 及实际 `dev` 代码开发/发布授权相互独立。不能让 V3 讨论、修订 PR 或 L4 技术完成提前打开任何 L5 门禁或宣称总体 gate PASS。#67 的实际 review 需依据最新 head 全量处置，不用本方案取代其产品合同审查。

## 2. 接入方式：复用现有真实 WP（现行草案 13 个），不制造实验任务

| 现有 WP | 原规划 | V3 接入复核重点（不是新产品要求） |
| --- | --- | --- |
| L5-WP-01 | security/tooling | 独立安全 QA 能力、实际 escaping/containment 负向验证和接口供下游使用；精确 writer |
| L5-WP-02 | PlantUML default-off/local-only | 候选首个可独立交付包之一；真实构建和外部服务禁止、禁用态、其他渲染回归、配套文档 |
| L5-WP-03 | optional defaults | 禁用态真实产物/网络/DOM；与配置/资产/布局下游语义边界 |
| L5-WP-04 | base path/robots | base/subpath 真实构建输出、RSS/Atom/URL helper、不可宣称未拥有的集成路径已完成 |
| L5-WP-05 | asset provenance | #6 明确选择/许可；与 WP07/09 共享 provenance、lqips 生成文件需排序和确认 writer，不能以“之后 rebase”代替冲突控制 |
| L5-WP-06 | CI/E2E/a11y | #53 及最新 D router；独立质量门变更授权、可信验收 oracle、实际 CI check/context；不能从旧 Swup/ClientRouter 假设生成最终条件 |
| L5-WP-07..10 | 顺序 trim | 保留既有 hub/shared file 顺序、WP01 等前置；删除范围与许可/安全、配套文档、共享依赖及真实集成 |
| L5-WP-11A/B/C | Stage-2 architecture/router/perf | 仅在 `L5-WP-10`、Track A `PR #96` 收口、Owner Overall Shared PoC Acceptance 与 `GATE-AUTH-L5` 满足后释放；`11A`（内容/Feed/附件）与 `11B`（CSS `@view-transition`/Swup 退场/`RH-28` a11y）写范围互斥可并行 Wave 2A，`11C`（性能基线 B + `ICR-OD-08=C` 缓存门禁）作为 Wave 2B 收敛门在 `11A`/`11B` 后串行执行，随后衔接 `suntory-theme` 打包与 `#24` 消费者验收 |

不假定表中候选已可执行。实际重读最新 PR #67、#15、dev、其他运行、配套 docs 仓库、真实路径和验收要求，更新现有工作包合同与追溯表；只补 V3 必要字段/缺陷，禁止为 V3 重新规划已批准功能。原 WP 数量和路径可能随合法修订改变；不得用历史 “50 disjoint paths” 代替重新核验。若共享文档/生成文件/CI 未在 allowlist，先处理所有权和合法 scope，不隐式扩权。

## 3. 代表性工作包走查（文档级设计验证，未释放、未派发）

按真实风险分级验证三类代表性 L5 工作包的最小充分交付路径（均不构成提前释放）：

1. **常规单 PR 包 — `L5-WP-02`（PlantUML 默认关闭/禁止外部服务，默认 Tier 1）**：直接引用冻结后 `audit-and-analysis` 上固定 SHA 的 WP02 章节作不可变合同，绑定 1 个规范 Issue 与 1 个 Multica task、1 个 PR；C 自主完成 PLAN、云端 TDD Red→Green、构建验证与 bot 收口；独立 QA 核验 diff、云端 CI 与 `dist/` 产物并留评回执；GC 完成授权合并与收尾，**无需单独创建 `ACCEPTANCE.yaml` / `EVIDENCE.yaml` / 外部 `PLAN.md`**。若 WP02 不具备前提，选其他实际合法 WP；无合格包则报告真实 gate，不启动人为任务。
2. **跨包共享写依赖 — `L5-WP-05`（#6 资产来源）+ `L5-WP-07`（Gallery 裁剪，Tier 1 + 串行写控制）**：两者共享 `src/constants/lqips.json` 与 `docs/asset-provenance.md`；GC 在 G0 强制串行化所有权并以前包真实已接受 SHA 为后包基线，拒绝“先并行再 rebase”；各自沿用轻量合同与原生 PR/CI/QA 证据，通过 G5a→终态转换→G5b 避免关闭循环。
3. **高风险架构/集成交付 — `L5-WP-11A` / `L5-WP-11B` / `L5-WP-11C`（Stage-2 内容身份、Router D、性能基线 B + 增量缓存 C，Tier 2 正式交付）**：仅在 `L5-WP-10`、Track A `PR #96` 收口、Owner Overall Shared PoC Acceptance 及 `GATE-AUTH-L5` 满足后释放；依据 PR `#67 @ d6dbb081` 写范围互斥拓扑，`11A` 与 `11B` 可在 Wave 2A 并行，`11C` 在 Wave 2B 等待两者收敛后执行并验证 `Performance_Budget=B` 与 `ICR-OD-08=C`，随后衔接 `suntory-theme` 打包、`REL-01..06` 不可变产物摘要（SHA-256/bytes/SRI）与 `#24` 清洁消费者 `npm`/`pnpm` 独立 QA 验收。

具体 fixture、断言、错误码、构建/CI 命令和路径必须来自最终批准合同，本节走查不是执行授权。

## 4. 实施批次与输出

| 批次 | 内容 | 结果/验收 |
| --- | --- | --- |
| I：设计复审 | 固定候选 SHA 逐章、跨章、原生文档、AGENTS/授权及 L5 parity 复核 | 全部 blocking findings 修复；Owner 确认设计范围，不等于部署授权 |
| II：工程资产 | 在纯文档分支 `audit-and-analysis` 上冻结经批准 V3 规范，准备最小模板与三个 Skill package；若涉及将条款晋升至 `dev` 权威产品规则或改 CI/Rulesets/权限，须另立独立授权 PR，严禁将过程性规范合入 `dev:docs/` | 真实 files/revisions/digests、review evidence；不改在途产品 |
| III：配置与接入 | 章 11 只读现状、隔离配置、回滚 manifest，复用现有 L5 合同、验收与依赖 | 实际 native mapping/权限/绑定/触发条件可用；产品及 V3 释放授权 |
| IV：实际施工 | 直接释放真实 WP（并行仅在已验证的无冲突和资源范围），同一分包完成 TDD/QC/PR | 合格实际候选、独立 QA、适用实际授权交付、状态和收尾 |
| V：持续交付 | 扩展到后续真实 WP；风险和变更按既有机制 | accepted increments、真实 report、收敛证据；不以另开 Benchmark 作为前提 |

批次 I–III 是准备真实实施所必需的审查/资产/配置工作，不额外创建产品实验、重复 W0 或模型资格大赛。可以在不冲突且不影响现行交付的情况下准备设计资产；实际生产配置/产品调度需要独立授权。现行产品 critical path 不因 V3 方案尚未获批而停止。

## 5. 验收与迁移原则

V3 成功不能由“配置成功”“Skill 已安装”“Agent 已运行”单独证明。须在真实工作包看到完整合同追溯、合法一次实际启动、分包自治修复、独立精确候选验收、实际交付/收尾及 Issue/Project/Multica 收敛；真实发现作为 Case Study #28 增量记录，不发明对照指标。采用范围与扩大/回滚依据实际结果及授权。历史任务保留，未经授权不批量迁移、关闭、启动或删除。
