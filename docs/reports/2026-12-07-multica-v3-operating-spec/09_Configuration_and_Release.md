# 09 — Configuration Management、Change Control 与 Release Management

## 1. 配置基线

| 类别 | 权威来源 | 实施核验 |
| --- | --- | --- |
| 合同及验收 | 受控 Git SPEC/ATDD（冻结前规范内容，不含发包后动态回执） | exact commit、fixture/oracle、外部追加式发布/评审/dependency receipts |
| 代码/构建/依赖 | Git、Lockfile、工具链及产物 | base/head/accepted SHA、必要版本与摘要 |
| 质量及安全控制 | CI/Ruleset/权限 | 实际 required check、workflow source/branch、有效规则与准入 |
| 运行与组织 | Multica、Harness、Skills | 实际 agent/runtime/model route、配置/Skill revision、加载/use receipt、权限 |
| 项目跟踪 | GitHub Project 与 Multica | 实际对象/字段 ID、自动化及触发语义 |
| 环境 | 实际宿主与 runtime | 适用环境/挂载/配置、秘密引用而非秘密值 |

只记录与复现、约束或证据可信度相关的配置；优先 Git、平台配置和现有授权记录，不建 CM 数据库。配置文档和实际生效状态分别核验；模型别名、滚动分支、配置文件中“已启用”都不等于固定版本或真实使用。秘密值禁止写入 Git/Issue/报告。

## 2. 变更控制

C 可修改合同允许的实现、PLAN、适用产品配置与测试，不得自行改冻结 oracle、强制 workflow/Ruleset、共享环境、接口或预算。GC 组织实际影响分析，QA 核验验收逻辑、权限及配置漂移。需要新授权的质量门、运行配置或产品合同变更：提出 CR，记录旧/新版本、差异、原因、受影响 WP/证据、风险、明确审批、验证和 rollback，批准后才执行。常规受委托变更不新增审批。控制面/质量门变更与普通产品修复分开评审；不为获得 green check 降低必需行为。

新 head/base、工具链、fixture、依赖、CI、权限或有效配置变化时检查证据是否受影响；仅在现行规则允许且明确未受影响时复用旧结果，必须重验的不得复用。若发现未授权 drift，停止受影响交付、保留原基线及证据、查明差异，按授权修复或 CR。禁止 blanket requalification 或自动升级生产 runtime。

## 3. 发布对象与范围

组件 candidate、QA accepted candidate、merge-ready、实际 merged/integrated revision、qualified artifact、published/deployed release、release accepted 是不同事实。不是每个 WP 都需要版本号或发布；非代码交付按合同验收。跨包集成可以是独立 WP，由 C 自主实施；GC 组织集成和发布前沿，QA 检查集成后的真实产品。

Release Plan：
- Release ID/type、适用产品授权、目标分支/环境与版本、included WP/accepted exact SHA、明确排除项和依赖；
- 集成 WP/责任、最终 artifact/source/provenance、必要 SHA-256/byte length 等；实际 CI、QA、bot dispositions、release-level AC；
- 已批准性能、安全、兼容性及真实消费者场景的验收；数据迁移、资产许可、文档/关联仓库、恢复方案；
- 残余风险与批准、release notes、确切 merge/freeze/publish/deploy authority、验证发布结果的 smoke/验收方法。

## 4. Release Gate

| ID | 判定 |
| --- | --- |
| REL-01 | 纳入的实际 WP revision/依赖/验收满足发布合同，无未授权范围扩张 |
| REL-02 | 真实集成结果和适用完整云端 CI、独立 QA、按 OD-F02 处置实质发现及适用结构性评审收口满足 |
| REL-03 | 产物来源、版本、摘要/长度与实际验收相符；需要 immutable artifact 时冻结并使用同一产物 |
| REL-04 | 安全、性能、兼容、迁移、许可、文档、回退准备满足适用要求 |
| REL-05 | 实际目标、准入及授权明确；不得直接 push main 或绕过规则 |
| REL-06 | 实际发布后目标/版本/产物与 smoke 验收、收尾回执完整 |

Suntory 产品默认 `dev` 开发、`main` 仅 PR 交付；Round 2 特定 canonical candidate refs 按明确授权例外。PoC digest freeze 及 L1–L5/Wave gates 以 `#15` 真实授权为准，本章不改任何旧冻结摘要或授权。按 **`FN-03` / `FN-04`**：必须严格区分**设计验收、PR 证据、仓库分支准入与实际运行验收**四者；受 Ruleset `28763418`（Frozen Research Refs，ACTIVE，`bypass_actors` 为空，覆盖 `audit-and-analysis`）保护的引用不可假定管理员可绕过，任何归档位置选择或受保护 ref 更新均需另行显式 Owner 授权（比较方案见章 12 §5），不得擅自修改 Ruleset 或尝试合并受保护分支。需要 freeze/publish/promote 时绑定经过验收的真实不可变产物，不以重新构建但未重验的产物替换；目标或摘要变更触发适用重验。

## 5. 三层回退边界（`RB-01`）与发布失败处置

必须严格区分三类回退，优先隔离受影响范围与安全恢复，**禁止因编排或配置问题自动回退已合法接受的产品成果**：
- **Skill 回退**：恢复已记录的旧版 Skill 内容/digest 与 Agent 绑定，不影响在途产品代码或已接受交付。
- **配置/工作流回退**：在确认旧/新 writer 静默与回滚权限后，隔离受影响 V3 工作流/配置并恢复已验证的旧配置快照（见章 11 §6），不强删共享资源。
- **产品回退/修复**：产品本身缺陷走常规产品 CR、修复 PR 或经批准的产品回退方案；不可逆迁移、数据删除或跨边界动作不得擅自执行。

恢复后核验实际结果，不将 release 失败自动宣称所有已验收组件失效；需要新缺陷 WP/CR 时建立关联，保留历史事实。状态、依赖和清理按章 06–07 收敛。没有新的 Release Manager 或额外 release stage 默认启动。
