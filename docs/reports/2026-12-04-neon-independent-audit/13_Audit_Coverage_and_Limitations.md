# 13 — Audit Coverage and Limitations：审计覆盖范围、局限性与零影响合规声明

本分册如实披露本次独立审计的已完成范围、未完成与受限范围、不可核实项以及零影响边界合规情况。

---

## 一、已完成审核范围（Complete Coverage）

1. **全量核心文档通读**：完整逐行通读 Review v1.2.2 全部 **18 册**（`8f95d757d6271292afeab2e67255ecbb0f8675cf`，1,309 行）以及冻结规划基线（`84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`）全部核心规划、治理、授权与验证文档。
2. **GitHub 远端一手实读**：直接通过 GitHub REST/GraphQL API 实读 `Skyline-Gazer/Suntory` 全部远端分支、`main`/`dev`/`921d3ec1` 树与 `package.json`、4 条 `BLK-07` Rulesets 完整配置、Issues `#15/#28/#29/#31/#41/#42` 全量评论、PR `#39/#40/#43/#44/#45` 实际提交/文件/审查/Review Threads/Check Runs，以及 `Multica-MCP#4`、`multica#12002/#12015`。
3. **LOCKFIX 逐行源码审计**：逐行审读 `PR #43@e7a92142` 的 `checkpoint.mjs`、`posix-flock.mjs`、`promoter.mjs`、`verify-head-n7.mjs`、`evidence/r2-q-gm-poc/governance/checkpoint.mjs`、`cp-lockfix.json` 与 `toolchain/package.json`，并核验 `poc/shared-poc/theme` 真实依赖边界。
4. **Multica 全量现场读回**：通过本机 `multica 0.14.0 (b4ea21496)` 只读 CLI 完整拉取全部 **47 个 Issue（`THEB-2..48`）**、全部 **143 次 Run 与 Usage**、6 名 Agent 配置、3 套 Workflow、13 条 Runtime、Skills/Squads 列表、`THEB-38` 全量 49 条评论与 37 次 Run、以及 `THEB-46..48` 实时动态。
5. **Multica 官方中文文档与 Go 源码核验**：对照 `multica.ai/docs/zh` 与本地 `<WORKSPACE_ROOT>/multica-upstream-prep` 源码（`github.go`、`issue_trigger.go`、`antigravity.go`、`CLI_AND_DAEMON.md`）完成六层能力映射。
6. **Prior Art 一手核验**：直接读取固定版本 `pstack@ee0b0d82` 核心 Skill 文件及 `huggingface/pybot`、`huggingface/legion` 上游 README 与元数据。
7. **宿主机工作树/磁盘/进程专项巡检**：完成 `<WORKSPACE_ROOT>`、`<MULTICA_WORKSPACES_ROOT>`、`~/.omp/wt`、`git worktree list`、`du -sh` 与 `ps aux` 的只读溯源。

---

## 二、未完成范围、未执行验证与证据缺口（Explicit Limitations & `NOT_VERIFIED`）

遵循 P0 边界，凡无法在只读权限内完成或外部不可观测的事项均明确标记 **`NOT_VERIFIED`**，绝不猜测或升级为事实：

