# P4-D — Residual Handoff & GitHub Reconciliation（2026-11-30）

- **Status: P4_D_REVIEW_READY**
- 分支：`research/scope-closeout-p4-d`
- Base：`422cf31e7aa0b4d5dda851062f13c31a34928b59`（Product Trim Proposal，docs-only）
- 独立 worktree：`/home/ian/workspace/Suntory-p4-d`
- 独占报告：`docs/analysis/2026-11-30-scope-closeout-p4-d.md`
- 独占证据：`docs/evidence/2026-11-30-scope-closeout-p4-d/`
- 交付 commit：`e9abac15cd66167f9c25be7cb15652799c2999a9`（evidence commit；最终 metadata commit SHA 见交付回复）
- 任务性质：docs-only 残余移交与 GitHub 只读对账；**未**创建/修改 Issue、Project、产品代码、冻结输入或其他 worktree；**未**执行 TODO、PoC、SPEC 或 implementation；**未**合并、发布、部署。
- 上游固定输入：P1 `a4d32fbb38ef3912e0ba699d801bb1c8aa32f225`；P2 `b9f1d003f7cb9b44c2b26bace13abcc5592f423a`；P3 `6185a544d21481a48a83f7d33ac9fec4012d0236`。
- P4 兄弟输入（committed frozen）：P4-A `07c263a98ae946a362e4173b0d7c3517c4811f41`；P4-B `d95bd0704225ad8d0d31b692d5af6e2b0a0b4aff`；P4-C `d9bb681d2eed125996055dd0db5d056a397333c5`。

> 本报告只做残余索引、真实职责映射、依赖/授权清单与 GitHub 同步建议。所有状态都是 handoff 状态，不是关闭：A/B/C 负责解决的 Binding Errata 保持 `PENDING_P4_RECONCILIATION`，由 P4-E 根据最终验收证据更新派生状态。

---

## 1. 输入回读

### 1.1 冻结 SHA 与报告

| 输入 | SHA / 位置 | 回读内容 |
|---|---|---|
| P1 | `a4d32fbb`，`docs/analysis/2026-11-30-scope-closeout-p1.md` + `docs/evidence/2026-11-30-scope-closeout-p1/` | 82/82 Owner scope、20 Delta、7 Research TODO、P1-D1..D4 已冻结 |
| P2 | `b9f1d003`，`docs/analysis/2026-11-30-scope-closeout-p2.md` + evidence | 112 residuals、16 E1/E2、25 OD + 8 derived、39 gates/40 dispositions、16 PoC rows、8 AUTH |
| P3 | `6185a544`，`docs/analysis/2026-11-30-scope-closeout-p3.md` + evidence | 184 Issues / 557 PRs remap、38 provisional candidates、35 SEC traceability、12 targeted targets |
| P4-A | `07c263a9` | 82 scope、20 Delta、15 OPTIONAL、8 REMOVE、E-P4A-01..10 |
| P4-B | `d95bd070` | 107 nodes / 232 edges、25 OD + 8 derived、46 decision-gate pairs、P4B-T01..T15 + MC-01..03 |
| P4-C | `d9bb681d` | P4-E-P3-01..03、107 frozen direct-defect edges / 70 records → 1 retained、36+2 candidates |
| ICR | `40b52ec3` | 25 decisions、39 G-P11 gates、Shared PoC 协议 |
| Product baseline | `9df2a1a` | 产品事实来源；P4-D 未修改 |

### 1.2 指定的 GitHub comment（完整读取）

| Issue | Comment IDs |
|---|---|
| #3 | `7273847004`（Owner Decision register）、`7278941455`（P1 residual register）、`7279694960`（P1 PASS/FREEZE） |
| #15 | `7272847730`（ICR PASS/FREEZE）、`7273858313`（Owner scope delta）、`7278942685`（P2 residual register）、`7279776008`（P2 PASS/FREEZE） |
| #4 | `7278943962`（P3 residual register）、`7279996046`（P3 FREEZE WITH BINDING ERRATA） |

