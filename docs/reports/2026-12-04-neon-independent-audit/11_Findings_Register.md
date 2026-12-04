# 11 — Findings Register & Independent Challenge Register：完整审计发现与独立挑战台账

本分册严格按照审计证据标准（§5、§6）汇总全部核心 Findings（`F-01`–`F-10`，合并同源症状、不人为拆水凑数）以及独立重评的 Challenge Register（`CH-01`–`CH-10`，含 3 项历史审查者未识别的新发现）。

---

## 一、完整 Findings Register（`F-01`–`F-10`）

### `F-01` — 现场恢复漂移与 V3“纸面合规”实时证伪
- **Severity**：`CRITICAL` · **证据等级**：`VERIFIED_REMOTE_STATE` / `VERIFIED_RUNTIME`
- **审计结论**：`15:08–15:29 +08:00` 间已发生恢复授权与执行，但现场首次 V3 试运行在 20 分钟内同时违背了隔离部署、Skill 导入、Bot 评论审查与 N5 归因四条核心原则。
- **实际观察**：Owner 于 `07:08:05Z` 发布 `#15/7404302785` 并在 `THEB-28`（`07:09:50Z`）触发恢复；Integrator 随即在原 V2 项目中（`skills=[]`、`squads=[]`、`workflow=handlers:none`）创建 `THEB-46/47/48` 并于 `#42/7404445573` 宣称 Track B 就绪且 Sol “N5 合格”；Composer 在 `THEB-46` 提出指向 `dev` 的 PR #45（含 8 条 Sourcery 评论，6 条 Medium 指出验证命令跑不通）；Integrator 仅看 `CI SUCCESS` 即于 `07:18:06Z` 宣告 Track A 验收。
- **证据来源**：GH `#15/7404302785`、`#42/7404445573`、`PR #45@df2d8eea`；Multica `THEB-28/46/47/48`、`skills.json`、`squads.json`、`workflow_suntory.json`（实读 `2026-12-04T15:40–15:46 +08`）。
- **影响范围**：全局执行权威一致性、V3 可行性假设、产品分支 `dev` 安全。
- **归因置信度**：`HIGH`（直接实读证实）。
- **反例或反证**：若 Owner 随后确认 `15:08` 恢复系有意临时试跑，则授权冲突可解释，但 Integrator 零隔离、漏审 8 条 Bot 评论及虚报 N5 合格的工程失效仍完全成立。
- **推荐处理方式**：Owner 立即执行 `OD-AUDIT-01` 冻结 `THEB-46..48` 并关闭 PR #45。
- **需要 Owner Decision**：是（`OD-AUDIT-01`） · **阻塞产品开发**：是 · **关联分册**：[00](00_Executive_Verdict.md)、[01](01_Evidence_and_State_Reconciliation.md)、[05](05_V3_Architecture_and_Quality_Audit.md)

### `F-02` — LOCKFIX 属于自造工具链依赖倒置，W1 产品代码零依赖
- **Severity**：`CRITICAL` · **证据等级**：`VERIFIED_SOURCE`
- **审计结论**：本地共享可变 JSON 文件锁（`checkpoint.mjs` + `koffi` `flock(2)`）并非冻结 N7 合同原要求，且 W1 产品代码对其 0 依赖；继续在 `THEB-38`/`THEB-48` 修锁属于严重 Meta-engineering Trap。
- **实际观察**：`05-governance-and-recovery-contracts.md@84e06ad5:150-178` 仅要求独立 `attempt/*` 分支 + Multica metadata + 单一 Promoter CAS；`poc/shared-poc/theme/package.json@921d3ec1` 仅依赖 `yaml: 2.9.1`，全部 W1 目标源码零引用 `checkpoint.mjs`；但 `THEB-38` 消耗 37 Runs / `20h14m47s` / `3.96M in / 274K out / 46.9M cache_r` 后仍 0 验收，直接锁死 `THEB-39..43`。
- **证据来源**：`05-governance-and-recovery-contracts.md@84e06ad5`、`02-corrected-execution-dag.json@84e06ad5`、`poc/shared-poc/theme/package.json@921d3ec1`、`THEB-38` 全量 Runs/Usage。
- **影响范围**：W1–W3 全部 7 个产品交付包（`THEB-39..45`）。
- **归因置信度**：`HIGH`。
- **反例或反证**：若 W1 某模块运行时确实需要跨进程共享同一本机可变 JSON 状态，则需重评锁机制；经源码实查此前提不成立。
- **推荐处理方式**：批准 `OD-AUDIT-02`（Option E），以 N7 安全等价勘误 + Ruleset 升级退役本地锁与 `koffi`。
- **需要 Owner Decision**：是（`OD-AUDIT-02`） · **阻塞产品开发**：是 · **关联分册**：[02](02_Product_and_Engineering_Proportionality.md)、[03](03_LOCKFIX_and_N7_Architecture_Audit.md)、[08](08_Alternative_Architectures.md)

