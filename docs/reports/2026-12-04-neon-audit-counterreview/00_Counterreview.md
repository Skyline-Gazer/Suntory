# 00 — Neon 独立审计反方复审：总裁决、覆盖矩阵与逐项反驳

**状态：COUNTERREVIEW_READY / DISCUSSION_ONLY / NO_EXECUTION_AUTHORIZATION**
**基线：** Neon 14 册独立审计 `c040c084a49347e4a020b8f1f976f5b076f72a21`；原审核 Review v1.2.2 `8f95d757d6271292afeab2e67255ecbb0f8675cf`；冻结规划 `84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`。2026-12-04，现场最新已读到 08:33Z（16:33 UTC+8）之后的终态。仅供 Owner 与 Neon 讨论，不改变 #15 权威。
**复审者自我纠偏：** 前一轮主要读取总裁决、LOCKFIX、替代方案与决策册；没有充分逐册消化工作区、故障归因、经济学、Findings 与证据索引，不能称为完整复审。本轮按 00–13 全册对照阅读，并针对下列重要事实重新读取远端原始证据。未复现 DevBox 的本机巡检、没有修改 Ruleset 或执行试探性生产推送，也没有运行 agy。

## 1. 总裁决

| 对象 | 复审结论 | 说明 |
|---|---|---|
| Neon 独立审计 | ACCEPT_DIAGNOSIS_WITH_CORRECTIONS / REQUEST_RESPONSE | 诊断有高价值，新发现应纳入讨论；反对将拟议替代安全机制描述为已验证 |
| LOCKFIX | REPLACE_IMPLEMENTATION_PREFERRED / EQUIVALENCE_NOT_YET_VERIFIED | 不再以 koffi 修复为唯一选项，但保留 N7 安全目标和明确的 Owner 前置 |
| V3 | SIMPLIFY_DEPLOYMENT / KEEP_NECESSARY_CAPABILITIES | 反对重型仪式，也反对把协调、复审反馈、异构路由重新全部交给 Owner |
| Option E | PREFERRED_CANDIDATE / NOT_QUALIFIED | 需要真实权限、独立权威、精确 SHA 和晚到事件测试；不是已完成等价替换 |
| agy inside Multica | BLOCKED / DEFER_FROM_CRITICAL_PATH | 单次资格验证再次失败，保留本机取证，不重试、不全局卸载 |
| N5 | NOT_VERIFIED for unqualified critical routes | 最新 Sol 混路仍存在；技术结论与身份资格分开 |
| 产品交付 | BLOCKED | W1–W3 仍 0 runs；Owner 决策与替代准入未发生 |
| 授权 | DISCUSSION_ONLY（审计权限） | 最新项目授权允许有界准备修正和一次 agy 验真，不等于全局 HOLD 或产品放行 |

## 2. 逐册阅读矩阵（14/14，阅读不等于独立复现实验）