另读取 P4-A/B/C 的 review/freeze comments（`7281021206`、`7281888748`、`7281085496`、`7281840741`、`7281938547`、`7282289780`）与 P1/P2/P3 复审 comments（`7278980002`、`7279588657`、`7279645379`），用于提取全部 P4 Binding Errata。逐字文本见 `github/key-comments.md`；17 个 Issue 的 128 条 comment 索引见 `github/comments-index.tsv`。

### 1.3 Issue/Project 实读

- `#3–#9`、`#15–#24` 共 17 个 Issue 全部 `OPEN`；body、labels、comments 完整读取（见 `github/issues-metadata.jsonl`）。
- Project #19「Suntory」：11 个 item、14 个字段；状态枚举 `Todo / In Progress / In Review / Done`，优先级 `P0/P1/P2`。
- 实读发现：`#16–#24` 均未加入 Project #19；Project 另有一个 2026-11-29 的草稿 item「Research: Suntory × Firefly product feature audit & alignment」，与 #3/#15 职责重叠。
- 上游：CuteLeaf/Firefly 10 个 Issue 全部 closed；PR #25 merged、PR #393 closed unmerged。上游状态不作为本产品行为证据。

---

## 2. 方法与边界

1. 只读冻结文件，不复制、不改写、不重跑 P1–P3/P4-A–C。
2. 每条保留原始 ID、原始来源、原始状态与 alias；SEC 是 112 的子集，不倒扣也不重复计数。
3. 责任 Issue 以 Issue body 的实际职责为准；P2 的 `owning_issue` 作为历史映射，逐条对照 Issue body 验证，只有 1 条提出 realignment。
4. 不新增平行台账：P4-D 是“索引中的索引”，字段只增加移交所需的状态、责任、依赖、阻断阶段、Owner 决策、关闭条件与未验证证据。
5. 所有 A/B/C errata 一律 `PENDING_P4_RECONCILIATION`；即使 A/B/C 自报 `CLOSED_P4`，P4-D 也不改写成 CLOSED。
6. GitHub 只读：没有 `gh issue edit/comment/close`、`gh project item-add/edit` 或其他写调用。

---

## 3. 统一索引统计

`unified-residual-index.tsv`：**192 行**，其中 **189 个唯一记录**（3 行是 A→C 的显式 alias，不重复计数）。

| 族 | 行数 | 唯一记录 | 说明 |
|---|---:|---:|---|
| RESIDUAL | 112 | 112 | P2 `residual-handoff.tsv` 原样保留 |
| ICR_E1E2 | 16 | 16 | 8 identity + 8 eligibility |
| OWNER_DECISION | 17 | 17 | ICR-OD-01..17；OD-01..08 已在 RESIDUAL 中，不重复 |
| DERIVED_RECORD | 8 | 8 | P2-NEW-OD-01..08；不是产品 OD |
| P4_ERRATUM | 39 | 36 | E-P4A-07/08/09 分别 alias P4-E-P3-01/02/03 |
| **合计** | **192** | **189** | 无重复 ID；alias 通过 `duplicate_of` 指向 canonical |

### 3.1 112 原始 residuals（保持 P2 分类）

| 类别 | 数量 | 备注 |
|---|---:|---|
| RH (residual) | 34 | RH-01..RH-33 + RH-33.5 |
| SEC (security) | 35 | 全部包含在 112 内，不另计 |
| C (conflict) | 8 | C-01..C-08 |
| OD (owner-decision) | 8 | OD-01..OD-08；与 25 OD 集合共用同一记录 |
| E (errata) | 9 | E1..E9（matrix-v2 errata，与 ICR-E1/E2 不同命名空间） |
| B (backlog) | 8 | B1..B8 |
| G3-U (unknown) | 10 | G3-U1..G3-U10 |
| **合计** | **112** | 与冻结 P2 逐 ID 一致 |

