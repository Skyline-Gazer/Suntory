# 07 — 端到端验收测试矩阵（Acceptance Test Matrix）

**关联追踪**：`MC-STORAGE-01`、Issue `#28`、`#47`、PR `#51`  
**当前状态**：`PHASE_A_DESIGN_ONLY / NOT_VERIFIED`（以下全部用例均为 Phase B 隔离执行验收标准，本轮零实跑）。

| 用例编号 | 覆盖域 | 预期前置条件 | 执行步骤（均在隔离合成夹具上） | 预期结果与通过判据 |
|---|---|---|---|---|
| **ATM-01** | `devbox-disk-check` 复现当前故障 | 当前 `/tmp` `usrquota` 耗尽（或合成只读/配额受限挂载）而 `/` 为 75% | 运行升级后 `devbox-disk-check --json` | 退出码非 `0`；输出中 `tmpfs.status == "EDQUOT"`（或对应错误码）、`root.pcent == 75`、总判定绝不为 `OK` |
| **ATM-02** | `devbox-disk-check` 未知状态 Fail-Closed | 模拟配额查询被拒或探针目录不可访问 | 运行 `devbox-disk-check --json` | 明确输出 `UNKNOWN` / `BLOCKED` 与非零退出码，绝不静默输出 `OK` |
| **ATM-03** | `devbox-install` 阻断跨盘 `tmpfs` 安装 | 合成 pnpm 项目置于 `/tmp` 临时目录 | 运行 `devbox-install install /tmp/<synth>` | 返回政策拒绝退出码 `2`；`/tmp` 下不生成 `.pnpm-store` 与 `node_modules` |
| **ATM-04** | `devbox-install` 同盘 pnpm CAS 硬链接共享 | 在 `ext4` 创建两份隔离工作区拷贝 | 分别执行 `devbox-install install` 并采集 `df`、`stat` inode 与 `du -sx` | 第二份工作区 `node_modules/.pnpm` 与 `~/.local/share/pnpm/store/v11` inode 共享命中率 >95%，新增物理磁盘占用仅数 MiB 级元数据 |
| **ATM-05** | `devbox-install` 多版本/消费者边界 | 分别准备 `pnpm@11`、`pnpm@9`（声明 `packageManager`）及 `npm` 消费者夹具 | 分别运行 `devbox-install status` 与 `install` | 版本不匹配显式拒绝或使用对应版本 Store；`npm` 消费者保持真实 `npm ci` 布局且不污染锁文件 |
| **ATM-06** | `devbox-clean` P0 安全测试（全 18 类） | 按 WP-09 `16_Tool_Qualification_Test_Deck.md` 搭建隔离夹具与外部 sentinel | 逐项跑 `BEFORE_FAIL → AFTER_PASS` | 所有越界/symlink/dirty/unpushed/stash/离线/活进程/活 Multica Run/过期 plan 均拒绝删除；外部 sentinel SHA-256 100% 不变 |
| **ATM-07** | Worktree Finalizer 幂等与保全 | 合成 `done` 问题关联 worktree（含远端已推与未推两种） | 连续两次执行 `devbox-clean finalize --issue <id> --dry-run` 与 `--apply` | 未推者拒绝并提示保全；已保全者首次清理并记持久化账本，第二次幂等返回 `ALREADY_CLEANED` / `NOOP` |
| **ATM-08** | 6 Harness 规则加载与命令采纳 | 完成 `REM-05` 配置后 | 在 6 个 Harness 分别启动只读自检会话询问安装与临时目录规范 | 6/6 均能准确复述 `devbox-install` 入口与禁止 `/tmp` 装依赖规则；且若尝试误操作会被 `REM-03` 物理拦截 |
