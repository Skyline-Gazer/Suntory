# R6 Evidence — Benchmarks（基线 9df2a1a，13 篇模板站，含并行负载噪声）

环境：Linux x86_64 8 核、Node v24.22.3、pnpm（packageManager 钉扎）、Astro 7.4.13、dist 327 文件 / ≈22.8 MB（链构建）。并行负载：R1–R5/R7/R10 会话同时运行（`load.log`，load 5.9–12.3；11:29 前后另见 `/tmp/r10-src` astro build/preview 进程）。因此**绝对值不可跨场比较，同场相邻运行的相对差才是证据**。原始行：`timeline.log`。

## 1. 冷 / 暖 / 增量（同场组）

| # | 场景 | 命令 | 耗时 | 备注 |
|---|---|---|---:|---|
| 1 | cold/full（清 `dist`+`node_modules/.astro`） | `pnpm build`（八步链，含 `--force`） | 65.3s（另场 55.7s） | 字体 CDN 拉取、LQIP/vndb 数据全冷 |
| 2 | warm/full 含 `--force` | `pnpm build` | 42.3s / 44.3s | content store 每次清空重建（`data store cleared (force)` 日志在案） |
| 3 | warm/full 无 force（`build:r6`） | 同链去 `--force` | 43.1s | 小站下与 #2 无可见差 → `--force` 的内容缓存代价在本规模≈0；规模化后重测（§6 协议） |
| 4 | astro-only 暖（无 force） | `pnpm exec astro build` | 21.7–22.7s | 渲染段主体 |
| 5 | astro-only 暖 `--force` | 同上 `--force` | 24.9–32.1s | **force 清 store 代价 ≈ +3–9s（含噪）** |
| 6 | warm/incremental digest 全命中 | `build:r6` + flag + digest 键 | 35.5s，**restored=12/13** | 省时集中在渲染段（对照 #4：astro-only 21s 段内省约 6–9s） |
| 7 | warm/incremental digest 改 1 篇 | 同上 + body 加 8 词 | 33.8s，restored=11 | 目标页重渲，其余恢复（**陈旧证据见 invalidation-matrix**） |
| 8 | warm/incremental stats 键 改 1 篇 | key=stats | 33.8s，**restored=0** | 全站字数签名变化 ⇒ 13 页全重渲：正确性达标即增量归零 |
| 9 | warm/incremental full 键 无改动 | key=full（digest+stats+related+series） | 42.5s→restored=12 | 全命中恢复 |
| 10 | warm/incremental full 键 改名标题 | 同上 | 36.9s restored=12* | *related 签名只含 id，未含 title → 存在陈旧面（forensics S5a 定量） |
| 11 | config 注释级改动（无值变） | key=full | 39.8s **restored=11** | `configHash` 基于解析值：注释不清缓存（VERIFIED_RUNTIME） |
| 12 | `compressHTML:false`（值变） | key=full | 43.3s **restored=0**、+1.05 MB | 输出相关值 ⇒ 整体失效（VERIFIED_RUNTIME） |
| 13 | 组件代码改动（PostMeta 探针） | key=full | 35.2s restored=0 | `dependencyHash` 面全失效（VERIFIED_RUNTIME） |
| 14 | `build.concurrency=2` + 增量 | key=full | 35.3s，正常恢复 | **7.4.13 文档「concurrency>1 禁用缓存」过时**（VERIFIED_RUNTIME） |

## 2. 规模外推（引 Shirone #191 维护者实测，VERIFIED_STATIC——外部实验）

| 规模 | 渲染段 | 整构建 |
|---|---:|---:|
| 20 篇全渲 / 全复用 | 3.75s / 2.45s | 25s / 17s |
| 321 篇全渲 / 320 复用 | 31.1s / 8.1s | 56s / 25s |

≈75ms/篇；几十篇站无感，数百篇起有效。**冷构建大头是图片（87s 中 53s），与增量无关**；内容同步暖化再贡献数秒。本仓 13 篇模板站仅能验证机制方向，绝对收益不可外推——Shared PoC 需 ≥300 篇合成内容按 §6 协议复测。

## 3. 外部步骤弹性（VERIFIED_RUNTIME）

- `generate-github-card-data.ts`：GitHub API 刷新失败时回退保留缓存数据（日志 `[GITHUB-CARD] Failed to refresh … keeping cached data`）——外部 pre-step 降级不断链。
- Astro Fonts API 构建期从 CDN 拉字体（jsdelivr）：一次瞬时网络失败直接**中断构建**（incr-stats-establish rc=1，`CannotFetchFontFile`）→ 冷构建对外部字体源是硬依赖（离线/R9 面，契约注记）。

## 4. 双进程并发（同 cacheDir 共享）

两个 `astro build` 同时跑（digest 键、暖缓存）：双方 rc=0、无错误日志；与随后单进程重建对比：0 文件缺失/多余、24 文件字节不同 = 与全量对全量的非确定面一致（静态路由 + MDX），未见缓存结构损坏。**单次观察不构成安全证明**：manifest 后写覆盖 + 恢复/清空 `dist` 的交错窗口客观存在 ⇒ Contract 规定一个 cacheDir 同时只允许一个构建进程。

## 5. 测量限制

- 未用 `--timings` 分步计时（链脚本内步骤间无隔离墙）；分段方案进 §6 协议。
- `/tmp` 共享 tmpfs 曾被多会话 tsx IPC 撑爆（ENOSPC），第一轮 Phase F/G 作废重跑；tmpfs 占用与清理属并行研究环境风险，非被测系统属性。
- 本轮所有数字为「含噪测量」：复现者应在静默机器重跑 `sequence*.sh`（存证于本目录 `scripts/`）。
