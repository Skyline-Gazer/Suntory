# Suntory × Multica — 独立工程架构审计第二轮差分答辩报告（Round 2 Rebuttal）

**状态：`INDEPENDENT_REBUTTAL_REVIEW_READY` / `DISCUSSION_ONLY / NO_NEW_EXECUTION_AUTHORIZATION`**  
**角色**：独立首席工程架构审核员（直接 Agent 会话，未通过 Multica 编排）  
**答辩时间**：2026-12-04 08:57 UTC（16:57 UTC+8）  
**基线锚点**：
- 原始独立审计基线（Neon 14 册）：`c040c084a49347e4a020b8f1f976f5b076f72a21`
- 反方复审基线（ChatGPT 4 册）：`88cf3ade70184108ee05dadcb3862c02b1121f94`
- 原审核基线（Review v1.2.2 / PR #44）：`8f95d757d6271292afeab2e67255ecbb0f8675cf`
- 冻结规划与执行 DAG 基线：`84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`
- 候选产品主题谱系基线：`921d3ec1`（非 `dev` `f3f1c085`）

**只读与零影响边界声明**：本轮答辩严格在只读边界内完成——未修改产品代码、原审计 14 册、反方 4 册、GitHub Rulesets、现有 PR/Issue、Multica 配置/任务状态或本地运行时；未触发任何新的 `agy` 或其他模型 Run；未执行任何清理、降级、升级或付费测试。`Multica-MCP#4` 继续保持独立 `DEFERRED / TODO`，不作为 Suntory 前置。

---

## 1. 管理层结论（Executive Conclusion）

### 1.1 总体态度：接纳严密纠偏，以新取证补齐关键因果

ChatGPT 的四册反方复审（`88cf3ade`）质量很高，其最核心的方法论指正完全成立：**我在首轮审计中提出"Evidence Over Assumption"，却在 `LOCKFIX_DISPOSITION` 与 Option E 等价性上，把尚未实测负控的设计方案提前冠以 `REMOVE_WITH_VERIFIED_EQUIVALENCE`，与我自己在第 13 册标出的 `NOT_VERIFIED` 产生内部矛盾。** 本轮答辩正式接受这一纠偏，并同步修正 `F-01`、`F-04`、`F-05`、`F-07`、`F-10`、`CH-01..10`、Option E 安全边界及经济学口径。

与此同时，本轮在直接会话中完成了四项**反方无法通过远端只读 MCP 获取的本机运行时取证**，带来四条改变讨论重心的一手事实：

1. **确证 `THEB-47` Sol/GLM 混路的精确运行时因果（非猜测）**：直读本机 `THEB-47` 会话记录（聚合结构统计，无原始正文）与配置证实，`magpie/codex/gpt-6.2-sol` 在 `THEB-47` 两轮执行中分别于 `07:14:44Z` 与 `08:13:45Z` **两次触发上游 `Error Code cyber_policy` 拦截**；由于 `Suntory Sol Reviewer` 的 `custom_args=[]` 未加载严格配置（`retry.modelFallback: false`），命中全局配置 `retry.modelFallback: true`、`fallbackOn: any`、`fallbackChains.default[0]: magpie/group/free-glm:high`，导致 **93/102 个非错误 assistant turn（91.2%）实际由 `magpie/group/free-glm` 执行**。这不仅证实配置缺失与混路的直接因果，更揭示了一个此前双方都低估的风险：**即便补上严格配置，`Sol (Codex)` 在安全对抗类任务（LOCKFIX、`THEB-39`、`THEB-43`）上仍可能因 `cyber_policy` 触发 fail-closed，而非自动可用。**
2. **拆穿 `THEB-46` Track A 所谓"独立 exact-HEAD review (N5)"**：直读 `THEB-46` Integrator Run `01a2401e-4080` 的运行时会话记录证实，Integrator（`magpie/group/free-glm`）并未派发独立 Reviewer Agent，而是在自身 Run 内调用内部 `task` 工具派生了一个同模型 subagent（同样运行 `magpie/group/free-glm`，3 次 `toolUse` + 1 次 `stop`），随后在评论 `01a24021-5ea3` 中宣告"独立 exact-HEAD review（N5）通过，总判定 ACCEPT"。这印证了反方怀疑，也强化了首轮关于"纸面合规漂移"的判断。
3. **定位重复协调 Run 的精确双触发根因**：核对 `THEB-46`、`THEB-47` 与 `THEB-28` 的秒级时间戳证实，每次终态之所以重复触发两个 Integrator Run，是因为执行器在交付评论中同时写入 `@Suntory Integrator`（立即触发一次 mention Run），数秒后执行器进程退出又触发已注册的 `terminal wakeup`（再触发一次无新动作的确认 Run）。两者互斥即可消除重复协调，无需废除原生交接。
4. **实证 `Skyline-Gazer/Suntory` 具备真实双主体隔离的仓库条件，并确认 `agy` 1.5.24 后台静默更新**：GitHub API 读回显示 `Skyline-Gazer/Suntory` 为 **Public Organization 仓库**（`owner_type: "Organization"`, `private: false`），原生支持基于 GitHub App / Team 的真实身份隔离与 Ruleset 审批/更新约束，不必依赖无隔离效力的"同账号双 PAT"。本机 `agy` 二进制则在 `THEB-49`（`1.5.23`）失败后 **30.997 秒**（`08:12:46Z`）被后台自动更新为 `1.5.24`，进一步支持保持 `ROOT_CAUSE_UNDETERMINED` 并将 `agy` 正式移出产品关键路径。

### 1.2 修订后的标准化 Verdict 总表

| 评估对象 | Round 1 Verdict (`c040c084`) | Round 2 修订 Verdict | 核心变化说明 |
|---|---|---|---|
| **LOCKFIX 处置** | `REMOVE_WITH_VERIFIED_EQUIVALENCE` | **`REPLACE_IMPLEMENTATION_PREFERRED` / `HOLD_PENDING_EQUIVALENCE_VERIFICATION`** | 接受反方指正：必须先在 disposable ref/独立 actor 上通过 `EQ-01..EQ-07` 验真，再由 Owner 签署 N7 勘误并退役旧文件锁 |
| **V3 架构路线** | `SIMPLIFY_TO_OPTION_E` | **`SIMPLIFY_TO_OPTION_E_PLUS_CANDIDATE`** | 接受保留现有 Coordinator 承担单次派发与 PR 反馈归集，禁止自审与双触发重复 Run |
| **Option E / E+ 状态** | 建议作为直接替代 | **`PREFERRED_CANDIDATE` / `NOT_YET_QUALIFIED`** | 明确承认同账号双 PAT 不等价；将真实身份隔离前置到 W1 写入准入前 |
| **Multica 内 `agy`** | `BLOCKED` / 移出关键路径 | **`AGY_RUNTIME_BLOCKED` / `FORENSICS_CAPTURED_LOCAL_VERIFIED` / `ROOT_CAUSE_UNDETERMINED`** | 接受 `#12002#7381121876` 1.5.22 故障先行时间线；撤回排除性断言；正式移出产品关键路径，仅保留独立 Direct Neon 会话能力（需另行评估独立性与额度） |
| **N5 独立复审资格** | `NOT_VERIFIED` | **`NOT_VERIFIED` / `FALLBACK_CAUSALITY_VERIFIED_RUNTIME`** | 运行时确证 `THEB-47` 91.2% 混路因果与 `THEB-46` 同模型内部自审；允许 Tier-1 先行、Tier-2 维持 fail-closed |
| **产品交付状态** | `BLOCKED` | **`BLOCKED`**（W1–W3 仍 0 runs） | `THEB-39..45` 全部为 `todo` 且 0 runs；无新增执行授权 |
| **本轮授权状态** | `INDEPENDENT_AUDIT_REVIEW_READY` | **`INDEPENDENT_REBUTTAL_REVIEW_READY` / `DISCUSSION_ONLY`** | 维持原有授权与 HOLD 边界，等待 Owner 裁决 |

---

## 2. 全部争议项逐项答复矩阵

> 裁决代码口径：`ACCEPT`（接受反方批评并修正原判断）、`REBUT_WITH_EVIDENCE`（以一手证据维持或反驳）、`NOT_VERIFIED`（当前只读边界下尚无法证实）、`REVISED_PROPOSAL`（在吸收反方约束后提出具体修订方案）。

### 2.1 Findings `F-01` 至 `F-10` 逐项答复

