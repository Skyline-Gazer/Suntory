# 13 — 复审、需求追溯与批准条件

## 1. 16 项规范全量映射

| 原编号 | 主题 | 规范章节 | 验证/产物 |
| --- | --- | --- | --- |
| V3-01 | SPEC Authoring | 03 | SPEC / REQ-ID / 独立合同复核 |
| V3-02 | WP Schema | 03, 06 | WP-ID/owner/scope/deps/binding |
| V3-03 | ATDD Acceptance | 04 | AC/fixture/oracle/CI/QA |
| V3-04 | DoR | 03, 04 | DOR-01..07/G0 |
| V3-05 | DoD | 04, 07 | G1..5/accepted/closeout |
| V3-06 | Change Request | 02, 09 | CR/authority/revision/reverification |
| V3-07 | Delivery Evidence | 04–07 | EVIDENCE/QA/merge/closeout receipts |
| V3-08 | Cleanup | 07 | CL-01..06 |
| V3-09 | Progress Reporting | 06, 08 | project delta/snapshot |
| V3-10 | Work Tracking | 06, 11 | Issue/Project/task/PR mapping |
| V3-11 | Role Skills | 10, 11 | 3 role content/actual packages after review |
| V3-12 | Native Workflow | 05, 11 | actual mapping/config manifest/rollback |
| V3-13 | Risk | 08 | risk/incident/mitigation/decision |
| V3-14 | Resource | 08, 07 | authorized envelope/usage/release |
| V3-15 | Configuration | 09, 11 | baseline/change/drift/readback |
| V3-16 | Release | 09, 12 | REL-01..06/actual release receipt |

每项有章节及验收证据定义，不表示已实现或所有 runtime 能力已验证。新资产作为同一治理方案评审，未授权不自动生效。

### 1.1 全部 34 项收敛决策 + `OD-V3-01`–`OD-V3-05` 追溯表

| 决策组 | ID | 落地章节 | 关联既有 V3/RV | 验证方式 |
| --- | --- | --- | --- | --- |
| 先前 OD | `OD-V3-01` / `02` / `03` / `04` / `05` | 00, 02, 03, 05, 06, 08, 11 | V3-01,04,10,12,13,14 / RV-16,18,32,34 | 规范审查 + 独立 QA + 未来 Batch III/IV 实证 |
| Round 1 (9) | `WP-01` / `WP-02` / `WP-03` | 03, 04, 12 | V3-01,02,04 / RV-01,05,33,34 | 合同粒度/分层/自治条款审查 + 走查 |
| Round 1 (9) | `DOA-01` / `DOA-02` | 02, 04, 05, 06 | V3-04,05,06 / RV-10,13,28,32 | A0–A3 独立域与阶段预授权边界核验 |
| Round 1 (9) | `DEF-01` / `DEF-02` | 05, 08 | V3-12,13,14 / RV-18,26 | E0–E4 升级分级与局部阻塞/等待核验 |
| Round 1 (9) | `CR-01` / `CR-02` | 02, 03, 04, 09 | V3-06,15 / RV-06,11,12 | 缺陷 vs 规范变更及 oracle 保护核验 |
| Round 2 (11) | `SK-01` / `SK-02` / `SK-03` / `SK-04` / `SK-05` | 00, 10, 11, 12 | V3-11,15 / RV-23,28 | 六层职责/三角色 Skill/渐进披露/三态核验（运行态 `NOT_VERIFIED`） |
| Round 2 (11) | `PA-01` | 10 | V3-11 / RV-01 | pstack/PyBot/Legion 选择性适配与许可检查 |
| Round 2 (11) | `NW-01` / `NW-02` / `NW-03` / `NW-04` | 05, 06, 11, 12 | V3-10,12 / RV-14,16,23,29,30,36 | 原生最小工作流/单一启动/GitHub 读集成/无常驻服务 |
| Round 2 (11) | `IM-01` | 00, 11, 12 | V3-16 / RV-24 | 真实 WP 验证，无合成 Benchmark/W0 |
| Final (14) | `PF-01` / `PF-02` | 00, 03, 08, 12 | V3-01,02,13,14 / RV-34 | Suntory Profile 与风险分级默认轻量 |
| Final (14) | `TR-01` / `TR-02` | 00, 03, 04, templates | V3-04,05,07 / RV-29,31 | 保留 14 章/6 模板与 G0–G5b 逻辑谓词 |
| Final (14) | `MG-01` / `MG-02` | 00, 01, 12 | V3-16 / RV-24 | 按包渐进采纳，保护 `#15` 在途产品工作 |
| Final (14) | `IM-02` | 11, 12 | V3-12,16 | 五批次候选实施 PLAN 完整性与锁定边界 |
| Final (14) | `AC-01` / `AC-02` | 08, 12 | V3-01..16 / RV-01..36 | 14 项运行观察复用既有标准 + 无指标服务/无虚构节省 |
| Final (14) | `RB-01` | 07, 09, 11, 12 | V3-08,12,15,16 | Skill / 配置 / 产品三层独立回滚边界 |
| Final (14) | `FN-01` / `FN-02` / `FN-03` / `FN-04` | 00, 01, 04, 09, 12, 13 | V3-03,05,15,16 / RV-09,13,35 | 基线 `d9065ee1` 历史区分、纯文档 Vercel N/A 边界与 Ruleset `28763418` 准入选项 |

