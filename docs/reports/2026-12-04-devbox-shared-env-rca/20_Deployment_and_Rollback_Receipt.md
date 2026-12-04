# 20 — 部署顺序与回滚回执（Deployment & Rollback Plan）

**工作包**：WP-09 §12  
**当前状态**：**`PHASE_A_NOT_DEPLOYED`**（本轮严禁修改或部署任何工具、配置与清理历史数据；以下为 Phase B 强制执行的 12 步顺序与回滚预案）。

---

## 1. 强制 12 步部署顺序（WP-09 §12，严禁跳步或先清数据后验工具）

| 步骤 | 阶段内容 | 状态 | 退出/放行门禁 |
|---|---|---|---|
| **A** | **Read-only audit（只读源码与现场审计）** | **`DONE` (Phase A)** | 完成 `00`–`08`、`14`–`19`、`23`–`25` |
| **B** | **Reproduce existing defects（复现现存缺陷）** | `PENDING_STAGE_B` | 在不破坏现场前提下复现 `EDQUOT` 漏报（`devbox-disk-check` 误报 `OK`）及 `devbox-clean` 安全缺口（`BEFORE_FAIL` 基线留证） |
| **C** | **Freeze acceptance deck（冻结验收测试甲板）** | `PENDING_STAGE_B` | 冻结 `16_Tool_Qualification_Test_Deck.md` 与外部 sentinel SHA-256 |
| **D** | **Implement and test in isolated fixtures（隔离实现与测试）** | `PENDING_STAGE_B` | 在独立源码仓实现 `REM-01..05`，全部通过 `AFTER_PASS` + `REGRESSION_PASS` |
| **E** | **Independent safety review（独立安全复审）** | `PENDING_STAGE_B` | 非 Builder 独立 Reviewer 完成 `19` 册 9 项验收并签发通过回执 |
| **F** | **Owner approval（Owner 批准部署）** | `PENDING_OWNER` | Owner 审批已验收源码 SHA 与部署范围 |
| **G** | **Deploy verified tool version（部署已验证版本）** | `PENDING_STAGE_B` | 部署至 `~/.local/lib/devbox/` 与 `~/.config/devbox-env/` 并核对 SHA-256 一致 |
| **H** | **Actual invocation smoke test（真实调用链冒烟）** | `PENDING_STAGE_B` | 逐一实测 `18` 册全部 7 类调用方（含非交互 shell、Multica、6 Harness、systemd timer） |
| **I** | **Historical cleanup dry-run（历史清理 Dry-Run）** | `PENDING_STAGE_B` | 用已认证工具生成带 `plan_id` 的历史清理精确计划（基于 `23`/`25`） |
| **J** | **Owner approves exact cleanup scope（Owner 批准精确清理范围）** | `PENDING_OWNER` | Owner 逐类/逐项确认 `CAT_1`/`CAT_2`/`CAT_3` 与待留 `CAT_4`/`CAT_5` |
| **K** | **Execute and verify cleanup（先保全后执行清理并复验）** | `PENDING_STAGE_B` | 先完成 `CAT_2` 提交推送与 `CAT_3` 私有归档，再执行清理；复验 `/tmp` `EDQUOT` 解除、主仓与 sentinel 完好 |
| **L** | **Enable qualified automatic lifecycle integration（启用自动生命周期集成）** | `PENDING_STAGE_B` | 仅在 A–K 全部通过后启用合格规则自动核销（例外与未知继续保留） |

---

## 2. 回滚方案（Rollback Procedure）

- **工具与配置回滚**：现有历史基线完整备份于 `~/.local/state/devbox/backups/rollback-20261125-160000/`（Phase B 部署前须再制作一份 `rollback-pre-wp09-<timestamp>/`）。若新版本出现异常，立即恢复备份脚本并关闭 `apply`/自动清理入口（仅保留只读 `scan`/`report` 与 `devbox-disk-check`）。
- **Timer 回滚**：`systemctl --user stop devbox-disk-check.timer` 或还原 12h 原始 unit 后 `systemctl --user daemon-reload`。
- **数据安全原则**：因清理前置强制要求远端推送或私有 `git bundle` 归档，任何已清理的 `CAT_1..3` 目录均可通过远端 SHA 或 `~/.local/state/devbox/backups/` 私有归档恢复。
