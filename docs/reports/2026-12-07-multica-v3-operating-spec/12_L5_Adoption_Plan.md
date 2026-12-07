# 12 — Suntory L5 真实工作包接入与五批次实施计划（PLAN Candidate）

> **性质说明**：本章是正式候选 Implementation PLAN（与章 11 原生映射及 `templates/Configuration_Manifest.yaml` 交叉引用），**不是已生效的部署脚本、执行释放或 L5 产品授权**。[OD-F01–07](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7485691698) 与[澄清](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7486002587)规定按批次的条件实施授权。满足实际前置门禁后继续，重大范围变化仍须授权。

## 1. V3 规范、冻结产品合同与独立执行授权

章 00–11 的 V3 规范候选定义采纳边界，本章是 PLAN 候选。冻结产品合同以本节所列 Git SHA 为准。下列记录是 **2026-12-07 SGT 历史快照**；[Issue #15](https://github.com/Skyline-Gazer/Suntory/issues/15) 是独立产品执行授权的实时记录。普通进展不触发 V3 修订；仅实质改变 V3 规范、可行性或权限边界的变化进入 V3 变更流程。

- **历史产品授权记录（[#15#issuecomment-7474209721](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7474209721)、[#7474831807](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7474831807)、[#7476243723](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7476243723)、[#7476323335](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7476323335)）**：
  - `GATE-OWNER-OVERALL-POC-ACCEPTANCE`（Overall Shared PoC Acceptance）已记录完成（`poc.9.tgz` / `poc.10.tgz`，PR `#95` + Track A PR `#96`）。
  - `SPEC_FREEZE / Gate B` 与 `PLAN_FREEZE` 已记录锁定于 [PR #67](https://github.com/Skyline-Gazer/Suntory/pull/67) HEAD `75e2350a23ff10fd765d4845882fe490d080a7d6`（base `audit-and-analysis` `2d3be761df75c10dbc72c2dbb0c8573941d47c70`；PR `#67` 仍 OPEN 未合并，因 Ruleset `28763418` 限制 ref 更新返回 HTTP 405 且 `bypass_actors` 为空——不得假定管理员可绕过）：
    - [L5 Product SPEC (Raw @ 75e2350a)](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/75e2350a23ff10fd765d4845882fe490d080a7d6/docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md)
    - [L5 Implementation PLAN (Raw @ 75e2350a)](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/75e2350a23ff10fd765d4845882fe490d080a7d6/docs/specs/2026-12-06-l5-implementation-readiness/02-draft-implementation-plan.md)
    - [First-Stage Coding Packages (Raw @ 75e2350a)](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/75e2350a23ff10fd765d4845882fe490d080a7d6/docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md)
  - `Wave 1A` 与 `Wave 1B` 条件推进：`#7474831807` 已记录 5 个 Wave 1A 产品 PR（`L5-WP-01/02/03/04/06`）指向 `dev`；`#7476243723` 与 `#7476323335` 已记录 Owner 授权 Wave 1A 并行收口、独立复审与集成验证、全部门禁通过后有条件合入 `dev` 以及 Wave 1A 验收后有条件释放 Wave 1B 编码；`L5-WP-05` 仍待 `#6` 资产最终选择。**派发/授权记录本身不等于实际活跃 Run 证明**，实际在途 Run/PR 须实时读回确认。
  - [Owner 补充授权 #7478006953](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7478006953)：授权 WP-06 在其唯一写范围内补齐冻结检查的云端实际执行；允许各包在范围内最小化补充工程文档/测试助手并协调共享写入。WP-05 可继续资产盘点，#6 Owner 批准替换集后可执行并在门禁通过后合入 `dev`。Wave 1A 验收与冻结依赖实际交付后，WP-07→08→09→10 可依冻结 DAG 有条件执行和合入，WP-07 仍须 WP-04/05 实际交付。合格未保护任务分支的清理仅限验收与终态读回后，保全证据并验证预期 tip 等 OD-05 条件；无法安全条件删除则保留。补充授权的其余边界与停止条件以原文为准；V3 不重新授予权限，不从授权推断活动 Run。
- **历史快照保留**：PR `#67` 早期快照 `5feae622`、`933271a1a`、`d6dbb081`；`#15` 历史决策 [OD-41..47 #7456489450](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7456489450)、[L4 D/B/C #7468573713](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7468573713)、[W6B 冻结 #7468943277](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7468943277)、[L4 交接 #7469344324](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7469344324)、[L5 准备 #7469491946](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7469491946)。

**产品与 V3 边界（`MG-01` / `MG-02`）**：V3 采纳取决于 V3 自身后续部署授权 **AND** 实际合格、无在途冲突的产品工作包；产品进度不以 V3 验收为前提。禁止因 V3 取消、重复、重冻或抢占 `#15` 正在执行的工作包；已运行的任务、既有合同与合法交付保持原授权不变，不强制大爆炸迁移。

## 2. 接入方式：复用现有真实 WP（PR `#67 @ 75e2350a` 共 13 个工作包），不制造实验任务

| 现有 WP | 原规划 | V3 接入复核重点（不是新产品要求；已在途 Wave 1A 包按 `#15` 继续，不抢占） |
| --- | --- | --- |
| L5-WP-01 | security/tooling | 独立安全 QA 能力、实际 escaping/containment 负向验证和接口供下游使用；精确 writer |
| L5-WP-02 | PlantUML default-off/local-only | 示意单 PR 轻量包（当前已列入 `#15` Wave 1A 派发，V3 不重复派发）；真实构建和外部服务禁止、禁用态、其他渲染回归、配套文档 |
| L5-WP-03 | optional defaults | 禁用态真实产物/网络/DOM；与配置/资产/布局下游语义边界 |
| L5-WP-04 | base path/robots | base/subpath 真实构建输出、RSS/Atom/URL helper、不可宣称未拥有的集成路径已完成 |
| L5-WP-05 | asset provenance | 在该快照中等待 `#6` 合规替换资产批准；与 WP07/09 共享 provenance、lqips 生成文件需排序和确认 writer，不能以“之后 rebase”代替冲突控制 |
| L5-WP-06 | CI/E2E/a11y | #53 及最新 D router；独立质量门变更授权、可信验收 oracle、实际 CI check/context；不能从旧 Swup/ClientRouter 假设生成最终条件 |
| L5-WP-07..10 | 顺序 trim | 保留既有 hub/shared file 顺序、WP01 等前置；删除范围与许可/安全、配套文档、共享依赖及真实集成 |
| L5-WP-11A/B/C | Stage-2 architecture/router/perf | 依赖 `L5-WP-10` 与适用 Stage-2 释放（Overall Shared PoC Acceptance 与 Track A `PR #96` 已记录于 `#7474209721`）；`11A`（内容/Feed/附件）与 `11B`（CSS `@view-transition`/Swup 退场/`RH-28` a11y）写范围互斥可并行 Wave 2A，`11C`（性能基线 B + `ICR-OD-08=C` 缓存门禁）作为 Wave 2B 收敛门在 `11A`/`11B` 后串行执行，随后衔接 `suntory-theme` 打包与 `#24` 消费者验收 |

不假定表中候选可直接由 V3 接管。实际采纳前须重读最新 PR `#67`、`#15`、`dev`、在途运行/PR、配套 docs 仓库、真实路径和验收要求，仅选取未在途且获双授权的合格包；只补 V3 必要字段/缺陷，禁止为 V3 重新规划或干扰已批准功能。原 WP 数量和路径可能随合法修订改变；不得用历史 “50 disjoint paths” 代替重新核验。若共享文档/生成文件/CI 未在 allowlist，先处理所有权和合法 scope，不隐式扩权。

## 3. 代表性工作包走查（示意性文档设计验证，非执行合同或派发）

按真实风险分级示意三类代表性 L5 工作包的最小充分交付路径（**纯示意，不构成 V3 派发，亦不抢占 `#15` 已派发 Wave 1A 任务**）：

1. **常规单 PR 包示意 — `L5-WP-02`（PlantUML 默认关闭/禁止外部服务，Tier 1 轻量默认）**：固定依据为 [产品 SPEC 的 F-40 / OD-REM-05 与 Optional Contract](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/75e2350a23ff10fd765d4845882fe490d080a7d6/docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md) 和同 SHA [工作包的 L5-WP-02 节](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/75e2350a23ff10fd765d4845882fe490d080a7d6/docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md)。示意 REQ→AC：F-40 默认关闭 → 真实构建保留高亮且无 PlantUML 外部 URL、DOM 或脚本副作用；F-40 外部服务禁令 → 启用并指定远端 URL 必须拒绝且报 `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN`；OD-REM-05 → 启用且无本地渲染器时必须拒绝且报 `PLANTUML_LOCAL_RENDERER_UNAVAILABLE`。保留固定包的 Mermaid/KaTeX 回归与配套文档条件。实施须使用该固定合同，绑定 1 个规范 Issue 与 1 个 Multica task、1 个 PR；C 自主完成 PLAN、云端 TDD Red→Green、构建验证与 bot 收口；独立 QA 核验 diff、云端 CI 与 `dist/` 产物并留评回执；GC 完成授权合并与收尾，**无需单独创建 `ACCEPTANCE.yaml` / `EVIDENCE.yaml` / 外部 `PLAN.md`**。因 `WP-02` 已在 `#15` Wave 1A 派发中，Batch IV 实际接入时须按现状选择其他未在途合格包；无合格包则保持待命，不启动人为任务。
2. **跨包共享写依赖示意 — `L5-WP-05`（#6 资产来源，快照时待批）+ `L5-WP-07`（Gallery 裁剪，Tier 1 + 串行写控制）**：两者共享 `src/constants/lqips.json` 与 `docs/asset-provenance.md`；GC 在 G0 强制串行化所有权并以前包真实已接受 SHA 为后包基线，拒绝“先并行再 rebase”；各自沿用轻量合同与原生 PR/CI/QA 证据，通过 G5a→终态转换→G5b 避免关闭循环。
3. **高风险架构/集成交付示意 — `L5-WP-11A` / `L5-WP-11B` / `L5-WP-11C`（Stage-2 内容身份、Router D、性能基线 B + 增量缓存 C，Tier 2 正式交付）**：依据 PR `#67 @ 75e2350a` 写范围互斥拓扑，在 `L5-WP-10` 与适用 Stage-2 授权满足后，`11A` 与 `11B` 可在 Wave 2A 并行，`11C` 在 Wave 2B 等待两者收敛后执行并验证 `Performance_Budget=B` 与 `ICR-OD-08=C`，随后衔接 `suntory-theme` 打包、`REL-01..06` 不可变产物摘要（SHA-256/bytes/SRI）与 `#24` 清洁消费者 `npm`/`pnpm` 独立 QA 验收。

具体 fixture、断言、错误码、构建/CI 命令和路径必须来自最终批准合同，本节走查不是执行授权。

## 4. 五批次正式实施计划（`IM-01` / `IM-02` — 候选 PLAN，未授权执行）

不新增额外研究、W0 资格阶段或合成 Benchmark；各批次按 OD-F05 的已授权范围及实际前置门禁启动，严禁覆盖或干扰在途产品工作（`MG-01` / `MG-02`）：

| 批次 | 目标与前置依赖 | 范围/排除与责任角色 | 机制与交付物（位置） | 授权与可观察验收证据 | 暂停/回滚条件与在途影响 |
| --- | --- | --- | --- | --- | --- |
| **Batch I：最终 SPEC 收敛与独立复审** | 以已接受的 Commit 10 为基线，补齐 OD-F02 规范并完成精确 head 独立 delta QA | 仅 #97 既有 20 路径；文档作者与独立非作者 QA 分离 | 精确候选、Raw 索引、独立回执与耐久归档指针 | OD-F03/04 条件授权：无实质缺陷、适用门禁通过后冻结并按 §5.4 选项 A 分别留存 #97/#67 | 实质缺陷或必要证据缺失阻塞相应范围；提供商状态按 OD-F02；完成冻结留存才进入 Batch II |
| **Batch II：工程资产制作** *(OD-F05 条件授权)* | Batch I 后须 Owner 冻结与批准归档和资产路线 | 准备三份 Role Skill 与三份 Agent Instructions；写范围和独立角色见 §4.1 | 仅 §4.1 七条路径，现有冻结模板按 SHA 引用 | 验收精确 SHA、路径、摘要、来源与独立 QA；Owner 按适用规则准入 | 冲突或越权即暂停；保留既有版本并按 §4.1 回滚；对产品无影响 |
| **Batch III：原生预检与隔离配置** *(OD-F05 条件授权)* | 实机只读核验 Multica/Harness/DevBox/GitHub 现状并建立可回滚隔离配置；依赖 Batch II 验收 | 只读实机版本/`--help`/状态 ID/触发语义/权限/共享 workflow 影响/ext4 路由，填写 `Configuration_Manifest.yaml` 能力矩阵（`NATIVE_VERIFIED`/`NATIVE_UNVERIFIED`/`SKILL_CONTROLLED`/`MANUAL`/`DEFERRED`）；**排除**改动活跃旧任务或全局共享配置；责任：GC + 独立复核 | 原生能力优先，不可用项采用安全人工替代（不建新服务）；变更前保存旧配置与回滚快照 | OD-F05 在 Batch II 验收后生效；验收：旧配置快照、隔离绑定读回、无自动提前 Done 冲突、未知项仍标 `NOT_VERIFIED` | 若仅支持全局破坏性修改或触发语义不安全则 fail closed 保留人工路线；回滚按 `RB-01` 恢复旧配置；对在途任务零干扰；**下一步释放**：按 OD-F05 的隔离部署授权 **AND** 存在独立授权且无冲突的产品 WP |
| **Batch IV：首个合格真实 WP 接入** *(未来部署 + 产品双授权)* | 在真实合格 WP 上完成端到端运行验证；依赖 Batch III 通过 + 实际无冲突已授权 WP（不绑死历史特定 WP） | 选取未在途、范围与依赖清晰的单个真实 WP；**排除**抢占已在途 Wave 1A 任务、合成 Benchmark 或额外 W0；责任：GC 派发 + C 自治 + 独立 QA | 单一已验证启动路径 + Skill `BOUND`/`DELIVERED`/`APPLIED` 实证 + 原生 PR/CI/Bot/QA + `G5a`/`G5b` 收尾 | 须 V3 部署授权与该 WP 独立产品授权同时具备；验收：见 §5 运行验收映射（映射既有 `V3-01..16` / `RV-01..36`）；无合格 WP 时保持待命不阻断产品 | 误启动/双 writer/失独立 QA 立即隔离并按 `RB-01` 回退 Skill/配置（不回退已接受产品）；**下一步释放**：Batch IV 实证验收、共享触发安全验证与 #15 独立授权 |
| **Batch V：后续渐进扩围** *(未来授权)* | 按证据逐步扩展到后续合格真实 WP；依赖 Batch IV 实证与已验证的共享触发安全性 | 复用原有任务/合同，按包逐步接入；**排除**批量重写历史任务、新建指标/监控服务；责任：GC + C + 独立 QA | 既有 Issue/PR/Progress/Case Study `#28` 增量记录 | OD-F05 条件授权与 #15 独立产品授权均须满足；验收：持续满足 `AC-01` 运行验收与 `AC-02` 效率观察 | 异常仅隔离受影响路线；已接受产品按常规产品 CR/修复处理 |

### 4.1 Batch II 资产来源与准入（提案）

- **基线与目标**：在 `Skyline-Gazer/Suntory` OD-F05 条件授权的 `refs/heads/governance/multica-v3` 保存资产源。首版仅提交下列七条路径，拟采用独立 assets-only 根树，避免从纯文档提交继承过程文档树或从产品分支继承产品代码。内容来源为 Owner 最终批准冻结并持久保留的 #97 **完整 Git SHA**，由未来授权记录填入，未冻结候选无需替换为假定 SHA。README 以该 SHA/路径引用六份已有冻结模板及适用规则，无模板复制。
- **治理边界**：`rules/project-rules.md` §13 将 SPEC、PLAN、验证和长期证据留在 `audit-and-analysis` 工作流。该资产 ref 仅保存可审查的资产源和引用/摘要清单；保持 #97 / #67 各自的冻结提交与 §5.4 归档路径独立。未来创建前只读复查该 ref 的覆盖规则、准入和可达性；若专用长期分支不获准，保留 §5.4 选项 A 的 #97 冻结归档，另向 Owner 提案使用独立、仅存资产源的 `Skyline-Gazer/Suntory-Multica-Governance`，同一七路径与独立准入条件。现有授权覆盖首选路线；备选路线须另行批准。
- **七条路径**：
  - `multica-v3/skills/general-contractor/SKILL.md`
  - `multica-v3/skills/contractor/SKILL.md`
  - `multica-v3/skills/supervisor/SKILL.md`
  - `multica-v3/instructions/general-contractor.md`
  - `multica-v3/instructions/contractor.md`
  - `multica-v3/instructions/supervisor.md`
  - `multica-v3/README.md`
- **作者、验收与准入**：指定唯一资产作者，仅可在候选 PR 源分支更新该七路径。独立非作者 QA 只读核验不同角色、固定来源、模板引用与摘要，按实际候选 SHA 留回执。按 OD-F05 在验证目标保护、适用门禁及独立 QA 后初始化目标 ref 并受控准入，后续使用须满足相应批次门禁；变更 Ruleset、CI、产品和实机配置不属 Batch II。
- **版本及回滚**：用资产 commit SHA 和逐文件 SHA-256 标识版本。README 记录六个资产文件的摘要；外部准入回执记录完整 commit 与包含 README 的七文件摘要，避免自引用。变更后在新 SHA 重算并复审。未准入即停止候选；已准入则由 Owner 经同等审查恢复上一批准 SHA/digest 的消费指针或提交常规回退 PR，保留已验版本可达。实机绑定回退另依 §5.3 的独立授权。

## 5. 运行验收（`AC-01`）、效率观察（`AC-02`）、回滚（`RB-01`）与归档准入选项（`FN-04`）

### 5.1 真实 WP 运行验收映射（`AC-01` — 复用 `V3-01..16` / `RV-01..36`，不建并行门禁）

14 项运行观察直接映射至既有标准（若真实交付中未发生中断、拒收或模糊启动，**不得伪造实证 PASS 或向生产注入故障**，改用设计/静态/隔离证据并如实标注剩余 `NOT_VERIFIED` 及是否阻塞安全采纳；必要安全谓词始终 fail closed）：
1. 单一可追责 WP（`V3-02`）→ 派发与写范围回执（GC/QA）
2. 自主 PLAN/修复无外层微管理（`V3-02`/`RV-05`）→ PR 历史与无冗余外部派发记录（QA）
3. Skill `BOUND`/`DELIVERED`/`APPLIED`（`V3-11`/`SK-05`）→ 绑定读回、Run 注入与执行使用证据（GC/QA）
4. 无重复 Run/双 writer（`V3-12`/`RV-16`/`RV-17`）→ Run 列表与单一启动读回，加章 05 §4 适用的进程、worktree 所有权或隔离实测证据；缺少旧 writer 静默或隔离证据时，双 writer 排除保持 `NOT_VERIFIED`（GC/QA）
5. 适用云端 TDD Red→Green（`V3-03`/`RV-08`）→ 按时间顺序的精确 revision 云端 CI 日志（QA）
6. 实际自动评审发现处置（`V3-03`/`RV-09`、OD-F02）→ 实质处置、适用线程收口及实际提供商状态（QA）
7. 独立非作者精确候选 QA（`V3-03`/`V3-05`/`RV-10`/`RV-12`）→ 独立身份 QA 回执（QA/GC）
8. 无冗余 Owner 常规审批（`V3-04`/`DOA-02`）→ 仅在保留决策点触发 Owner 介入（GC）
9. 安全等待/恢复或真实阻塞（`V3-12`/`RV-18`/`RV-26`）→ 中断/额度等待或静态隔离证据（GC/QA）
10. 真实进度汇报（`V3-09`/`RV-27`）→ 快照口径与无虚构百分比（GC）
11. 安全清理与宿主配额保护（`V3-08`/`V3-14`/`RV-19`）→ `CL-01..06` 回执与 ext4/store 核验（GC/QA）
12. Issue/PR/Multica/可选 Project 收敛（`V3-10`/`RV-29`/`RV-30`/`RV-36`）→ `G5a`/`G5b` 读回（GC/QA）
13. 对在途产品零未授权干扰（`V3-02`/`V3-15`/`RV-17`/`MG-02`）→ `#15` 在途分支与任务未受影响核验（GC）
14. 无多余基础设施（`V3-12`/`V3-15`/`NW-04`/`PF-01`）→ 独立 QA 比对批准前与实际启用后的架构、服务/进程、计划任务、GitHub 工作流与 Multica 配置清单，核验没有未经授权新增的常驻监控、同步、恢复、调度或指标服务；缺实际读回标 `NOT_VERIFIED`。

### 5.2 管理效率观察（`AC-02`）

仅复用现有 GitHub/Multica 证据观察：每 WP 外层派发次数、Owner/GC 介入次数、重复 Run/任务数、重复返工轮次、实际交付耗时、已知资源/费用与遗留清理欠账；明确样本范围与分母、区分已观测与缺失数据；**不新建指标服务、不设 SLA、不宣称未实测的节省百分比**。

### 5.3 三层回滚边界（`RB-01`）

- **Skill 回滚**：触发=Skill 漂移/误导；动作=恢复已记录旧版 Skill digest 与绑定；已加载撤回版本的 Run 先保全 checkpoint 并核验停止或隔离；验证=实际绑定读回，且仅在获授权的新 Run 读回恢复版本注入后续作（章 11 §6）。
- **配置/工作流回滚**：触发=误启动/双 writer/触发语义异常；动作=确认静默与权限后隔离 V3 配置并恢复快照（章 11 §6）；验证=旧配置与活跃 Run/状态读回。
- **产品回退**：触发=产品自身缺陷；动作=走常规产品 CR/修复 PR 或批准回退；**禁止因编排故障回退已合法接受的产品成果**。

### 5.4 仓库准入与归档选项比较（`FN-04` — 同时覆盖 PR `#97` 与 PR `#67`，本轮不执行任何变更）

当前 Ruleset `28763418`（`Suntory Verified - Frozen Research Refs`）为 `ACTIVE`，覆盖 `refs/heads/audit-and-analysis`，启用 `update`/`non_fast_forward`/`deletion` 限制且 **`bypass_actors: []`（为空）**，PR `#67` 合并尝试已返回 HTTP 405；**不得假定仓库管理员可在当前 Ruleset 下直接合并，亦不得将孤立的固定 SHA 单独等同于持久化保留引用保证**。选项比较如下，OD-F04 已选择 A：
- **选项 A（保留冻结 `audit-and-analysis` + 另行授权归档路径）**：保持 `audit-and-analysis` 与 Ruleset `28763418` 原样不变，将经批准的最终 SHA（如 `#97` 与 `#67`）通过另行授权的专用治理分支/归档 tag 持久固定引用。优点：零改动现有冻结研究保护、无 Ruleset 放宽风险、可达性由受控 ref 保证、回滚只需切换治理指针；代价：治理档案与旧 `audit-and-analysis` 分离，需在入口文档注明新权威指针。
- **选项 B（另行显式授权受控更新 `audit-and-analysis`）**：在 Owner 单独审批并记录临时最小范围规则调整与事后恢复回读的前提下，将已通过全部门禁的 `#97`/`#67` 合入 `audit-and-analysis` 后立即恢复严格锁定。优点：保持单一文档分支连续性；代价：涉及受保护 Ruleset 变更窗口，必须严格执行独立授权、操作审计与恢复验证。

**设计验收 ≠ 合并许可**：OD-F04 已选择选项 A。仅在核实实际保护与可达性后分别耐久留存最终冻结 V3 与已冻结 #67；禁止合并至冻结基线、变更 Ruleset 或改写历史。