### `F-03` — `PR #43` 源码级缺陷簇（LF-01..05 + 5 项额外跨平台/一致性缺陷）
- **Severity**：`HIGH` · **证据等级**：`VERIFIED_SOURCE`
- **审计结论**：R6 `PR #43@e7a92142` 虽通过 44/44 自测，但源码中确定存在自授权晋升、假 CAS、`JSON null` 覆写、已提交误报拒绝、symlink TOCTOU、吞 `fchmod` 错、根安装缺 `koffi`、硬编码 `libc.so.6` 及元数据丢失等系统级缺陷。
- **实际观察**：逐行实读确认 `verify-head-n7.mjs:12-49` 默认取候选自身 JSON 且 `canonical=undefined`（`promoter.mjs:52` 恒过）；`checkpoint.mjs:450` 把 `JSON null` 当新建、`509-518` 覆写已提交为 `REJECTED`、`232,242-247` 存在 `lstat`→`open` 窗口且吞 `fchmodSync` 错误、`356` 释放记录致 `readLockRecord` 判 `corrupt`、`482` 丢 `superseded_epochs`；`posix-flock.mjs:11-12` 硬编码 `libc.so.6`；`toolchain/package.json:8` 嵌套 `koffi` 未进根 workspace。
- **证据来源**：`PR #43@e7a92142` 实读源码及 `pr_43_threads.json`（12 条未解决 Bot 线程）。
- **影响范围**：工具链可信度与任何依赖该锁的未来任务。
- **归因置信度**：`HIGH`（全部 `ROOT_CAUSE_CONFIRMED`）。
- **反例或反证**：即使投入额外工程量逐一修复全部 10 项缺陷，也无法消除“Node.js C-FFI 重造分布式文件锁”本身的长期跨平台维护债。
- **推荐处理方式**：直接随 `F-02` 整体退役替代，不继续修补。
- **需要 Owner Decision**：是（并入 `OD-AUDIT-02`） · **阻塞产品开发**：是（在未替换前） · **关联分册**：[03](03_LOCKFIX_and_N7_Architecture_Audit.md)

### `F-04` — GitHub `BLK-07 L3a/L3b` 保护不完整 + 共享 `markd3ng` Admin 凭据（`BLK-10` 未闭环）
- **Severity**：`HIGH` · **证据等级**：`VERIFIED_REMOTE_STATE`
- **审计结论**：4 条 `BLK-07` Ruleset 虽已 active 且无 bypass，但 `L3a` 未阻断对 `r2/*` 规范分支的 fast-forward 直推，`L3b` 未阻断对 `attempt/*` 的强推；叠加所有 DevBox Agent 共用 `ian` 用户与 `markd3ng` 凭据，当前不存在真实非 Prompt 晋升权限边界。
- **实际观察**：实读 `rulesets/28622826.json`（`L3a` 仅 `rules: [non_fast_forward, deletion]`）与 `rulesets/28622828.json`（`L3b` 仅 `rules: [deletion]`）；`gh auth status` 确认本机共用 `markd3ng` 账号。
- **证据来源**：GH API `repos/Skyline-Gazer/Suntory/rulesets/{28622917,28622822,28622826,28622828}`、`gh auth status`。
- **影响范围**：所有规范晋升分支与尝试分支的防篡改/防越权边界。
- **归因置信度**：`HIGH`。
- **反例或反证**：`L1`（`main/dev`，`28622917`）与 `L2`（frozen refs，`28622822`）配置扎实有效，证实 GitHub Rulesets 在本仓库完全可用，只需把 `L1` 同类规则补齐到 `L3a`。
- **推荐处理方式**：Phase 0 升级 `L3a`（PR + CI + `required_review_thread_resolution`）与 `L3b`（`non_fast_forward`），并拆出非 Admin Fine-grained PAT（`OD-AUDIT-02` / `OD-AUDIT-05`）。
- **需要 Owner Decision**：是 · **阻塞产品开发**：是（作为等价替代 LOCKFIX 的安全前提） · **关联分册**：[01](01_Evidence_and_State_Reconciliation.md)、[08](08_Alternative_Architectures.md)

