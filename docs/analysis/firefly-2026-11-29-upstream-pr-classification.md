# Firefly 上游 PR 全量分类（557 PR）— 2026-11-29

- 上游：`CuteLeaf/Firefly`，基线 `firefly/master` @ `5de25c40cf3778451107dd2508e869536dac27ad`（2026-11-28 观测，本次按 SHA 复核未变）。
- 对照产品：`markd3ng/Suntory` `origin/main` @ `759853f85f699882dcd8ee96211a916d15a74b5f`（只读 detached worktree）。
- 数据：557 个 PR 的元数据、每个 PR 的 base/head SHA、逐文件 numstat、完整 diff SHA-256、`git patch-id --stable`、全部 review / check-run / 评论（557/557 API 采集成功，0 error）。
- 证据文件：`docs/evidence/2026-11-29-firefly-prs/`（`all-prs.tsv` 557 行、`adopt-backlog.csv`、`merged-coverage.csv`、`summary.json`）。
- 关联：[#15](https://github.com/markd3ng/Suntory/issues/15) 上游跟踪、[#35](https://github.com/markd3ng/Suntory/issues/35) Firefly 基线审计、Project #3、Project item #51（上游 184 Issues 审计）。本报告处理的是 **PR** 维度，与 #51 的 issue 维度互补。

## 1. 结论

| 分类 | 数量 | 含义 |
|---|---:|---|
| `MERGED_UPSTREAM` | 269 | 上游已合并；只用于反推能力面，**不等于 Suntory 已覆盖** |
| `SUPERSEDED` | 167 | 关闭未合并，但依赖/后继已覆盖同一变更（153 个依赖机器人升级 + 14 个代码 PR 被后续合并替代） |
| `REJECTED` | 102 | 关闭未合并且无后继：个人内容、废弃方案、重复实现、上游维护性补丁 |
| `ADOPT_LATER` | 12 | 上游有、Suntory 空缺且可移植的功能/修复 |
| `DUPLICATE` | 6 | 与同仓更早 PR 完全重复（patch-id 或标题+文件簇一致） |
| `ALREADY_COVERED` | 1 | 上游功能在 Suntory 已有等价实现（#548 projects） |
| **合计** | **557** | 269 merged / 288 unmerged，其中 11 draft |

作者分布：`dependabot[bot]` 251、`CuteLeaf` 70、`markd3ng` 10、`Hiraeth-Wave` 9、`hon454` 9，其余 208 个 PR 来自 40+ 位贡献者。

## 2. 方法与边界

1. **Git 祖先关系不可用**：Suntory 历史是压缩导入，`git merge-base firefly/master origin/main` 无结果；patch-id、行级重叠、blame 全部无效。因此覆盖判定改为**能力/产物等价**：扫描 PR 新增文件 basename、配置/类型标识符，对照 Suntory `src/` 索引。
2. **逐 PR 信号**：`artifacts()` 只认新增文件 basename 命中（`present`）或标识符命中（`partial`）。269 个已合并 PR 中仅 **5 个**（#10、#41、#61、#229、#438）在 Suntory 找到 verbatim 产物，占 1.9% —— 这量化了"Suntory 是重写而非合并上游分支"。
3. **人工复核覆盖**：算法输出后对 30 个边界 PR 逐条复核（`classify.py` 末尾 `OVERRIDES`，每条带理由与置信度）。复核对象包括构建产物 PR（#607）、纯文档/CI（#714、#732、#740）、空壳 PR（#641、#642 的产物误报）、以及本仓作者提交给上游的 10 个维护补丁（#738–#747）。
4. **限制**：`present` 只证明同名产物存在，不证明行为等价；`absent` 的判断基于目录/标识符索引，不含运行时行为。真实采用前必须按 backlog 逐项读代码确认。

## 3. 分桶明细

完整逐 PR 表（编号、标题、桶、域、规模、作者、SHA、理由、置信度）见 `docs/evidence/2026-11-29-firefly-prs/all-prs.tsv`。以下按桶给出全量编号。

### 3.1 `MERGED_UPSTREAM` 269

- **依赖 99**：#6,#17,#23,#29,#55,#56,#57,#58,#59,#62,#85,#87,#88,#93,#94,#95,#96,#102,#103,#107,#108,#110,#111,#113,#117,#118,#120,#125,#126,#136,#138,#139,#141,#143,#147,#150,#160,#163,#165,#173,#175,#176,#177,#178,#185,#188,#189,#190,#191,#207,#213,#216,#218,#228,#250,#252,#259,#260,#261,#262,#272,#279,#291,#295,#296,#297,#298,#299,#307,#308,#310,#322,#325,#342,#350,#351,#366,#372,#383,#395,#401,#413,#422,#431,#552,#556,#557,#565,#597,#611,#618,#619,#634,#662,#679,#696,#718,#727,#729
- **站点外壳 31**：#11,#33,#44,#50,#51,#52,#54,#152,#153,#159,#161,#186,#249,#277,#283,#287,#302,#323,#343,#374,#397,#414,#418,#458,#461,#509,#539,#587,#613,#632,#694
- **侧栏 16**：#4,#10,#12,#15,#16,#32,#41,#43,#45,#76,#114,#209,#278,#398,#449,#726
- **个人内容 13**：#13,#19,#24,#34,#35,#49,#64,#65,#69,#229,#474,#478,#583（作者个人文章/图片/README，非主题能力；#64/#65 是赞助页内容）
- **工具链 12**：#25,#26,#60,#67,#399,#420,#475,#549,#564,#591,#680,#721
- **评论 10**：#20,#21,#22,#46,#48,#61,#89,#121,#151,#636
- **其他 25**：#5,#18,#30,#36,#38,#90,#144,#149,#157,#158,#164,#275,#300,#367,#381,#444,#446,#472,#503,#612,#699,#708,#713,#722,#730
- **图片 9**：#70,#78,#99,#202,#212,#234,#235,#337,#376
- **Markdown 9**：#154,#304,#480,#508,#584,#586,#588,#717,#724
- **UI 原子 8**：#168,#184,#293,#388,#391,#404,#617,#700
- **动漫 7**：#239,#256,#268,#286,#438,#511,#542
- **搜索 6**：#72,#74,#75,#81,#83,#86
- **音乐 6**：#73,#199,#389,#513,#697,#725
- **Feed 4**：#7,#8,#100,#440
- **OG 图 3**：#71,#500,#603
- **动态 3**：#494,#596,#600
- **CI 2**：#123,#676
- **单条域**：friends #9、i18n #66、config #242、sponsor #349、fonts #442、instance-config #42

代表性与 Suntory 相关的能力（非依赖）：

| 能力 | 上游 PR | Suntory 状态 |
|---|---|---|
| MeiliSearch 可选搜索 | #72,#81,#83,#86 | 已有搜索，仅本地/Pagefind 路径 |
| 评论多后端（Artalk/Twikoo/Giscus/Waline） | #20,#21,#46,#61,#89,#121,#151,#636 | 已有评论抽象与多后端 |
| Mermaid 渲染换代（Merman 全链路） | #480,#508,#584,#586,#717,#724 | 已有 Mermaid（不同实现） |
| 字体 Astro Font API | #442 | 已有字体管线（fontsource/local） |
| 樱花特效 Worker 化 | #503 | 未验证等价 |
| 全屏壁纸/壁纸模式 | #50,#323,#632 | BannerStage 已有模式切换 |
| 文章列表卡片重设计 | #472 | PostCard 自有设计 |
| OG 图 Satori→Takumi | #603 | 自有 OG 管线 |
| 动态页（moments） | #494,#596,#600 | MomentSection 已有 |
| 动漫追更（Bangumi/TMDB/Bilibili） | #438,#511,#542 | AnimeSection 已有 |
| 赞助页头像 | #349 | **无赞助页** |
| 51LA 统计 | #249 | 仅 Umami |
| 平板侧栏回退 | #713 | 自有响应式实现 |

### 3.2 `SUPERSEDED` 167

- 依赖 153（同一依赖的后续 bump 已合并，或 lockfile 已越过）：#1,#2,#28,#31,#37,#47,#53,#68,#82,#116,#119,#128,#129,#130,#132,#133,#134,#156,#162,#167,#169,#171,#172,#174,#179,#180,#196,#201,#214,#215,#217,#219,#221,#224,#226,#231,#232,#233,#236,#240,#243,#245,#246,#248,#251,#253,#255,#257,#258,#271,#273,#274,#276,#284,#289,#305,#306,#313,#314,#316,#317,#318,#326,#327,#328,#329,#333,#334,#335,#336,#338,#341,#358,#364,#368,#369,#371,#375,#392,#402,#405,#412,#415,#416,#425,#432,#433,#453,#454,#455,#459,#462,#464,#465,#467,#469,#470,#476,#484,#486,#492,#502,#506,#510,#517,#523,#526,#528,#530,#532,#541,#547,#561,#562,#571,#572,#574,#575,#580,#585,#593,#594,#604,#609,#628,#629,#630,#631,#643,#648,#651,#656,#664,#665,#666,#668,#669,#670,#671,#674,#675,#681,#690,#691,#692,#693,#695,#698,#710,#712,#716,#720,#734
- 代码/文档后继已合并：tooling #361,#382,#384；instance-content #84,#319；other #294,#443；shell #344,#360；images #238；anime #403；markdown #723；ci #737。
- **#736**（平板双侧栏收缩丢组件）归入此桶：同一回退区域的上游修复 **#713 已于 2026-11-10 合并**；若 Suntory 后续出现同类布局问题，按 #713 的 `responsive-utils` 思路处理，而不是这条未合并分支。

### 3.3 `REJECTED` 102

| 域 | 数量 | 编号 | 理由类型 |
|---|---:|---|---|
| 个人内容 | 48 | #63,#79,#80,#97,#98,#124,#181,#187,#220,#241,#303,#324,#331,#339,#352,#356,#373,#385,#386,#396,#406,#410,#421,#428,#448,#479,#481,#482,#489,#496,#501,#515,#520,#527,#543,#576,#577,#610,#622,#638,#640,#646,#647,#660,#663,#667,#677,#682 | 作者博客文章/图片/友链/后台草稿，非主题能力 |
| 其他 | 10 | #263,#265,#270,#379,#380,#390,#394,#598,#650,#714 | 无后继的局部试验；#714 为 GitLab Pages 部署文档 |
| 外壳 | 7 | #355,#423,#445,#536,#653,#741,#746 | 与现有实现冲突或已被重写（#741 配置哨兵、#746 i18n 全量本地化） |
| 管理后台 | 5 | #497,#498,#519,#637,#673 | 未合并的后台方案，统一由 #642 承接 |
| CI | 4 | #407,#544,#732,#740 | 仅上游 CI/测试夹具 |
| UI 原子 | 4 | #460,#488,#607,#743 | #607 提交 `.astro` 构建产物；#743 上游菜单焦点补丁，Suntory 自有实现 |
| 实例配置 | 3 | #127,#546,#554 | 上游实例专属配置 |
| 赞助 | 3 | #266,#267,#393 | 赞助页样式试验，无合并 |
| 评论 | 3 | #345,#347,#348 | Twikoo/Artalk 局部修复，被 #636 等替代 |
| AI 摘要 | 2 | #109,#463 | 未合并的方案 |
| 工具链 | 2 | #447,#747 | 上游构建资产补丁 |
| 单条 | 11 | #122 侧栏、#166 typst、#170 devtools、#340 config、#441 fonts、#558 music、#573 star-history、#739 deps、#742 moments、#744 anime、#745 markdown | 目标能力不存在或上游专属；#573 Suntory 无 DynamicGallery；#742/#744/#745 为上游维护补丁且无已验证缺口 |

### 3.4 `ADOPT_LATER` 12

见第 5 节 backlog。编号：#435,#451,#473,#522,#626,#641,#642,#652,#659,#705,#735,#738。

### 3.5 `DUPLICATE` 6

| 重复 PR | 原始 PR | 依据 |
|---|---|---|
| #320 | #319 | 相同 patch-id，标题均为 Initial commit |
| #346 | #345 | 相同 patch-id（COMMENT_BG_IMG） |
| #353 | #352 | 相同 patch-id（更新项目） |
| #362 | #360 | 相同 patch-id（移动端横幅空白） |
| #491 | #479 | 相同 patch-id（后台管理 + 友链审核） |
| #516 | #515 | 相同 patch-id（Firefly 初始化） |

### 3.6 `ALREADY_COVERED` 1

- **#548** projects 页：Suntory 已有 `src/components/organisms/ProjectSection.svelte`、`ProjectCard` 等价组件、`src/config/projectsConfig.ts`、`src/pages/projects.astro`。上游该 PR 不提供新能力。

## 4. 组件级覆盖

判定口径：`merged_prs` 是该域已合并 PR 数；`capability` 表示 Suntory 是否有对应**产物**（目录/组件/配置），不代表行为等价；`verbatim` 是能直接找到同名产物的 PR。

| 域 | merged PRs | Suntory 能力 | verbatim 产物 |
|---|---:|---|---|
| deps | 99 | n/a（独立依赖策略） | — |
| shell（导航/横幅/布局） | 31 | present | — |
| sidebar | 16 | present | #10,#41 |
| instance-content | 13 | n/a（实例内容） | #229 |
| tooling / scripts | 12 | present | — |
| comments | 10 | present | #61 |
| images | 9 | present（仅 blur-up） | — |
| markdown | 9 | present | — |
| ui-atom | 8 | present | — |
| anime | 7 | present | #438 |
| search | 6 | present | — |
| music | 6 | present | — |
| feeds | 4 | present | — |
| og-images | 3 | present | — |
| moments | 3 | present | — |
| ci | 2 | present | — |
| friends | 1 | present | — |
| i18n | 1 | present | — |
| config | 1 | present | — |
| sponsor | 1 | **absent** | — |
| fonts | 1 | present | — |

域级结论：269 个已合并 PR 中，**157 个落在 Suntory 已有产物的域**，99 个依赖、13 个实例内容不计入能力面；仅 sponsor（#349）是已合并但在 Suntory 完全缺失的能力。反过来说，Suntory 的 18 个能力域全部是独立实现，不能把上游合并数当作覆盖率。

完整机器可读表：`docs/evidence/2026-11-29-firefly-prs/merged-coverage.csv`。

## 5. 采纳 backlog（12 + 1）

规模按上游 diff 估算：S <250 行且 <10 文件；M <800 行或 <25 文件；L <2000 行或 <50 文件；XL 以上。行数为 `+additions/-deletions`。

| # | 能力 | Suntory 落点 | 规模 | 缺口证据 |
|---|---|---|---|---|
| #435 | 51LA 侧栏统计 | `src/config/sidebarConfig.ts`、`SideBar.astro` componentMap、新 `LaStats.astro`、`i18nKey.ts` | S（+263, 13f） | 仅有 UmamiStats，无 51LA |
| #451 | 说说（shuoshuo） | `src/content.config.ts` 新集合、新 `pages/shuoshuo.astro`、侧栏 latest 组件 | M（+501, 19f） | 只有 moments，无说说集合 |
| #473 | 图片渐进加载 + 开关 | `src/components/molecules/ImageWrapper.astro`、`imageBloomConfig.ts`、新 `src/constants/lqips.json` | M（+244, 20f） | 只有 blur-up，无 LQIP/渐进开关 |
| #522 | 社交链接复制/分享 | `src/config/profileConfig.ts`、`Profile.astro`、复用 `utils/copy-page-link.ts` | M（+627, 6f） | 链接是静态 anchor |
| #626 | 赞助方式 Markdown（含 #64/#349 赞助页+头像） | 新 `pages/sponsor.astro`、新 `config/sponsorConfig.ts` | M（+51, 2f；整页另计） | 无赞助页 |
| #641 | WebGL 动态壁纸 | `BannerStage.astro`、壁纸配置、新 shader 资源 | L（+1222, 33f） | 仅有 css/image/video 模式 |
| #642 | 管理后台 | 新 `admin/` 应用，schema 由 `src/config/*` 与 `content.config.ts` 生成 | XL（+10082, 94f） | 无后台；承接 #479 系列被关 PR |
| #652 | Profile 链接图标/横幅样式 | `profileConfig.ts`、`Profile.astro`、`DisplaySettings.svelte` | M（+292, 19f） | 单一链接样式 |
| #659 | 友链页截图导出 | `pages/friends.astro`、`FriendSection.svelte`、新 `utils/screenshot-utils.ts` | S（+130, 4f） | 无导出动作 |
| #705 | 友链朋友圈（fcircle） | `config/friendsConfig.ts`、新 `pages/fcircle.astro`、构建期 RSS 抓取 | L（+1865, 34f） | 友链页静态，无 RSS 聚合 |
| #735 | iOS 音量（WebAudio GainNode） | `src/utils/music/music-runtime.ts:354,588` | S（+189, 3f） | 只写 `audio.volume`，无 gain 回退 |
| #738 | 加密文章不进 sitemap/OG/feed | `src/config/sitemapFilter.ts`、`src/integration/index.ts:763`、`src/layouts/Layout.astro`、`src/utils/feed.ts` | M（+138, 15f） | sitemap filter 只看 `enable:false`；加密文章仍产生 OG/meta/feed 条目 |

机器可读：`docs/evidence/2026-11-29-firefly-prs/adopt-backlog.csv`。

采纳顺序建议：**#738（隐私/SEO 缺陷）→ #735（移动端可用性）→ #659/#435（低成本）→ #473/#522/#652（现有页面增强）→ #451（内容模型）→ #626（依赖赞助页）→ #705（构建期外部依赖）→ #641（视觉）→ #642（独立子应用，最后）**。#738 是唯一带安全/隐私属性的项，建议先于其它功能进入产品分支。

## 6. 与既有跟踪的关系

- **#15（上游跟踪）**：本报告把"上游 PR 是否值得采纳"从猜测变成可复核清单；#15 的 SHA 记录义务不变，采纳时以本报告基线 SHA 为起算点。
- **#35（基线审计）**：FF-001…FF-046 是**上游代码缺陷**；本报告是**上游变更流分类**。两者不重复：#35 回答"上游哪里坏了"，本报告回答"上游 557 个 PR 哪些该拿、哪些别拿"。
- **Project #3**：建议以本报告作为 item #51（184 Issues 审计）的 PR 侧补充；新增 1 个 umbrella issue 挂到 Project #3，12 个采纳项各开 1 个 issue 并回链。
- **#51（Issues 审计）**：issue 与 PR 编号空间独立，但存在同主题交集（如后台管理、赞助页、Mermaid）。交叉引用以主题名为准，不按编号映射。

## 7. 复现

```bash
# 元数据与 refs
python3 scripts/git_analyze.py     # → analysis/pr-git.jsonl + diffs/
python3 scripts/fetch_api.py       # → analysis/api/<n>.json（557/557，0 error）
python3 scripts/classify.py        # → analysis/classification.{json,tsv}
```

分类器末尾的 `OVERRIDES` 是唯一人工裁决点，每条含理由与置信度；修改它必须同步本报告与 `all-prs.tsv`。

## 8. 已发布 Issue 映射

| 内容 | Issue |
|---|---|
| umbrella：557 PR 分类 + 12 项采纳候选 | [#64](https://github.com/markd3ng/Suntory/issues/64)（Project #3 item `PVTI_lAHODRFUbM4BtfS4zhMyIls`） |
| #435 51LA 侧栏统计 | [#52](https://github.com/markd3ng/Suntory/issues/52) |
| #451 说说 | [#53](https://github.com/markd3ng/Suntory/issues/53) |
| #473 渐进加载/LQIP | [#54](https://github.com/markd3ng/Suntory/issues/54) |
| #522 社交链接交互 | [#55](https://github.com/markd3ng/Suntory/issues/55) |
| #626 赞助页/Markdown | [#56](https://github.com/markd3ng/Suntory/issues/56) |
| #641 WebGL 壁纸 | [#57](https://github.com/markd3ng/Suntory/issues/57) |
| #642 管理后台 | [#58](https://github.com/markd3ng/Suntory/issues/58) |
| #652 Profile 链接样式 | [#59](https://github.com/markd3ng/Suntory/issues/59) |
| #659 友链截图 | [#60](https://github.com/markd3ng/Suntory/issues/60) |
| #705 fcircle | [#61](https://github.com/markd3ng/Suntory/issues/61) |
| #735 iOS 音量 | [#62](https://github.com/markd3ng/Suntory/issues/62) |
| #738 加密内容元数据 | [#63](https://github.com/markd3ng/Suntory/issues/63) |

镜像：`Skyline-Gazer/Suntory`（`main` = 产品 `759853f8`，`audit-and-analysis` = 本文档分支）。`Skyline-Gazer/Firefly-Docs` 是 VitePress 用户文档站，不放入内部审计报告。