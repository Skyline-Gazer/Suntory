# 24 — 全盘历史 Worktree 与目录回收汇总报告（Worktree Reclamation Summary）

**配套交付物**：`23_Worktree_Reclamation_Register.tsv`（全部 `3,276` 个目录逐一登记，**零抽样**）与 `25_Proposed_Cleanup_Manifest.json`（机器可读、待 Owner 审批清单）。  
**当前状态**：`PHASE_A_INVENTORY_ONLY / EXECUTION_AUTHORIZED = false`（未删除任何目录）。  
**硬链接去重口径（`CONFIRMED`）**：分别对 Home（`ext4`）与 `/tmp`（`tmpfs`）各自在单次 `du -sx` 批量调用中传入全部同盘目录路径，每个硬链接 inode 仅计算一次，**彻底避免跨 worktree 或跨依赖树重复计数**。

---

## 1. 六大类别汇总（空间与 Inode 均按挂载点拆分去重）

| 回收类别 | 目录数 | `/tmp` (`tmpfs`) 去重容量 | `/tmp` 去重 Inodes | Home (`ext4`) 去重容量 | Home 去重 Inodes | 其中可重建子目录表观大小 |
|---|---:|---:|---:|---:|---:|---:|
| **1. 可直接安全删除（`CAT_1_DIRECT_SAFE_DELETE`）** | `74` | **`2.46 GiB`** | `102,498` | **`1.23 GiB`** | `54,826` | `3.09 GiB` |
| **2. 完成 Commit / Push 后可删除（`CAT_2_COMMIT_PUSH_THEN_DELETE`）** | `2` | `0 B` | `0` | **`104.33 MiB`** | `14,193` | `1.20 GiB` |
| **3. 完成私有归档后可删除（`CAT_3_PRIVATE_ARCHIVE_THEN_DELETE`）** | `61` | **`7.10 GiB`** | `409,655` | **`16.22 GiB`** | `947,589` | `21.16 GiB` |
| **4. 必须暂时保留（`CAT_4_MUST_RETAIN`）** | `121` | `0 B` | `0` | **`13.76 GiB`** | `748,682` | `3.30 GiB` |
| **5. 无法确认归属（`CAT_5_UNKNOWN_OWNERSHIP`）** | `3,018` | **`2.88 GiB`** | `139,034` | **`2.83 GiB`** | `180,043` | `3.17 GiB` |
| **全盘总计（`3,276` 个目录）** | **`3,276`** | **`12.43 GiB`** | **`651,187`** | **`34.14 GiB`** | **`1,945,333`** | **`31.92 GiB`** |

> **关键发现（`CONFIRMED`）**：仅先处理 `/tmp` 内的 **`CAT_1`（2.46 GiB）**——包括 `/tmp/.pnpm-store`（`1.37 GiB`、`52,117` inodes）与 `folixel-integration-restore.37RONv`（`766.81 MiB`、`37,572` inodes）及过时临时 scratch——再叠加私有归档后的 `/tmp` **`CAT_3`（7.10 GiB、`409,655` inodes）**，即可释放 `/tmp` `9.56 GiB`（占已用空间 **76.9%**）与 `512,153` 个 inode（占已用 inode **78.6%**），彻底解除 `EDQUOT` 而不触碰任何 `CAT_4` 或 `CAT_5` 未知目录。

---

## 2. 各类别代表性清单与处理要点

### 2.1 可直接安全删除（`CAT_1`：`74` 项，`/tmp` `2.46 GiB` + Home `1.23 GiB`）
- `/tmp/.pnpm-store`（`1.37 GiB`, `52,117` inodes）：跨挂载点重复 pnpm Store，Home `~/.local/share/pnpm/store/{v10,v11}` 为权威副本；
- `~/workspace/Suntory-sec`（`801.55 MiB`, `31,677` inodes）：Git clean、无未推送提交、本地跟踪分支含 `HEAD`（Phase B 须再跑 `git ls-remote` 在线复核）；
- `/tmp/folixel-integration-restore.37RONv`（`766.81 MiB`, `37,572` inodes）：Git clean 且远程跟踪 ref 含 `HEAD`；
- 其余为已 `done`/`cancelled` 且 Git clean 的 Multica 历史目录（如 `theb-30`、`theb-32`、`theb-33` 等）与 `/tmp` 运行期零散 scratch。

### 2.2 完成 Commit / Push 后可删除（`CAT_2`：`2` 项，Home `104.33 MiB`）
- 包含处于 Git 仓库且有未提交/未推送改动、但非归档类实验目录的 2 个 worktree（具体路径与状态见 `23_Worktree_Reclamation_Register.tsv`）；Phase B 须先由 Owner 审查 diff 并推送至授权分支后再删除。