### 3.2 25 个产品 OD（不重复计数）

- `OD-01..OD-08`：作为 RESIDUAL 的 8 条 `owner-decision` 记录存在；`unified-residual-index.tsv` 中 `counted_in_od25=Y`，不再新增行。
- `ICR-OD-01..ICR-OD-17`：17 条独立 OWNER_DECISION 行。
- 合计 **8 + 17 = 25**；`decision-register-p4d.tsv` 另有 8 条派生记录（`counts_as_product_od=NO`），共 33 行。
- 25/25 全部 `UNAPPROVED`；8 条派生记录全部 `UNAPPROVED_NOT_A_PRODUCT_DECISION`。无任何 OD 被批准。

### 3.3 P4 Binding Errata（39 行 / 36 唯一）

| 组 | 行数 | 唯一 | 来源 | 覆盖内容 |
|---|---:|---:|---|---|
| P3_FREEZE | 3 | 3 | #4 `7279996046` | P4-E-P3-01 可复现生成；-02 可执行筛选；-03 安全证据精度 |
| P4A | 10 | 7 | #3 `7279694960`；#15 `7279776008`；#4 `7279996046` | E-P4A-01..10；07/08/09 是 P3 errata 的 alias |
| P4B | 18 | 18 | #15 `7279776008`；`7279588657`；`7281085496` | P4B-T01..15 + MC-01..03 |
| P4C | 1 | 1 | #4 `7281938547` | C-F1 严格机制重审（107→1 条 direct-defect） |
| P4E_INTEGRATION | 7 | 7 | A/B/C freeze comments | E-INT-01..07（F-37、shared_cost、46 pairs、typed key、provenance 等） |
| **合计** | **39** | **36** | — | 全部 `PENDING_P4_RECONCILIATION` |

**本轮不提前关闭任何 errata。** A/B/C 的 `abc_self_status` 与 `abc_evidence` 原样记录；P4-E 的验收条件写入 `p4e_acceptance_condition`。

### 3.4 Alias 处理

| Alias | Canonical | 处理 |
|---|---|---|
| E-P4A-07 / 08 / 09 | P4-E-P3-01 / 02 / 03 | 保留独立行，`counted_unique=N`，不重复计数 |
| OD-01..08（residual 行） | 同名 decision-register 记录 | 同一 ID 只有一行；`counted_in_od25=Y` |
| P2-NEW-OD-08 | ICR-OD-07 | `merged_into` 保留，派生记录不冒充产品 OD |
| P3 历史 Delta `D-02..D-19` | P1 `D-01..D-20` | `final-owner-delta.tsv` 与 P3 `upstream-scope-delta.tsv` 的 historical 映射保留 |
| E1..E9（matrix errata） | ICR-E1/E2 | 命名空间不同，不合并 |

---

## 4. 当前状态语义（无静默关闭）

| 集合 | 状态分布 | 结论 |
|---|---|---|
| 112 residuals | 98 `OPEN_NOT_VERIFIED` + 8 `OPEN_SCOPE_REMOVED_NOT_VERIFIED` + 6 `CLOSED_TEXT_HISTORICAL` | **106 条仍开放**；E1–E6 的文本关闭是历史状态，保留且无运行时验证；P4-D 不重新关闭任何项 |
| 35 SEC | 33 `OPEN_NOT_VERIFIED` + 2 `OPEN_SCOPE_REMOVED_NOT_VERIFIED`（SEC-R11-14b/14c） | **35/35 未关闭、0 PASS**；F-34/F-50/F-48/F-70 移除只改变验证方式，不关闭 SEC |
| 25 OD | 25 `UNAPPROVED` | 每个 `blocked_gates` 与阻断阶段保留；P4-D 未裁决 |
| 8 derived | 8 `UNAPPROVED_NOT_A_PRODUCT_DECISION` | 不得计入产品 OD |
| 36 unique errata | 36 `PENDING_P4_RECONCILIATION` | 由 P4-E 按验收证据更新 |
| 7 Research TODO | 7 `OPEN_NOT_EXECUTED` | 未执行、未授权 |
| 12 upstream targets | 12 `NOT_VERIFIED` | 未做定向行为核验 |

