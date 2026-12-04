# 00 — 执行摘要（Executive Summary）

**状态：`DEVBOX_SHARED_ENV_RCA_REVIEW_READY`（Phase A 只读审计与规划完成，待 Owner 复审授权）**  
**日期**：2026-12-04（UTC+8）  
**关联追踪**：Suntory × Multica Case Study `MC-STORAGE-01`、[Issue #28](https://github.com/Skyline-Gazer/Suntory/issues/28)、[Issue #47](https://github.com/Skyline-Gazer/Suntory/issues/47)、[PR #51](https://github.com/Skyline-Gazer/Suntory/pull/51)  
**执行边界声明**：本轮严格限于 Phase A 只读调查、源码级安全审计、全盘目录清点与永久修复/资格认证规划；未调高 `tmpfs` 配额、未重启 DevBox/Multica、未删除或移动任何文件、未修改任何工具/配置/产品代码/PR、未产生付费模型消费。

---

## 1. 核心裁决一览

| 评估域 | 结论 / 现状 | 证据等级 | 关键依据 |
|---|---|---|---|
| **直接故障根因** | `/tmp`（启用 `usrquota` 的 16 GiB `tmpfs`）用户块配额 `12.535403 GiB` 耗尽，触发 `EDQUOT`（errno 122），阻断 `THEB-52` Claude Warm Runtime 启动 | `CONFIRMED` | `mount`、`statvfs`、`PR #51` 实机 `Q_GETQUOTA`、全盘 `/tmp` 去重 `du` 合计 `12.43 GiB`（`651,187` inodes） |
| **Multica 误分类** | `THEB-52` 启动期 `EDQUOT` 被归类为 `agent_error.provider_quota_limit` | `CONFIRMED` | `THEB-52` Run `01a240ef-ecac` 终态回执与 `THEB-50` 协调记录 |
| **DevBox 共享环境为何失效** | 四层系统性断层叠加：① 跨挂载点在 `/tmp` 安装导致 `pnpm` 无法硬链接而回退创建 `1.37 GiB` `/tmp/.pnpm-store/v11`；② 6 个 Agent Harness 中 3 个未全局配置规则、全部 6 个零执行层强制（`devbox-install` 历史仅 6 次调用日志）；③ `devbox-clean tmp-clean` 跳过所有隐藏目录（`.` 开头）且仅匹配 4 个窄 glob；④ `devbox-disk-check` 仅查根盘 `/` 且永远返回退出码 `0` | `CONFIRMED` | 逐行源码审计 `~/.local/lib/devbox/*.py`、6 个 Harness 配置目录检索、`~/.local/state/devbox/logs/` |
| **WP-09 工具资格现状** | `devbox-install`、`devbox-clean`、`devbox-disk-check`、Worktree Finalizer、生命周期集成**全部未通过 P0 安全资格认证** | `NOT_VERIFIED` / `FAIL` | 存在多处 P0 缺陷：无并发锁、无远端在线可达性核验、无 Multica 活/排队任务检查、无 dry-run 计划绑定与 TOCTOU 设备/inode 复核、磁盘探针完全无视 `/tmp` 与 `usrquota` |
| **全盘历史目录清点** | 完成全 DevBox `3,276` 个目录（零抽样）硬链接去重盘点：Home `34.14 GiB`（`1,945,333` inodes）+ `/tmp` `12.43 GiB`（`651,187` inodes） | `CONFIRMED` | `23_Worktree_Reclamation_Register.tsv`、`24_Worktree_Reclamation_Summary.md`、`25_Proposed_Cleanup_Manifest.json` |

---

## 2. 四条最紧迫的根因发现

1. **跨挂载点 `EXDEV` 摧毁了 pnpm 硬链接共享（`CONFIRMED`）**：Agent 直接在 `/tmp`（`tmpfs`）创建 PoC 与验证目录并裸跑 `pnpm install`，因 `/tmp` 与 `~`（`/dev/sda2` `ext4`）分属不同文件系统，pnpm 无法从 `~/.local/share/pnpm/store/v11` 硬链接，自动在 `tmpfs` 内新建第二套 `1.37 GiB` Store（`/tmp/.pnpm-store/v11`），叠加 `4,361` 个 `node_modules` 子树与 `30` 个 `.git` 副本迅速榨干 `12.5354 GiB` 用户配额。
2. **规则停留在口头文档，Agent 采纳率近乎为零（`CONFIRMED`）**：`Cursor`、`OMP`、`Antigravity` 三个主力 Harness 根本未全局加载 `DEVBOX_ENV.md`；已加载的 `Claude Code`、`Codex`、`OpenCode` 亦无执行层强制；`verification.toml` 仅覆盖了 `folixel` 的 Bun GVS，未验收 Agent 自动采纳与 pnpm/npm 多版本场景。
3. **`devbox-disk-check` 结构性致盲（`CONFIRMED`）**：源码 `devbox_disk_check.py:34` 仅读取 `P.df_for(P.HOME)`，完全不查 `/tmp`、不查 `usrquota`、不查 inode、不做可写性探针，且第 77 行恒定 `return 0`，因此在 `EDQUOT` 故障窗口仍连续输出 `level=OK root=75%`。
4. **回收边界存在大片真空且 `devbox-clean` 尚不具备自动删除资格（`CONFIRMED`）**：`devbox-clean` 未纳入 Multica 托管目录、跳过 `/tmp` 下所有点目录（含 `/tmp/.pnpm-store`）及非匹配 PoC 目录，且缺乏并发互锁、Multica 活跃/排队任务保护、`git stash` 与远端在线可达性核验、以及 `dry-run`→`apply` 的计划失效与设备/inode 复核。

---

## 3. 永久修复与 WP-09 交付路线总览

遵循 **Native Package Manager + Shared Storage** 与 **WP-09 强制安全门禁**，不另建守护进程/调度器/新框架，仅在现有 `devbox-*` 与 Multica 原生 GC 基础上按严格顺序推进：

1. **阶段 A（本轮已完成，只读）**：全源码审计（`01`/`14`）、根因分析（`02`）、6 Harness 采纳矩阵（`03`）、原生包管理与存储分层设计（`04`/`05`）、永久修复规划（`06`）、安全契约与测试甲板（`07`/`15`/`16`/`17`/`18`）、全盘 `3,276` 目录回收台账与机器可读清单（`23`/`24`/`25`）。
2. **阶段 B（待 Owner 审批后按 §12 顺序 A→L 执行）**：先冻结并在隔离合成夹具上实现 `devbox-disk-check` / `devbox-install` / `devbox-clean`（含 `finalize` 接口）并全部通过 `BEFORE_FAIL → AFTER_PASS` 与独立安全复审 → 经 Owner 批准后部署并做全调用方冒烟 → 生成历史清理 `dry-run` 计划由 Owner 批准精确范围 → 先保全后执行清理并复验 `/tmp` 恢复可写 → 最后才启用合格的自动生命周期集成。

---

## 4. 全套 21 份交付物导航

- **核心 RCA 与永久修复规划（`00`–`08`）**：`00_Executive_Summary.md`、`01_Current_Implementation_Audit.md`、`02_Root_Cause_Analysis.md`、`03_Agent_Adoption_Matrix.md`、`04_Native_Package_Manager_Sharing.md`、`05_Storage_and_Lifecycle_Design.md`、`06_Permanent_Remediation_Plan.md`、`07_Acceptance_Test_Matrix.md`、`08_Evidence_Index.md`。
- **WP-09 工具资格与安全保证（`14`–`22`）**：`14_DevBox_Tool_Source_Audit.md`、`15_Cleanup_Safety_Contract.md`、`16_Tool_Qualification_Test_Deck.md`、`17_Concurrency_and_Lifecycle_Safety.md`、`18_Callability_and_Integration_Matrix.md`、`19_Independent_Safety_Review.md`、`20_Deployment_and_Rollback_Receipt.md`、`21_Historical_Cleanup_Reconciliation.md`、`22_Final_Tool_Qualification_Register.md`。
- **全盘历史 Worktree 回收台账（`23`–`25`）**：`23_Worktree_Reclamation_Register.tsv`、`24_Worktree_Reclamation_Summary.md`、`25_Proposed_Cleanup_Manifest.json`。
