# 12 — Evidence Index：可直接复核的一手证据总索引

本索引汇总本次独立审计直接获取并核验的全部原始证据源，标注精确 URL、Commit SHA、Run ID、本地文件路径、实读时间（UTC+08:00）与证据等级。所有敏感凭据（Token / PAT / Auth header）均已脱敏排除。

---

## 一、远端代码仓库、分支与 Rulesets（读取时间：`2026-12-04 15:39–15:44 +08:00`）

| 证据项 | 精确引用 / SHA / URL | 证据等级 | 关键验证结论 |
| :--- | :--- | :--- | :--- |
| 远端 `origin/main` | `https://github.com/Skyline-Gazer/Suntory` · `9df2a1a2ebe895c277ea267434476acff7758fd6` | `VERIFIED_REMOTE_STATE` | `package.json`: `name="firefly"`, `version="6.17.0"`, 497 blobs |
| 远端 `origin/dev` | `https://github.com/Skyline-Gazer/Suntory` · `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` | `VERIFIED_REMOTE_STATE` | `package.json`: `name="firefly"`, `private=true`, 501 blobs（PR #27 AUTH-08） |
| 本地工作树 `<WORKSPACE_ROOT>/Suntory` | `HEAD=923da07e4b897c3b0040c3647809bf9b6f302f09`（`main`，4 脏文件） | `VERIFIED_RUNTIME` | `package.json`: `name="shirone"`, `version="2.0.0"`，与远端完全偏离 |
| 候选产品谱系 | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `VERIFIED_SOURCE` | `poc/shared-poc/theme/package.json`：`suntory-theme@0.0.0-poc.5`，仅依赖 `yaml: 2.9.1`，0 依赖 `checkpoint.mjs` |
| Review v1.2.2（全部 18 册） | `https://github.com/Skyline-Gazer/Suntory/tree/8f95d757d6271292afeab2e67255ecbb0f8675cf/docs/reports/2026-12-04-multica-suntory-v3` | `VERIFIED_SOURCE` | 全部 18 册共 1,309 行逐行通读；与 `3b9ade524` diff 仅 `00_Abstract.md` (+24/-24) |
| 冻结规划基线（全目录） | `https://github.com/Skyline-Gazer/Suntory/tree/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout` | `VERIFIED_SOURCE` | 36 WPs / 9 External Gates / 106 Edges；§6.2 N7 未要求本地可变锁 |
| LOCKFIX 工具链基线 | `chore/r2-poc-toolchain@b4051d41c3127701be5951ced9cf8dfd6b215897` | `VERIFIED_SOURCE` | 工具链基础版本 |
| LOCKFIX R5/R6 候选源码 | `PR #43` · `attempt/b2-w0-lockfix/e3-fd832237@e7a9214283765071cc8de18b829abb8fed3678b2` | `VERIFIED_SOURCE` | 逐行核实 `checkpoint.mjs` (524L)、`posix-flock.mjs` (32L)、`promoter.mjs` (105L)、`verify-head-n7.mjs` (51L)、`evidence/.../checkpoint.mjs` (244L)、`cp-lockfix.json` (44L)、`package.json` (`koffi: ^3.4.0`) |
| GitHub Rulesets（4 条） | `repos/Skyline-Gazer/Suntory/rulesets/{28622917,28622822,28622826,28622828}` | `VERIFIED_REMOTE_STATE` | 全部 `active` 且 `bypass_actors=[]`；`L1` 含 PR+5 CI+thread resolution；`L3a` 缺 PR/禁直推；`L3b` 缺禁强推 |

---

## 二、GitHub Issues & Pull Requests（读取时间：`2026-12-04 15:40–15:48 +08:00`）

| 对象 | 精确 URL / Comment ID | 证据等级 | 核验摘要 |
| :--- | :--- | :--- | :--- |
| Issue `#15`（80 条评论） | `https://github.com/Skyline-Gazer/Suntory/issues/15`（重点：`7370783688`、`7382574835`、`7396117463`、`7397381738`、`7397936694`、`7400715329`、`7403354825`、**`7404302785`**） | `VERIFIED_REMOTE_STATE` | 完整确认 W0/L2 授权、R3–R6 授权、V3 HOLD 及 `07:08:05Z` 最新恢复授权 `7404302785` |
| Issues `#28`, `#29`, `#31`, `#41` | `https://github.com/Skyline-Gazer/Suntory/issues/{28,29,31,41}` | `VERIFIED_REMOTE_STATE` | 确认 MC-01..22、ST-CS-01..15、Benchmark 延期与 `#41` 延期范围 |
| Issue `#42`（14 条评论） | `https://github.com/Skyline-Gazer/Suntory/issues/42`（重点：`7403187011`、`7403225074`、`7403319928`、`7403355720`、`7403876418`、**`7404445573`**） | `VERIFIED_REMOTE_STATE` | 确认 OD-01..06 冻结与 `07:14:52Z` Integrator 发布的 Track B manifest |
| `Multica-MCP#4` | `https://github.com/Skyline-Gazer/Multica-MCP/issues/4` | `VERIFIED_REMOTE_STATE` | `state=open`，明确 `DEFERRED / TODO`，不属本次审计或 V3 启动前置 |
| `PR #39` | `https://github.com/Skyline-Gazer/Suntory/pull/39`（`e6188087`，merged） | `VERIFIED_REMOTE_STATE` | 已合并但留 **32/32 未解决 Bot 线程**（3 Devin + 29 Sourcery） |
| `PR #40` | `https://github.com/Skyline-Gazer/Suntory/pull/40`（`63eae7b9`，open） | `VERIFIED_REMOTE_STATE` | 23 线程（19 已解决 / 4 未解决），10 commits |
| `PR #43` | `https://github.com/Skyline-Gazer/Suntory/pull/43`（`e7a92142`，open） | `VERIFIED_REMOTE_STATE` | 17 线程（5 已解决 / 12 未解决），14 commits，R6 技术 FAIL |
| `PR #44` | `https://github.com/Skyline-Gazer/Suntory/pull/44`（`8f95d757`，open） | `VERIFIED_REMOTE_STATE` | 8 线程（8/8 已解决），CI 全绿，临时审核报告 |
| **`PR #45`** | `https://github.com/Skyline-Gazer/Suntory/pull/45`（`df2d8eea`，open → **`dev`**） | `VERIFIED_REMOTE_STATE` | `THEB-46` Track A 提交，+225/-0，**8 条 Sourcery 评论未处理**（6 Medium + 2 Low） |