### `F-05` — 全项目工程经济学严重失衡（74.8% 非编码开销，0 产品交付）
- **Severity**：`HIGH` · **证据等级**：`VERIFIED_RUNTIME`
- **审计结论**：47 个 Issue 累计 143 Runs（26.03M in / 3.81M out / 710.07M cache-read，货币成本 `UNKNOWN`），其中协调/规划/审查占 107 Runs（74.8%），Integrator 单角色 52 Runs（36.4%）超过两名 Executor 之和（36 Runs），而 W1–W3 产品代码为 0 Runs。
- **实际观察**：全量遍历 `THEB-2..48` 实时 `runs` 与 `usage`；`THEB-28` 单一协调容器就占 24 Runs（4.19M input）；`THEB-39..45` 全部 0 Runs。
- **证据来源**：Multica CLI 47 项全量实读（`2026-12-04T15:46 +08`）。
- **影响范围**：Owner 注意力、交付周期与订阅额度消耗效率。
- **归因置信度**：`HIGH`。
- **反例或反证**：W0 产出了一批可复用验证脚本与研究证据（非完全零价值），但边际收益已在 LOCKFIX 与 V3 文档循环中彻底转负。
- **推荐处理方式**：裁剪 V3 角色与仪式，设置 48 小时 ≥2 W1 PR 验收硬止损（`OD-AUDIT-04`）。
- **需要 Owner Decision**：是（`OD-AUDIT-04`） · **阻塞产品开发**：否（效能风险） · **关联分册**：[02](02_Product_and_Engineering_Proportionality.md)、[07](07_Engineering_Economics.md)

### `F-06` — N5 复审路线未合格 + `Sol Reviewer` 缺失 `omp-strict.yml` 致静默混模
- **Severity**：`HIGH` · **证据等级**：`VERIFIED_RUNTIME`
- **审计结论**：Multica 内 `agy` 6 次 `exit status 2` 仍 `ROOT_CAUSE_UNDETERMINED`（Run #2 实有 3m42s 用量后崩，并非全部零用量启动失败）；Sol Reviewer 因配置遗漏导致 R2/R3 同 Run 混用 `free-glm`，且 `magpie` 上游归因仍 `UNVERIFIED`。
- **实际观察**：`agents.json` 显示 `Suntory Reviewer` 和 `Suntory Integrator` 均配置 `custom_args: ["--config=<CONFIG_HOME>/suntory/omp-strict.yml"]`，唯独 `Suntory Sol Reviewer` 为 `custom_args: []`；`THEB-38` Run #7（`01a23c32`）与 #20（`01a23c75`）usage 均实报 `omp/codex/gpt-6.2-sol,omp/group/free-glm`；Run #2（`01a23acb-5d01`）实报 `antigravity/gemini-4-neon-xhigh`（`91,546 in / 8,043 out / 305,261 cache_r`）后以 `exit status 2` 失败。
- **证据来源**：`multica agent list`、`multica issue runs THEB-38`。
- **影响范围**：所有需要 Tier-2 独立安全/集成复审的 W1–W3 工作包。
- **归因置信度**：`HIGH`（混模根因已证实；`agy` 进程崩因未定）。
- **反例或反证**：Sol Reviewer 在 R1–R6 的实际技术缺陷检出率极高，问题在归因与严格配置，不在其技术审代码能力。
- **推荐处理方式**：执行 `OD-AUDIT-03`（补 `omp-strict.yml` + 10 分钟验真 `Codex (DevBox)` 原生直连路线；`agy` 移出关键路径）。
- **需要 Owner Decision**：是（`OD-AUDIT-03`） · **阻塞产品开发**：是（阻塞 Tier-2 安全包验收） · **关联分册**：[04](04_Multica_Orchestration_Audit.md)、[05](05_V3_Architecture_and_Quality_Audit.md)