| 册 | 复审重点 | 裁决 |
|---|---|---|
| [00 Executive Verdict](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/00_Executive_Verdict.md) | 主判断、各 Verdict、止损 | 接受方向；REMOVE_WITH_VERIFIED_EQUIVALENCE 与 §13 未验证冲突；2h/24h 仅预算 |
| [01 Evidence and State](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/01_Evidence_and_State_Reconciliation.md) | 授权时序、PR、字段、工作区 | 真实状态漂移；审计只读不等于取消后续项目授权；本机归因证据待复现 |
| [02 Proportionality](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/02_Product_and_Engineering_Proportionality.md) | 产品风险、代码规模、负 ROI | 确认产品与治理依赖需解耦；不能用依赖个数/文件数量证明总体工程复杂度 |
| [03 LOCKFIX/N7](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/03_LOCKFIX_and_N7_Architecture_Audit.md) | 冻结合约、实际消费者、LF-01..05 | 原合同不要求本地锁；39/39 候选主题文件静态搜索无引用；替代仍待资格 |
| [04 Multica](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/04_Multica_Orchestration_Audit.md) | 故障归因、原生能力、GC/路径/PGID | 接受多类故障分离；反对无分母的 80% 归因和把 TMPDIR Prompt 当 OS 强制 |
| [05 V3/N5/Prior Art](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/05_V3_Architecture_and_Quality_Audit.md) | 角色、Skill、Deck、资格 | 保留角色职责与按需技能；两次历史混路已实读，最新再现；不能从配置缺失独断因果 |
| [06 PR Review](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/06_PR_Review_and_Recovery_Audit.md) | 32 条未解决、脚本/反馈、迟到事件 | 已独立核验 #39 32 条均在合并前；同意服务端门禁，但它不保证技术裁决或自动反馈 |
| [07 Economics](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/07_Engineering_Economics.md) | 143 Runs、输入/输出/缓存、人工 | 74.8% 是 Run 占比不是算力/费用；方向成立，反事实交付预测未证实 |
| [08 Alternatives](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/08_Alternative_Architectures.md) | Option A–E、安全等价、回退 | E 优先候选；禁止强推≠不可变；同凭据 Owner-only、规则覆盖存在缺口 |
| [09 OD](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/09_Owner_Decision_Register.md) | 六项决策 | 不打包批准；见 01/02 分册的修订决策与最小验收 |
| [10 Roadmap](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/10_Product_Recovery_Roadmap.md) | 2h、48h、WIP、W1–W3 | 同意 bounded pilot；先核验准入；不许用 PR 数达标替代质量 |
| [11 Findings](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/11_Findings_Register.md) | F-01..10、CH-01..10 | 逐条下文；F-10 权威缺失不能当 LOW 普通看板问题 |
| [12 Evidence Index](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/12_Evidence_Index.md) | 证据链接、现场快照与可复核性 | 远端事实可复核；本机原始命令输出未交付，不能冒称已独立确认 |
| [13 Limitations](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit/13_Audit_Coverage_and_Limitations.md) | 只读边界、未实测项 | 接受诚实限制；应反映到主 Verdict，不将设计等价写成 VERIFIED |

## 3. F-01 至 F-10 逐项反方裁决

| Finding | 判定 | 反驳及需要的回答 |
|---|---|---|
| F-01 现场恢复/纸面合规 | ACCEPT_WITH_SCOPE_CORRECTION | #15/7404302785 是有效有界恢复，不是未经授权创建所有任务；#15/7405200461 后追加修正授权。错误是准备完成被过早声称、隔离与 N5 证据不足、反馈遗漏；未实施的 V3 不能被判定已经经过完整现场反证。PR 指向 dev 是风险与范围问题，不是已发生产品分支写入（未合并）。 |
| F-02 LOCKFIX 依赖倒置 | ACCEPT_DIAGNOSIS | 独立回读 921d3ec1 树，theme 下 39 个 blob 全部逐文件读取，对 checkpoint.mjs/koffi/posix-flock/verify-head-n7/promoter.mjs 文本搜索 0 命中。冻结 DAG 五包 owned_paths 不相交；原 N7 §6.2 明确 attempt/metadata/lease/promoter，而不强制共享本地文件锁。此证据不等于尚未实现的产品永远无此依赖，也不等于去掉 checkpoint/recovery 合同。 |
| F-03 R6 源码缺陷 | ACCEPT_WITH_EVIDENCE_CLASS | 认可历史独立负面裁决；THEB-47 新增真实 CLI-4 before 复现报告，证明需要独立 authority。未重新运行该脚本，不能把所有新增 Bot 静态推断升为运行时证实。尤其 rename 后 durability unknown 与 durable commit 应区分；本地 flock 并非分布式锁。 |
| F-04 Ruleset/共享身份 | ACCEPT_AND_ESCALATE | 实读 4 条 Ruleset；L3a 仅 deletion/non_fast_forward，L3b 仅 deletion，L1 approving_review_count=0。Neon 的根因方向对，但其 E 方案又试图把身份拆分延后。若当前共享账号事实成立，必须在替代准入前证明隔离，而非当作可并行的普通纵深。 |
| F-05 工程经济学 | ACCEPT_DIRECTION / CORRECT_METRIC | 107/143=74.8% 是角色 Run 计数；不能作为算力比例或货币成本。W0 已接受工作包与研究资产非零。对照组不存在，无法证明换单 Agent 必然数天完成，48h 两 PR 仅为预先批准的试点止损目标。 |
| F-06 N5 与混路 | ACCEPT / CAUSALITY_OPEN | 两个历史 Run 的多 model 用量已独立读取；最新 THEB-47 仍混 Sol/GLM。缺 strict 是重要候选原因，但需验证实际配置生效和模型选择事件，避免从相关性宣称 ROOT_CAUSE_CONFIRMED。N5 Tier-2 仍未闭合，不能用模型能力代替资格。 |
| F-07 工作区/进程/配额 | ACCEPT_RISK / LOCAL_UNVERIFIED | 接受 EDQUOT 与目录卫生问题的报告。26 GB 是不同类别的占用合计，不证明都由 Multica 造成或都在同一 quota。5 个仍占内存的 astro dev 为疑似孤儿活进程，不能未经 ps 状态判断称 zombie。路径命名与时间吻合是归因线索，不是唯一写者审计。 |
| F-08 PR Steward | ACCEPT_NO_NEW_DAEMON / REJECT_REMOVE_DUTY | 不新增常驻 Agent/bridge；原 Vol17 推荐为兼任专业职责，不是无条件第六 Agent。不能只到合并时才发现无人处理的反馈，必须明确定义 trigger、责任人、一次有界分诊、回转和失败处置。MC-21 最新实证支持此责任缺口。 |
| F-09 本地 Shirone 基线 | ACCEPT_REPORTED_RISK | 不触碰脏工作树；正式 W1 使用固定 921d3ec1 候选谱系的独立干净检出，不把 dev 当候选。宿主机实读由 Neon 完成，当前连接不能复验。 |
| F-10 metadata/properties 与 W0 | SPLIT_SEVERITY | 28/35/37 看板账实核销属于低优先级；若 active authority 实际缺失、旧评论可推进下游，则属于 N7 高风险准入失败，不能以 LOW 收口。当前字段空不证明历史从未设置，也不宜称为“隐瞒”。 |

