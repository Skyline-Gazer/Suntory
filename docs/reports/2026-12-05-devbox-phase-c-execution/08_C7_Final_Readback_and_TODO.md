# C7 — 最终回读、边界核对与后续 TODO (Final Readback & TODO)

- **终态裁决**: **`DEVBOX_PHASE_C_REVIEW_READY`**
- **独立评审分支**: `review/devbox-phase-c-2026-12-05`（基于权威派发提交 `91bda59bab30bebb73d6d6d10531775df573d37d`，仅新增报告与脱敏固化源码，零产品代码变更，未触碰 `main`/`dev`，未合并任何 PR）

## 1. 锁定边界最终核对 (Locked Boundaries Verified)

- 生产 Multica Daemon、配置、路由与 Native GC: **保持 `LOCKED`（100% 未变更）**。
- 实际破坏性清理、历史 Worktree 或 `/tmp` 删除: **保持 `LOCKED`（零删除，C3 已在 CLI 与 handler 层物理移除破坏性分支）**。
- 既有产品 Worktree 与 `~/workspace/Suntory` 产品代码: **保持 `LOCKED`（`HEAD 923da07e...` 与既有 4 个 `M` 文件零改动）**。
- 全局包管理器 Shim / `~/.npmrc` / shell PATH 改写: **保持 `LOCKED`**。
- C6 Lifecycle Integration: **保持 `DEFERRED_LOCKED`**。
- 额外付费模型消耗: **零消耗（0 外部付费调用）**。

## 2. 遗留风险与后续 TODO（关联 Multica Case Study `#28`）

以下事项均需独立 Owner 授权，**不阻塞既有产品工作流（W1/W2）**：

1. **TODO-C5-01 (`#28`) — 真实 Multica Staging 存储路由与 Warm Runtime 落盘验证**: 在专门授权的非生产控制面 + 免费/确定性 Agent stub 上，实测验证 `MULTICA_WORKSPACES_ROOT`、`MULTICA_TASK_WORKSPACES_ROOT` 与 `MULTICA_AGENT_TEMP_BASE`/`TMPDIR` 的真实 Worktree checkout 与 `.task-env-*.tmp` 写入路径，确认无 `/tmp` 隐式回退。
2. **TODO-C4-02 (`#28`) — `/tmp` 历史配额耗尽治理与清理审批**: 当前生产 `/tmp` 用户配额仍处 `100.0%` 饱和（C1 5 分钟定时器已稳定在 journal 持续观测与告警去重）；待 Owner 书面审批 Phase B 全量 3,276 对象清单的具体批次及维护窗口后，再执行 `CAT_3` 归档恢复校验与分批回收。
3. **TODO-C6-03 (`#28`) — Multica Native GC 跨进程互斥与生命周期集成**: 在 Multica 上游提供跨进程 GC 锁协议或官方终态 Hook 前，持续保持在线自动整目录删除关闭，沿用停机维护窗口批量回收流程。
4. **TODO-C2-04 (`#28`) — C2 非阻塞 P2 细节收口**: 在下次维护窗口统一评估是否对显式 `--backend` 同步执行 `packageManager` 校验，以及在独立授权后决定是否引入用户级 PATH shim 缩小 D2 `UNCOVERED` 范围。
