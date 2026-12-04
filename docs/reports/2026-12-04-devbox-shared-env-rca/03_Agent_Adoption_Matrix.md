# 03 — Agent 采纳与规则生效审计矩阵（Agent Adoption Matrix）

**关联追踪**：`MC-STORAGE-01`、Issue `#28`、`#47`、PR `#51`  
**审计原则**：严格区分「工具已安装」「规则已配置」「规则实际加载」「安装命令实际遵守」「执行层具备强制约束」五层，**绝不把前一项等同于后一项通过**。

---

## 1. 六大 Agent Harness 五层采纳审计矩阵

| Harness | 1. 工具已安装 | 2. 规则已配置（指向 `DEVBOX_ENV.md`） | 3. 规则实际加载 | 4. 安装命令实际遵守 | 5. 执行层具备强制约束 | 证据来源与说明 |
|---|---|---|---|---|---|---|
| **Claude Code** | **YES** (`~/.linuxbrew/bin/claude`, `2.1.326`) [`CONFIRMED`] | **YES** (`~/.claude/CLAUDE.md:3` 含 `@~/.config/devbox-env/DEVBOX_ENV.md`) [`CONFIRMED`] | **PARTIAL / INFERRED**（依赖工作目录与会话启动方式加载全局 `CLAUDE.md`，历史 tool-results 见少量相关文本） | **NO**（`~/.local/state/devbox/logs/` 仅 6 次总安装日志，大量历史实验未走 `devbox-install`） [`CONFIRMED`] | **NO**（无 PreToolUse Hook 或 shell 拦截阻止 `/tmp` 裸跑 `pnpm`/`npm`） [`CONFIRMED`] | `03_harnesses_and_tmp_provenance.txt:2,13` |
| **Codex** | **YES** (`~/.linuxbrew/bin/codex`, `0.172.0`) [`CONFIRMED`] | **YES** (`~/.codex/AGENTS.md:14` 含 `@~/.config/devbox-env/DEVBOX_ENV.md`) [`CONFIRMED`] | **PARTIAL / INFERRED**（依赖 Codex 全局 `AGENTS.md` 自动读取机制） | **NO**（存在历史 `/tmp` 实验目录直接调用原生包管理器） [`INFERRED`] | **NO**（无执行层拦截或沙箱配额阻断） [`CONFIRMED`] | `03_harnesses_and_tmp_provenance.txt:3,15` |
| **Cursor** (`cursor-agent`) | **YES** (`~/.local/bin/cursor-agent`, `2026.12.02-8b70b6c`) [`CONFIRMED`] | **NO**（`~/.cursor/` 下 0 命中 `DEVBOX_ENV.md` / `devbox-install`） [`CONFIRMED`] | **NO** [`CONFIRMED`] | **NO** [`CONFIRMED`] | **NO** [`CONFIRMED`] | `03_harnesses_and_tmp_provenance.txt:5,25` |
| **OpenCode** | **YES** (`~/.linuxbrew/bin/opencode`, `1.19.6`) [`CONFIRMED`] | **YES** (`~/.config/opencode/AGENTS.md:12-22` 显式引用 `DEVBOX_ENV.md` 与 `devbox-install`) [`CONFIRMED`] | **UNKNOWN**（未在本机审计其运行时会话日志） | **UNKNOWN** [`UNKNOWN`] | **NO** [`CONFIRMED`] | `03_harnesses_and_tmp_provenance.txt:6,27-30` |
| **OMP** (`omp`) | **YES** (`~/.linuxbrew/bin/omp`, `19.4.0`) [`CONFIRMED`] | **NO**（`~/.omp/` 下无全局规则加载 `DEVBOX_ENV.md`；`DEVBOX_ENV.md:107` 明确承认 OMP 依赖项目级 `AGENTS.md`） [`CONFIRMED`] | **NO**（除非单次任务显式引用） [`CONFIRMED`] | **NO**（历史大量 Suntory/Multica 任务直接运行 `pnpm`/`npm`） [`CONFIRMED`] | **NO** [`CONFIRMED`] | `DEVBOX_ENV.md:107`, `03_harnesses_and_tmp_provenance.txt:7,32-39` |
| **Antigravity** (`agy`) | **YES** (`~/.local/bin/agy`, `1.5.24`) [`CONFIRMED`] | **NO**（`~/.gemini/` 下无全局规则加载 `DEVBOX_ENV.md`；仅个别历史会话被人工提示词手动 `cat` 读取过） [`CONFIRMED`] | **NO**（默认不自动加载） [`CONFIRMED`] | **NO**（实测历史 brain step 日志中多次直接在 `/tmp` 跑 `pnpm` 触发 `/tmp/.pnpm-store/v11` 警告） [`CONFIRMED`] | **NO** [`CONFIRMED`] | `DEVBOX_ENV.md:107`, `03_harnesses_and_tmp_provenance.txt:8,44-53` |

---

## 2. 历史高占用实验目录的来源、安装命令、归属与未回收原因

> 注：仅记录有直接文件系统/Git/日志证据的归因；无法确证创建 Harness 或具体 Run ID 者严格标记 **`UNKNOWN`**。