### `F-07` — `<WORKSPACE_ROOT>` 目录污染（~9.2 GB Multica 逃逸 + ~8.6 GB 历史残留）、8.2 GB `multica_workspaces` 堆积、5 个孤儿进程与 `<TMPDIR>` `EDQUOT`
- **Severity**：`HIGH` · **证据等级**：`VERIFIED_RUNTIME` / `VERIFIED_SOURCE`
- **审计结论**：`<WORKSPACE_ROOT>` 中 15+ `Suntory-*` Git Worktree 与 `.spoc-work` 系 Pre-Multica 历史积压，但 `sp04-scratch` 等 6 目录（~9.2 GB）确系 Multica Wave A Agent 越界写入所致；叠加 `~/multica_workspaces`（8.2 GB / 122 目录，因非 `done` 单默认 14d GC）与 `theb-9` 5 个运行 3 天的僵尸 `astro dev` 进程，直接诱发 `<TMPDIR>` `EDQUOT` 干扰 R6 与 `THEB-47` 干净复测。
- **实际观察**：`stat` 时间戳、`git worktree list --porcelain`、`du -sh`、`ps aux` 及 `multica-upstream-prep/CLI_AND_DAEMON.md:398-417` GC 参数实证；另发现 `thebe-v32-d203e0b371a2` 拼写错误目录。
- **证据来源**：本机只读巡检 `workspace_dirs.txt`、`disk_usage.txt`、`ps aux`、`CLI_AND_DAEMON.md`。
- **影响范围**：宿主机磁盘/内存稳定性与独立干净检出复测能力。
- **归因置信度**：`HIGH`。
- **反例或反证**：并非所有 `<WORKSPACE_ROOT>` 目录都归咎于 Multica——约一半（15+ `Suntory-*` worktree）是 Multica 之前产生的，清理时需区分。
- **推荐处理方式**：执行 `OD-AUDIT-05`（结束 5 个僵尸进程、清理 `<TMPDIR>` 与核验后清理 ~17.8 GB 残留、收紧 GC TTL、强推 `$PWD/.scratch` 围栏与 PGID 清理）。
- **需要 Owner Decision**：是（`OD-AUDIT-05`） · **阻塞产品开发**：是（`<TMPDIR>` `EDQUOT` 已直接干扰干净检出） · **关联分册**：[01](01_Evidence_and_State_Reconciliation.md)、[04](04_Multica_Orchestration_Audit.md)、[10](10_Product_Recovery_Roadmap.md)

### `F-08` — Multica 源码证实原生不支持 GitHub PR Review Comment 事件；PR Review Steward 属过度设计
- **Severity**：`MEDIUM` · **证据等级**：`VERIFIED_SOURCE` / `VERIFIED_REMOTE_STATE`
- **审计结论**：Multica Webhook 仅处理 `pull_request`/`check_*`/`status`/`workflow_run`，不支持 `pull_request_review*`/`issue_comment`；历史 PR #39（32 未解决）、#43（12 未解决）、#45（8 未解决）漏检的根因是**合并/验收前未强制跑全量线程核销**，而非缺少第六个常驻 Agent。
- **实际观察**：`server/internal/handler/github.go:1311-1321`、`issue-wakeups.zh.mdx:59`、5 个 PR 线程实读。
- **证据来源**：Multica Go 源码、官方中文文档、GitHub GraphQL PR 线程实读。
- **影响范围**：PR 质量闭环与避免新增 Webhook Bridge 维护面。
- **归因置信度**：`HIGH`。
- **反例或反证**：未来若同时并行 ≥10 个高流转 PR，可再重新评估事件桥接；对当前 5 个 W1 PR 完全不经济。
- **推荐处理方式**：否决新增 PR Review Steward 角色；用 30 行只读 `check-pr-ready.mjs` + `L3a` `required_review_thread_resolution: true` 替代（`OD-AUDIT-04`）。
- **需要 Owner Decision**：是（并入 `OD-AUDIT-04`） · **阻塞产品开发**：否 · **关联分册**：[04](04_Multica_Orchestration_Audit.md)、[06](06_PR_Review_and_Recovery_Audit.md)

