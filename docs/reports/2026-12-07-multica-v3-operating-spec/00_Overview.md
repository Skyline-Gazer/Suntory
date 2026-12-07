# Suntory × Multica V3 — 方案复审入口

**版本：v1.0-final-consolidation / 2026-12-07（SGT）**

**状态：FINAL_CONSOLIDATION_CANDIDATE / ARCHITECTURE_DISCUSSION_COMPLETE；尚未冻结、合并、部署或授权迁移。**

## 1. Briefing

本方案解决的是 Suntory 工程交付过程中反复出现的外部协调成本，而非增加 Agent 数量、研究新的模型或建立另一套调度平台。采用业主（Owner）、总包（General Contractor）、分包（Contractor）、独立监理（Independent Supervisor）的职责结构。Multica 管理工作包级交付，Harness 自主完成内部 PLAN、TDD、实现、CI 和修复；内部 Subagent 数量、模型分配和实施组织方式不由总包规定。总包通过明确 SPEC 与独立 ATDD 验收约束结果。监理独立于实施方；GitHub 是代码、PR、CI、合并及产物证据的权威来源。

**目标：以一次真实授权释放完整工作包，以可复验成果验收；减少无意义审批和重复派发，不降低现行质量门。**

## 2. 本次交付边界

- 本目录是经全部 34 项设计收敛决策整合后的最终候选工程管理方案，存放于纯文档分支 `audit-and-analysis`（独立孤立文档历史，与 `dev` 无共同祖先，受 Ruleset `28763418` 保护且 `bypass_actors` 为空），不是 `dev:docs/` 下的现行产品行为文档、执行 Dispatch 或 V3 上线授权。历史 V2/V3 文档、原始 PR #91（`1f4f1cee9a8385e7618f4386e72c0ba9571170d6`）与 Round 1 基线 `d9065ee139bac767d210e2c7c15a6cde7bf48e88` 均保留。任何将本方案条款晋升为产品分支权威规则的操作均需另行显式授权。当前 `#15` 产品授权完全独立于 V3，本方案不授予、不撤销、不阻断亦不重释已独立授权的 L5 产品工作。
- **Suntory 项目画像与适度性原则（`PF-01` / `PF-02` / `OD-V3-03` / `OD-V3-04` / `TR-01` / `TR-02`）**：Suntory 是开源 Blog Theme 项目，采用 best-effort 可用性、严格适用工程质量、原生优先的最小充分管理。**明确拒绝**：高可用（HA）、备用 GC、24/7 SLA、常驻轮询/监控、额外外部调度器、独立状态数据库、合成资格验证（W0/Benchmark）与强制自动跨 Harness 故障切换；阶段性中断与额度等待均可接受，进度汇报以原生里程碑与按需读回为准。保留现有 14 章与 6 份模板结构，裁减的是默认强制执行负担而非文件数量。
- 源仓库 `dev` 基线：`4b9519372c18311b7a09ed38feff980aeff5d714`；`audit-and-analysis` 基线：`2d3be761df75c10dbc72c2dbb0c8573941d47c70`。本方案不改产品代码、CI、Ruleset、Multica、DevBox、GitHub Project 或现有任务。
- 分支规则优先顺序：`dev` 产品代码与产品文档以 `dev:AGENTS.md`、`dev:rules/quality.md`、`dev:rules/safety.md` 及 `dev:docs/README.md` 为准；研发过程文档与证据存放边界以 `audit-and-analysis` 分支实践及 `main:rules/project-rules.md` §13 为参考。各章的 MUST/MUST NOT 是拟议 V3 合同规范，须整体批准才生效；现行规则与产品授权优先，不得以本方案自动扩权或修改现有规则。
- 采用四层分离（治理规范、角色 Skill、Multica 原生工作流、工作包执行）、六层指令/合同职责模型（`SK-01`）与风险驱动渐进形式化（Tier 1 轻量默认 / Tier 2 正式交付），详见章 03 与章 10；未确定的平台能力明确标记 `NOT_VERIFIED`，不以猜测填充配置。

## 3. 阅读及复审顺序

| 文件 | 核心内容 |
| --- | --- |
| 00_Overview.md | Briefing、边界、入口 |
| 01_Context_and_Evidence.md | 项目背景、历史事实与设计输入 |
| 02_Operating_Model_and_Authority.md | 职责、决策、授权与独立性 |
| 03_SPEC_and_Work_Package.md | 工作包合同、粒度、依赖、DoR |
| 04_ATDD_and_Quality_Gates.md | 验收控制、G0–G5、DoD |
| 05_Execution_and_Recovery.md | 自主执行、交接、异常恢复 |
| 06_Tracking_and_Progress.md | GitHub Issue/Project/PR/Multica 收敛、进度 |
| 07_Cleanup_and_Closeout.md | 资源、Worktree、分支归档、收尾 |
| 08_Risk_and_Resource.md | 风险、问题、资源、成本 |
| 09_Configuration_and_Release.md | 配置基线、变更、发布与回退 |
| 10_Role_Skills_and_Prior_Art.md | 三角色 Skill、pstack/PyBot 的取舍 |
| 11_Native_Workflow_and_Deployment.md | 原生映射、实际配置、上线与回滚 |
| 12_L5_Adoption_Plan.md | 真实工作包接入、执行顺序 |
| 13_Review_and_Traceability.md | 十六项标准映射、复审及裁决 |
| templates/ | SPEC、ACCEPTANCE、PLAN、EVIDENCE、Configuration Manifest、Project Records 六份模板 |

阅读章 02–04 后再检查工作流；以 13 的追溯及反例检查作独立复审。文件位于同一 Git 提交时，使用该提交的 Raw URL 或本目录相对路径，禁止混用滚动分支中的不同版本。最终审核应以 PR 当前提交为准。

## 4. 关键权威资料

- [现行 dev AGENTS.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/4b9519372c18311b7a09ed38feff980aeff5d714/AGENTS.md) 与 [dev 产品文档边界](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/4b9519372c18311b7a09ed38feff980aeff5d714/docs/README.md)
- [质量规则](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/4b9519372c18311b7a09ed38feff980aeff5d714/rules/quality.md) 与 [安全规则](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/4b9519372c18311b7a09ed38feff980aeff5d714/rules/safety.md)
- [产品授权 #15](https://github.com/Skyline-Gazer/Suntory/issues/15)；[V3 规划 #42](https://github.com/Skyline-Gazer/Suntory/issues/42)；[Multica 案例 #28](https://github.com/Skyline-Gazer/Suntory/issues/28)
- [V3 组织原则](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7459036131)；[SDD+ATDD+TDD](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7459121756)；[Round 1 授权 #7469577756](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7469577756)；[OD-V3-03–05 #7471676224](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7471676224)；[9 项决策 #7473425446](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7473425446)；[11 项决策 #7473895897](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7473895897)；[最终收敛 Dispatch #7474503573](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7474503573) 与 [澄清 #7474643061](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7474643061)；[历史 #15 冻结与释放记录 #7474209721](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7474209721)

## 5. 复审结论约定

方案作者的交叉检查不是独立监理验收。独立复审 MUST 对固定候选提交逐章检查，并给出有证据的发现、严重程度、建议及总裁决。未经复审/授权，不得上线。方案评审完成后实际部署仍需现场版本、权限、状态语义和配置回读，不把文档能力当成运行事实。
