# R6 Evidence — 基线纠正记录（Owner Correction 2026-11-30）

## 事件

1. 会话启动时 `research/r06` 分支不存在（`git branch -a` 全列表核对）。并行编排会话于 10:41 在 `Skyline-Gazer/Suntory/.git/worktrees/` 预注册 `Suntory-research/r01..r11`，分支 `research/r06` 起点 = **`a1732e98`**（冻结 Brief 所在文档基线）。
2. 本会话早期误判需要自建 worktree，于 `/tmp/r06` 以 `923da07e`（新血统 main HEAD）创建分支，随后被编排回收（目录消失 + 分支改挂 `Suntory-research/r06@a1732e98`）。本会话曾对预建 worktree 执行 `git reset --hard 923da07e`（无提交损失，reflog 可证：`923da07e HEAD@{0}: reset: moving to 923da07e` ← `a1732e98 HEAD@{1}`）。
3. Owner 更正（Gate A 解除后）指出重锚不符合冻结基线。

## 纠正动作

- `research/r06` 复位：`git reset --hard a1732e98`（reflog 留痕；无任何提交被破坏）。
- 产品运行环境改为独立一次性 checkout：`git worktree add --detach ~/workspace/r6-runtime 9df2a1a2ebe895c277ea267434476acff7758fd6`。
- 上游对照：`5de25c40cf3778451107dd2508e869536dac27ad`（git show 核对 pin/链）；新血统 `923da07e`、`LyraVoid/Shirone@97d62800` 仅作对照注记。

## 受影响结论的处置

| 原结论（923da07e 观察） | 处置 |
|---|---|
| 「build 四步链、无 --force」 | 降级为血统注记；基线事实 = 八步链 + `--force`（9df2a1a package.json:13 复核） |
| 「SiteStats 固定 en-US 千分位」 | 属新血统；基线 SiteStats 用无参 `toLocaleString()`（locale 漂移风险成立，determinism.md） |
| 新血统 `scripts/content/sync.mjs` 物化机制 | 保留为 R1/血统对照材料，不作本轮 R6 结论依据 |
| npm/registry、Astro docs/source、Firefly PR #679、Shirone #191、平台矩阵 | 不受基线锚点影响，全部维持 |
| 全部构建实验 | 原 `/tmp/r06`（923da07e）未产生任何实验数据；所有 benchmark/矩阵数据均在 r6-runtime@9df2a1a 重跑生成 |

## 隔离纪律核对

- 未运行全局缓存清理；`node_modules/.astro`、`dist`、实验 scratch 均在 r6-runtime/r6-scratch 私有路径。
- 例外记录：pnpm store 复用全局只读内容寻址库（`~/.local/share/pnpm/store`，构建不写入）；共享 `/tmp` tmpfs 曾被多会话 tsx IPC 撑满导致一轮实验失败（ENOSPC），清理自己产生的死 tsx pipe 后 sequence2 重跑——该事件本身作为「并行负载对实验的影响」证据保留（timeline.log、本文件）。