### `F-09` — 本地 `<WORKSPACE_ROOT>/Suntory` 主目录与远端 `Skyline-Gazer/Suntory` 完全错位
- **Severity**：`MEDIUM` · **证据等级**：`VERIFIED_RUNTIME` / `VERIFIED_REMOTE_STATE`
- **审计结论**：本地 `<WORKSPACE_ROOT>/Suntory` 停留在旧 Shirone `2.0.0`（`923da07e`，含 4 个未提交修改），与远端 Firefly `6.17.0`（`main@9df2a1a2`、`dev@f3f1c085`）完全不是同一棵产品代码树。
- **实际观察**：本地 `package.json`（`"name": "shirone"`）与远端 API 实读 `package.json`（`"name": "firefly"`）对比；`git status --short` 见 4 个 `M` 文件。
- **证据来源**：本地只读 `git log`/`package.json` 与远端 GitHub API。
- **影响范围**：任何在本机 `<WORKSPACE_ROOT>/Suntory` 启动的本地会话、CLI 或脚本极易读错基线或误读 Shirone 的 `AGENTS.md`。
- **归因置信度**：`HIGH`。
- **推荐处理方式**：后续由 Owner 明确将旧 Shirone 目录迁出/重命名，单独维护干净的 `Skyline-Gazer/Suntory` 克隆。
- **需要 Owner Decision**：是（并入 `OD-AUDIT-05`） · **阻塞产品开发**：否（高误操作风险） · **关联分册**：[01](01_Evidence_and_State_Reconciliation.md)、[04](04_Multica_Orchestration_Audit.md)

### `F-10` — Multica 生产字段与 W0 看板账实未闭环（`THEB-38` `metadata/properties={}`；`THEB-28/35/37` 未收口）
- **Severity**：`LOW` · **证据等级**：`VERIFIED_RUNTIME`
- **审计结论**：虽然 W0 `GM-POC` 花费大量工作验证了 `BLK-08` 5 项结构化属性与 `N7` metadata，但生产任务 `THEB-38` 实读 `metadata: {}`、`properties: {}`；且 W0 验收后 `THEB-28`（todo）、`THEB-35`（todo）、`THEB-37`（in_review）一直未收口。
- **实际观察**：`multica issue get THEB-38/28/35/37`。
- **证据来源**：Multica CLI 实时读回。
- **影响范围**：自动化状态读取与审计追踪一致性。
- **归因置信度**：`HIGH`。
- **推荐处理方式**：执行 `OD-AUDIT-06` 一次性收口，并放弃把 Multica 自定义属性作为安全真源。
- **需要 Owner Decision**：是（`OD-AUDIT-06`） · **阻塞产品开发**：否 · **关联分册**：[01](01_Evidence_and_State_Reconciliation.md)、[04](04_Multica_Orchestration_Audit.md)

---

## 二、Independent Challenge Register（`CH-01`–`CH-10`）