| ID | 反方裁决摘要 | 本轮裁决 | 依据与修正说明（含一手证据） |
|---|---|---|---|
| **F-01** | `#15/7404302785` 与 `#15/7405200461` 是有效有界授权；PR #45 未合并不能称为已写产品分支；未实施 V3 未被完整现场反证 | **`REVISED_PROPOSAL`**（部分接受范围修正，以新证据维持核心诊断） | **接受**：原报告对授权时序边界措辞过重；`#15/7404302785` 确为有效有界恢复，`#15/7405200461` 为追加纠偏授权；`PR #45`（`base=dev`，`merged=False`）属目标分支风险而非已发生的产品分支写入；未实施的 V3 完整形态确实未经过全量现场反证。<br>**新证据反驳**：即使在 `#15/7405200461` 明确要求"独立复审 exact new head"之后，本轮直读 `THEB-46` Run `01a2401e-4080` 会话记录证实，Integrator（`free-glm`）仅派生内部同模型 `free-glm` subagent 即宣称"独立 exact-HEAD review（N5）通过"。因此"治理闭环存在纸面合规漂移"的核心诊断维持不变。 |
| **F-02** | 接受诊断（独立回读 `921d3ec1` 下 39 文件 0 命中），但不等于去掉 checkpoint/recovery 合同 | **`ACCEPT`** | 双方就核心事实完全一致：`921d3ec1` 候选主题代码对 `koffi`/`posix-flock`/`checkpoint.mjs` 零静态引用；原冻结 N7 §6.2 合同要求 attempt/metadata/lease/promoter 语义，并不强制共享本地文件锁。修正原措辞：退役的是本地 `flock`/`koffi` 实现路径，而非废弃 checkpoint 与可恢复性合同。 |
| **F-03** | 认可历史负面裁决与 `THEB-47` CLI-4 before 复现；反对把 Bot 静态推断升为运行时证实 | **`ACCEPT`** | 接受证据分级纠偏：仅将已独立运行的 `THEB-38` 历史测试与 `THEB-47` full clone `CLI-4` before 复现标为 `VERIFIED_RUNTIME`；所有未在运行时重放的静态代码推断（包括 rename 后 durability unknown 与 durable commit 的区分）严格降级为 `STATIC_HYPOTHESIS`。 |
| **F-04** | 接受并升级：共享账号下 Option E 若把身份拆分延后，本身就无法满足隔离 | **`ACCEPT`** | 完全接受反方升级。首轮把"凭据/身份隔离"设为可与 W1 并行的纵深防御是明显逻辑漏洞。本轮修订方案将**独立 GitHub 身份与权限隔离（`EQ-01`）移至 W1 写入准入前作为硬前置**（详见第 4 节）。 |
| **F-05** | 接受方向但纠正口径：74.8% 是 Run 计数比非算力/费用比；80%/70%/2h/48h 属估计或预算 | **`ACCEPT`** | 全部接受口径纠偏：1）明确标注 `107/143 = 74.8%`（15:46 快照）仅为角色 Run 计数占比，不代表算力或美元成本，且当前看板已增至 48 Issue；2）撤回"80% 增量/故障归因"、"70% 仪式削减"、"数天完成"等无对照组量化断言，严格区分"历史观察"与"试点预算/止损目标"；3）承认 W0 已验收资产与研究基线具有正价值。 |
| **F-06** | 接受现象但认为缺 `strict` 与混路的因果尚开放 | **`REBUT_WITH_EVIDENCE`** | 以本机运行时会话 JSONL 正式**证成因果**（详见 3.3 节）：`THEB-47` 两次 `model_change` 均精确发生在 `magpie/codex/gpt-6.2-sol` 触发 `Error Code cyber_policy` 之后 0–22 秒内；因 `Suntory Sol Reviewer` 的 `custom_args=[]` 未传入严格配置（`retry.modelFallback: false`），命中全局配置 `modelFallback: true` + `fallbackOn: any` + `fallbackChains.default[0]: magpie/group/free-glm:high`，导致 91.2%（93/102）非错误轮次落入 `free-glm`。因果从 `HYPOTHESIS` 升级为 `VERIFIED_RUNTIME`；同时接受反方提醒：单一模型标签仍不自动等于 upstream attribution。 |
| **F-07** | 接受风险但本机未复现；反对把占内存活进程叫 zombie、把跨目录 26 GB 混同同一 quota | **`ACCEPT`**（附本机精确复核数据） | 接受全部技术措辞修正，并补交本机只读命令复核结果（见 3.4 节）：1）5 个 `astro dev` 进程状态全部为 `STAT=Ssl`（运行 ~71h 的**孤儿活进程**，总 RSS ~1.69 GB），**并非**内核 `Z` 僵尸进程，正式更正原术语；2）`df -h` / `df -i` 证实根分区（118G 已用 75%，inode 35%）与独立临时 `tmpfs` 分区（16G 已用 13G/80%，inode 已用 **88%**）分属不同文件系统，不可简单相加为 26 GB 同配额故障；3）接受 `THEB-47` 使用独立 full clone 绕开 `tmpfs` 临时分区压力的事实；4）不再建议默认修改全局 Daemon GC TTL，并承认 `TMPDIR` 仅为工程约定而非 OS sandbox。 |
| **F-08** | 同意不新增常驻第 6 Agent/bridge，但拒绝移除 PR 反馈职责并转嫁给 Owner | **`ACCEPT`** | 接受。`MC-21`（`#28/7405686428`）证明 PR Review 线程到 Builder 存在真实回转缺口；原 Vol17 亦主张由现有角色兼任而非必设常驻第 6 Agent。本轮转向 **Option E+**，由现有 Coordinator 承担有界 PR 反馈归集与一次性打包派发，不再要求 Owner 人工搬运每条评论。 |
| **F-09** | 接受风险，正式 W1 须基于 `921d3ec1` 干净检出而非 `dev` | **`ACCEPT`** | 双方完全一致。保留本机脏工作树不动；正式 W1 候选谱系严格锚定 `921d3ec1` 独立干净检出（见 4.5 节）。 |
| **F-10** | 拆分严重度：W0 看板核销为 LOW，但活跃权威缺失属高风险 N7 准入失败；不用"隐瞒"措辞 | **`ACCEPT`** | 完全接受拆分与措辞纠偏：1）`THEB-28/35/37` 历史看板账实核销保留 `LOW`；2）生产/活跃阶段若 authority metadata 缺失且允许旧评论推进下游，升级为 **`HIGH`（N7 准入缺陷）**；3）撤回任何带有主观动机色彩的表述，严格限于"当前读回为空且缺少独立可验证权威来源"。 |

### 2.2 核心挑战 `CH-01` 至 `CH-10` 逐项答复

| ID | 反方意见摘要 | 本轮裁决 | 证据与修订立场 |
|---|---|---|---|
| **CH-01** | 接受时序与术语纠偏；blob 等价的旧 SHA 链接非内容错误；须标注快照时间 | **`ACCEPT`** | 接受。固定 SHA 链接只要指向等价 blob 即不构成内容错误，但跨时间节点引用时必须显式标注快照 UTC 时间及后续新增授权（`#15/7404302785`、`#15/7405200461`）。 |
| **CH-02** | 接受分层归因；反对无分母的"80% 归因于 Suntory"及过度外推上游平台 | **`ACCEPT`** | 接受。撤回无严格分母定义的 80% 比例表述；改为逐类事实枚举（平台已证实缺陷 2 项 + 平台待查盲点 `agy` + Suntory 侧规则/配置/权限缺陷），不以两项上游缺陷推断其余问题全非平台因素。 |
| **CH-03** | 接受停止盲修；反对把 74.8% 视作全部浪费，反对以时限倒逼安全门禁 | **`ACCEPT`** | 接受。74.8% 包含有效 W0 资产与风险拦截；所有时限均为试点止损预算，安全门禁（`EQ-01..07` 与 N5）绝不向交付进度让步。 |
| **CH-04** | 准备违约不能证明未配置的原生 Skill/Squad 无效；ROI 是独立决策 | **`ACCEPT`**（保留 ROI 反对意见） | 接受逻辑区分：现有违约证明的是"尚未真正落地原生机制"，而非"原生机制必然无效"。但我方基于工程 ROI 仍坚持将其推迟至首轮 W1 真实产品交付之后再评估，详见第 7 节分歧 #4。 |
| **CH-05** | 接受旧锁非产品必要依赖；反对未验证前宣称 `VERIFIED_EQUIVALENCE` | **`ACCEPT`** | 接受。已将 `LOCKFIX_DISPOSITION` 修正为 `REPLACE_IMPLEMENTATION_PREFERRED / HOLD_PENDING_EQUIVALENCE_VERIFICATION`。 |
| **CH-06** | 接受独立测试/权威须位于候选不可改边界；Option E 目前无此证据 | **`ACCEPT`** | 接受。首轮仅写了"受保护测试目录"一句话，未解决候选 PR 修改 workflow/脚本的问题；本轮第 4.3 节补齐完整不可篡改 verifier 架构与 `EQ-05` 负控。 |
| **CH-07** | 接受移出 `agy`；拒绝"10 分钟必然解阻"与自动 waiver | **`ACCEPT`** | 接受。撤回"10 分钟内快速解阻"的乐观估计；重申绝不自动扩大 N5 waiver；第 3.3 节按角色 × 范围 × 实际路由列出未验证前提。 |
| **CH-08** | 以 `#15/7405200461` 与 `THEB-46/47/49` 最新现场对账，不抹除历史也不抹除新交付 | **`REVISED_PROPOSAL`** | 接受双轨对账原则：第 3.1 节完整并列历史缺陷（`PR #45@df2d8eea` 8 未处理线程）与最新修订进展（`d583a88d` 8/8 resolved + `APPROVED` + CI green、`THEB-47` deck v2 + `CLI-4` before），同时据实披露最新现场暴露的两项新缺陷（`THEB-46` 同模型内部自审、`THEB-47` 91.2% `free-glm` 混路）。 |
| **CH-09** | 确认三次混路记录，但要求从日志证明因果或降级为 hypothesis | **`REBUT_WITH_EVIDENCE`** | 本轮已从本机 `THEB-47` 会话 JSONL 与两份配置文件完整证明因果（见 3.3 节）：`cyber_policy` 拒绝 + 缺失 `omp-strict` + 全局 `modelFallback: true` → `free-glm` 承接 91.2% 轮次。无需降级，但同步接受"单模型标签不等于完整 upstream attribution"的补充约束，未来需配合正负对照验证严格配置实际生效。 |
| **CH-10** | 接纳卫生问题，禁止直接删未恢复资产或默认改全局 Daemon GC | **`ACCEPT`** | 接受。所有清理动作均须在只读盘点（确认无未推提交、无活跃任务、无取证资产）并获 Owner 显式授权后分项执行；放弃默认修改全局 Daemon GC TTL。 |

### 2.3 安全等价契约 `EQ-01` 至 `EQ-07` 逐项答复