---

## 三、Multica 实时现场、文档与源码（读取时间：`2026-12-04 15:39–15:48 +08:00`）

| 证据项 | 精确命令 / ID / 路径 | 证据等级 | 核验摘要 |
| :--- | :--- | :--- | :--- |
| 本机 Multica CLI & Daemon | `multica 0.14.0 (commit: b4ea21496, built: 2026-12-04T06:33:48Z)`，PID `<REDACTED>` | `VERIFIED_RUNTIME` | 守护进程运行中，6 名在线本地 Runtime（DevBox） |
| Project / Workflow / Agents / Skills / Squads | Project `9df89b9c`；Workflow `e02501e2`（V2 `handlers=none`）；6 Agents；`skills=[]`、`squads=[]` | `VERIFIED_RUNTIME` | 发现 `Suntory Sol Reviewer` (`ab4ac882`) `custom_args=[]`（缺 `omp-strict.yml`） |
| 全量 47 Issue 与 143 Runs / Usage | `multica issue list --limit 100` + `THEB-2..48` 逐单 `runs` / `usage` | `VERIFIED_RUNTIME` | 143 Runs（132 comp / 8 fail / 3 canc；133 metered），`26,025,495 in / 3,809,005 out / 710,074,057 cache_r`，`cost_usd_ticks=0` |
| `THEB-38` 全量 37 Runs & 49 评论 | Issue `01a23ac7-2a57-72c2-8b39-47f4490dca01`；`metadata={}`、`properties={}` | `VERIFIED_RUNTIME` | 37 Runs（29/7/1），Run #2 `01a23acb-5d01` 带用量崩，Run #7/#20 混用 `free-glm`，5 条人工评论 |
| `THEB-46/47/48` 实时活动 | `01a23fe6-19d5` / `01a23fe6-1f4e` / `01a23fe6-7a8c`（创建于 `07:12:54Z–07:13:19Z`） | `VERIFIED_RUNTIME` | `THEB-46/47` 已跑 4 Runs 进入 `in_review`；`THEB-48` 停 `todo`（0 Runs） |
| Multica 源码与官方中文文档 | `<WORKSPACE_ROOT>/multica-upstream-prep`（`bf664fb` + `e664f81`）；`https://multica.ai/docs/zh` | `VERIFIED_SOURCE` / `DOCUMENTED_CAPABILITY` | `github.go:1311-1321` 证实无 PR review comment webhook；`CLI_AND_DAEMON.md:398-417` 证实 14d GC；`issue_trigger.go:194,235` 证实 `#12015`；`antigravity.go` 证实 `e664f81` 诊断补丁 |
| 上游 Multica Issues | `multica-ai/multica#12002`（open）、`multica-ai/multica#12015`（open） | `VERIFIED_REMOTE_STATE` | 均为开放状态 |

---

## 四、Prior Art 与本机工作树巡检（读取时间：`2026-12-04 15:39–15:46 +08:00`）

| 证据项 | 精确引用 / 路径 | 证据等级 | 核验摘要 |
| :--- | :--- | :--- | :--- |
| `pstack@ee0b0d82` | `https://github.com/cursor/plugins/tree/ee0b0d82edfc0b352f78943a4703b7866d0f98e6/pstack` | `VERIFIED_SOURCE` | 实读 `plugin.json`、`principle-attack-the-premise`、`interrogate`、`tdd`、`architect`、`create-verification-skill`、`poteto-mode` |
| `huggingface/pybot` & `legion` | `https://github.com/huggingface/pybot`、`https://github.com/huggingface/legion` | `VERIFIED_SOURCE` | 实读 README 与提交；确认 PyBot 为规则机器人、Legion 为容器化多 Agent 框架（双凭据隔离模式值得借鉴） |
| 本机工作树、磁盘与进程巡检 | `<WORKSPACE_ROOT>`、`<MULTICA_WORKSPACES_ROOT>`、`~/.omp/wt`、`git worktree list --porcelain`、`du -sh`、`ps aux` | `VERIFIED_RUNTIME` | ~9.2 GB Multica Agent 逃逸目录 + ~8.6 GB Pre-Multica 残留 + 8.2 GB `multica_workspaces`（122 目录）+ 5 个 Dec 1 `astro dev` 孤儿进程 |