## 2. 独立复审的反例矩阵（设计检查，不是新 Benchmark）

| RV-ID | 反例 | 设计必须给出的正确结果 |
| --- | --- | --- |
| RV-01 | 分包启动 20 个内部 worker | 数量本身不拒绝；只核对合同、资源、安全/所有权 |
| RV-02 | SPEC 有 MUST 无独立 AC | G0 不通过 |
| RV-03 | 合同已冻结，上游实际产物未验收 | 不发包，独立 WP 继续 |
| RV-04 | 两包路径不同却共享接口/生成文件 | 检查语义/资源依赖，冲突先解决 |
| RV-05 | Agent 自改 PLAN 后符合 SPEC | 不需普通 PLAN 复审 |
| RV-06 | 分包改 oracle 接受错误输出 | G2/G3 拒绝；独立冻结验收源，CR |
| RV-07 | helper 全绿但真实路由 404 | 必要 runtime AC FAIL，不接受 |
| RV-08 | TDD Red 只是缺依赖 | 无效 Red，不能声称覆盖 |
| RV-09 | bot green 但有实质未处理评论 | 不接受；逐项复核 |
| RV-10 | QA 为作者内部 child session | 仅 QC，不满足独立 QA |
| RV-11 | QA 对合同外功能拒收 | 转 CR；真实现行规则违反仍可拒收 |
| RV-12 | CI/QA 通过后 candidate/head/base 漂移 | 影响分析、必要重验，G4 精确 head |
| RV-13 | GitHub mergeable=true 或 QA ACCEPT | 不是实际 merge/DoD/授权 |
| RV-14 | 多 PR 之一合并、Project auto-Done | 不关闭整体 WP，纠正状态 |
| RV-15 | failed run 但已有完整 accepted artifact | 核验并收尾，不重作 |
| RV-16 | 重放同一事件、行政 comment、模糊启动回执或失败回退 `todo` | 不重复启动；单一启动路径，模糊启动须先核查 active/queued runs 与所有权后再决定是否一次有界重试，不确定则阻塞；失败回退 `todo` 依托原生事件或 GC 按需对账恢复并在重启前确认零活跃 Run（`NW-02`/`OD-V3-04`） |
| RV-17 | 旧 writer 不确定但 active_task 为空 | 不改派，核验实际隔离/授权 |
| RV-18 | 共享订阅额度用完 | 不声称同池 fallback；checkpoint、安全恢复 |
| RV-19 | archive tag 未证实受保护/dirty worktree | 保留原 ref，不删除；必要授权 |
| RV-20 | 已验收但无关可延期清理欠账 | 记录责任，不阻塞无关 WP；必需收尾未完不能 Done |
| RV-21 | 批准残余风险但强制安全测试 FAIL | 不能视作 PASS |
| RV-22 | 冻结产物重建摘要变化 | 触发适用重验/授权，不继承 freeze |
| RV-23 | 官方 docs 有功能但 installed semantics 未知 | 不猜配置；实际部署时核验，安全阻塞仅影响路线 |
| RV-24 | L4 W6B–W7 release 被当成 L5 release | 拒绝提前产品启动 |
| RV-25 | 历史 #67 草案使用未决 router/cache | 依据最新 D/B/C 修订，不能代替正式冻结 |
| RV-26 | 发现同一个外部 blocker 多次 | 有证据的 bounded recovery 或明确阻塞，不增加细粒度协调 |
| RV-27 | 报告只有自报 90% 或旧状态 | 不接受数字；准确统计/证据/unknown |
| RV-28 | 设计要求弱化现有 AGENTS.md | 拒绝；单独合法修订与授权才可能生效 |
| RV-29 | G5 要求已 Done，而 Done 要求 G5 完成 | G5a 转换前核验（`CL-01..04`/`CL-06` + 转换前健全性）→ 合法关闭 → G5b 终态回读（`CL-05`），消除循环；不预要求下游 Run 启动 |
| RV-30 | Issue 关闭成功、Project/Multica 同步失败 | 保留真实部分状态与 `ACCEPTED_PENDING_CLOSEOUT` / `pending_reconciliation`，写前重读 + 安全重试缺失转换，不重开/重关 |
| RV-31 | 冻结 SPEC/ACCEPTANCE 内嵌发包回执或评审回执 | 违反合同不可变性并造成 SHA 自引用；动态/评审/派发回执必须外置至追加式外部记录（章 03/04、模板 `SPEC.md`/`ACCEPTANCE.yaml`） |
| RV-32 | 并发 Owner HOLD 或 Project 自动化在 GC 读回与写入之间变更状态 | Owner HOLD 独立于可写进度字段且具否决权；常规可逆动作按 `OD-V3-05` 写前重读中止漂移并接受有限非原子残余风险，已知 HOLD 立即停止未来动作并安全收敛；合并/发布/远端删除/跨 Harness 改派等高影响或不可逆操作须在执行边界保留可核验否决控制，否则 fail closed 交由 Owner 显式执行（章 02/06） |
| RV-33 | 可编辑 GitHub Issue 正文直接作为唯一冻结 SPEC/AC 并被修改 | 禁止以未固定 SHA 的可编辑 Issue 正文替代冻结 SPEC/AC；Tier 1 仍须绑定不可变 Git commit + 路径/章节，实质变更走 CR 与新 SHA（章 03 §5） |
| RV-34 | 将高风险/多 PR/安全敏感工作误判为 Tier 1 以跳过正式验证 | 分层基于真实风险与依赖而非 WP 编号或 PR 数；GC 不得单方面降级高风险包或豁免强制谓词，争议须升级（章 03 §5） |
| RV-35 | 将基于 `dev` 的研发文档 PR 直接改 base 至孤立分支 `audit-and-analysis` | 无共同祖先（`NO_COMMON_ANCESTOR`），禁止强行改 base 或合入无关历史；必须基于 `audit-and-analysis` 新建分支移植纯文档文件（章 00/12） |
| RV-36 | 未配置或可选 GitHub Project 视图字段缺失导致阻塞 DoD | GitHub Project 为可选/最小必要镜像视图；未配置的可选字段不阻塞 `CL-05`/DoD，仅批准政策明确要求的字段须核验收敛（章 06/07） |