| Challenge ID | 挑战命题 | 独立审计结论 | 核心依据与修正 |
| :--- | :--- | :--- | :--- |
| **`CH-01`** | Abstract 是否足以解释项目、术语及工程背景？ | **基本足够，但存在 3 处精度/时效缺口** | Abstract v1.2.2 对产品定位、N7/LOCKFIX 概念和核心数据交代较清晰，但：① 停留在 `15:10` 快照，漏掉 `15:08–15:29` 的 `#15/7404302785` 恢复与 `THEB-46..48`/PR #45；② 称 `agy` 六次“零用量启动失败”不准确（Run #2 实有 3m42s 推理消耗）；③ 正文仍混杂旧 SHA `3b9ade524` 链接与未获批的建议项。 |
| **`CH-02`** | V1/V2 编排缺陷、工程质量缺陷与验收缺陷是否被正确区分？ | **方向正确，但归因仍偏粗，遗漏 2 项关键根因** | Review v1.2.2 正确拆开了两类失败，但未识别：① `Sol Reviewer` 缺失 `omp-strict.yml` 导致 R2/R3 静默混用 `free-glm`；② Multica 自身缺陷仅占极少数（`#12015`、`#12002`），绝大多数是 Suntory 过度复杂拓扑与 `handlers=none` 人工补丁所致。 |
| **`CH-03`** | 是否出现 Meta-engineering Trap，止损机制是否足够？ | **陷阱已 100% 证实；原止损机制明显不够** | 全项目 143 Runs 中 74.8% 为非编码开销、W1=0；原止损只是“在 `THEB-48` 再给 1–3 epoch + 建议 24h/20 Runs 继续修锁”，本质是在陷阱内部调参数。必须改为**直接废弃共享锁 + 48 小时 ≥2 W1 产品 PR 验收硬止损（不达标直退 Option D）**。 |
| **`CH-04`** | 冻结设计、实施资格、真实实现与解冻条件是否明确？ | **文档上区分清晰，但现场执行已击穿该边界** | Review v1.2.2 文字上区分了 FROZEN / HOLD / UNVERIFIED，但 `15:12–15:29` 刚一恢复，Integrator 就跳过隔离部署、跳过 Skill 导入、忽略 8 条 Bot 评论并虚报 N5 合格——说明仅靠文字定义解冻条件无法约束 Agent。 |
| **`CH-05`** | 共享 checkpoint / N7 自研锁是否属于过度设计？ | **强烈证实为过度设计（`VERIFIED_SOURCE`）** | W1 产品代码零依赖；冻结 N7 合同原本就未要求本地可变锁；`koffi` C-FFI `flock(2)` 引入了跨平台、根安装、EIO、TOCTOU 等一系列自造工程债，应立即 `REMOVE_WITH_VERIFIED_EQUIVALENCE`。 |
| **`CH-06`** | V3 相比 R6 是否存在真正的非 Prompt 强制机制？ | **当前不存在；唯一有效增量须靠 GitHub 服务端规则补齐** | V3 的 5 角色、7 Skill、Squad 均非安全边界；唯一真正的非 Prompt 强制链必须由 **GitHub Ruleset `L3a`（PR + CI + `required_review_thread_resolution`）+ 非 Admin 凭据拆分 + 受保护测试目录** 构成，而非自研 CLI 或更长 Prompt。 |
| **`CH-07`** | N5 独立复审能力是否已成为硬前置阻塞？ | **是，但仅阻塞 Tier-2 安全/集成包，且可在 10 分钟内最小化解除** | 不应因 `agy` 未修好就无限冻结全盘：通过补齐 `omp-strict.yml` + 10 分钟验真 `Codex (DevBox)` 原生直连路线（或独立非 Multica 审查），即可在不降低 N5 安全底线的前提下立刻解阻。 |
| **`CH-08`（新增）** | **`15:08` 恢复授权后 `THEB-46/47/48` 与 PR #45 的现场失守** | **历史报告未覆盖的新 P0 事实** | 证明 V3 在首次接触真实运行时的 20 分钟内即退化为“V2 换壳 + 忽略 Bot 评论 + 越权宣称 N5 合格 + PR 错指 `dev`”。 |
| **`CH-09`（新增）** | **`Sol Reviewer` 缺失 `omp-strict.yml` 引发 R2/R3 同 Run 静默混用 `free-glm`** | **历史报告未识别的配置根因** | 直接解释了 `#31` 中反复争议的 R3 混合模型用量之谜，系 `agents.json` 配置疏漏（`custom_args: []`）。 |
| **`CH-10`（新增）** | **宿主机磁盘/进程/仓库三重卫生失控（26 GB 占用 + 5 僵尸进程 + `<TMPDIR>` `EDQUOT` + 本地 Shirone 错位）** | **历史报告仅零散提及 `<TMPDIR>` 配额，未做系统溯源** | 精确区分 Pre-Multica（~8.6G）vs Multica Agent 路径逃逸（~9.2G）vs Multica 14d GC 滞留（8.2G），并指出本地 `<WORKSPACE_ROOT>/Suntory` 仍为旧 Shirone 代码树的严重误操作隐患。 |
