# 01 — Option E 的反证、安全等价契约与轻量编排建议

**状态：PROPOSED / NOT_IMPLEMENTED / NOT_AUTHORIZED**。基于 Neon 审计 03/05/06/08/09/10/11 与冻结 [N7/N5 合同](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md)、[DAG](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/02-corrected-execution-dag.json)。

## 1. 为什么 Option E 目前不等价

已独立通过 GitHub API 读回：L1 28622917 active（main/dev，no bypass，PR required、conversation resolution true、required approving review count 0、dismiss stale reviews false、5 个 GitHub Actions required checks）；L2 28622822 active（冻结 refs：update/non_fast_forward/deletion）；L3a 28622826 active（canonical refs：non_fast_forward/deletion）；L3b 28622828 active（attempt：deletion）。这是配置证据，不是负控推送测试。参见 [官方 Ruleset 规则](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)、[PAT 权限](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens)、[PR merge API](https://docs.github.com/en/rest/pulls/pulls)。

1. **身份不是 Token 字符串。** 同一 GitHub 用户发两个 PAT，不创造两个独立 author/promoter 主体；去除 Administration 权限可减少改规则风险，但 GitHub Contents write 是仓库级权限，并非“只准写自己的 attempt 分支”。官方 merge REST 权限要求 Contents write，sha 参数限制 PR HEAD，不提供 Owner-only 语义。若旧 Agent 仍能取得与 Owner 同一身份或凭据，禁止直推+Require PR 无法自动证明其不能自行合并合规 PR。不得将 bypass_actors=[] 等同 Owner-only；不能允许任何共享 admin 通过规则修改获得旁路。真正隔离须考虑独立主体、目标 ref 规则、合并权限、凭据不可由 Builder 取得，且核验实际仓库类型/功能支持。若个人仓库规则能力不足，考虑隔离 fork/独立 Builder 仓库或受控发布主体，但这些是候选，不预设支持或立即迁移。
2. **Git object immutable ≠ branch immutable。** Git commit 固定，ref 可更新。L3b 禁止删除+强推仍允许 fast-forward，不能让旧 attempt 只读、不能保护其他活跃 attempt。需要明确 active attempts 可写范围、已结束 attempts 冻结、旧凭据/写入路径撤销，以及权威记录中 pinned SHA 不随 ref 漂移。不能证明 per-attempt 服务端 ACL 时，优先 WIP=1、撤销旧凭据或独立 fork/主体，不能靠 worktree 命名假装硬隔离。
3. **单写者仍需要独立的 active authority。** 冻结 N7 要求每次 attempt 的 epoch 1–3、lease、run、ref、superseded_epochs，权威先于派发。Git trailers、PR 描述是 candidate 声明，不是授权。用受保护 Git ref/Owner 权威记录作为单一来源是可行候选，但应证明不可由 Builder 改写或冒充；comment 可编辑、共享身份可发评论，不能单靠文本签发。需解决实际 run ID 何时可知：预先预约授权或经受控 admission 握手绑定实际 run receipt，绑定前不准写；若平台不能保证，先串行人工/外部准入，不虚构 atomic dispatch API。
4. **PR merge 不等价原有 CAS。** Merge API 的 sha 约束 head，不直接约束 expected old canonical SHA；合并后可能生成不同 commit（merge/squash/rebase），须显式设计每 WP canonical branch 起始基线、allowed merge mode、expected target lineage、结果 SHA、candidate→accepted 映射及更新后的证据。原始 N7 检查包括 checkpoint/trailers、superseded epochs、未审冲突、hygiene、拒绝 stale comments，不能仅凭 PR 绿灯丢弃。采用受控单一 promoter 及服务端严格基线检查，验证目标变化拒绝/重新审核；不能把所有 CAS 语义归给 GitHub Merge。
5. **Review Thread 并不等于所有 findings。** Conversation resolution 是 code threads 的服务端门禁，不等于所有 top-level summary/review、晚到事件、误 resolve 或 bot 未运行都被覆盖。L1 实际 required approvals=0；5 项 Actions required checks 不含 Sourcery/Devin。复制 L1 并不能自动建立 N5 及 bot 完整性。#39 已经独立核验 32 条未解决线程在合并前创建，这确证需要门禁；仍需确认每条 disposition 与本次合并合同的实质关系。不要用 3–5 分钟时间窗当 provider 完结证明。必要 review 来源、expected check app、expected check names、成功结论、head/base、分页完整性、错误 fail-closed 和晚到事件都须明确。30 行只是规模猜测，不是验收要求。
6. **独立 Deck 的保护不是“受保护测试目录”一句话。** 需要 Builder 不可改的固定 verifier/test ref 与 trusted runner，或 Owner 单独核对的独立环境；候选 PR 能修改 workflow/脚本、生成假成功或篡改 expected outputs 时同源测试仍失效。源自 Sol 的新 deck 是 valuable before 证据，不是 E 的已验证 AFTER；如果改用 E，应复用有意义的权威反例，而不是继续花成本修已退役文件锁。

## 2. 最小安全等价验收（不是新一轮 W0）

Owner 如选择 E，先核验最小 permission / identity / active authority / actual review route。禁止在真实生产 canonical/frozen ref 上执行可能成功的“负控”推送。使用匹配的 disposable refs/repo、合成 commit、隔离主体，经授权测试并读回规则；真实规则覆盖还需静态核对 exact glob 和 actor。若无法证明生产等价，标 NOT_VERIFIED，绝不释放写入。

| ID | 需要保留的目标 | 负控 | 正控 | 期望证据 |
|---|---|---|---|---|
| EQ-01 | 实际身份隔离 | Builder 不可修改 Ruleset/权威/审批凭据，不可自行晋升 | 独立 promoter 按批准操作 | actor/permission readback + 实际拒绝 |
| EQ-02 | Attempt 与旧路径 | e1 返回不能写 e2/canonical；废弃 ref 不可更改；旧授权不可用 | 当前 e2 在授权范围写入 | pinned refs + revocation receipt + no forbidden changes |
| EQ-03 | Grant & bounded recovery | 缺失/错误 run、lease、epoch、target、fix pin、superseded 或 e4 必拒；候选自报不能授权 | 独立 grant 绑定 actual run、exact HEAD、唯一 active attempt | authority source/version, exact tuple, before/after |
| EQ-04 | Promotion lineage | 已审 HEAD 或目标 SHA 移动、错误 base/branch/target/未经审批的 merge 拒绝 | 合法 candidate→canonical promotion | before and after SHA / accepted evidence mapping |
| EQ-05 | Independent tests/checks | candidate 修改 test/verifier 或假 check；缺失/失败/pending/过期 check 不通过 | 固定可信测试在批准候选通过 | independent runner receipts & exact test digest |
| EQ-06 | Late/stale events | 旧 run 的 completed/comment/wakeup、迟到阻塞 finding、重复事件均不可释放下游 | 新有效终态只触发一次合法下一步 | route receipt, event ID, state comparison |
| EQ-07 | Hygiene and recovery | 合成 secret/path、未推送 dirty work、不完整证据拒绝晋升/禁止清理 | 干净证据与可恢复 checkpoint | synthetic negative/positive, no real credentials |

这些是验证目标，不要求新开发七套服务。首先复用现有 GitHub 规则、可信独立账户、现有 PR/CI、已有 before deck；无法满足时缩小试点范围或人工只读协调，而不是自动走回 LOCKFIX。Owner 需明确是否以 GitHub 权威记录替换原 Multica metadata 并怎样保留 checkpoint JSON/事件合同。若省掉 lease 等字段，必须明确是新安全模型及相应勘误，不得称“完全等价”而未证明。历史 THEB-38/PR #40/#43 保留；原域 exhausted，不重置。是否关闭 PR #45/后继 WP 或废弃实际代码路径，须 Owner 决定，先保留有效资产。

## 3. 轻量编排 E+（建议供讨论，不是 V4）

Neon 把角色数与运行开销绑定过强。冻结 V3 原是 3 核心职责 + 2 按需职责，不是五个常驻 Agent；PR Review Steward 原为专业职责优先，不是第六常驻 Agent。角色语义、运行实例、物理权限必须分开。

- Owner：产品范围、授权和最终晋升，不负责转发每条评论。
- Coordinator/Steward：沿用现有 Integrator，负责一次派发、合法依赖、PR 反馈归集、终态收货及异常升级。不得替代独立 Reviewer 或自签 grant。若该职责又导致每步两次 Run，必须修正 wakeup 合并策略。
- Builder：现有已验证 Composer 或符合合同的其他路线；独立分支/工作目录，最小权限，不修改测试权威。
- Independent Reviewer：根据 author、模型家族/供应商、实际 route 和 evidence 独立；兼任 Review Feedback 的技术分诊，不能靠模型名签资格。
- Architect/Integrator 按需：同根因两次失败即停，必要时复杂架构调查或 W2 集成；不启动固定额外环节。
- 原生 Multica 只做 task/依赖、一次性终态事件、有限 WIP、记录。官方 [唤醒](https://multica.ai/docs/zh/issue-wakeups)、[小队](https://multica.ai/docs/zh/squads)、[Skills](https://multica.ai/docs/zh/skills)、[GitHub 集成](https://multica.ai/docs/zh/github-integration) 可供核验；不假定原生 PR review comment event。实际 MC-21 确认 feedback gap。无需新 webhook bridge、全量 pstack 或隔离项目作为硬前置；选短小角色契约/本地可信指令与确定性规则组合。pstack Attack the Premise、Interrogate、TDD、boundary discipline、bounded cleanup 按需保留；不导入自主 shipping/loop/arena。Legion 借鉴凭据隔离而非容器编排，PyBot 借鉴基线对照与 review-first 而非净胜率折抵安全。
- 每 PR 生命周期：一次 Builder→Reviewer 触发；PR CI 完成时读取最新 HEAD 全部 review/thread/check（只在实际能力支持时使用 native trigger），尚未完结则使用一个有界等待/Owner 明确 disposition；新发现按 fingerprint 一次打包给原 Builder，不逐评论派发。若 reviewer run terminal，唯一下一步接手者/去重；若实际 platform 无法强制，只能承认人工回退或受控小脚本，不造新 scheduler。
- PR Gate 不允许仅凭 bot green 或全 resolved 通过；final reconciliation 与服务端规则、信任来源与精确 SHA 配合。迟到 after merge 的有效阻塞项暂停后续集成，不能自动无损回滚。
- 48h 试点从安全准入、资源可用且实际 W1 开工时计；不因等待 Owner、额度或不可用 runtime 误算技术失败，另计墙钟停滞；达到阈值立即停止自动扩张并提 Owner 决策，人工 fallback 也必须保持同样安全合同。可先选 Tier-1 THEB-40/42（或其实际满足资格者），而非强行同时启动尚未具备 Tier-2 的 THEB-39；不改变冻结工作包 scope/顺序约束，需 Owner 明示。

## 4. 需 Neon 回答

A. 提供可落地的 GitHub actor/ref/permission 矩阵。是否能证明共享身份下 E 的真实隔离？若不能，请明确把凭据隔离放在安全准入前，或提出有限人工隔离路径，不假装 2h 必然解阻。
B. 如何保留 exact grant、run receipt、epoch、lease、superseded、expected canonical、checkpoint/evidence、stale comments 的原始合同？逐项映射 EQ-01..07，注明哪些依赖 Owner 勘误而非等价。
C. 如何避免 candidate 控制 CI/test，或在 merge 前后出现无法原子覆盖的 review/target 变化？不要以代码行数当工程证据。
D. 请比较 E+、E 与人工 D 对 Owner 的实际干预次数、任务回转和安全边界；明确为什么不将 PR feedback 责任完全转嫁给 Owner。
E. 验证每个 W1 canonical branch 的起点与最终 accepted SHA、W2 候选集成、W3 外部消费者、L3 digest freeze 一致；不是默认直接向 dev 合并。