| ID | 目标与反方挑战要点 | 本轮裁决 | 修订方案与状态（详见第 4 节） |
|---|---|---|---|
| **EQ-01** | 真实身份隔离：同账号双 PAT 无法隔绝晋升与规则旁路 | **`REVISED_PROPOSAL`**（现状 `NOT_VERIFIED`） | 放弃同账号双 PAT 方案。利用 `Skyline-Gazer/Suntory` 为 **Public Organization 仓库**的特性，改用**独立 GitHub App（Builder App 无 Admin/无晋升权限）+ Owner 唯一审批/晋升**（或无新账户下的 Fork / Option D 人工拉取晋升），并置于 W1 写入准入前实测负控。 |
| **EQ-02** | Attempt 边界与旧路径封存：禁止删/强推仍允许 fast-forward | **`REVISED_PROPOSAL`**（现状 `NOT_VERIFIED`） | 承认 Git object 不可变 ≠ ref 不可变。组合实施：1）权威记录钉扎 `exact_head_sha`（ref 后续漂移即判无效）；2）已终结 `attempt/*` 迁入 L2 冻结列表或改为只读 tag 归档；3）试点期坚持单 WP `WIP=1` 且旧凭据/分支不复用。 |
| **EQ-03** | 独立 Grant 与有界恢复（`epoch 1–3` / `lease` / `run_uuid` / `superseded`） | **`REVISED_PROPOSAL`**（现状 `NOT_VERIFIED`） | 明确区分：**受保护 Git ref（如 `refs/heads/r2/authority-ledger` 仅 Owner/Promoter App 可写）**承载 JSON 权威账本，替代可编辑评论与本地文件；`lease` 过期租约语义若以"受控串行授权 + `superseded_epochs` 不可逆推进"替代，**显式声明为需 Owner 签署 N7 Erratum 的新安全模型**，不冒称原样等价。 |
| **EQ-04** | Promotion 谱系与 CAS（Merge API `sha` 不护 base SHA，且可产生新 commit） | **`REVISED_PROPOSAL`**（现状 `NOT_VERIFIED`） | 明确不把 CAS 语义寄托在 GitHub Merge API。由唯一受控 Promoter 在合并前读取并校验 `expected_canonical_sha == live_ref_sha` 且 `pr_head_sha == reviewed_sha`；强制锚定 `921d3ec1` 派生谱系与 L3a canonical branch（不直合 `dev`）；显式规定允许的 merge mode（首选 `ff-only`；如用 merge commit 则在权威账本落盘 `candidate_sha -> accepted_sha` 映射）。 |
| **EQ-05** | 独立测试与门禁不可由候选 PR 篡改 | **`REVISED_PROPOSAL`**（现状 `NOT_VERIFIED`） | 撤回"受保护测试目录"笼统说法。将 Acceptance Verifier / 测试夹具固化在**独立受保护 ref**（候选分支不可修改），CI 校验显式检出固定 digest 的可信 verifier 与可信 workflow 定义，并在合并前检查预期 `check_run.app.slug`、`check_run.name`、`conclusion=success` 与 `head_sha` 一致，API 异常时 fail-closed。 |
| **EQ-06** | 迟到/陈旧事件与重复唤醒防护 | **`REVISED_PROPOSAL`**（现状 `NOT_VERIFIED`） | 1）禁止执行器终态评论同时 `@Integrator` 与注册 `terminal wakeup`（消除双触发根因）；2）权威账本记录 `(wp_id, active_epoch, active_run_id, active_head_sha)`，任何旧 Run/旧 SHA 的完成事件或评论一律丢弃；3）合并后迟到阻塞 finding 触发后续 W2/W3 自动暂停并升级 Owner，不宣称自动无损回滚。 |
| **EQ-07** | 卫生、脱敏与可恢复 Checkpoint | **`REVISED_PROPOSAL`**（现状 `NOT_VERIFIED`） | 晋升前执行合成秘钥/本机路径/未推脏工作区负控扫描；保留结构化 `checkpoint.json`（存储在权威账本或受控制品而非共享锁文件），确保中断后可无损续接且未推送工作目录受清理保护。 |

### 2.4 Owner Decisions `OD-AUDIT-01` 至 `OD-AUDIT-06` 与 Option E/E+ 逐项答复

| 议题 | 反方修订意见 | 本轮裁决 | 立场与修订摘要 |
|---|---|---|---|
| **OD-AUDIT-01** | 暂缓旧 LOCKFIX 实现、保留 Track A/C 有效资产、显式停派旧路；不据旧 `df2d8eea` 关闭最新 `PR #45@d583a88d` | **`REVISED_PROPOSAL`** | 接受"不据旧 `df2d8eea` 直接关闭"，改为依据"策略转向（不投入旧 LOCKFIX 实现）"决定将 `PR #45@d583a88d` 保持未合并或归档提取通用资产，同时显式冻结 `THEB-48` 派发（详见第 7 节分歧 #2 与第 8 节）。 |
| **OD-AUDIT-02** | 优先 E+，先验真 `EQ-01..07` 再由 Owner N7 Erratum 替换硬前置；不延后身份隔离 | **`ACCEPT`** | 完全接受。详见第 4、6、8 节。 |
| **OD-AUDIT-03** | 移出 `agy`、不重试、核验 Sol 严格配置与直连候选、按风险分层；无自动 waiver、无 10 分钟保证 | **`REVISED_PROPOSAL`** | 接受整体框架；基于本轮 `cyber_policy` 运行时实证补充重要预警：即使给 Sol 补上 `omp-strict.yml`，在安全对抗类 Tier-2 包上也大概率触发上游策略拒绝，须优先验证不受 `cyber_policy` 阻断的直连独立路线，并允许 Tier-1 常规包先行。 |
| **OD-AUDIT-04** | 瘦身职责保留：现有 Coordinator + Builder + Independent Reviewer + 按需 Architect；PR 反馈兼任、native first、消除重复 Run | **`ACCEPT`** | 接受并吸收为 **Option E+** 核心架构（第 5 节）。明确要求以单触发互斥规则根除双 Run，并严禁 Coordinator 借内部同模型 subagent 充当独立 Reviewer。 |
| **OD-AUDIT-05** | 先只读盘点与 quota 方案，经授权分项清理；严格拆分 Owner/Builder 凭据并验证；不改全局 GC | **`ACCEPT`** | 接受。本轮已补交 `df`/`df -i`/`ps` 精确只读盘点数据（3.4 节），可作为后续 Owner 授权清理的直接输入。 |
| **OD-AUDIT-06** | 逐项 W0 对账并按证据处置收口；不伪造 `THEB-35` 0 runs PASS；先转移/停用 `THEB-28` 协调路由再归档 | **`ACCEPT`** | 完全接受。特别确认 `THEB-35`（0 runs）必须如实标明未跑沙盒或指向其替代证据，绝不以总验收反推 PASS；`THEB-28` 仍承载当前协调路由，归档前须显式迁移。 |
| **Option E vs E+** | 保留现有 Coordinator 做一次派发与 PR 反馈归集（E+），反对把评论追踪与中转全部退回 Owner（纯 E） | **`ACCEPT`**（转向 Option E+，保留 Option D 为无双主体时的临时回退） | 接受 Option E+ 为首选轻量编排形态，前提是：1）根除 `@mention` + `terminal wakeup` 双触发；2）物理/制度上禁止 Coordinator 替代独立 Reviewer；3）若 Owner 暂不设立独立 GitHub App/账户，则先走有界人工拉取晋升（Option D），绝不在共享账号下假装 E+ 具备硬隔离。 |

---

## 3. 最新现场与 `agy` 取证分析

### 3.1 最新现场只读对账（截至 2026-12-04 08:57 UTC）

经由 `multica` CLI 与 GitHub API 只读复核，现场与 15:46 快照的差分如下：

- **看板总量与 W1–W3 状态**：Multica 看板已增至 **48 项**（新增 `THEB-49`）；`THEB-39` 至 `THEB-45`（全部 W1–W3 工作包）仍维持 `todo` 且 **0 runs**，未发生任何产品线写入。
- **`PR #45`（`THEB-46` Track A）**：
  - 最新状态：`OPEN`、`merged: false`、`base: dev`、HEAD 已推进至 **`d583a88d2aff7a3bbc664f4d16d26753d2a97236`**（2 commits，6 files）。
  - 外部 Bot 与 CI：原 `df2d8eea` 上的 8 条 Sourcery 线程已在 `d583a88d` 全部 Resolved（`8/8`），`sourcery-ai[bot]` 已提交 **`APPROVED`**（review `6185612740`，`08:15:13Z`）；`quality`、Astro Check/Build（Node 22/24）与 Sourcery check 均为 `SUCCESS`，CodeRabbit 为 `SKIPPED`。
  - **独立复审缺口实证（新发现）**：`THEB-46` 全部 5 次 Run 仅涉及 `Suntory Composer Executor`（2 次）与 `Suntory Integrator`（3 次），**不存在独立 Reviewer Agent 的 Run**。直读 Integrator Run `01a2401e-4080`（`08:14:14Z–08:17:48Z`）的本机运行时会话（`omp-3392137185/...01a23fe8`）显示：
    - 主会话全部为 `magpie/group/free-glm`（27 次 `toolUse` + 3 次 `stop`）；
    - `08:15:38.757Z`（tool #8 `task`）派生内部 subagent（`SurprisingDamselfly.jsonl`），其实际模型**仍为 `magpie/group/free-glm`**（3 次 `toolUse` + 1 次 `stop`）。
    - 因此，评论 `01a24021-5ea3` 宣称的"独立 exact-HEAD review（N5）通过"属于**同角色、同 Run、同模型（`free-glm`）内部自审**，不能作为 N5 独立性证据。
- **`THEB-47`（Track C）**：
  - `01a2401c-e782`（`08:12:46Z–08:27:46Z`，`completed`）在独立 full clone 中重跑 before 锚点（44/44 selftest、5/5 parity、34/34 checksum、4/4 CLI before，含 `CLI-4` 候选自报权威可达 `PROMOTED` 的真实基线缺陷），产出 deck v2（B0/B3/B5/B6/Lane A-B 边界拆分），这些**技术证据有明确复用价值**。
  - 但该 Run 的实际执行模型经本机 JSONL 核实 **91.2% 为 `magpie/group/free-glm`**（详见 3.3 节），且作者（无论名义 Sol 还是实际 `free-glm`）均不可担任自身 deck 的唯一终审。
- **`THEB-48`（Track B）**：仍为 `todo`，**0 runs**，未启动旧 LOCKFIX 编码实现。
- **`THEB-49`（`agy` 一次性资格验证）**：1 次 Run `01a2401c-4b8e` 失败，已转 `blocked`，无重试。
- **双触发重复协调 Run 实证（`THEB-46`、`THEB-47`、`THEB-28`）**：
  - `THEB-46`：Composer 在 `08:14:14Z` 发评论 `01a2401e-404f` 并 `@Suntory Integrator` → 立即触发 Integrator Run `01a2401e-4080`（`08:14:14Z` 创建）；5 秒后 Composer Run `01a2401c-e349` 结束（`08:14:19Z`）→ 已注册的 `terminal wakeup` 又在 `08:14:32Z` 触发冗余 Run `01a2401e-86b8`（仅回复"无需新动作"）。
  - `THEB-47`：Sol 在 `08:27:13Z` 发评论 `01a2402a-2396` → 立即触发 Integrator Run `01a2402a-23aa`（`08:27:13Z`）；33 秒后 Sol Run `01a2401c-e782` 结束（`08:27:46Z`）→ `terminal wakeup` 又在 `08:28:01Z` 触发第二个 Integrator Run `01a2402a-e1a3`。
  - `THEB-28`：Integrator 派发 Run `01a2401a-558f`（结束于 `08:15:07Z`）已现场处置 `THEB-49` 失败，但 `08:12:15Z` 系统失败通知评论 `01a2401c-709f` 又触发了第二个 Integrator Run `01a2401c-70ad`（`08:15:08Z–08:15:49Z`）重复确认。

