# F3 — 真实多版本依赖共享与 D2 绕过控制报告 (Real Multi-Version Qualification)

- **组件资格裁决**: **`DEVBOX_INSTALL_QUALIFICATION = PASS`**（独立 Reviewer V4 复审确认 `PASS`；D2 未覆盖路径诚实标注 `UNCOVERED`）

## 1. 版本勘误与本地/GitHub 基线差异核对

此前 Phase B 报告误将 Suntory 基线写为 `pnpm@11.28.2`。经直接核验 Git 对象与本地工作树，完整差异如下：

| 对比对象 | Commit SHA | `package.json` `packageManager` | `engines.node` |
| :--- | :--- | :--- | :--- |
| **固定 GitHub 基线 (`origin/main`, `origin/dev`, `79c7ee64`, `68c5eaac`)** | `9df2a1a2` (及派生评审分支) | **`pnpm@12.23.0`** | `>=22.23.4` |
| **本地未推送分叉工作树 (`~/workspace/Suntory` HEAD)** | `923da07e` | `pnpm@11.28.2` | `>=26.13.0` |
| **宿主机系统默认 `/usr/bin/pnpm`** | — | `10.34.9` | — |
| **宿主机已安装 Node.js 运行时** | — | `v24.22.3` (ABI `137`) | — |

## 2. 真实多版本安装、跨 Worktree 共享与消费者兼容实测

通过 `tests/test_f3_real_multiversion.py`（由独立 Reviewer 从 V4 归档解包复跑，exit `0`）使用 `npm pack` 打包两个真实本地包（`devbox-core-util` 含 ~290 KiB 载荷及 CJS/ESM 双出口；`devbox-build-pkg` 含真实 `postinstall` 构建脚本校验 Node ABI `137`），在隔离 `ext4` Store 上对 **5 个真实包管理器版本** 逐一执行双 Worktree (`wt1`, `wt2`) 真实安装与运行时消费校验：

| 包管理器与实测版本 | 共享 Store 子目录（实测） | `wt2` 硬链接文件数 / 总文件数 | `wt2` 物理磁盘增量 (`st_blocks * 512`) | CJS / ESM / `postinstall` (ABI `137`) |
| :--- | :--- | :---: | :---: | :---: |
| **`pnpm 10.34.9`** | `["v10"]` | `8 / 11` | `61,440 B` (~60 KiB 元数据) | `PASS` (含 `postinstall` ABI `137`) |
| **`pnpm 11.28.2`** | `["v10", "v11"]` | `8 / 11` | `61,440 B` (~60 KiB 元数据) | `PASS` (含 `postinstall` ABI `137`) |
| **`pnpm 12.23.0`** | `["v10", "v11"]`（**实测复用 `v11` CAS Store**） | `8 / 11` | `65,536 B` (~64 KiB 元数据) | `PASS` (含 `postinstall` ABI `137`) |
| **`npm 11.19.1`** | 独立 `_cacache` | `0 / 9`（每 Worktree 独立拷贝，无硬链接共享） | 全量拷贝 | `PASS` (含 `postinstall` ABI `137`) |
| **`Bun 1.4.4`** | 独立 `BUN_INSTALL_CACHE_DIR` | `9 / 10`（90% 硬链接复用） | 仅少量元数据 | CJS/ESM `PASS`（`file:` tarball 未自动跑 `postinstall`） |

### 关键实测跨版本兼容性发现
1. **`pnpm 12.23.0` 配置破坏性变更**: `pnpm 12.23.0` 不再读取 `package.json` 中的 `"pnpm": { "onlyBuiltDependencies": ... }`，并触发 `ERR_PNPM_IGNORED_BUILDS`；而 `pnpm 10.34.9` 拒绝 `pnpm-workspace.yaml` 中同时冲突配置 `onlyBuiltDependencies` 与 `neverBuiltDependencies`/`allowBuilds`。统一使用 `pnpm-workspace.yaml` 显式构建策略可兼容 `10`/`11`/`12`。
2. **并发与冷缓存恢复**: 两个并行 `pnpm 12.23.0` 安装经 `install_engine.store_flock` 串行化后 `concurrent_errors=0`；清空整个 Store 后冷缓存重装与消费者校验 `PASS`。
3. **端到端 `bin/devbox-install install` 验证**: 已通过 `tmpfs` 直接拒绝 (exit `2`)、`--backend` 覆盖、`--isolated-cache` 独立 `ext4` 缓存、`store_flock` 持久化加锁，以及 Round 2 检出并在 Round 3/4 证实修复的 `bun-gvs` 无双重 `flock` 死锁回归。

## 3. D2 最小有效执行层控制方案与 `UNCOVERED` 边界

在无需修改内核/容器的前提下，最小有效执行层控制方案为 **三层组合**：
1. **`devbox-install` 入口 + `PATH` 前置 Shim**（拦截普通 `pnpm`/`npm`/`bun` 命令，对 `tmpfs` 直接返回 exit `2` 并注入 `ext4` `npm_config_store_dir`/`TMPDIR`）；
2. **用户级环境变量与 `~/.npmrc` 默认 `store-dir`**（将未显式覆盖的原生调用导向 `ext4` 共享 Store）；
3. **`devbox-disk-check` `usrquota` 实时告警**（兜底发现异常 `/tmp` 增长）。

实测覆盖边界（`test_f3_real_multiversion.py::test_04` 实证）：
- `devbox-install` wrapper / `PATH` shim 拦截 `/tmp` 裸命令 `pnpm`: **`COVERED`**（exit `2`, `DEVBOX_SHIM_REFUSED_TMPFS`）
- 直接绝对路径二进制调用（如 `/usr/bin/pnpm`）: **`UNCOVERED`**（实测绕过 shim，exit `0`）
- 清环境子进程调用（如 `env -i PATH=/usr/bin:/bin pnpm` 或脚本内部 `child_process` 硬编码路径）: **`UNCOVERED`**（实测绕过 shim，exit `0`）
