# 06 — 永久修复实施规划（Permanent Remediation Plan）

**关联追踪**：`MC-STORAGE-01`、Issue `#28`、`#47`、PR `#51`  
**核心约束**：复用现有 `~/.local/lib/devbox/`、`~/.config/devbox-env/`、Multica 原生能力与 `systemd` 用户单元；**不新增守护进程、本地 Registry 或独立调度器**；本轮 Phase A 仅规划，待 Owner 审批及 WP-09 资格认证通过后按阶段实施。

---

## 1. 永久修复项逐条规范

| 修复编号 | 具体修改位置 | 修改内容与影响范围 | 潜在风险 | 回滚方案 | 可执行验收标准 |
|---|---|---|---|---|---|
| **REM-01：Git 托管源码** | 新建独立本地/私有仓库管理 `devbox` 脚本，符号链接部署至 `~/.local/lib/devbox/` | 固定所有变更的 Commit SHA，消除源码与部署不一致 | 极低（只改源码托管方式） | 从 `~/.local/state/devbox/backups/rollback-20261125-160000/` 恢复原始脚本 | `git rev-parse HEAD` 与运行脚本 SHA-256 100% 一致 |
| **REM-02：重构 `devbox-disk-check` 探针** | `~/.local/lib/devbox/devbox_disk_check.py`、`policy.py`、`~/.config/systemd/user/devbox-disk-check.timer` | 1）同时探测 `/` 与 `/tmp` 的空间 + inode；<br>2）修复 `LEVELS` 忽略配置 `high_pct`/`critical_pct` 的 bug；<br>3）内置 `quotactl` 查询 `usrquota` 与 `/tmp` + `~` 真实可写性测试，精确区分 `EDQUOT`/`ENOSPC`/`EACCES`/`EROFS`/`INODE`/`UNKNOWN`；<br>4）异常返回非零退出码并输出 `health.json`；<br>5）timer 改为 `OnCalendar=*:0/15` | `quotactl` 在部分容器/权限受限环境返回 `EPERM` → 须显式降级为 `UNKNOWN`（禁止报 `OK`） | 恢复原 `devbox_disk_check.py` 与 `timer`（12h），`systemctl --user daemon-reload` | 复现当前 `/tmp` `EDQUOT`（或合成配额/只读故障）时必须返回非零并输出 `EDQUOT`，绝不报 `OK` |
| **REM-03：加固 `devbox-install` 防呆与共享** | `~/.local/lib/devbox/devbox_install.py`、`policy.py`、`~/.config/devbox-env/config.toml` | 1）解析 `packageManager` 精确版本并校验一致性；<br>2）禁止默认在 `tmpfs` 安装依赖树（先查 `fstype` 与目标挂载点可写/配额/inode）；<br>3）更新 store 识别包含 `pnpm` `v11`/`v10`/`v3`；<br>4）全后端扩展并发锁与 Node ABI 记录，消除静默 fallback | 某些故意测试 `/tmp` 失败的脚本会提前被拦截 → 提供显式 `--allow-tmpfs-small` 与 `--isolated-cache`（位于 `ext4`）开关 | 恢复备份的 `devbox_install.py` 与 `policy.py` | 合成 `/tmp` 安装必被拒绝（exit 2）；`ext4` 上同版本 pnpm 硬链接零重复物理块增长 |
| **REM-04：按 WP-09 合同重构 `devbox-clean`（含 `finalize`）** | `~/.local/lib/devbox/devbox_clean.py`、`policy.py`、`~/.config/devbox-env/config.toml` | 实现 WP-09 §3 全部门禁（allowlist 边界、`realpath`/设备号/inode 防 TOCTOU、`git stash`+在线 `ls-remote`+submodule 校验、Multica 活跃/排队 Run 保护、独立锁文件、dry-run `plan_id` 绑定与过期失效、`finalize --issue ID`、可再生 `node_modules`/`dist` 独立剥离模式、持久化审计日志） | 若 Multica API 不可达或本地锁被占，清理会保守拒绝（符合 Fail-Closed 预期） | `devbox-clean` 默认关闭自动删除，回退仅保留 `scan`/`report` 只读模式并恢复备份文件 | 通过 `16_Tool_Qualification_Test_Deck.md` 全部 18 类合成正负向测试，外部 sentinel SHA-256 零变化 |
| **REM-05：补齐 6 Harness 规则覆盖与最小防呆** | `~/.cursor/rules/`、`~/.omp/` 全局配置或角色 Skill、`~/.gemini/` 全局规则；更新 `~/.config/devbox-env/DEVBOX_ENV.md` | 统一 6 个 Harness 均引用更新后的 `DEVBOX_ENV.md`（明确 `ext4` 工作区/实验区路径、`$TMPDIR` 规范、禁止 `/tmp` 装依赖与 `devbox-install` 入口）；配合 `Issue #47` 核验 `reuse_workdir` | 仅提示词层仍可能偶发漏遵 → 依赖 `REM-02`/`REM-03` 环境层兜底，不靠单一文档 | 删除新增规则文件即可恢复原状 | 在 6 个 Harness 上抽查实际读取上下文确认可见性，且通过 `REM-03` 验证拦截裸 `/tmp` 安装 |
| **REM-06：Multica 上游错误语义反馈（非本地改造）** | 上游 `multica-ai/multica` 仓库独立 Issue（关联 `#28`） | 提交最小只读事实报告：宿主机 `EDQUOT`（`disk quota exceeded`）在启动期被归类为 `agent_error.provider_quota_limit` 的误导现象，建议上游区分 `host_storage_quota` 与 `provider_quota_limit` | 不阻塞本地修复；不等待上游发版才解除 Suntory 阻塞 | N/A（仅上游问题追踪） | 上游 Issue 受理或本地 `REM-02` 在任务派发前已拦截 `EDQUOT` |

---

## 2. 严禁引入的过度设计（Anti-Scope Guardrails）

- 不自建独立后台常驻清理 Daemon（复用 `systemd` user timer + 按需 `devbox-clean` + Multica 原生 GC）；
- 不自建本地 npm/pnpm 私有代理 Registry；
- 不改写任何项目锁文件、不把 Bun GVS 强推到 pnpm/npm 项目；
- 不调高 `/tmp` `tmpfs` 配额或禁用 `tmpfs` 来掩盖泄漏。
