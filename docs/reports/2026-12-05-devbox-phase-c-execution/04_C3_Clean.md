# C3 — `devbox-clean` 物理约束非破坏性干跑发布报告

- **隔离 Worktree 提交**: `0fa4a5ddea909209daa0b53bcfc028c494082f1f`（Round 1 独立复审收口 `P0-C3-1` & `P1-C3-2` 后最终 V6 SHA: `6fed38bcc626925ab3c058d08645807fc9b3e8b5`）
- **组件状态**: **`DEPLOYED_VERIFIED`**

## 1. 针对 R-09 与独立复审 P0/P1 的物理约束设计

1. **Default-Deny 硬编码 CLI 门禁（无任何环境变量或配置绕过开关）**:
   - `enforce_phase_c_non_destructive_guard(args, expected_cmd=...)` 采用默认拒绝白名单，仅允许：
     - 纯只读子命令：`scan`、`report`、`verify`（已逐行审计确认 100% 只读）、`tmp-scan`、`dry-run`、`plan`（仅向私有状态目录写入 `worktree_plan_evidence_only` 证据，禁止 `--auto-delete` / `--maintenance-window` / `--daemon-stopped`）。
     - 仅限 `--dry-run` 为 `True` 的子命令：`apply --dry-run`、`finalize --dry-run`、`prune --dry-run`、`tmp-clean --dry-run`。
2. **物理移除破坏性代码路径 (`P0-C3-1` 闭环)**:
   - `cmd_tmp_clean` 与 `cmd_prune` 中的非干跑删除与 `git worktree prune` 代码分支（`shutil.rmtree`、`os.unlink`、`P.git(..., "worktree", "prune")`）已从 Phase C 部署的 `devbox_clean.py` 中**物理删除**；且每个 handler 均向门禁显式传入 `expected_cmd`，即使在 Python 中直接以空 `Namespace()` 或伪造 `command="scan"` 调用 5 个破坏性 handler，15/15 次调用全部抛出 `PolicyError` (`PHASE_C_NON_DESTRUCTIVE_GUARD`)。
3. **伪造 `--plan-id` 阻断 (`P1-C3-2` 闭环)**:
   - 任何传入 `--dry-run` 的 `--plan-id` 均强制校验格式及 `STATE_DIR/plans/<plan_id>.json` 真实存在；伪造合法十六进制 `plan-000000000000` 与 `../plans/evil` 均返回 exit `2`。
4. **安全边界声明**:
   - 本门禁属于 **CLI 层物理约束**，而非操作系统级沙箱；其无法阻止用户或特权账户直接调用 `rm` 等任意 shell 命令，亦不触碰其他无关命令。

## 2. 验证与生产回读摘要

- 独立 Reviewer V6 验证：`test_c3_phase_c_clean_guard.py` (3/3) 及 15/15 直接 handler 攻击探针、8/8 伪造 `--plan-id` 探针全部拦截，目标与 sentinel SHA-256 零变动。
- 生产部署入口回读（`~/.local/bin/devbox-clean` 与直调 `python3 ~/.local/lib/devbox-releases/phase-c-6fed38bc/lib/devbox/devbox_clean.py`）：
  - `apply --dry-run`、`finalize --dry-run` → exit `0`（非破坏性 JSON 输出）
  - `apply`、`finalize`、`prune`、`tmp-clean`、`archive`、`apply --dry-run --plan-id plan-000000000000`、直调 Python `apply` → 7/7 全部返回 exit `2` (`PHASE_C_NON_DESTRUCTIVE_GUARD`)。
