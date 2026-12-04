# DevBox V2 — Phase B 定向资格收口汇总 (Component Qualification Summary)

- **基线提交 (Baseline)**: `68c5eaac6fe71dae61f7f446d1da641dafde2e3f`
- **固化源码最终版本 (Solidified Source V4)**: `c6056cad7f6ce655531820b87f99db75a7539b5a`
- **独立复审代理 (Independent Reviewer)**: `cd7620c8-150f-41f6-b31d-ac83324dd493`（历经 Round 1 → Round 4 共 4 轮独立解包审计与对抗探针验证，V4 最终结果 `Ran 33 tests in 22.271s — OK`, exit `0`）
- **终态裁决 (Terminal Status)**: **`DEVBOX_COMPONENT_QUALIFICATION_REVIEW_READY`**
- **授权红线**: 宿主机 `~/.local/`、`~/.config/`、`~/.multica/`、生产 Multica Daemon、历史工作区与 `/tmp` 清理、自动整目录删除、产品代码与 PR 合并均保持 **`LOCKED`**。

---

## 1. 分组件资格裁决 (Component-Level Release Verdicts)

| 组件资格项 | 独立复审裁决 | 剩余阻断项 | 组件部署建议 |
| :--- | :---: | :--- | :--- |
| **`DEVBOX_DISK_CHECK_QUALIFICATION`** | **`PASS`** | 无 P0/P1 阻断项 | **可独立申请批准部署**（只读探针；先备份 `~/.local/lib/devbox/devbox_disk_check.py`，部署后配合 `devbox-disk-check.timer` 观测 `/tmp` `usrquota` 与 `EDQUOT` 告警）。 |
| **`DEVBOX_INSTALL_QUALIFICATION`** | **`PASS`** | D2 物理绕过边界（绝对路径二进制调用与清环境子进程调用仍标为 `UNCOVERED`） | **可独立申请批准部署**（需同步明确 D2 `UNCOVERED` 边界；已通过 `pnpm 10.34.9 / 11.28.2 / 12.23.0`、`npm 11.19.1`、`Bun 1.4.4`、`Node v24.22.3` ABI `137` 与 `bun-gvs` 无死锁验证）。 |
| **`DEVBOX_CLEAN_QUALIFICATION`** | **`PASS`** | 仅限独立工作区、`tmp-clean`、`prune` 与**停机维护窗口**批量回收；在线 Multica 托管目录自动整目录删除继续 **`LOCKED`** | **可独立申请批准部署**（先以只读 `plan` / `--dry-run` 模式验收，再在 Owner 书面审批具体批次后于维护窗口执行）。 |
| **`MULTICA_STORAGE_ROUTING_QUALIFICATION`** | **`NOT_VERIFIED`** | 隔离 CLI/Mock Daemon 已证实 `MULTICA_WORKSPACES_ROOT` 与 `MULTICA_GC_ENABLED=false` 解析生效，但真实 Warm Claude Runtime (`.task-env-*.tmp`) 与受控 Worktree 写入路径迁移在当前 `LOCKED` 边界下尚未实测 | **暂缓部署 (`LOCKED`)**；待专门授权隔离 staging 实例完成真实 Warm Runtime 与 Worktree 写入验证后再放行。 |
| **`LIFECYCLE_INTEGRATION_QUALIFICATION`** | **`FAIL`** | Multica `0.14.1` 内部 2h GC 协程无外部跨进程锁/终态 Hook 协议；`lifecycle_integration.py` 与 `workspace_tmp_policy.toml` 尚未接入运行时，尚未交付可部署 PATH shim 与 systemd 单元 | **暂缓自动生命周期上线 (`LOCKED`)**；在线自动整目录删除保持关闭，改用 [06_F5_Worktree_Lifecycle_and_Maintenance_Runbook.md](./06_F5_Worktree_Lifecycle_and_Maintenance_Runbook.md) 的安全维护窗口批量回收方案。 |

## 2. F1–F5 交付索引

- [01_F1_Complete_Safety_Mapping_T_CLN_01_18.md](./01_F1_Complete_Safety_Mapping_T_CLN_01_18.md) — F1 完整安全测试映射 (`T-CLN-01..18`, `T-INS`, `T-DSK`, `D1–D6`, 对抗探针 `3A–3I` / `B1–B8`)
- [02_F2_Multica_Storage_Routing_Audit.md](./02_F2_Multica_Storage_Routing_Audit.md) — F2 Multica `0.14.1` 真实配置能力与存储路由审计
- [03_F3_Real_MultiVersion_and_D2_Control.md](./03_F3_Real_MultiVersion_and_D2_Control.md) — F3 `pnpm 10/11/12`、`npm`、`Bun`、`Node` 真实多版本验证与版本勘误
- [04_F4_Source_Reproducibility_Manifest.md](./04_F4_Source_Reproducibility_Manifest.md) — F4 固化源码清单与 SHA-256 校验锚点
- [05_F4_Independent_Reviewer_Execution_Record.md](./05_F4_Independent_Reviewer_Execution_Record.md) — F4 独立 Safety Reviewer 四轮审计完整执行记录
- [06_F5_Worktree_Lifecycle_and_Maintenance_Runbook.md](./06_F5_Worktree_Lifecycle_and_Maintenance_Runbook.md) — F5 真实 CLI 可调用性验证与安全维护窗口批量回收方案
