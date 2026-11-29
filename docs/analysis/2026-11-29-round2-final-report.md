# Suntory 基线缺陷第二轮修复 — 最终报告（2026-11-28）

## 总览

第一轮审计（`2026-11-28-baseline-quality-audit.md`）共 126 项发现（F-1…F-126），其中 100 项标记
`DEFERRED_WITH_ISSUE`。本轮按 Owner 指令直接修复，不再逐项请示：**92 项修复落地（11 个 PR），
8 项按契约/外部依赖原因延期**。全部改动带回归测试，逐个 PR 经 CI 全绿 + CodeRabbit 终局审查后合并。**收口勘误（2026-11-29）**：#30/#37/#38 仅有 CodeRabbit walkthrough 自动摘要（行内线程 0、无终局 review 结论），合并依据为 CI 全绿 + Owner 复核，作为流程例外记录；其余 PR 的 97 个行内审查线程全部 resolved。证据见 `../evidence/2026-11-29-round2-bugfix/closure-record.md` §2。

- 基线：`main @ 11b78c14`（第一轮 Stage 0 验证运行 46133955695，17/17 全绿，归因已更正）
- 修复流：10 个模块 PR（#25–#34）+ 1 个覆盖补漏跟进 PR（#37）
- 覆盖核对：92 修复 ∪ 8 延期 = 100，与 `DEFERRED_WITH_ISSUE` 清单逐一对账无遗漏

## PR 与合并记录

| PR | 模块流 | 发现 | 合并 SHA |
| --- | --- | --- | --- |
| #25 | taxonomy/i18n | F-6, F-16, F-51, F-52, F-68*, F-126 | `6dc10bdb` |
| #26 | CLI/集成 | F-2, F-13, F-19, F-57–F-62 | `308a000e` |
| #27 | URL/sitemap | F-8, F-9, F-10, F-48, F-121, F-123, F-124, F-125 | `2fb3d480` |
| #28 | Markdown/feed | F-3, F-4, F-18, F-49, F-107–F-113, F-120, F-122 | `269ecb44` |
| #29 | config/字体/统计 | F-22, F-24, F-25, F-28, F-47, F-54, F-65, F-100, F-105 | `77863d40` |
| #30 | docs/演示资源 | F-20, F-66, F-87–F-90, F-92–F-94, F-101–F-103, F-106（收口勘误：本 PR 仅落地 docs 部分；F-20 src 部分、F-88 src 部分、F-90 整体 DEFERRED_TO_SIBLING 未落地 → 技术债 TD-2..4） | `52185944` |
| #31 | client 状态/a11y/CSS | F-12, F-17, F-30, F-34, F-35, F-70, F-84, F-85, F-86, F-110 | `db67150f` |
| #32 | CI 门禁/工程 | F-36, F-37, F-39, F-41, F-50†, F-71, F-72, F-76 | `443ab39f` |
| #33 | e2e/Playwright | F-40, F-73–F-83 | `5ffa99ba` |
| #34 | runtime/swup 生命周期 | F-5, F-11, F-21, F-26, F-27, F-29, F-43–F-46, F-112, F-114–F-119 | `0ac3487d` |
| #37 | F-50 跟进（fail-fast） | F-50 | `c33c2abd` |

\* F-68 为文档口径修正；† F-50 首轮派单遗漏，经对账补漏（原记 #32 域，实际以 #37 独立落地）。

## 延期清单（8 项，均给出理由）

| Finding | Batch | 级别 | 延期理由 |
| --- | --- | --- | --- |
| F-7 | #10 | 该改 | permalink 含未 slugify 分类名，但 URL 契约属 R2 待定项，改动会破坏既有 permalink |
| F-14 | #12 | 该改 | npm 包缺 `files` 白名单；包结构属 R5 #6 重设计范围，待 Owner 决策 |
| F-15 | #10 | 决策 | 缺导出时抛错与否是产品级契约决策（R2 #3） |
| F-53 | #11 | 可改 | 两套可见性词汇并存；首屏隐藏部件的代价与收益需 Owner 权衡 |
| F-64 | #11 | 决策 | 音乐组件默认开启且每页 `client:load`，属产品默认值决策 |
| F-67 | #11 | 决策 | 40px 触摸目标已达 WCAG 2.5.8 AA，44px 为 AAA 增强，属设计取向 |
| F-91 | #11 | 该改 | 正文/网格图无 srcset，10.98MB 演示负载属内容/资产策略，需 Owner 定夺 |
| F-104 | #13 | 可改 | GitHub Action 无自动升级、同动作跨 major 拆分，属外部依赖治理策略 |

## 修复过程中的关键事实

- **CI 归因更正**：第一轮报告中 "Merged main workflow" 的措辞已在报告 §C/§I 与证据 README 更正为
  运行 46133955695（`main @ 11b78c14`），并在 #1 追加更正评论。
- **Windows 一致性**：多个流的 CI 失败根因是 Windows 路径/大小写语义（`file:///` URL、
  反斜杠分隔、盘符大小写），一律在共享代码修复（POSIX 分隔、`pathToFileURL`、`BARREL_RE[/\\]`），
  未放宽任何断言。