“处置 ≠ 关闭”：`SCOPE_REMOVED` 只表示新功能面不再实现，遗留密文/资产/外部副本/负向回归仍在。所有记录 `p4d_silent_closure=NO`。

### 4.1 唯一责任 realignment

`SEC-R11-07`（analytics/第三方 CDN 的 SRI/pin）在 P2 中只映射 `#22`（包分发安全）。P4-D 认为其验收同时属于 `#7`（工程/安全验收），建议改为 **`#7, #22`**，标记 `REALIGNED_PENDING_P4E`。其余 111 条 residual 的 owner 与 Issue body 职责一致（`VALID`）。P4-E 决定是否接受该 realignment，P4-D 不改历史字段（`p4d_historical_owner_issue=#22` 保留）。

---

## 5. 七项 Research TODO（全部 OPEN）

| ID | 关联 | 责任 Issue | 依赖/阻断 | 关闭条件 | 状态 |
|---|---|---|---|---|---|
| TRIM-TODO-01 | F-40/F-39 | #3, #15, #5 | Markdown 管线、F-69 出口、R7/R8、ICR-OD-15 | 本地 PlantUML vs Mermaid 视觉/功能/成本/安全证据 + Owner 批准 | OPEN |
| TRIM-TODO-02 | F-53/54/56/55 | #3, #5, #7 | R11 网络边界、SEC-R11-02/08 | 统一 Media Collection 数据/适配器/缓存/两态验收 + SEC 修复 | OPEN |
| TRIM-TODO-03 | F-19 | #3, #5 | F-04/F-32/F-74、ICR-OD-08 | 缓存/增量正确性 + Owner 批准 | OPEN |
| TRIM-TODO-04 | F-25 | #3, #5 | F-23/F-24/F-79、R10 | 视觉/性能/reduced-motion 证据 + Owner 复审 | OPEN |
| TRIM-TODO-05 | F-52 | #3, #5 | F-15、页面模板 | 响应式/a11y 证据 + Owner 批准 | OPEN |
| TRIM-TODO-06 | F-59 | #3, #5 | 页面模板、F-15 | 视觉/移动端/隐私证据 + Owner 批准 | OPEN |
| TRIM-TODO-07 | F-46 | #3, #5 | F-31/F-47、R5 | Owner 讨论；未批准前保留现有归档实现 | OPEN |

关键约束：TRIM-TODO-01 只允许本地 PlantUML，外部渲染服务 **FORBIDDEN**；成本过高可延期交付，但分类保持 OPTIONAL、不得改为 DEFER。七项均不构成本轮或 P4-E 的实施授权。

---

## 6. 上游定向核验（保留，不关闭）

`upstream-targeted-verification.tsv` 共 12 行；全部 `NOT_VERIFIED`，责任 `#4`。