### 2.3 完成私有归档后可删除（`CAT_3`：`61` 项，`/tmp` `7.10 GiB` + Home `16.22 GiB`）
- **Home 最大占用**：`~/workspace/.spoc-work`（`5.49 GiB`, `350,419` inodes）、`~/workspace/sp04-scratch`（`3.58 GiB`, `227,345` inodes）、`~/workspace/sp07`（`1.78 GiB`）、`~/workspace/r11-poc`（`1.32 GiB`）、`~/workspace/.alnilam-ci215`（`1.26 GiB`）、`~/workspace/.alnilam-shirone-2-0`（`1.24 GiB`）、`~/workspace/sp-09-evid-scratch`（`795.35 MiB`）；
- **`/tmp` 最大占用**：`/tmp/suntory-track-b-evidence.l2fneP`（`2.28 GiB`, `146,775` inodes）、`/tmp/r09-poc`（`1.01 GiB`, `59,304` inodes）、`/tmp/r10-crt`（`758.70 MiB`）、`/tmp/shirones-pipeline`（`498.45 MiB`）、`/tmp/r03-p3-root`（`435.28 MiB`）。
- **处置原则**：不得向公开远端盲推，先剥离可重建 `node_modules`/`dist`，将源码/日志/本地提交打包为私有 `tar.zst` + `git bundle` 存至 `ext4` 备份区后再删除。

### 2.4 必须暂时保留（`CAT_4`：`121` 项，Home `13.76 GiB`、`/tmp` `0 B`）
- **11 个主工作区仓库**：`~/workspace/Suntory`（`2.24 GiB`）、`folixel`（`1.05 GiB`）、`tools`（`1.01 GiB`）、`ALNILAM`（`538.59 MiB`）、`AiringCal`（`421.68 MiB`）、`ADS`、`Forma`、`ReverseThings`、`edgeone-*`、`multica-upstream-prep`；
- **活进程占用**：`~/multica_workspaces/.../theb-9-0026e701f57b`（`2.47 GiB`, `165,206` inodes，5 个活 `astro dev` 进程持续占用）；
- **活跃/阻塞/`in_review`/Stage 2 Multica Issue 目录**：含 `theb-38-*`（两目录共 `4.68 GiB`）、`theb-28`、`theb-35`、`theb-37`、`theb-46`、`theb-47`、`theb-48`、`theb-49`、`theb-50`、`theb-51`、`theb-52` 等。

### 2.5 无法确认归属（`CAT_5`：`3,018` 项，`/tmp` `2.88 GiB` + Home `2.83 GiB`）
- 最大单项：`~/workspace/theb-18-sp11`（`2.42 GiB`, `156,970` inodes，无 `.git` 元数据，仅命名疑似历史 `THEB-18`）与 `/tmp/sb-bootstrap`（`878.72 MiB`, `32,010` inodes，含 Firefly 引导验证树但创建单号未知）；其余绝大多数为 `/tmp` 下零散小临时目录。遵循 Fail-Closed 全部保留待 Owner 确认。

---

## 3. 独立回收 `node_modules`、`dist` 与缓存（不删除整个 Worktree）的可行性评估

| 目标对象 | 能否独立回收（不删整个 Worktree） | 实际效果与前提条件（`CONFIRMED`） |
|---|---|---|
| **`node_modules`（在 `ext4` 上由 pnpm CAS 硬链接生成）** | **可回收 inode/目录元数据，但物理块释放有限** | 同一 `ext4` 分区上大量文件硬链接到 `~/.local/share/pnpm/store/`；单独删除某个 `worktree/node_modules` 仅释放约 `~8–15 MiB` 目录元数据与本地 inode，**不释放 Store 里的共享物理块**（除非该 worktree 独占了某个已无其他引用的旧版本包且随后执行 `pnpm store prune`）。 |
| **`node_modules`（在 `tmpfs` 上或由 `npm ci` 生成）** | **强烈建议独立回收，收益极高** | `/tmp` 内的 `4,361` 个 `node_modules` 与 `npm ci` 目录（如 `folixel`、`track-b-evidence/npm-packed-reduced` `1.1 GiB`）**不共享 Home 物理块**；在保留源码与证据的前提下仅剥离 `node_modules` 即可直接释放 GB 级空间与数万 inode，且需要时可通过 `devbox-install` 无损重建。 |
| **`dist` / `.astro` / `.next` / `.turbo` / `.vite`** | **可以安全独立回收**（须先确认无活跃 `dev`/构建进程且非 `docs/evidence/` 保留产物） | 例如 `/tmp/r10-{vt,mpa,crt}/dist`（各 `74 MiB`），属于纯可重建构建输出；前提是先确认对应任务不在运行且该构建产物不是待验收 Evidence。 |
| **共享缓存（`~/.local/share/pnpm/store/*`、`~/.bun/install/cache`、`~/.npm`）** | **禁止作为空间清理手段删除** | 它们是全机跨 worktree 共享的基石；仅允许在无并发安装时使用包管理器原生 `store prune` 清理真正孤立的包版本。 |