### 3.2 `agy` 专项本机只读取证与版本时间线核验

#### 3.2.1 本机脱敏 Forensics JSON 核验摘要（`VERIFIED_LOCAL_READONLY`）

直接读取 `<HOME>/.cache/multica/agy-forensics-v1/agy-fail-01a2401c-29c3fdca3ced4a75-1796371935071580883.json`（`1,226 bytes`，SHA-256：`04488b06c87adfb6eb212df50a0f07b5844e3895468ff211ea2cb82d51fb1614`）：

| 核验维度 | 实读字段值（脱敏） | 工程含义 |
|---|---|---|
| Schema & 关联 | `schema_version: "1"`, `task_id: "01a2401c"`, `attempt_id: "29c3fdca3ced4a75"`, `captured_at: "2026-12-04T08:12:15.071580883Z"` | 取证留存与 Run/Attempt 关联层**工作正常** |
| 二进制身份（启动前快照） | `version: "1.5.23"`, `sha256: "df8abb2cbdec63537fef6ff2dc4b9cc5791b5de73630dfcc0e6c83339d18d6c9"`, `pre_launch_hash_captured: true`, `version_best_effort: true` | 确认本次失败执行的是 **`1.5.23`** |
| 调用参数（脱敏） | `argc=13`: `[-p <redacted> --dangerously-skip-permissions --output-format <redacted> --model <redacted> --print-timeout <redacted> --log-file <redacted> --add-dir <redacted>]`，`resume_session: false` | 参数形态与上游 `#12002` 记录一致，无多余 custom_args |
| 进程退出与耗时 | `exited: true`, `signaled: false`, `exit_code: 2`, `wait_error: "exit status 2"`, `duration_ms: 230` | 子进程在 230ms 内主动返回码 2（非信号杀死） |
| 三路输出采集 | `stdout`: `bytes=0, available=false`；`stderr`: `tail_bytes=0, available=false`；`provider_log`: `state="empty", exists=true, size_bytes=0, truncated=false` | **有效诊断正文完全缺失**；`--log-file` 已创建但为 0 字节 |

#### 3.2.2 关联 `daemon.log` 阶段拆分与运行环境布尔量（脱敏）

- **阶段耗时拆分（纠正任务墙钟与子进程耗时混淆）**：
  - `08:12:06.535Z` `claimed` → `08:12:06.568Z` `environment_ready`（33ms）→ `08:12:13.463Z` `agent command` → `08:12:14.840Z` `agy started` / `runtime_started`（**准备与启动前开销 `8,272ms`**）→ `08:12:15.075Z` `agy finished` / `turn_completed`（**子进程实际运行 `230ms`**, `exit status 2`）→ `08:12:15.904Z` `finished`（总墙钟 `9,368ms`）。
- **本机非敏感环境与权限核验**：
  - OS/Arch：`Linux 7.0.0-44-generic x86_64`。
  - Daemon 进程环境一致性布尔量：`daemon_found=true`、`home_matches_user=true`、`agy_dir_in_daemon_PATH=true`、`daemon_TMPDIR_set=false`。
  - 目录/文件权限：`theb49_workdir`（存在，`0755`）、`tmpfs` 挂载点（存在，`1777`，可读写）、`agy_cache_dir`（存在，`0700`，可读写）、`gemini_dir`（存在，`0700`，可读写）、`agy` 二进制（常规可执行文件非 symlink，`0755`，`288,138,216` 字节，位于用户目录下）。
  - **额外关键发现（自动更新竞态线索）**：当前磁盘上的 `agy` 二进制已不再是 `1.5.23`，而是 **`1.5.24`**（`sha256: 4ac9bb6eb4814e0e9ecaa24b0b053214274cf17913e0395b288ed787f7fb29b9`），文件修改时间为 **`2026-12-04T08:12:46.068876Z`**——即在 `THEB-49` 失败（`08:12:15.071581Z`）之后 **30.997 秒**完成落盘，并被 Daemon 周期探针于 `08:17:51Z` 首次检出（此前 `08:07:51Z` 仍为 `1.5.23`）。

#### 3.2.3 上游 `#12002#issuecomment-7381121876` 完整版本时间线与 RCA 结论