| 目标 | 类型 | 上游状态 | P3 screen | 关闭条件 |
|---|---|---|---|---|
| CuteLeaf/Firefly #654 | Issue | closed | REFERENCE_ONLY; TARGETED_VERIFICATION | 定向核验实际行为/机制 |
| #649 | Issue | closed | SECURITY_REMEDIATION; REMOVAL_VERIFICATION; REFERENCE_ONLY; TARGETED_VERIFICATION | 同上；音乐移除负向回归 |
| #615 | Issue | closed | TARGETED_VERIFICATION | 同上 |
| #581 | Issue | closed | TARGETED_VERIFICATION | 同上 |
| #471 | Issue | closed | TARGETED_VERIFICATION | 同上 |
| #378 | Issue | closed | REFERENCE_ONLY; TARGETED_VERIFICATION | 同上 |
| #208 | Issue | closed | TARGETED_VERIFICATION | 同上 |
| #131 | Issue | closed | OPTIONAL_GATED; TARGETED_VERIFICATION | 同上 |
| #91 | Issue | closed | REFERENCE_ONLY; TARGETED_VERIFICATION | 同上 |
| #77 | Issue | closed | REFERENCE_ONLY; TARGETED_VERIFICATION | 同上 |
| PR #393 | PR | closed / unmerged | TARGETED_VERIFICATION | diff/行为核验；body 为空，不得默认采纳 |
| PR #25 | PR | merged | TARGETED_VERIFICATION | diff/行为核验；上游 merged ≠ 本产品等价 |

保留 P3 的边界：`NO_ARTIFACT_RECORD` 不等于代码不存在；263 个 merged PR 的 ancestry 仍是 `TIME_PLAUSIBLE_NOT_VERIFIED`；557 PR 的 runtime equivalence 全部 `NOT_VERIFIED`；参考/后继筛选不是关闭。

---

## 7. Issue 真实职责映射（17 个 Issue）

映射依据是 Issue body 与评论，不是编号或主题相似。`owned_residual_count` 是多归属计数（同一 residual 可挂多个 Issue），**不可求和**。

| Issue | 真实职责 | Project 状态 | residual / SEC | OD / errata | 阻断阶段 | P4-E 建议 |
|---|---|---|---:|---|---|---|
| #3 | Owner 功能范围/Trim 决策台账、Matrix v2、7 TODO、残余治理 | In Review | 14 / 0 | 4 / 10 | Owner decision | 保持 In Review；接收 P4-D |
| #4 | 上游 Issue/PR 采纳与定向核验 | Todo | 7 / 0 | 0 / 4 | targeted verification | 保持 Todo |
| #5 | 内容/配置/资产分离、单一 `suntory-theme` 包契约实现 | Todo | 29 / 7 | 26 / 0 | after #15 + #3 + AUTH | 保持 Todo |
| #6 | 资产许可与公开分发清理 | In Progress | 0 / 0 | 1 / 0 | before distribution | 保持 |
| #7 | 工程清理、CI/测试、真实消费者验收 | In Progress | 49 / 19 | 10 / 0 | after implementation | 保持 |
| #8 | 发布就绪与独立 Owner 批准 | Todo | 10 / 1 | 3 / 0 | release gate | 保持 Todo |
| #9 | Firefly-Docs 同步（唯一承载 Issue） | In Progress | 17 / 3 | 1 / 0 | paired per batch | 保持；补 docs scope |
| #15 | R1–R11 研究、25 OD、Shared PoC/SPEC/Gate B | In Progress | 3 / 0 | 18 / 18 | before SPEC/Gate B | 保持 |
| #16 | 内容诊断（重复 slug/未知 key/缺失目录） | **NOT_IN_PROJECT** | 1 / 0 | 1 / 0 | after #15 contract | ADD → Todo |
| #17 | 部署 base path 契约 | **NOT_IN_PROJECT** | 4 / 0 | 1 / 0 | after #5 config | ADD → Todo |
| #18 | npm/pnpm packed-consumer 一致性 | **NOT_IN_PROJECT** | 3 / 0 | 0 / 0 | after package exists | ADD → Todo |
| #19 | 升级/回滚与 semver/migration 契约 | **NOT_IN_PROJECT** | 1 / 0 | 0 / 0 | after package exists | ADD → Todo |
| #20 | Firefly/Hugo 迁移工具与字段映射 | **NOT_IN_PROJECT** | 0 / 0 | 0 / 0 | after R1/R2/R5 | ADD → Todo |
| #21 | 版本兼容矩阵与 engines/docs 门 | **NOT_IN_PROJECT** | 0 / 0 | 0 / 0 | before release | ADD → Todo |
| #22 | 包分发安全与信任边界 | **NOT_IN_PROJECT** | 9 / 6 | 1 / 0 | before distribution | ADD → Todo |
| #23 | Starter / 可选 init CLI | **NOT_IN_PROJECT** | 0 / 0 | 1 / 0 | after ICR-OD-14 | ADD → Todo |
| #24 | 真实 suntory-theme 消费者验收协议 | **NOT_IN_PROJECT** | 3 / 0 | 0 / 0 | after #5 package | ADD → Todo |