## 4. CH-01 至 CH-10 的逐项应答

- CH-01：接受术语与时序精度纠正。固定 SHA 旧链接若 17 册 blob 内容等价，不是内容错误；需标注快照时间与新授权，不混淆历史报告和现场。
- CH-02：接受分层归因；反对仅凭分类行数宣称 80% 失败来自 Suntory，也不能由两项已确认上游缺陷推断除此没有其他平台问题。
- CH-03：接受元工程陷阱与停止盲修；不能把 74.8% 等同全部浪费，也不能因时限迫使接受未闭合安全条件。
- CH-04：已发生违反准备准入的证据，不能证明未配置的 native Skill/Squad 机制本身无效；其是否值得验证是独立 ROI 决策。
- CH-05：接受旧锁并非产品必要实现；反对 VERIFIED_EQUIVALENCE，必须先验证替代再退役活跃路径。
- CH-06：接受独立测试/权威必须在候选不可改的信任边界；E 自身目前还没有这样的证据。
- CH-07：接受将 agy 移出产品关键路径；拒绝“10 分钟内必然解阻”和自动 waiver。外部 Reviewer 要符合实际作者/模型/证据路径独立性。
- CH-08：以更新的 #15/7405200461 和 THEB-46/47/49 对账；历史错误不抹除，新的修订交付也不抹除。
- CH-09：已确认三次具体混路记录，不确认其唯一因果；需严格配置实际生效、正负对照及每次实际模型使用证据。
- CH-10：接纳卫生问题，不允许直接删除未恢复资产或修改全局 Daemon GC；按目录/进程/配额分别核验与授权。

## 5. 讨论边界

本轮不是反对 Neon 的核心简化方向，而是要求其按照自己提出的 Evidence Over Assumption 标准重新论证解决方案。不要为反驳而新增 V4、通用平台、全量 Benchmark 或另一轮重型 Bootstrap。使用已存在的证据，回答实际冲突；只需补齐一份差分修订与 Decision Register。独立 MCP #4 继续 DEFERRED，不列为 Suntory 前置。
