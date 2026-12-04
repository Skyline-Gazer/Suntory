# C2 — `devbox-install` 有限显式入口部署报告

- **隔离 Worktree 提交**: `49ec8287ea6acb9079f218df440c49f5d879c46e`（合并后 V6 SHA: `6fed38bcc626925ab3c058d08645807fc9b3e8b5`）
- **组件状态**: **`DEPLOYED_VERIFIED`**

## 1. 针对 R-05 / R-08 / R-10 的精准修正与边界

1. **R-08 物理关闭破坏性 `--reinstall` 与 `node_modules` 删除**:
   - `devbox_install.py` 中已彻底移除 `shutil.rmtree(node_modules)` 路径；无论通过 `~/.local/bin/devbox-install` 包装器还是直接 `python3 .../devbox_install.py` 调用，传入 `--reinstall` 或检测到 `node_modules` 后端失配均 fail-closed 返回 exit `2` (`PHASE_C_REINSTALL_DELETE_DISABLED`)，目标目录零变更。
2. **精确 `packageManager` 版本对齐**:
   - 新增 `install_engine.check_package_manager_alignment()`：校验 `package.json` 声明的 `packageManager`（如 `pnpm@12.23.0`）与实际解析版本一致，不匹配即 exit `2` (`PACKAGE_MANAGER_VERSION_MISMATCH`)，绝不静默切换后端或版本。
3. **R-10 原子版本隔离**:
   - 与配对的 `policy.py`（已消除 `bun-gvs` 双重 `flock` 死锁）和 `install_engine.py` 一起安装于不可变版本目录 `~/.local/lib/devbox-releases/phase-c-6fed38bc/`，零混合导入。
4. **R-05 明确未覆盖边界 (`UNCOVERED`)**:
   - 本阶段不部署全局 PATH shim、不修改 `~/.npmrc` 或 shell 配置、不对既有产品 worktree 执行安装；直接绝对路径二进制调用与 `env -i` 子进程绕过仍诚实标为 **`UNCOVERED`**。

## 2. 验证与生产回读摘要

- 独立 Reviewer 复跑：`test_c2_phase_c_install.py` (3/3) + `test_install_and_d2_d6.py` (3/3) + `test_f3_real_multiversion.py` (4/4，覆盖 `pnpm 10.34.9 / 11.28.2 / 12.23.0`, `npm 11.19.1`, `Bun 1.4.4`, `Node v24.22.3` ABI `137`) + `test_B4_bun_gvs_no_self_deadlock` 全部 `PASS`（exit `0`）。
- 生产显式入口回读（`~/.local/bin/devbox-install`）：
  - `install /tmp` → exit `2`（`TMPFS_INSTALL_FORBIDDEN`）
  - `install <disposable_ext4_fixture> --reinstall` → exit `2`（`PHASE_C_REINSTALL_DELETE_DISABLED`）
  - `install <disposable_ext4_fixture> --isolated-cache` → exit `0`（使用隔离 `ext4` 缓存与独立 `store-npm.lock`）
- 非阻塞 P2 备注：显式 `--backend` 覆盖参数作为操作员显式覆盖跳过 `check_package_manager_alignment`（仅限受控一次性夹具使用，详见 `05_Independent_Review.md`）。