*(注：同池额度耗尽对应 `RV-18`，下游 Run 非上游关闭前置对应 `RV-29`，未验证运行态对应 `RV-23`，均已保持原编号不重排。)*

复审须检查每条反例是否有清晰的跨章判定路径，必要时提出有效反例补充。此处是文档一致性验证，不要求另建运行任务模拟上述反例。实际 runtime/CI/权限验证嵌入真实合格交付。

## 3. 编制者复核与已发现的修正

| 检查 | 已处理 | 未证实/限制 |
| --- | --- | --- |
| 原 16 项覆盖 | 章节表全量映射；Cleanup、Progress、Issue/Project、Risk/Resource/Config/Release 独立定义 | 非实施证明 |
| SDD/ATDD/TDD 权责 | 分开合同、oracle、内部 PLAN、独立 QA；保留现行 mandatory TDD | 实际可信 CI oracle 尚未实现 |
| 现行 AGENTS 与安全规则 | 保留单协调人串行发包、旧 writer 隔离、改派需要实际授权；无自动 merge/delete | 未更改规则 |
| native 能力 | 回读公开官方 Workflow/Issues/Skills/providers/GitHub integration/CLI 与 OpenCode agent docs | 安装版本/真实权限、动态回原 C、无副作用转换未现场验证 |
| L5 权威 | 回读 #67 固定 HEAD 三份草案及 #15 最新 D/B/C；不将草案/旧 provisional 视为冻结 | 实际最新产品执行和最终 readiness 应由其授权负责人继续 |
| 完整收尾 | Round 1 已同步修正章 07 L24 与 `CL-01..06` 的 G5a/G5b 分界（F-03），明确 `CL-01..04`/`CL-06` 属 G5a、`CL-05` 属 G5b；明确可选 Project 字段不阻塞 DoD 及 Owner HOLD 独立权威（F-05） | 自动化/Project 实际字段未现场验证 |
| 渐进形式化与回退 | Round 1 已落实 OD-V3-01（Tier 1 轻量默认 / Tier 2 正式交付、延期双检出 CI oracle）与 OD-V3-02（有界跨 Harness Fallback 设计选项，未激活任何实际 Roster）；已移除冻结模板中的运行时回执字段（F-02）并补齐 `EVIDENCE.yaml` `verifier`/`verified_at`（F-06） | 实际 Roster/部署/Skill 绑定均未激活，运行态 `NOT_VERIFIED` |
| 最终收敛（v1.0） | 以经独立非作者 Codex QA 设计级 PASS 的 Round 1 基线 `d9065ee139bac767d210e2c7c15a6cde7bf48e88` 为起点（保留其历史 `DESIGN_REVISION_BLOCKED` 外部 PR 证据记录，不继承为最终验收），整合全部 34 项决策与 `OD-V3-01..05`，刷新 `#15 #7474209721` 与 PR `#67 @ 75e2350a` 独立产品现状，补充五批次实施 PLAN、`AC-01`/`AC-02`/`RB-01`/`FN-03`/`FN-04` 与 Ruleset `28763418` 准入比较 | 最终精确 head 仍须独立非作者 QA、适用 Bot 收口、Vercel N/A 独立核验；所有运行态与部署配置保持 `NOT_VERIFIED` |