| 项目 | 状态 | 原因 | 建议后续验证方式（Owner 授权后） |
| :--- | :---: | :--- | :--- |
| **Multica 活跃 Wakeup 规则全量清单** | `NOT_VERIFIED` | 未逐一轮询全部 47 个 Issue 的 `multica issue wakeup list` | Phase 0 只读脚本遍历 `THEB-2..48` 的 `wakeup list`，重点检查 `THEB-21..23`、`THEB-28`、`THEB-38`、`THEB-46..48` 是否残留活跃规则 |
| **供应商真实货币费用与订阅剩余配额** | `NOT_VERIFIED` (`UNKNOWN`) | Multica `cost_usd_ticks` 全为 `0`（`uncosted_*`），且无权访问私有计费后台 | Owner 直接在 Cursor / OpenAI Codex / Antigravity / 代理网关后台核对订阅消耗 |
| **`agy` `exit status 2` 内部触发点与补丁 `b4ea21496` 恢复验证** | `NOT_VERIFIED` (`ROOT_CAUSE_UNDETERMINED`) | P0 禁止触发 Multica 任务或重启 Daemon；部署 `b4ea21496` 后尚未运行过 `agy`（取证目录为空） | 在完全隔离的非生产环境单独跑 1 次 `agy -p` 诊断测试（不放在产品关键路径） |
| **Sol Reviewer `magpie/codex/gpt-6.2-sol` 上游真实路由归因** | `NOT_VERIFIED` | `magpie` 为外部网关别名，客户端只读查询无法证明后端实际供应商 | 通过 `Codex (DevBox)` 原生直连 Runtime 做 10 分钟验真，或由网关运营方提供可核验路由披露 |
| **`BLK-07 L3a` 升级后拒绝直推的实测负控** | `NOT_VERIFIED` | P0 禁止修改 GitHub Ruleset 或执行 `git push` 测试 | Owner 批准 `OD-AUDIT-02` 并升级 `L3a` Ruleset 后，于 Phase 0 用只读/试探推送做 1 次负控验证 |
| **Multica Squad `direct` handoff 与 Workspace Skill 上下文回执实测** | `NOT_VERIFIED` | 当前工作区 `squads=[]`、`skills=[]`，且 P0 禁止创建/绑定/派发 | 暂不纳入产品关键路径；如未来推进 `#41` 可在独立测试项目单测 |
| **独立沙盒中复跑 `PR #43` `run-selftest.mjs` 与 `verify-head-n7.mjs`** | `NOT_VERIFIED`（已由源码级逻辑实证覆盖） | 已直接通过逐行源码核对与 R6/THEB-47 实证记录确认 LF-01..05 全部机制，且本机 `<TMPDIR>` 处于 `EDQUOT` 状态，为避免加剧宿主机磁盘压力未再做额外克隆安装 `koffi` | 因推荐直接退役 `checkpoint.mjs`/`koffi`，无需再为其做运行时修复复测 |

---

## 三、本次独立 Agent 会话的能力边界说明

- 本次审计在 **独立交互式会话（Gemini 4 Neon）** 中由 Owner 直接启动，完全绕开 Multica 调度器。
- **重要声明**：本次会话的顺利完成仅证明模型在直接交互式工具环境下的独立架构审查能力，**绝不构成 `Antigravity / Neon` 在 Multica Daemon（`agy -p`）内部 Runtime 集成已恢复的证明**，也不改变 `N5_QUALIFICATION = NOT_VERIFIED` 的裁决。

---

## 四、零影响只读调查合规声明（P0 Compliance Attestation）

经逐项自查本次会话全部工具调用记录，正式声明严格遵守 §2 全部 P0 不可违反边界：

- **未修改** `<WORKSPACE_ROOT>/Suntory` 内任何产品代码、工作树、分支、`.git` 对象或冻结合同（连 `git fetch` 都未在工作仓库内执行）；
- **未修改** Multica 任何 Project、Issue、Workflow、Agent、Squad、Skill、Wakeup、Daemon 或 Runtime 状态；
- **未通过** Multica 派发任何任务或调用任何 Multica Agent；
- **只读调查阶段**未执行任何 GitHub 写操作；**交付阶段**严格按 Owner `Amendment — Audit Report Delivery` 授权，仅在隔离 Git Worktree 中向独立分支 `review/neon-independent-v3-audit-2026-12-04`（基于 `8f95d757d6271292afeab2e67255ecbb0f8675cf`）推送本目录 14 册脱敏审计报告；**0 PR、0 Merge、0 修改 `main`/`dev`/PR #44/原始 Review v1.2.2 文档、0 Issue/Comment/Ruleset 修改**；
- **未修改**任何 Harness 配置、Multica-MCP 部署或认证凭据；
- **未清理**任何已有工作树、历史分支、临时目录或僵尸进程（全部保留现场证据供 Owner 裁决后处置）；
- **所有**临时拉取数据均保存在工作树之外的隔离目录；公开交付的 14 册报告已全面脱敏（已移除所有本机绝对路径、宿主用户名、本地进程 PID 及任何凭据/私密日志）。