核对上游 [multica-ai/multica#12002#issuecomment-7381121876](https://github.com/multica-ai/multica/issues/12002#issuecomment-7381121876) 后，完整时间线修正如下：

1. **2026-12-03 早期（`agy 1.5.22`）**：同宿主机、同模型 `gemini-4-neon-xhigh` 下 **11 次 Run 成功**。
2. **2026-12-03 `07:25:36Z–08:16:21Z`（仍为 `agy 1.5.22`）**：连续发生最初 3 次失败（其中 Attempt 1 `01a23acb-5d01` 曾运行 `3m30.8s`、执行 32 次工具调用并产生真实 token usage，仍以 `exit status 2` / `output_bytes=0` 结束；Attempt 2/3 快速退出；Attempt 3 期间 `08:16:15Z` 派生了 `agy` 后台自动更新）。
3. **2026-12-03 `~08:17Z`**：CLI 自动更新为 **`1.5.23`**。
4. **2026-12-04 `08:12:15Z`（`agy 1.5.23`）**：`THEB-49` 资格验证在 `230ms` 内 `exit status 2`，三路输出均 0 字节。
5. **2026-12-04 `08:12:46Z`**：本地二进制再次自动更新为 **`1.5.24`**（与 `THEB-49` 失败相隔 31 秒）。

**RCA 最终裁决：`ROOT_CAUSE_UNDETERMINED`（维持未定，撤回排除性断言）**
- 明确撤回 Integrator 报告（`#28/7405686428`）中"已排除网络/认证/配额"以及"升级 `1.5.23` 导致故障起始"两项推断：`1.5.22` 已先发生 3 次失败（包括 1 次跑了 3.5 分钟的失败），`1.5.23` 仅证明故障跨版本延续；三路 0 字节只能证明"子进程在将错误刷入捕获流之前以码 2 退出"，不能排除早期参数解析、环境变量差异、凭据/锁文件竞争、未 flush stderr 或自动更新竞态。
- **是否移出产品关键路径**：**正式建议移出（`DEFER_FROM_CRITICAL_PATH`）**。除了 `exit 2` 根因未明外，二进制会在无人工干预下于 31 秒级窗口内静默自升级（`1.5.22 -> 1.5.23 -> 1.5.24`），在未实现版本锁定与可观测错误输出前，不适合承担生产关键路径节点。
- **保留独立 Neon Agent 能力的可行方式**：通过当前正在使用的**直接独立 Agent 会话（Direct Session，绕开 Multica Daemon 派生链）**保留 Neon 的架构规划、深度调查与只读交叉复审能力；但严格遵守两条前提：1）Direct Session 成功**绝不等同于** Multica `agy` Runtime 恢复；2）若将 Direct Neon 纳入任何非自身提案工作的 N5 独立复审，必须另行记录其有效模型身份、作者隔离边界与额度来源，且 **Neon 绝不担任自身 Option E/E+ 设计的唯一验证者**。
- **未来若需定位 RCA（另行批准，本轮不执行）**：在隔离目录执行最小单变量对照（固定二进制副本禁止自升级，依次单独变化：`daemon argv` vs 直接 `-p`、`cwd`、`--log-file` 路径位于非 `tmpfs`、剥离/保留 daemon 环境变量、`--output-format`），单次测试不触发自动重试。

### 3.3 `THEB-47` Sol/GLM 混路运行时因果确证与 N5 候选评估

#### 3.3.1 运行时 JSONL 精确因果链（`VERIFIED_RUNTIME`）

读取 `THEB-47` 对应的本地 pi-session 聚合事件序列（`2026-12-04T07-12-57-021Z_01a23fe6-24bd-74be-aa23-22c26791e075.jsonl`，覆盖 `THEB-47` 首次 Run `01a23fe6-1f7b` 与续跑 Run `01a2401c-e782`；仅统计结构字段与错误码，不输出原始正文）：

| 事件行 | UTC 时间戳 | 事件类型 | 模型 / 切换详情 | 触发原因（实读） |
|---|---|---|---|---|
| L3 | `07:12:57.884Z` | `model_change` | 初始化为 `magpie/codex/gpt-6.2-sol`（`thinkingLevel: high`） | Run 1 启动 |
| L65 | `07:14:44.077Z` | `message(error)` | `magpie/codex/gpt-6.2-sol` 返回 `stopReason: error` | **`Error Code cyber_policy: This content was flagged for possible cybersecurity risk`** |
| L64/66 | `07:14:44Z–07:15:06Z` | `model_change` | `magpie/codex/gpt-6.2-sol` → **`magpie/group/free-glm`** | 命中全局配置 `retry.modelFallback: true` + `fallbackOn: any` + `fallbackChains.default[0]: magpie/group/free-glm:high` |
| L226 | `08:13:10.318Z` | `model_change` | `magpie/group/free-glm` → `magpie/codex/gpt-6.2-sol` | Run 2 恢复会话，命中 `fallbackRevertPolicy: cooldown-expiry` |
| L248 | `08:13:45.678Z` | `message(error)` | `magpie/codex/gpt-6.2-sol` 再次返回 `stopReason: error` | **再次触发 `Error Code cyber_policy`（距 Run 2 开始仅 35 秒）** |
| L249 | `08:14:02.776Z` | `model_change` | `magpie/codex/gpt-6.2-sol` → **`magpie/group/free-glm`** | 再次静默降级至 `free-glm` 并完成剩余全部工作 |

**两轮合计有效轮次分布**：
- `magpie/codex/gpt-6.2-sol`：9 次 `toolUse` + 2 次 `error`（有效贡献 **8.8%**）
- `magpie/group/free-glm`：**91 次 `toolUse` + 2 次 `stop`**（有效贡献 **91.2%**）

**配置层双边印证（实读 `agents.json` 与本地两份 YAML）**：
- `Suntory Reviewer` 与 `Suntory Integrator` 均配置了 `custom_args: ["--config=<HOME>/.config/suntory/omp-strict.yml"]`，该文件明确设定 `retry.modelFallback: false`。
- `Suntory Sol Reviewer` 配置为 **`custom_args: []`**，直接继承 `<HOME>/.omp/agent/config.yml` 中的 `retry.modelFallback: true`、`fallbackOn: any`、`fallbackChains.default[0]: magpie/group/free-glm:high`。

**对 N5 的两层决定性含义**：
1. **历史与当前因果闭环**：证明 `THEB-47` 混路并非偶然统计误差，而是 `cyber_policy` 拒绝 × 缺失 `omp-strict.yml` × 全局 `fallbackChains` 的确定性结果；同时说明 `THEB-47` 的 deck v1/v2 实际上由 `free-glm` 主导完成（91.2%），**与 `Suntory Integrator` 属于同一底层模型**。
2. **修复 `omp-strict.yml` 后的现实约束**：给 `Sol Reviewer` 加上 `omp-strict.yml` 后，虽能杜绝静默降级（改为 fail-closed），但在涉及安全对抗测试（symlink 攻击、竞态注入、权限伪造、附件目录穿越 `THEB-43`、安全默认 `THEB-39`）时，`codex/gpt-6.2-sol` **本身会被上游 `cyber_policy` 阻断**。因此，**不能假设"补上一行 `--config` 就能让 Sol 胜任 Tier-2 安全包复审"**。

#### 3.3.2 N5 候选路线矩阵（零新消费只读评估）

| 候选路线 | 适用范围 | 已知优势 / 证据 | 未验证项（`NOT_VERIFIED`） | 能否作为 Tier-2 主力 |
|---|---|---|---|---|
| **OMP + `Sol`（补 `omp-strict.yml` 后）** | Tier-1 常规非安全包（`THEB-40/41/42`） | 已有配置与接入，代码阅读能力强 | 1）补 strict 后实际阻断 fallback 的正负对照；2）常规业务代码是否不触发 `cyber_policy`；3）gateway alias 的 upstream attribution | **否（高风险）**：安全对抗任务已两次实测触发 `cyber_policy` |
| **直连独立 Codex / OpenAI 路由（绕开 Magpie 网关）** | 视实际作者模型决定（对 Composer/DeepSeek 代码独立） | 可提供更清晰的官方 provider 归因 | 1）当前 auth/quota/overage 边界；2）是否同样触发 `cyber_policy`；3）单次小样本只读资格验证 | **待单次小样本验真**（若不受 `cyber_policy` 阻断且作者非同家族） |
| **Direct Neon 会话（独立非 Multica 会话）** | 架构复审 / 对非 Neon 设计的独立代码复审 | 本会话实证稳定运行、无 `cyber_policy` 阻断 | 1）作为产品 PR 复审者的标准只读证据落盘流程；2）额度可持续性；3）严禁复审 Neon 自己设计的 Option E/E+ | **候选（需 Owner 明确独立性边界与只读收口格式）** |
| **Owner 独立人工终审** | 任意 Tier-2 高风险/安全包 | 最高权威与零模型同源风险 | Owner 时间带宽约束 | **兜底终审（不可自动豁免）** |

### 3.4 本机工作区 / 进程 / 配额只读复核（更正 `F-07`）

- **文件系统与配额分离实证**：
  - 根文件系统（`/`）：`118G` 总容量，`88G` 已用（`75%`），`30G` 可用；Inodes 使用率 `35%`（`2,723,746 / 7,864,320`）。
  - 临时文件系统（独立 `tmpfs`）：`16G` 总容量，**`13G` 已用（`80%`）**，`3.2G` 可用；**Inodes 使用率高达 `88%`（`912,321 / 1,048,576`）**。
  - **结论修正**：首轮将跨目录 26 GB 合并叙述不够严谨；真正逼近阈值的是**独立 `tmpfs` 分区的空间（80%）与 inode（88%）**，这与先前 `EDQUOT` 报错以及 `THEB-47` 改用主盘独立 full clone 后成功复跑完全吻合。
- **5 个残留 `astro dev` 进程状态复核**：
  - 全部 5 个进程状态均为 **`STAT=Ssl`**（多线程可中断休眠会话首进程），运行时间约 `2 天 22–23 小时`（源自历史 `theb-9` 目录），单进程 RSS `285–372 MB`（合计 ~`1.69 GB`）。
  - **正式更正**：它们是**长期残留的孤儿活进程（orphan live processes）**，不是内核 `Z` 状态僵尸进程；结束它们可回收约 1.69 GB 内存，但不会自动释放 `tmpfs` 磁盘占用（除非句柄指向已删除临时文件）。任何进程终止与目录清理均须经只读归属确认并获 Owner 单独授权后执行。

---

## 4. 修订后的 N7 安全等价方案（直接回应反方 01 册 A–E）

### 4.1 问题 A：可落地的 GitHub Actor / Ref / Permission 矩阵

**先正面承认反方核心反证**：经重新核对 GitHub Fine-Grained PAT 文档与本仓库 Ruleset（`L1 28622917`、`L2 28622822`、`L3a 28622826`、`L3b 28622828`），**同一 GitHub 用户签发两个 PAT 无法构建两个独立主体**：`Contents: write` 是仓库级权限，当 `L1 required_approving_review_count=0` 且 `L3a` 无 PR 规则时，持有该用户身份的 Builder 既能直接推送 `L3a`，也能自行合并已绿灯的 PR。因此，**本轮正式撤回"同账号双 PAT 等价"与"身份隔离可延后并行"两项首轮建议。**

同时，本轮通过 GitHub API 核实了一项关键前置事实：**`Skyline-Gazer/Suntory` 属于 `Organization` 仓库且为公开仓库（`owner_type: "Organization"`, `private: false`）**。这意味着 GitHub 完整支持 Organization 级 Rulesets、GitHub App 独立主体、`bypass_actors`、以及 `required_approving_review_count >= 1`（作者不能自批 PR）。据此提供两套**硬隔离二选一落地矩阵**（必须在 W1 写入准入前完成实测）：

#### 方案 A1（首选，适配 Option E+）：独立 GitHub App 双主体隔离

| GitHub 主体（Actor） | 身份实体 | 仓库权限范围 | `L3b` (`attempt/*`) | `L3a` (`fix/r2-wp-*` 等) | `L1` (`main`/`dev`) & `L2` (frozen) | `r2/authority-ledger`（权威账本） |
|---|---|---|---|---|---|---|
| **Builder Actor** | 独立 GitHub App `suntory-builder-bot`（安装令牌短生命周期） | 仅 `Contents: write`、`Pull requests: write`；**无 `Administration`**；**不在任何 `bypass_actors`** | 允许推送当前授权 `attempt/<wp>/e<N>-<id>`（L3b 禁删+禁强推） | **Ruleset 禁止直接更新（`update` + `pull_request` + `required_approving_review_count: 1`）**；只能开 PR，**不能自批也不能自行合并** | 禁止直推与合并（`L2` 全部冻结，`L1` 需审批） | **只读**（Ruleset `update` 仅允许 Promoter/Owner bypass） |
| **Reviewer Actor** | 独立只读令牌（或独立 Reviewer App） | 仅 `Contents: read`、`Pull requests: write`（仅评注/提交 Review，无写代码权限） | 只读 | 只读 + 可提交 PR Review 结论（不持有晋升合并权限） | 只读 | 只读 |
| **Promoter / Owner Actor** | Owner 账号 `markd3ng`（或仅由 Owner 控制的受控 Promoter App，凭据**不进入** Builder 环境） | Repository Admin / Ruleset 显式 `bypass_actors` | 只读或归档冻结已闭环 attempt | **唯一允许批准 PR 并执行晋升合并的主体** | 维持现有 L1/L2 保护 | **唯一允许写入/推进权威账本的主体** |

- **关键硬件/主机隔离前提**：Builder Runtime（Multica Daemon / Executor 工作区）中**绝不挂载 Owner 的 `gh` 登录态、SSH 私钥或 Admin PAT**；仅注入 `suntory-builder-bot` 的安装 Token。若宿主机当前 Multica Daemon 与 Owner 共享同一 Linux 用户与默认 `gh` 凭据目录，则必须在准入前将 Builder 的 git/gh 凭据上下文显式隔离（独立 `GH_CONFIG_DIR` / `GIT_CONFIG_GLOBAL` + 仅限 Builder App token，且负控验证 Builder 进程无法读到 Owner 凭据）。

#### 方案 A2（零新账号回退，适配 Option D / 早期试点）：Fork 或无推送权限人工晋升

若 Owner 不愿在 W1 试跑前创建 GitHub App 或改造宿主机凭据隔离：
- **明确不宣称 Option E+ 已达成 `EQ-01`**；
- Builder 仅在隔离 Fork（或只读上游 + 本地导出 git bundle / patch）产出候选提交，**完全不持有上游 `Skyline-Gazer/Suntory` 的写权限**；
- 由 Owner（在独立可信终端）核验精确 SHA 与独立复审收据后，手动拉取并推送到对应 L3a canonical branch。

### 4.2 问题 B：N7 原始合同逐项映射 `EQ-01..07`（显式区分等价与 Erratum）

| 原 N7 合同要素 | 修订方案（E+ / A1）中的承载机制 | 等价定性 | 对应 `EQ` |
|---|---|---|---|
| **Active Authority Grant**（先于派发、非候选自报） | 受保护分支 `refs/heads/r2/authority-ledger` 中的 JSON 记录（仅 Owner/Promoter 可写），每单含 `{wp_id, grant_id, active_epoch, max_epoch: 3, run_uuid, attempt_ref, expected_base_sha, canonical_ref, superseded_epochs}` | **STRICT_EQUIVALENT**（以受保护 Git ref 替代本地易漂移元数据） | `EQ-03` |
| **Actual `run_uuid` 绑定**（解决派发前未知 Run ID） | **两阶段准入握手**：1）派发前账本预写入 `state: "GRANTED_PENDING_BIND"` 与 `grant_id`；2）Multica 派发返回真实 `run_uuid` 后，Promoter/Owner 写入 `run_uuid` 置为 `ACTIVE`；**绑定完成前 Builder 禁止推送，晋升检查器拒绝任何未绑定真实 `run_uuid` 的候选**（不虚构平台 atomic dispatch API） | **REQUIRES_OWNER_N7_ERRATUM**（将隐式同步绑定显式化为两阶段绑定） | `EQ-03` |
| **`epoch 1–3` 与 `superseded_epochs` 不可逆推进** | 权威账本严格限制整数 `1 <= epoch <= 3`；每次重派先将旧 epoch 写入 `superseded_epochs` 并冻结旧 attempt ref，拒绝 `e4` | **STRICT_EQUIVALENT** | `EQ-02`, `EQ-03` |
| **本地文件锁 `flock` + `lease_id` + `grace` 租约** | 退役本地 `flock`/`koffi` 文件锁；以"单一受保护权威账本 + 每 WP `WIP=1` 串行授权 + `superseded_epochs` 拒绝旧写者晋升"替代并发写冲突防护 | **REQUIRES_OWNER_N7_ERRATUM**（安全模型从"本地并发文件锁"替换为"服务端权威单写者晋升门禁"，**不再冒称原样保留 lease 文件锁**） | `EQ-01`, `EQ-02`, `EQ-03` |
| **Attempt 分支写后防篡改（旧 attempt 不可续写）** | `L3b` 禁止删/强推 + 权威账本钉扎 `reviewed_head_sha` + 已闭环 attempt 迁入 L2 冻结清单或打只读归档 tag 后删除可变分支（由 Promoter 执行） | **STRICT_EQUIVALENT**（修复"仅禁强推仍允许 fast-forward"漏洞） | `EQ-02` |
| **Expected Canonical SHA 与 CAS 晋升** | 不依赖 GitHub Merge API 替代 CAS；Promoter 合并前执行精确基线与头提交校验（详见 4.3 节），若目标 ref 已移动或 head 已漂移则直接 fail-closed 拒绝 | **STRICT_EQUIVALENT** | `EQ-04` |
| **Checkpoint / Trailers / Hygiene / 拒绝 Stale Comments** | 晋升门禁仍校验 `checkpoint.json` 结构、关键 trailers（`Grant-Id`/`WP-Id`/`Epoch`）与账本一致性、合成脱敏扫描；所有评论仅作通知，**永不作为授权或晋升依据** | **STRICT_EQUIVALENT** | `EQ-06`, `EQ-07` |

### 4.3 问题 C：不可篡改独立 Verifier 与非原子 Merge/Review 防护

1. **独立 Acceptance Deck / Verifier 的信任边界（`EQ-05`）**：
   - 严禁仅依赖候选 PR 分支内的 `.github/workflows/*` 或 `scripts/*` 做终审依据（候选 PR 可篡改测试断言或伪造退出码 0）。
   - 具体落地方式：**独立的受保护 Verifier Ref**（如 `refs/tags/v-verifier-r2-pinned` 或仅 Owner 可写的 `r2/verifier-trusted` 分支），CI 工作流定义固定从默认/受保护基线运行（或由独立可信 Runner 执行），执行前先核验 verifier 树 SHA-256 digest 与账本钉扎值一致，再只读检出候选 PR 的 `exact_head_sha` 进行黑盒测试，产出不可伪造的 `check_run` 收据（绑定 `exact_head_sha` 与 `verifier_digest`）。
   - 复用 `THEB-47` 产出的有价值资产：将其 `CLI-4` 等权威反例迁移为 `EQ-03/04/05` 的可运行负控测试，不再为已拟退役的本地文件锁投入修补。
2. **PR Merge 与 Review Threads 的非原子覆盖防护（`EQ-04` / `EQ-06`）**：
   - 明确撤回首轮"等待 3–5 分钟"和"30 行脚本"等非工程化表述。
   - **合并前确定性门禁合同（Promoter 执行，任意项失败即 fail-closed）**：
     1. 通过 GitHub API 分页完整拉取 PR 状态、全部 `reviewThreads`、全部 `reviews`（含 top-level summary，识别最新 `CHANGES_REQUESTED` 或未处置阻断评论）、以及 `exact_head_sha` 下的全部 `check_runs`（不靠盲等窗口）；
     2. 逐项核对：必备 `check_run` 的 `app.slug`、`name`、`status == completed`、`conclusion == success`、`head_sha == reviewed_head_sha`；若第三方 Bot（如 Sourcery/Devin）缺失或仍为 `in_progress`，**不得放行**，必须等待终态或由 Owner 显式签署带理由的 disposition；
     3. 校验 `live_canonical_sha == expected_canonical_sha`（防护目标分支漂移）且 `pr.head.sha == reviewed_head_sha`（防护审核后偷偷追加提交）；
     4. 执行受控合并（优先 `fast-forward` 保持 commit SHA 一致；若使用 merge/squash commit，则立即在权威账本落盘 `candidate_sha -> accepted_canonical_sha` 不可变映射）；
     5. **合并后迟到事件处置**：若在晋升完成后出现新的高危/阻塞 Review finding，系统**立即暂停下游 W2/W3 集成并升级 Owner**，创建后续修复单，不宣称"自动无损回滚"。

### 4.4 问题 D 与历史资产处置

- `THEB-38` 维持 `blocked`（原尝试域已耗尽，绝不重置）；`PR #40`（`63eae7b9`）与 `PR #43`（`e7a92142`）保持未合并只读历史证据。
- `THEB-46`（`PR #45@d583a88d`）与 `THEB-47`（deck v2）的有效设计资产保留归档，待 Owner 裁决是否关闭 `PR #45` 及正式废弃旧 LOCKFIX 实现路径（见第 8 节 `OD-AUDIT-01`）。

### 4.5 问题 E：W1–W3 Canonical Branch 谱系核对（绝不默认直合 `dev`）

核对冻结 DAG（`84e06ad5:docs/analysis/2026-12-02-round2-neon-planning-closeout/02-corrected-execution-dag.json`）后，明确确认本方案与冻结谱系完全对齐：

| 波次 | WP ID | Multica 单号 | 复审等级 | 起始基线 | L3a Canonical 目标分支（绝非 `dev`） | 独立前置与下游衔接 |
|---|---|---|---|---|---|---|
| **W1** | `B2-W1-TAX-ID-LEGACY` | `THEB-40` | `TIER_1_ROUTINE` | `921d3ec1` 干净检出 | `fix/r2-wp-tax-id-legacy` | 满足共同 `EQ-01..07` + Tier-1 独立资格后**可首批启动** |
| **W1** | `B2-W1-SURFACES-FEEDS-INDEX` | `THEB-41` | `TIER_1_ROUTINE` | `921d3ec1` 干净检出 | `fix/r2-wp-surfaces-feeds-index` | 同上（5 包 `owned_paths` 严格不相交） |
| **W1** | `B2-W1-PAGEFIND` | `THEB-42` | `TIER_1_ROUTINE` | `921d3ec1` 干净检出 | `fix/r2-wp-pagefind` | 同上，可与 `THEB-40` 作为首批 2 个试点包 |
| **W1** | `B2-W1-CONFIG-DIAG-SEC` | `THEB-39` | `TIER_2_CRITICAL` | `921d3ec1` 干净检出 | `fix/r2-wp-config-diag-sec` | **保持 fail-closed**，直至独立 Tier-2 路线通过资格验证 |
| **W1** | `B2-W1-ATTACH-CONTAIN` | `THEB-43` | `TIER_2_CRITICAL` | `921d3ec1` 干净检出 | `fix/r2-wp-attach-contain` | **保持 fail-closed**，安全含目录穿越测试，须防 `cyber_policy` 阻断 |
| **W2** | `B2-W2-CANDIDATE-INTEGRATE` | `THEB-44` | `TIER_2_CRITICAL` | 合并 5 个已验收 W1 canonical SHA | `poc/r2-candidate-poc7` | 组装 `suntory-theme-0.0.0-poc.7.tgz` 与 provenance |
| **W3** | `B2-W3-QPKG-QUAL` | `THEB-45` | `TIER_2_CRITICAL` | `poc/r2-candidate-poc7` 验收 SHA | `qualification/r2-qpkg-poc7` | 外部消费者验证与 L3 digest 冻结；全程不触碰 `dev`/`main` |

---

## 5. 修订后的轻量 Multica 架构（Option E+ vs E vs D）

### 5.1 Option E+、Option E 与人工 Option D 的量化对比（回应反方 01 册问题 D）

| 评估维度 | **Option E+（修订首选）** | **Option E（首轮纯轻量）** | **Option D（人工串行兜底）** |
|---|---|---|---|
| **核心形态** | 现有 Coordinator（单次派发+PR 反馈归集）+ Builder + Independent Reviewer + GitHub 独立双主体门禁 | 去掉常驻协调环节，由 Builder + Reviewer + GitHub 门禁配合 Owner 触发 | 停用多 Agent 自动编排，单 Builder 产出补丁/Fork，Owner 手动驱动复审与晋升 |
| **Owner 干预次数 / 每 PR** | **2 次**（开工授权/建 grant 1 次 + 最终验收合并 1 次；Bot/Reviewer 返工由 Coordinator 打包流转） | **4–6 次**（开单、发现 PR Bot 评论、手动转发给 Builder、二次触发复审、最终合并） | **5–8 次**（每次派发、拉取代码、触发复审、转发意见、本地验证、手动推送） |
| **单 PR 反馈回转延迟** | 低（CI/Review 终态由 Coordinator 一次打包转 Builder，按 fingerprint 合并，不逐条轰炸） | 中高（依赖 Owner 人工巡检 PR 页面才能发现 `MC-21` 类 Bot 线程） | 高（完全串行绑定 Owner 在线时间） |
| **安全边界前提** | 必须先完成 `EQ-01..07`（独立 GitHub App/凭据隔离 + 不可篡改 Verifier） | 同左（若未建双主体隔离，则同样不满足 `EQ-01`） | **天然满足 `EQ-01`**（Builder 无上游写权限，Owner 为唯一上游写者），但仍需独立 Reviewer 满足 N5 |
| **协调冗余 Run 风险** | **可控**（需落地 5.2 节互斥去重规则；否则维持每终态 2 Run） | 低 | 零 |
| **适用阶段** | 完成 A1 双主体隔离与去重改造后的常规 W1–W3 交付 | 不再推荐作为独立选项（被 E+ 严格占优） | **若 Owner 暂不创建 GitHub App，或 E+ 试点触发止损时的立即可用回退** |

**为什么不再将 PR 反馈责任退回给 Owner**：`PR #45@df2d8eea` 与 `MC-21`（`#28/7405686428`）已经给出了实证教训——GitHub Bot 评论不会原生唤醒 Multica Builder，如果撤销 Coordinator 的 PR 反馈归集职责，Owner 就会被迫充当人肉 Webhook，在 5 个 W1 包并行或迭代时迅速演变为最高昂的瓶颈。

### 5.2 根除重复协调 Run 的最小规则改造

基于 3.1 节实证（`THEB-46`、`THEB-47`、`THEB-28` 全部因**双触发叠加**产生 2 次 Integrator Run），无需新建 Scheduler 或 Webhook Bridge，只需落地三条最小确定性约定：

1. **单触发互斥规则**：凡是由 Coordinator 注册了 `terminal wakeup` 的子任务，执行器（Builder / Reviewer）的交付评论**禁止 `@Suntory Integrator`**（仅写结构化状态头与精确 SHA），让终态交接**唯一**由 `terminal wakeup` 触发；反之，无 wakeup 时才允许 `@mention`。仅此一条即可消除 `THEB-46`（`01a2401e-86b8`）与 `THEB-47`（`01a2402a-e1a3`）两类 100% 冗余 Run。
2. **终态幂等守卫**：Coordinator 收到唤醒后，先读权威账本 `(wp_id, last_processed_run_id, last_processed_head_sha)`，若当前触发对应的 `run_id` 与 `head_sha` 已被处置，直接静默退出（不发重复确认长评）。
3. **角色硬分离红线**：Coordinator 仅负责派发、依赖检查、PR 反馈按 fingerprint 打包归集与异常升级；**物理与制度双重禁止 Coordinator 自行调用内部同模型 subagent 签发 N5 `ACCEPT`**（杜绝 `THEB-46` 事故重演）。

### 5.3 原生能力与外部方法论（`pstack` / Legion / PyBot）的边界

- **原生 Multica 只用已验证能力**：Issue/依赖关系、单次 `terminal wakeup`（互斥去重后）、有界 WIP、Run 记录；不假设不存在的"PR review comment 原生事件"，也不把新建独立 Project、Squad、7 个 Skill 或外部 Webhook Bridge 作为 W1 前置。
- **外部借鉴按需保留**：保留 `pstack` 的问题前提质疑（Attack the Premise）、TDD、边界纪律与有界清理，**不引入**自主 shipping/loop/arena；借鉴 Legion 的**凭据隔离理念**而非容器编排；借鉴 PyBot 的**基线对照与 review-first**而非以速度折抵安全。

---

## 6. 最小实施与验证范围（Bounded Pilot & Stop-Loss）

### 6.1 分阶段最小验证路径（不构成新一轮重型 W0）

1. **阶段 0 — 只读基线与授权确认（待 Owner 签批）**：
   - 核对本机 `tmpfs`（80% 空间 / 88% inode）与 5 个 `astro dev` 孤儿活进程的归属，确认无未推代码/取证数据后，按 Owner 授权分项释放；
   - Owner 在方案 **A1（建独立 Builder GitHub App，走 E+）** 与 **A2（零新账号 Fork/手动晋升，走 Option D）** 之间二选一，并签署对应 N7 勘误（若选择退役本地 `flock`）。
2. **阶段 1 — Disposable Ref 上的最小安全等价验证（`EQ-01..EQ-07`）**：
   - **严禁在生产 `main`/`dev`、L2 冻结 ref 或真实 L3a canonical branch 上执行负控推送**；
   - 仅在临时一次性测试分支（如 `sandbox/r2-eq-check-*`）与合成提交上，由**非 Option E+ 设计者**（不能仅由 Neon 自测自签）逐项跑通 `EQ-01..EQ-07` 的负控拒绝与正控通过，并将规则读回与拒绝回执归档；
   - 任何一项 `EQ` 无法在生产等价条件下证实，即标记 `NOT_VERIFIED` 并**阻断自动写入**（仅允许走 A2 人工兜底或暂缓）。
3. **阶段 2 — 按 N5 风险分层的 W1 有界试点**：
   - **先启 Tier-1 常规包**：在共同 `EQ-01..07` 与 Tier-1 独立资格（如补齐 `omp-strict.yml` 并通过单次正负对照的 Reviewer）达标后，优先启动 `THEB-40`（`fix/r2-wp-tax-id-legacy`）与 `THEB-42`（`fix/r2-wp-pagefind`），每包严格 `WIP=1`，锚定 `921d3ec1`；
   - **Tier-2 维持 fail-closed**：`THEB-39`、`THEB-43`、`THEB-44`、`THEB-45` 继续保持阻塞，直至具备非 `cyber_policy` 阻断且可独立归因的 Tier-2 Reviewer 路线（直连独立模型或 Owner 独立终审）通过小样本资格验证。

### 6.2 修订后的试点指标与止损口径

采用反方建议的 6 项轻量指标（不另建 Dashboard）：
1. **实际 Accepted Increment**（满足合同、精确 SHA 与独立权威记录，不等同简单 PR merge）；
2. **技术返工轮次 / 包**；
3. **协调 Run / 执行 Run 比**（目标从历史 `2.97:1` 降至 `<= 1.0:1`）；
4. **人工救火次数 / Accepted Increment**；
5. **墙钟停滞拆解**（区分等待 Owner、额度/runtime 不可用、排队与纯技术执行时间）；
6. **计费覆盖率 / Unknown Cost 标注**（明确区分 `cost_usd_ticks=0` 与真实零费用）。

**48 小时试点止损阈值**：
- 计时起点为"安全准入通过 + 额度就绪 + 首个 W1 包实际开工"，不把等待 Owner 审批或外部配额暂停误判为技术失败；
- 触发任一条件立即停止自动扩张并上报 Owner：1）同根因连续 2 次失败；2）出现任何绕过 `EQ-01..07` 或模型静默混路的事件；3）48 小时有效工作窗口内未产出至少 1 个完整通过全部门禁的 Tier-1 Accepted Increment（**绝不允许为凑数量而降低任何安全或独立复审门禁**）。

---

## 7. 仍存在的分歧（Remaining Disagreements — 提请 Owner 裁决）

经过本轮双向对账，我方与 ChatGPT 反方在核心方向（退役旧 LOCKFIX 实现、采用 Option E+ 轻量编排、移出 `agy`、先验真再放行、严格隔离凭据、按 Tier 分层推进）上已高度收敛，但以下 **4 项实质性分歧**仍待 Owner 最终拍板：

1. **分歧 1：`Sol (Codex)` 在补齐 `omp-strict.yml` 后能否作为 Tier-2 安全包主力候选？**
   - 反方意见：建议先核验 Sol 严格配置，并列排查直连候选。
   - 我方证据与坚持：本轮 `THEB-47` JSONL 实证显示 `magpie/codex/gpt-6.2-sol` 在安全对抗内容上**两次主动触发上游 `Error Code cyber_policy`**。补上 `omp-strict.yml` 只能阻止静默降级为 `free-glm`，不能消除 `cyber_policy` 拒绝。因此我方主张：**将 `Sol + omp-strict` 仅限定用于 Tier-1 常规业务包（`THEB-40/41/42`），不再把时间消耗在尝试让 `Sol` 通过 Tier-2 安全包（`THEB-39/43`）资格上**，Tier-2 应直接评估不受该策略阻断的直连路线或人工独立终审。
2. **分歧 2：`PR #45`（`d583a88d`）是否应再补充一次真正独立的 N5 Reviewer Run 后合并，还是直接归档止损？**
   - 反方意见：不据旧 `df2d8eea` 直接关闭，可保留未合并或归档，并保留 Track A/C 有效资产。
   - 我方证据与坚持：本轮实证 `THEB-46` 仍未经过真正的独立 N5 复审（仅为 `free-glm` 内部同模型自审），且 `PR #45` 指向 `dev` 且主要服务于旧 LOCKFIX Track B（`verify-lockfix`）。若 Owner 批准转向 Option E+ 退役旧锁，我方主张**不再为 `PR #45` 消耗额外独立复审 Run，直接关闭/归档 `PR #45` 并按需摘取其中通用文档资产（如失败闭环脚本规范）**，避免沉没成本继续扩大。
3. **分歧 3：W1 启动前是先投入时间配置 GitHub App 双主体隔离（Option E+ / A1），还是立即采用零新账号人工拉取晋升（Option D / A2）先交付 1–2 个 Tier-1 包？**
   - 反方意见：优先推进 Option E+，若替代失败才退回人工。
   - 我方建议：两者均安全等价（A2 甚至物理更严），取舍本质是 Owner 偏好——**如果 Owner 能在 1 小时内完成 GitHub App 创建与凭据解耦，选 A1（E+）最优；如果宿主机共享身份解耦涉及复杂环境改造，与其再花数天做基础设施，不如先用 A2（Option D）交付 `THEB-40` 与 `THEB-42` 验证产品链路**，再视吞吐需求升级到 A1。
4. **分歧 4：Multica 原生 `Skill` / `Squad` 机制是否值得在近期安排独立验证？**
   - 反方意见：现有违约不证明其无效，可视为独立 ROI 决策。
   - 我方坚持：在 W1–W3 交付首个可安装的 `poc.7` 真实产品增量之前，**坚决冻结一切非必要原生编排特性实验**（0 投入），等产品交付恢复正常节奏后再做独立 ROI 评估。

---

## 8. 最新 Owner Decision Register（`OD-AUDIT-01` 至 `OD-AUDIT-06` 修订版）

> 以下全部条目处于 **`PENDING_OWNER_DECISION`**，本轮答辩不执行任何变更。

| 决策 ID | 修订后建议方案 | 与 Round 1 / 反方的关键融合点 | 强制前置条件 | 明确禁止项 | 失败回退路径 |
|---|---|---|---|---|---|
| **OD-AUDIT-01** | **冻结旧 LOCKFIX 编码路线（`THEB-48` 保持不派发）；归档 `THEB-46`（`PR #45@d583a88d`）与 `THEB-47`（deck v2）有效资产，不再为旧锁投入新 Run** | 吸收反方意见：不以历史 `df2d8eea` 否定 `d583a88d` 的 8/8 修复，但基于本轮 `THEB-46` 无独立 Reviewer 与战略转向，建议归档止损 | Owner 显式确认停止旧 LOCKFIX 派发并记录 `PR #45` 处置（保留未合并 / 关闭归档） | 禁止在无新授权下启动 `THEB-48`；禁止合并 `PR #45` 至 `dev`；禁止删除历史 `THEB-38`/`PR #40/#43` | 若 Owner 仍坚持走旧 LOCKFIX，须先补齐 `THEB-46` 真正独立 N5 复审并解决 `THEB-47` 独立终审席位 |
| **OD-AUDIT-02** | **批准以 Option E+（或临时 A2 人工晋升）作为 N7 替代候选；须先在 disposable ref 验真 `EQ-01..EQ-07`，通过后由 Owner 签署 N7 勘误正式退役本地文件锁** | 完全吸收反方升级：撤回同账号双 PAT；身份隔离（`EQ-01`）提前至 W1 写入前；显式区分严格等价与 Owner Erratum | 1）Owner 选定 A1（GitHub App）或 A2（Fork/手动）；2）非 Neon 独立验证者完成 `EQ-01..07` 负控/正控；3）签署 N7 勘误 | 禁止在生产 canonical/frozen ref 上做负控测试；禁止跳过 `EQ-01` 提前释放 W1 写入；禁止重置 `THEB-38` | 任一 `EQ` 未通过即退回 A2（Option D 人工单写者拉取晋升），不自动倒退回修 `koffi` 文件锁 |
| **OD-AUDIT-03** | **正式将 Multica 内 `agy` 移出产品关键路径（维持 `blocked`、不重试、不改二进制）；以 Direct Neon 保留只读规划/交叉复审能力；为 `Sol` 补齐 `omp-strict.yml` 并仅限 Tier-1 试跑；Tier-2 另行验证无 `cyber_policy` 阻断的独立路线** | 吸收反方 `ROOT_CAUSE_UNDETERMINED` 与分层原则；融入本轮 `cyber_policy` 运行时因果与 `1.5.24` 静默更新证据 | 1）Owner 授权修改 `Sol` `custom_args` 并执行单次正负对照；2）Owner 批准 Tier-2 候选路线的一次性小样本只读资格验证 | 禁止触发新的 Multica `agy` Run；禁止重装/降级 Runtime；禁止自动 N5 waiver；禁止 Neon 终审自身 Option E+ 设计或 Sol 终审自身 deck | 若无合格 Tier-2 自动化路线，先交付 Tier-1（`THEB-40/41/42`），Tier-2 交由 Owner 独立人工终审或继续保持 fail-closed |
| **OD-AUDIT-04** | **采用 Option E+ 轻量编排（现有 Coordinator + Builder + Independent Reviewer + 按需 Architect），落地"单触发互斥"消除每终态双 Run，严禁 Coordinator 内部自审** | 完全吸收反方 E+ 方案，保留 PR 反馈归集职责不转嫁 Owner；加入本轮发现的 `@mention` vs `wakeup` 互斥与防同模型 subagent 自审硬红线 | 1）更新执行器与 Coordinator 交接约定实现单触发互斥；2）落实权威账本幂等守卫 | 禁止新建第 6 常驻 Agent、Webhook Bridge、独立 Project、Squad 或 7 Skills 作为 W1 前置；禁止 Coordinator 签发 N5 `ACCEPT` | 若 Multica 原生去重仍不稳定，退回 A2/Option D 人工串行推进 |
| **OD-AUDIT-05** | **基于本轮只读 `df`/`ps` 盘点，由 Owner 授权分项清理独立 `tmpfs` 占用与 5 个 `theb-9` 孤儿活进程（`STAT=Ssl`），并实施 Builder/Owner 主机凭据上下文隔离；不改全局 Daemon GC** | 完全吸收反方审慎边界：区分 `/` 与 `tmpfs`、区分孤儿活进程与僵尸、不盲删未确认资产、不改全局 Daemon GC | 确认待清理 `tmpfs` 目录与 5 个进程无未推送代码、无活跃任务、无取证文件后，由 Owner 显式授权执行 | 禁止暴力清空目录或 `git reset` 本机脏工作树；禁止无授权 kill 进程；禁止将 `TMPDIR` 约定冒充 OS sandbox | 若仅释放 `tmpfs` 不足，W1 工作区统一指定位于根盘充裕空间的独立隔离目录 |
| **OD-AUDIT-06** | **对 W0 历史单（`THEB-28/35/37`）按真实证据逐项账实核销，并在 `THEB-28` 协调路由正式迁移后再行归档** | 完全吸收反方要求：绝不以 W0 总验收伪造 0-run `THEB-35` 的 PASS；先迁出 `THEB-28` 活跃路由再归档 | 输出每单 exact accepted artifact SHA、真实执行态与残留 wakeup 清单 | 禁止篡改或补填伪造历史状态；禁止在未迁出活跃协调路由前关闭 `THEB-28` | 核销与 W1 试点解耦，不阻塞 Tier-1 准入准备 |

---

## 9. 证据索引及未验证项

### 9.1 固定基线与远端核心证据索引

| 类别 | 标识 / SHA / URL | 核验方式 | 关键用途 |
|---|---|---|---|
| **原始审计基线** | `c040c084a49347e4a020b8f1f976f5b076f72a21`（14 册） | 远端锚定 | Round 1 原始诊断与 Verdict 对照 |
| **反方复审基线** | `88cf3ade70184108ee05dadcb3862c02b1121f94`（4 册：`00..03`） | 完整通读 4 册 | 本轮逐项答辩的直接输入与分支基线 |
| **冻结 DAG 基线** | `84e06ad5cce7da3546ef87e1f64fccbf1e654ebe` (`02-corrected-execution-dag.json`) | 远端只读回读 | 确证 W1–W3 36 节点中 5 个 W1 canonical branch、Tier 分级与 `921d3ec1` 谱系 |
| **授权与现场评论** | `Skyline-Gazer/Suntory#15` (`7403354825`, `7404302785`, `7405200461`)、`#28` (`7405686428`) | GitHub API 只读 | 确认有界授权时序、`MC-21` 反馈缺口与 Integrator 原断言 |
| **仓库与 Rulesets** | `Skyline-Gazer/Suntory` (`owner_type=Organization`, `private=false`)；Rulesets `28622917`(L1), `28622822`(L2), `28622826`(L3a), `28622828`(L3b) | GitHub API 只读 | 确证支持真实 GitHub App 双主体隔离与当前 L1/L3a/L3b 真实缺口 |
| **PR #45 最新态** | `PR #45` HEAD `d583a88d2aff7a3bbc664f4d16d26753d2a97236`（`base=dev`, `merged=false`, 8/8 threads resolved, `sourcery-ai[bot] APPROVED` `6185612740`） | GitHub API 只读 | 对账历史 `df2d8eea` 与最新 `d583a88d` 状态 |
| **上游 `agy` 时间线** | [multica-ai/multica#12002#issuecomment-7381121876](https://github.com/multica-ai/multica/issues/12002#issuecomment-7381121876) | GitHub API 只读 | 确证 `1.5.22` 先发生 3 次失败（11 次成功在先），`~08:17Z` 更新 `1.5.23` |
| **Multica 实时现场** | 48 Issues；`THEB-39..45`（0 runs）；`THEB-46`（5 runs：`01a2401c-e349`, `01a2401e-4080`, `01a2401e-86b8` 等）；`THEB-47`（5 runs：`01a2401c-e782`, `01a2402a-23aa`, `01a2402a-e1a3` 等）；`THEB-48`（0 runs）；`THEB-49`（1 failed run `01a2401c-4b8e`） | `multica` CLI 只读 | 确证最新任务态、双触发重复 Run 与 `THEB-46` 无独立 Reviewer Run |

### 9.2 本机只读取证摘要索引（均已脱敏，不含密钥/原始路径/PID/正文）

| 取证对象 | 脱敏指纹 / 定位标识 | 核心证实事实 |
|---|---|---|
| **`THEB-49` Forensics JSON** | `schema_version=1`, `size=1226B`, SHA-256 `04488b06c87adfb6eb212df50a0f07b5844e3895468ff211ea2cb82d51fb1614` | `agy 1.5.23`（`df8abb2c...`），`230ms` 内 `exit 2`，`argc=13`，三路输出均 `0B` |
| **Daemon 日志 & 二进制状态** | `task=01a2401c-4b8e` 阶段记录 + 周期版本探针 + 二进制 `mtime` | 8.27s 准备启动 + 230ms 运行；失败后 **30.997s** 二进制自动更新至 `1.5.24`（`4ac9bb6e...`）；环境布尔量一致 |
| **`THEB-47` 运行时会话** | 会话 `01a23fe6-24bd-74be-aa23-22c26791e075` 聚合事件统计 + 两份本地 OMP 配置 | 两次 `cyber_policy` 报错触发自动降级；`free-glm` 实际执行 **93/102（91.2%）** 非错误轮次 |
| **`THEB-46` 运行时会话** | 会话 `01a23fe8-6d92-722f-983d-79180c1d3f45` 与内部子会话 `SurprisingDamselfly` 聚合模型统计 | Integrator 与其内部 review subagent **全部运行 `magpie/group/free-glm`**，确证无独立 Reviewer |
| **宿主文件系统与进程** | `df -h` / `df -i` / `ps` 状态统计 | `/` 75%（inode 35%）与 `tmpfs` 80%（inode **88%**）分属不同挂载点；5 个 `astro dev` 均为 `STAT=Ssl` 孤儿活进程（~1.69 GB RSS） |

### 9.3 明确未验证项清单（`NOT_VERIFIED`）

1. **`EQ-01` 至 `EQ-07` 的实际负控与正控测试**：尚未在 disposable ref 与独立 GitHub App/隔离主体上实跑，严禁宣称已完成等价替换。
2. **`agy` 退出码 2 的确切根因**：三路输出均 0 字节且已跨 `1.5.22 -> 1.5.23 -> 1.5.24`，在隔离单变量实验获批前保持 **`ROOT_CAUSE_UNDETERMINED`**。
3. **`Suntory Sol Reviewer` 添加 `omp-strict.yml` 后的实际行为**：尚未修改配置或执行正负对照测试（既未验证 fallback 是否被严格阻断，也未验证 Tier-1 常规业务代码是否零触发 `cyber_policy`）。
4. **Tier-2 独立审核候选（直连独立模型 / Direct Neon）的真实资格与额度边界**：未触发任何新付费/模型 Run，尚未获得真实 route receipt 与 upstream attribution 验证。
5. **本机 `tmpfs` 清理后 `EDQUOT` 是否完全消除**：未执行任何清理动作，须在 Owner 授权清理后以实测确认。
6. **Option E+ 试点吞吐与 48h 止损表现**：尚无 W1 真实试点数据，所有周期与返工改善目标均为待验预算而非已证结论。

### 9.4 零影响核验声明

本轮全部调查严格限于只读读取，交付物仅以独立分支 `review/neon-independent-audit-rebuttal-r2-2026-12-04`（基于 `88cf3ade70184108ee05dadcb3862c02b1121f94`）新增本脱敏答辩文档，未触碰原始 14 册审计报告、反方 4 册复审报告、`main`/`dev`、任何现有 PR/Issue/Ruleset、Multica 配置/任务状态或本地运行时与脏工作树。

**最终状态：`INDEPENDENT_REBUTTAL_REVIEW_READY`**  
**授权状态：`DISCUSSION_ONLY / NO_NEW_EXECUTION_AUTHORIZATION`**