### 7.1 说明

- `#7` 是最大验收责任方（49 个 residual 引用，其中 19 个 SEC）；`#5` 是最大实现/契约责任方（29 residual、26 OD/派生）。
- `#20/#21/#23` 没有直接 residual：它们由 R9 研究派生，责任是未来契约/发布门，通过 `P2-NEW-OD-01/02`、`ICR-OD-14`、`#8` 间接承接。
- `#16–#24` 均未加入 Project #19；P4-D 只记录事实，不执行添加。
- 每条 residual 的依赖、阻断阶段、Owner 决策、关闭条件与未验证证据见 `residual-handoff.tsv` 的 `p4d_*` 列。

---

## 8. Project #19 快照与同步建议

实读：11 个 item（#1、#2、#3–#9、草稿 item、#15），状态为 #1 In Progress、#2 Done、#3 In Review、#4 Todo、#5 Todo、#6 In Progress、#7 In Progress、#8 Todo、#9 In Progress、#15 In Progress。

建议（**未执行**，详见 `github-sync-proposal.md`）：

| 变更 | 对象 | 建议 |
|---|---|---|
| 新增 | #16–#24（9 项） | ADD，Status=Todo；Priority 由 Owner 设定 |
| 状态 | #3 | 保持 In Review（不得关闭） |
| 状态 | #4/#5/#8 | 保持 Todo |
| 状态 | #6/#7/#9/#15 | 保持 In Progress |
| 草稿 item | 2026-11-29 research draft | Owner 决定保留或归档 |
| Issue comment | #3、#4、#5、#7、#8、#9、#15 | 7 条移交说明（草稿已备） |

净变化：**+9 Project items，0 个既有状态变更，1 个草稿 item 待裁决，7 条 comment 待执行**。

---

## 9. P4 Binding Errata 与 P4-E 动作

完整 39 行见 `integration-errata-register.tsv`。P4-E 必须逐条核对 `p4e_acceptance_condition`，不得以 A/B/C 自报状态直接关闭。

### 9.1 P4-E 直接负责的 7 条集成 errata

| ID | 要求 | P4-E 接受条件 |
|---|---|---|
| E-INT-01 | F-37 激活说明误引 ICR-OD-17 | 改挂 P2-NEW-OD-04，配置机制仍未批准 |
| E-INT-02 | shared_cost 重复继承独占成本 | 区分共享足迹/独占增量，成本 `NOT_MEASURED` |
| E-INT-03 | E-P4A-04/05→B、07/08/09→C 的交叉引用 | 以 B/C 实际被接受证据裁决 |
| E-INT-04 | B 报告 29/27 与 46 pairs 不一致 | 派生统计改为 46（44 direct + 2 predicates） |
| E-INT-05 | 图结构 ≠ 已执行验收；AUTH-08 需真实证据 | 保留 SEC-FIX 回归门；不升级 TRIM-TODO 为强制门 |
| E-INT-06 | C 生成器未分型 key、validator 自比较/子集断言 | 使用 `(record_type,number)` 键与精确三元组相等 |
| E-INT-07 | 携带最终 P2 ledger 7 条 legacy fixture 差异、旧 source 引用、SEC-R11-11 措辞、F-55 OPEN | 区分历史字段与当前权威，绑定 P2 `b9f1d003` |