- **CodeRabbit 复审**：markdown/cli/url 各经历 5 轮、#34 4 轮、#32 6 轮、#33 2 轮增量审查；
  所有 MAJOR 均修复或以实证反驳（如 code-tree：Astro 处理器会丢弃围栏代码子节点的全部属性，
  已实验验证，故采用位置回退并文档化契约）。
- **本地验证环境陷阱**（已记录）：`reuseExistingServer:true` 下并发 dev server 端口回落会让其他
  worktree 的服务器冒充"自己的"；编辑 `src/plugins/*` 后必须 `rm -rf .astro` 否则内容层缓存给出旧 HTML。
- **F-26 测试法修正**：post-list 观察器泄漏断言从"全局 ResizeObserver 构造计数"改为
  "`#post-list` 上活跃观察器集合 1→≤1→1"，同时修复冷编译 + Vite 依赖重优化整页刷新导致的
  一次性 `waitForURL` 挂起（改为轮询式 `navigateWithRetry`）。

## 验证（终局，全部合并后一次性执行，基线 `main @ 443ab39f`）

- `pnpm type-check`：除 4 条已知 TS9013 外无错误（exit 0）
- `node --test --test-concurrency=1 "tests/**/*.test.mjs"`：1052 tests / 1051 pass / 0 fail / 1 skipped / 0 cancelled（44 套件，146.9 s；串行口径与 #32 后的 CI 一致——并行下 `tests/content` 存在共享 `src/user/user-config.ts` 的时序性 flake，已列为遗留项；诊断文档示例已随 #38（759853f8）补上 --test-concurrency=1）
- `npx astro check`：312 files，0 errors / 0 warnings / 2 hints
- `pnpm exec biome ci ./src`：473 files，1 warning（基线内），exit 0
- PR 级：每个 PR head 上 CI 全绿（含 4 路 style 分片、评论矩阵、Windows 单元/路径、Shirones 全包验证）

## 上游回流（LyraVoid/Shirone）

本地合并完成后，将可共享修复逐个 cherry-pick 至 `shirone/main @ 2a91f325` 基线，与既有开放 PR
#193–#200（8 条）查重，不建重复 PR；分叉处以 copy-on-divergence 处理。进度见 Issue #15。
| 上游 PR | 组（Suntory 来源） | 移植发现 | 跳过/说明 |
| --- | --- | --- | --- |
| [shirone#201](https://github.com/LyraVoid/Shirone/pull/201) | URL/sitemap（#27） | F-8/9/10/48/50/121/123/124 + F-125 局部 | redirect-stub 半段为 Suntory 专属机制，不移植 |
| [shirone#202](https://github.com/LyraVoid/Shirone/pull/202) | Markdown/feed（#28） | F-3/4/18/49/107/108/109/111/113/120/122 | markdown-it 移除与 #195/#198 依赖面冲突，保留 |
| [shirone#203](https://github.com/LyraVoid/Shirone/pull/203) | config/集成（#29） | F-22/24/25/28/47/65/100/105 | F-54 与 open #195/#197/#198 文件重叠，跳过 |
| [shirone#204](https://github.com/LyraVoid/Shirone/pull/204) | client 状态（#31） | F-12/17/30/34/70/84/85/86/110 | F-35 为 Suntory 组件习语现代化，非上游缺陷 |
| [shirone#205](https://github.com/LyraVoid/Shirone/pull/205) | runtime/swup（#34） | F-5/11/26/27/29/45/46/112 | 无跳过 |
| [shirone#206](https://github.com/LyraVoid/Shirone/pull/206) | taxonomy/i18n（#25） | F-6/16/51/52/68/126 | 无跳过 |
| [shirone#207](https://github.com/LyraVoid/Shirone/pull/207) | CLI（#26）复核 | F-2/13/19/59/62 —— 复核确认 5 个真实上游 bug 未被 #193–#200 触及，补开第 7 个 PR（`1cdbab13`） | F-57/58/60/61 与 #195/#198/#200 重写文件重叠，不移植 |
| — | docs（#30） | F-68 已并入 #206 | 其余为 Suntory 文档树/品牌专属，无上游对应 |

上游去重基线：开 PR 时 open 状态仅 #193–#200（逐 PR 文件清单核对）；#207 与 #201–#206 零文件重叠。7 个 PR 共移植 56 项（50 全量 + 1 局部 + 5 CLI 复核），与台账 F-ID 清单一一对账成立（#201 行此前漏列 F-10，致表内加总 55，已勘误）。**收口勘误**：原「docs/CLI 组共 23 项带记录跳过」系口径混用——23 为两组发现总数（#30 行 13 项含 F-90 + #26 行 9 项 + F-68），全台账带记录跳过实为 **19 项**（18 完整 F-ID：F-35、F-54、F-57/58/60/61 与 docs 组 12 项，另加 F-125 后半），F-90 因 src 修复未落地无移植对象不入台账；与 Issue #15 2026-11-28 评论「56 移植 / 19 跳过」口径一致。每个端口 PR 附回归测试，`node --test` 全绿（843–891 pass/0 fail）、`type-check.mjs` 干净、biome 基线持平。完整台账见 `../evidence/2026-11-29-round2-bugfix/ports/upstream-ports.md`。

## 分批处理明细

Batch 结果表见 Issue #10–#14 的"处理结果"评论；逐项证据在流报告中（本仓库 `docs/evidence/`）。
