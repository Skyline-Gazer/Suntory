# 04 — 原生包管理器共享架构设计（Native Package Manager + Shared Storage）

**关联追踪**：`MC-STORAGE-01`、Issue `#28`、`#47`、PR `#51`  
**设计原则**：尊重每个项目的锁文件、包管理器版本声明（`packageManager`）与真实消费者兼容性要求；**不强行跨管理器替换，不强行合并不同版本的 Store 格式，不引入新的本地 Registry 或后台 Daemon**。

---

## 1. 三大包管理器原生共享策略

| 包管理器 | 共享机制 | 共享存储位置（均在 `/dev/sda2` ext4） | 适用边界与约束 | 跨挂载点行为与对策 |
|---|---|---|---|---|
| **pnpm**（主力：Suntory / ALNILAM / AiringCal） | **优先原生内容寻址存储（CAS）硬链接**；按版本评估 pnpm GVS（`enable-global-virtual-store`） | `~/.local/share/pnpm/store/v11`（pnpm 11/12）、`v10`（pnpm 10）、`v3`（pnpm 9）；各版本目录独立共存，**不强行合并** | 1）严格遵循项目 `package.json#packageManager` 与 `pnpm-lock.yaml`；<br>2）对每个新项目或主版本升级，**默认标准局部硬链接 CAS（`nodeLinker: isolated`）**；pnpm GVS 仅在目标项目通过完整构建/测试/native-addon 验证后以 opt-in 方式评估，绝不全局默认开启。 | 跨文件系统（如 `/tmp`）硬链接失败（`EXDEV`）会触发 pnpm 静默新建 `/tmp/.pnpm-store`！**对策**：① `devbox-install` 硬拒在 `tmpfs` 上执行 pnpm 完整依赖安装（除非显式 `--allow-tmpfs-small` 且通过配额预检）；② 常规工作区/PoC 一律放 `ext4` 同盘目录（如 `~/workspace` 或 `~/scratch-ext4`），确保 100% 命中硬链接。 |
| **npm**（folixel CI / 消费者兼容性测试 / 小工具） | **共享下载与内容缓存（`~/.npm/_cacache`）**，保留 100% 真实 `npm ci` 语义与独立 `node_modules` 布局 | `~/.npm`（当前 `1.4 GiB`） | 1）保留真实 `npm ci` / `npm install` 行为，不篡改 `package-lock.json`、不伪造 `npm` 消费者兼容性验收；<br>2）因 `npm` 不支持跨目录硬链接 `node_modules`，其空间控制靠**任务结束后独立剥离 `node_modules` 或回收实验目录**，而非改换包管理器。 | 下载缓存可跨盘复用（`npm` 复制解压），但目标 `node_modules` 仍消耗目标盘全部物理块与 inode；因此 `npm` 重依赖实验同样禁止落盘在 `/tmp` `tmpfs`。 |
| **Bun**（可选加速后端：仅 opt-in 项目如 `folixel`） | **保留 Bun GVS 作为显式 opt-in 本地开发后端** | `~/.bun/install/cache/links`（当前 `676 MiB`） | 1）仅对 `config.toml` 显式启用且 `verification.toml` 指纹匹配的 `package-lock.json` 项目生效；<br>2）锁文件或 Bun 版本变更时 fail-closed 提示重验或显式回退原生后端（**不做未声明的静默切换**）；<br>3）**绝不以 Bun GVS 冒充 `npm`/`pnpm` 消费者兼容性验收**。 | 必须与 `~/.bun/install/cache` 位于同一 `ext4` 分区；保留 `flock` 串行化以防并发损坏 GVS links。 |

---

## 2. 必须消除的现有 `devbox-install` 版本与一致性缺陷

基于源码审计（`01_Current_Implementation_Audit.md`），在复用 `devbox-install` 时必须补齐以下 6 项原生能力：

1. **尊重 `packageManager` 精确版本（`policy.py:349`）**：解析 `name@version` 而非仅截断 `name`；当项目声明的 pnpm 主版本与当前 `PATH` 中 `pnpm --version` 不一致时（如 `pnpm@9` vs `11.28.2`），检测 Corepack/mise 版本或显式警告/拒绝，避免写坏锁文件或触发意外 Store 版本分裂。
2. **禁止在 `tmpfs` 上无界安装依赖**：安装前通过 `stat`/`df` 检查目标路径的挂载类型（`fstype == "tmpfs"`）与可用块/用户配额/inode；默认拒绝在 `tmpfs` 安装项目依赖树，指引迁移至 `ext4` 持久化实验区。
3. **显式保护原生安装脚本、Native Addons 与 Node ABI**：记录 `node -v` 与 `process.versions.modules`（ABI 版本）；禁止在不同 Node 主版本间共享编译后的 `.node` 二进制目录（仅共享原始包 CAS/下载缓存，绝不跨任务共享可变 `dist`/`.astro`/原生编译产物）。
4. **并发安装锁覆盖全部后端**：现有 `flock` 仅包住 `bun-gvs`，应扩展为**按共享 Store 作用域分锁**（Bun GVS 锁、pnpm Store 锁在并发修改/prune 时互锁，普通 pnpm 硬链接安装验证并发安全性）。
5. **消除静默 Fallback**：`plan_install` 在 `verification.toml` 锁文件指纹失配或 Bun 版本漂移时，应返回明确的退出码（如 `4 = NEEDS_REVERIFY`）或要求显式 `--backend native`，而非在日志角落里静默回退。
6. **冷缓存与真实消费者测试隔离契约**：针对 `THEB-42` / `W3 Q-PKG` 等明确要求冷缓存或独立 `npm`/`pnpm` 消费者安装的合同测试，提供显式 `--isolated-cache` / 临时目录位于 `ext4` 独立目录的合规模式，并在测试结束后由生命周期规则回收 `node_modules`，绝不破坏项目锁文件。