### 9.2 不提前关闭的判定

- P4-A/B/C 的 `CLOSED_P4` / `ACCEPTED_AND_INTEGRATED` / `RESOLVED_IN_P4A` 只作为 `abc_self_status` 记录。
- P4-D 的 `p4d_status` 全部为 `PENDING_P4_RECONCILIATION`；验证器禁止出现 `CLOSED`。
- P4-E 依据最终验收证据决定 `ACCEPTED` / `REJECTED` / `DEFERRED`，并同步更新派生状态。

---

## 10. 后续阶段依赖与授权清单

`stage-dependency-authorization.tsv` 共 11 行；`authorization-ledger.tsv` 共 8 条。**这不是 Implementation PLAN**，只是进入下一阶段所需的前置与授权。

| 阶段 | 前置 | 授权 | 阻塞决策/证据 | 状态 |
|---|---|---|---|---|
| P4-E reconciliation | P4-A/B/C/D frozen | 无（docs-only） | 36 unique errata + 1 realignment | **READY_FOR_REVIEW** |
| Integrated Content Contract SPEC | 25 OD 适用裁决；16 E1/E2 契约 | Owner decision | 19 PRE_SPEC + 3 POC_DEPENDENT | BLOCKED |
| Minimum Shared PoC | AUTH-01 + Q-FIXTURE + Q-PKG/C1 | **AUTH-01 NOT_AUTHORIZED** | OD-01/ICR-OD-11 仅安全子门 | NOT_AUTHORIZED |
| SP-07-INCR | SP-07-BASE accepted | **AUTH-05 NOT_AUTHORIZED** | ICR-OD-08 取证后裁决 | NOT_AUTHORIZED |
| C3 router comparison | AUTH-06 + C1 | **AUTH-06 NOT_AUTHORIZED** | ICR-OD-10 取证后裁决 | NOT_AUTHORIZED |
| Legacy migration tooling | 基本 fail-closed 政策 | **AUTH-07 DEFERRED** | P2-NEW-OD-01/02 | DEFERRED |
| Security remediation | OD-01 + ICR-OD-11 | **AUTH-08 NOT_AUTHORIZED** | SEC-FIX → regression → subgate | NOT_AUTHORIZED |
| Trim implementation | Owner scope + SPEC + Gate B + PLAN | NOT_AUTHORIZED | applicable ODs | BLOCKED |
| Upstream adoption (#4) | 12 定向核验 + 38 candidates | Owner decision | 无新增决策 | BLOCKED |
| Packaging / #5 | #15 契约 + #3 scope + SPEC/Gate B | NOT_AUTHORIZED | ICR-OD-01/05/12/13/14/17 | BLOCKED |
| Release (#8) | 全部保留验收 + #6 + #9 parity | 单独 Owner 批准 | release decisions | BLOCKED |

授权现状：`AUTH-01..06/08 NOT_AUTHORIZED`，`AUTH-07 DEFERRED`；无 PoC/C0/C1/C2/C3/SP-07-INCR/真实打包消费者验证；`OD-01`、`ICR-OD-11`、`Q-SP` 仍是安全断言阻断，但不阻断独立非安全实验的**授权申请**（执行仍需 AUTH-01）。

---

## 11. Firefly-Docs 同步义务（纳入 #9）

`firefly-docs-sync-scope.tsv` 共 8 项，全部归属 #9；**本轮未读取或修改 Firefly-Docs 仓库**。

| ID | 范围 | 内容义务 |
|---|---|---|
| DOCS-01 | 每个 approved trim batch | 配对 docs PR：退役 guides/nav/examples/screenshots/config keys；保留能力与默认值 |
| DOCS-02 | 全部支持语言 | 语言一致性；保留 attribution/license；不因页面删除而删除通用文章语法 |
| DOCS-03 | R7 LLM export | `llms.txt` / `llms-full.txt` / 每页 Markdown mirror；locale 作用域 |
| DOCS-04 | R8 sitemap/feed/SEO/GEO | canonical/hreflang/feed identity/visibility；GSC/Bing 验证；无排名保证 |
| DOCS-05 | R9–R11 | init/new/translate/preview/validate/upgrade/rollback；隐私/加密限制；作者信任域 |
| DOCS-06 | 迁移/升级 | Firefly→target、Hugo→target 字段映射；URL redirect map；legacy 限制 |
| DOCS-07 | #7/#8 一致性 | code/docs alignment；release 时 docs 与产品版本/SHA 匹配 |
| DOCS-08 | 基线修正证据 | 保留 22 处历史 drift 与 pre/post mapping；不写 speculative 内容 |

关联 residual：`B1/B2/B3/B4`、`E1/E2/E3/E7/E8/E9`、`RH-03/RH-30`、`SEC-R11-10c/14b/14c/T1`、`OD-07`、`G3-U4`。文档仓库地址：`https://github.com/Skyline-Gazer/Firefly-Docs`（main），与产品共用 Suntory Project；配对 PR 必须在对应产品批次批准后提交。

---

## 12. GitHub 同步建议（P4-E 执行）

完整草稿见 `github-sync-proposal.md`。摘要：

- **Issue comments**：7 条（#3 残余移交、#15 OD/errata、#4 定向核验、#5 实现责任、#7 验收入口、#8 发布阻断、#9 docs 义务）。
- **Project #19**：新增 #16–#24（Todo）；既有 8 个 in-scope item 状态不变；草稿 item 待 Owner 决定。
- **不执行**：创建/编辑/关闭 Issue、Project mutation、Firefly-Docs 修改、任何 OD/AUTH/SPEC/Gate B/发布批准。

---

## 13. 验证

- `build_deliverables.py`：从 git object store 读取冻结 P1/P2/P3/P4-A/P4-B/P4-C，确定性生成 14 个 TSV 与 2 个 Markdown。
- `verify.py`：独立重读冻结输入，执行 73 项检查（原始 ID 完整性、SEC/E1E2/OD/errata 集合、唯一性、alias、状态无 CLOSED、owner 可解析、Project 快照、上游 12 项、TODO 7 项、AUTH、docs、SHA256SUMS）。
- 结果：`validation.json` 记录 `status=P4_D_REVIEW_READY`；`validation.log` 逐项 PASS。
- 复现：连续两次运行 `build_deliverables.py` 后重新生成 `SHA256SUMS`，字节一致（见 `verification/reproducibility.log`）。
- 范围：`git diff --name-only 422cf31e..HEAD` 仅本报告 + 本证据目录（见 `verification/git-diff-scope.log`）。
- 远端回读：`verification/remote-readback.txt`，本地 `e9abac15` = canonical `e9abac15`（MATCH）。

## 14. 未解决与未验证

- 35 SEC 全部未关闭、0 PASS；无修复/removal 负向回归证据。
- 25 OD 全部未批准；8 条派生记录未批准；16 E1/E2 无一致契约证据。
- 36 unique errata 待 P4-E 验收；A/B/C 的自报状态不构成关闭。
- 7 个 Research TODO 未执行。
- 12 个上游定向目标未核验；263 个 ancestry 未验证；557 PR 运行时等价未验证。
- 38 个 review candidates 仍为 provisional；无采纳。
- #16–#24 未加入 Project；9 个 Issue 的 Project 归属待 P4-E/Owner。
- 本报告没有产品代码、运行时、浏览器、爬虫、CWV、包安装或发布证据。

## 15. STOP

**STOP at P4_D_REVIEW_READY。** 不创建或修改 Issue/Project，不修改产品代码、冻结输入、其他 worktree 或 Firefly-Docs；不执行 TODO/PoC/SPEC/implementation；不 merge、不发布、不部署。等待 Owner/P4-E 评审。