| 代表性目录（挂载点） | 去重容量 / Inodes | 所属项目 | 实际安装命令 / Store 证据 | 创建来源（Harness / 任务） | 未回收原因（`CONFIRMED`） |
|---|---|---|---|---|---|
| `/tmp/.pnpm-store` (`tmpfs`) | `1.37 GiB` / `52,117` | 跨项目 pnpm v10+v11 副本 | `pnpm install` 在 `/tmp` 跨挂载点自动回退创建 `storeDir: /tmp/.pnpm-store/v11` [`CONFIRMED`] | 多会话共同写入（含 Antigravity `890f9786` 步骤 259 等）[`CONFIRMED`] | `devbox_clean.py:749` 跳过所有 `.` 开头目录；无任何定时器清理 |
| `/tmp/suntory-track-b-evidence.l2fneP` (`tmpfs`) | `2.28 GiB` / `146,775` | Suntory | 内含 `npm-packed-reduced/node_modules`、`packed/node_modules`、`pnpm-online/node_modules` [`CONFIRMED`] | Suntory Track B 消费者验证实验（具体 Run ID `UNKNOWN`） | 不在 `DEFAULT_TMP_PATTERNS` 4 个 glob 内；非 Git worktree；无生命周期归档流程 |
| `/tmp/r10-vt`, `/tmp/r10-mpa`, `/tmp/r10-crt` (`tmpfs`) | 合计 `~1.9 GiB` / `~90K+` | Suntory (R10 研究) | `.modules.yaml` 证实 `pnpm@11.28.2`, `storeDir: /tmp/.pnpm-store/v11`, `nodeLinker: isolated` [`CONFIRMED`] | Suntory R10 路由对比实验（具体 Harness `UNKNOWN`） | 同上；且含 `.git` 被 `devbox_clean.py:758` 标记为 `WORKTREE` 跳过 |
| `/tmp/sb-bootstrap` (`tmpfs`) | `878.7 MiB` / `32,010` | Firefly/Suntory 引导 | `firefly/node_modules/.modules.yaml` 证实 `pnpm@12.23.0`, `storeDir: /tmp/.pnpm-store/v11` [`CONFIRMED`] | `UNKNOWN`（历史引导实验） | 不在清理模式内且含 `.git` |
| `/tmp/folixel-integration-restore.37RONv` (`tmpfs`) | `766.8 MiB` / `37,572` | folixel | `node_modules` 689 MiB（`npm` 安装树）[`CONFIRMED`] | `UNKNOWN`（folixel 集成恢复验证） | 位于 `/tmp` 不在 `devbox-clean` 的 `roots`（仅 `~/workspace`）内 |
| `/tmp/shirones-pipeline`, `/tmp/r09-poc`, `/tmp/r03-*` (`tmpfs`) | 合计 `~2.4 GiB` | Suntory / shirones | `pnpm@11.28.2`, `storeDir: /tmp/.pnpm-store/v11` [`CONFIRMED`] | 历史研究与打包验证（具体 Run `UNKNOWN`） | 同上 |
| `~/workspace/.spoc-work` (`ext4`) | `5.49 GiB` / `350,419` | Suntory (Shared PoC) | 多组消费者 `node_modules`（可再生约 `5.68 GiB` 表观）[`CONFIRMED`] | Suntory Round 1 Shared PoC（具体 Run `UNKNOWN`） | 非注册 Git worktree，`devbox-clean` 标记 `foreign`/`BLOCKED` |
| `~/workspace/sp04-scratch`, `sp07`, `r11-poc`, `theb-18-sp11` (`ext4`) | 合计 `9.10 GiB` | Suntory (SP 证据) | 多组 `node_modules` 与实验脚本 [`CONFIRMED`] | Round 1 SP 门禁实验（`theb-18-sp11` 对应历史 `THEB-18`）[`INFERRED`] | 非注册 worktree 且无任务结单后可再生剥离流程 |
| `~/multica_workspaces/.../theb-38-*` (`ext4`) | `4.68 GiB` / `367K` | Suntory (`THEB-38`) | Multica 托管工作区 [`CONFIRMED`] | Multica `THEB-38`（`blocked`）[`CONFIRMED`] | Issue 处于 `blocked` 未结单（保留 14 天）；且 `devbox-clean` 未纳入 Multica 目录 |
| `~/multica_workspaces/.../theb-9-*` (`ext4`) | `2.47 GiB` / `165,206` | Suntory (`THEB-9`) | 含 5 个活 `astro dev` 进程占用 `scratch/` [`CONFIRMED`] | Multica `THEB-9` [`CONFIRMED`] | 5 个残留 `astro dev` 活进程持续占用文件句柄与目录 |

---

## 3. 核心结论：为什么仅靠文档无法解决 Agent 采纳

1. **配置覆盖缺口**：6 个 Harness 中 3 个（`Cursor`、`OMP`、`Antigravity`）默认完全看不到 `DEVBOX_ENV.md`；
2. **指令遵循衰减**：即使在 `Claude Code`/`Codex`/`OpenCode` 加载了全局文档，长上下文与子任务下 Agent 仍会习惯性执行 `mktemp -d /tmp/... && pnpm install`；
3. **缺少默认防呆与硬护栏**：永久方案必须把防呆下沉到**三层叠加**：① 统一配置 6 个 Harness 的全局规则/Skill；② 配置环境级默认安全路径（如非 `tmpfs` 的共享 Store / 明确 `pnpm` 配置防 `/tmp` 建库 + `devbox-install` 拒绝在 `tmpfs` 执行大依赖安装）；③ 宿主资源探针与安全生命周期回收兜底。