**作者的检查不等于独立复审。** 不预填任何独立 PASS；实际 PR CI 和 bot review 结果以最终 SHA 实时回读为准。没有部署/上线证明。公开文档核验不等于代码级审计或当前运行验证。

## 4. 独立 Reviewer 任务（Neon/其他实际合格非作者路线）

只读固定候选的所有章节和模板、现行 AGENTS/quality/safety、#42 设计决策、#15 当前授权、#67 固定草案与最新必要更新、章 11 原生资料。不得直接修改产品、Multica 配置、质量门、分支或发包。优先找会导致错误交付/漏验/额外人类协调/意外执行的矛盾，不逐字美化。核验原生能力与实际版本差异；无法访问或验证的事实注明 NOT_VERIFIED。审查至少覆盖：

- 16/16 原设计要求是否完整且跨章一致；无 subagent 数量限制、无细粒度外部重派、无隐性新阶段。
- SPEC/PLAN/ATDD/TDD、QA 独立性、可信 oracle、DoR/DoD、merge/release 及证据 invalidation 是否闭环；每个 gate 是否为可客观判定的谓词。
- 现行 Owner 授权、单 writer、实际 bot 评论闭环、cloud CI、真实产品/安全/资源/变更/收尾是否无越权。
- GitHub Issue/Project/Multica 原生映射、自动 Done/意外 start、幂等/并发、恢复和回滚是否存在歧义或虚构功能。
- L5 是否复用实际包且不提前解锁，#67 stale assumptions/共享文件风险是否有明确处理；是否存在无必要的 benchmark/qualification/额外工具。
- 模板字段及术语是否匹配正文，必要内容是否可实际填写，是否有自证验收或无关行政阻塞。检查 RV-01..36 并指出未覆盖反例。

输出每章 verdict（ACCEPT / REJECT / NOT_VERIFIED）、finding ID、severity（BLOCKING / MAJOR / MINOR）、文件及行、冲突条款/原始证据、实际影响、最小修订建议、需 Owner 裁决事项；汇总 traceability 16/16、反例判定及总体裁决。阻塞/重大未解决项不能 PASS。不要在无证据时为了同意作者而通过。若明确合同/授权冲突，提出精确修订而非另设计一套体系。提交独立 review report 至 V3 #42 或本 PR（由独立 Reviewer 实际身份记录，不冒用）。原作者按意见修订文档后重新绑定 review SHA；不合并本 PR 或部署，除非实际 Owner 授权。

## 5. 尚需批准/现场确定的参数

- A. 设计冻结及分支/规则边界：设计复审通过后需 Owner 显式批准设计冻结；本方案存于 `audit-and-analysis`，任何晋升为 `dev` 权威规则或新增委托（含 OD-V3-02 实际 Fallback Roster 与额度/权限授权、合并、清理、配置）均须另行显式批准，当前全部 LOCKED。
- B. 实际 native Workflow/Project 映射、角色绑定、权限/可用路线、可信验收来源和现有 CI 实施方式：以另行授权后的现场回读选择最小方案（本轮不执行部署或运行时修改）。
- C. 具体资源 envelope、报告 cadence、保留期限及自动化重配范围：沿用已批准实际政策；未知不自行填写。
- D. V3 部署、实际 Fallback Roster 激活、真实 L5 SPEC 冻结/释放和发布：独立于本次设计复审；当前 #15 继续控制。

设计文档评审通过仅表示方案可实施，不是产品 PASS、部署 PASS 或授权上线。
