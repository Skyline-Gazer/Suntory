# 02 — 根因分析（Root Cause Analysis）

**关联追踪**：`MC-STORAGE-01`、Issue `#28`、`#47`、PR `#51`  
**故障事件**：2026-12-04 `THEB-52`（DeepSeek Stage 2 资格测试）在 Claude Warm Runtime 启动期写入 `/tmp` 任务环境覆盖文件时失败，报 `disk quota exceeded`（`EDQUOT` / errno 122），并被 Multica 误分类为 `agent_error.provider_quota_limit`。

---

## 1. 因果链总览（从直接触发到深层治理失效）

```
[直接触发层]  /tmp (tmpfs, usrquota=12.5354 GiB) 剩余约 7 KiB -> 写入返回 EDQUOT (errno 122)
      ▲
[错误语义层]  Multica 将启动期 "disk quota exceeded" 误归类为 provider_quota_limit (阻断 DeepSeek 路线)
      ▲
[监测失灵层]  devbox-disk-check 仅查根盘 / (75%)、无视 /tmp 与 usrquota、12h 频次、恒定 exit 0 -> 故障窗口报 OK
      ▲
[存储失控层]  1) 大量实验/PoC/证据目录建在 /tmp (12.43 GiB, 651,187 inodes, 30 个 .git, 4,361 个 node_modules)
              2) 跨挂载点 EXDEV 迫使 pnpm 在 /tmp/.pnpm-store/v11 新建 1.37 GiB 重复 Store
              3) devbox-clean 跳过点目录、仅匹配 4 个窄模式、不覆盖 Multica 目录且无自动安全回收
      ▲
[采纳断层层]  3/6 主力 Harness (Cursor/OMP/Antigravity) 未全局配置 DEVBOX_ENV.md；
              已配置者 (Claude/Codex/OpenCode) 无执行层强制 -> devbox-install 历史仅 6 次调用日志
```

---

## 2. 分层根因拆解与证据定级

| 根因编号 | 根因描述 | 证据等级 | 确证依据 |
|---|---|---|---|
| **RC-01** | **直接物理根因：`/tmp` tmpfs 用户块配额耗尽（`EDQUOT`）** | `CONFIRMED` | `/tmp` 挂载选项含 `size=16430404k,nr_inodes=1048576,usrquota`；实机 `Q_GETQUOTA` 显示用户硬限 `12.535403 GiB`、已用 `12.535397 GiB`（余 ~7 KiB）；本轮全盘去重 `du` 核验用户 `/tmp` 目录合计 `12.43 GiB`（`651,187` inodes）；`/tmp` 写入报 errno 122，Home 写入正常。 |
| **RC-02** | **跨文件系统 `EXDEV` 导致 pnpm 共享失效并反向污染 `tmpfs`** | `CONFIRMED` | 本机实测 `/tmp/r10-vt`、`r10-mpa`、`r10-crt`、`sb-bootstrap/firefly`、`shirones-pipeline` 的 `.modules.yaml` 全部指向 `storeDir: /tmp/.pnpm-store/v11`；历史运行日志直录 pnpm 警告 `packages cannot be hard linked from ~/.local/share/pnpm/store/v11 ... Using /tmp/.pnpm-store/v11 instead`。 |
| **RC-03** | **工作区、缓存、临时目录与证据目录边界混用** | `CONFIRMED` | `/tmp/suntory-track-b-evidence.l2fneP`（`2.28 GiB`，`146,775` inodes）虽名为 `evidence`，内部却堆积 `npm-packed-reduced/node_modules`（1.1 GiB）、`packed/node_modules`（598 MiB）、`pnpm-online/node_modules`（~516–608 MiB）等完整运行环境；同样 `~/workspace/.spoc-work`（5.49 GiB）与 `~/workspace/sp04-scratch`（3.58 GiB）长期滞留未剥离可再生依赖。 |
| **RC-04** | **Agent 采纳断层（文档规则未转化为执行约束）** | `CONFIRMED` | `DEVBOX_ENV.md` 第 12 行早已明确写明"不要把重依赖 worktree 放 `/tmp`"、第 22 行写明"不要裸跑 `pnpm/npm install`"，但：① `OMP`/`Antigravity`/`Cursor` 未全局加载该文档；② `Claude`/`Codex`/`OpenCode` 仅提示词软加载；③ `~/.local/state/devbox/logs/` 历史仅 6 次 `devbox-install` 记录，而 `/tmp` 却产生了数十个独立依赖树。 |
| **RC-05** | **宿主机监控（`devbox-disk-check`）覆盖盲区与错误退出码** | `CONFIRMED` | `devbox_disk_check.py:34` 只查 `P.HOME`（`/` 75%），不查 `/tmp`、不查 `usrquota`（且 `quota` 命令未安装）、不查 inode、不做可写探针、恒定 `return 0`、每 12 小时才执行一次。 |
| **RC-06** | **回收治理断层（`devbox-clean` 覆盖窄 + Multica GC 14 天滞留 + 孤儿进程占位）** | `CONFIRMED` | `devbox-clean` 不管 `~/multica_workspaces/`、跳过 `/tmp` 点目录与全部 PoC/Git 目录；Multica 原生 GC 虽在运行（16:38 周期 `cleaned=5, skipped=123`），但对未关闭 Issue 保留 14 天，且无法回收 Agent 逃逸到公共 `/tmp` 硬编码路径的文件；另有 `theb-9` 目录下 5 个活着的 `astro dev` 孤儿进程（`2.47 GiB`）持续占位。 |
| **RC-07** | **Multica 运行时错误语义误分类（`EDQUOT` → `provider_quota_limit`）** | `CONFIRMED`（现象）/ `INFERRED`（源码正则匹配原因） | `THEB-52` Run `01a240ef-ecac` 实测报错含 `disk quota exceeded`，被 Multica 标记为 `agent_error.provider_quota_limit`；推断平台错误分类器按关键字 `"quota"` 宽泛命中，具体 Go 源码正则行未在本机拉取 Multica 服务端源码逐行核对（标记 `INFERRED`）。 |

---

## 3. 明确排除与不可过度归因的事项

- **排除根磁盘耗尽（`CONFIRMED`）**：根分区 `/dev/sda2` 仍有 `30 GiB`（25%）可用空间及 `65%` 可用 inode，非本次故障直接原因。
- **排除已证实的模型 API 额度耗尽（`CONFIRMED`）**：`THEB-52` 在写入 `/tmp` 任务环境覆盖文件阶段即失败，尚未发出有效模型请求。
- **不把 `/tmp` 全部 12.43 GiB 归因于 Multica（`CONFIRMED`）**：全盘清点证实，`/tmp` 中包含大量直接交互式 Agent 会话产生的历史研究目录（`r03..r10`、`sb-bootstrap`、`folixel-integration-restore`、`ads-*`、`shirones-pipeline`、`suntory-track-b-evidence` 等），Multica 并非唯一写者。
- **不把正常隔离兼容性测试视为错误（`CONFIRMED`）**：例如 `npm` vs `pnpm` 真实消费者安装测试本就需要隔离环境；真正的缺陷在于**选址在 `tmpfs` 且测试结束后缺乏自动剥离可再生依赖与生命周期回收闭环**。
