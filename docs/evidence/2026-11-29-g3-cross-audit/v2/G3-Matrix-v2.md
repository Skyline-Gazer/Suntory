# G3 Matrix v2 — Suntory 功能 × 文档双向对齐矩阵（G3 交叉审计重审）

- 产品基线：`Skyline-Gazer/Suntory@9df2a1a`（`main`，G1 冻结）
- 文档基线：`markd3ng/Firefly-Docs@f4559e6`（`main`）
- 上游基线：`CuteLeaf/Firefly@5de25c40cf3778451107dd2508e869536dac27ad`（`9df2a1a` 的祖先）
- 审计文档仓：`markd3ng/Suntory@audit-and-analysis`
- 结论：**81 个可判功能域中 44 MATCH / 23 MISMATCH / 14 MISSING_FROM_DOCS / 0 MISSING_FROM_CODE**；无「文档声称存在但代码缺失」的功能。
- 本版在 G2 v1.1 基础上执行 G3 交叉审计（450 配置叶键重锚、184 历史 Issue 现状复核、557 上游 PR 现状重审），差异见 §15，默认值漂移的键级证据见 §15.1（13 个域）与 E 表对应行，残余未知见 §16。
- 本版**不**纳入产品裁剪、PR 采纳或内容分仓决策；`CANDIDATE`/`PARTIAL` 仅登记现状，不改变四态。

## 1. 状态、口径与证据等级

| 状态 | 判据 |
|---|---|
| `MATCH` | 文档描述的该功能与代码一致（键路径、默认值或行为可逐行追溯） |
| `MISMATCH` | 文档**描述了**该功能，但至少一项可核事实（默认值、键存在性、示例路径、安装机制、文档位置）与代码矛盾 |
| `MISSING_FROM_DOCS` | 代码已实现、zh 与 en 指南均无对应页或段落；工程内部能力（CI、测试、双仓同步）同样按此记，严重度在 evidence 列注明 |
| `MISSING_FROM_CODE` | 文档描述的功能在代码中不存在（本版为 0；文档型条目不计入，见下） |

口径细则（评审 D9 后明确）：

1. 矩阵单位是**代码功能域**。只有文档、没有代码轴的条目（`F-73` 升级与迁移指引）标 `DOC_ONLY`，不计入四态与汇总；全表 82 行中 1 行属此类，故可判功能域为 81。
2. 「文档没写」一律记 `MISSING_FROM_DOCS`，不记 `MISMATCH`；`MISMATCH` 只用于文档写了但有事实冲突。G2 曾把 CI/测试/图标表/双仓同步按 `MISMATCH` 记，本版改为 `MISSING_FROM_DOCS`。
3. 证据等级逐行标注：`VERIFIED_STATIC` = 固定 SHA 文件内容；`VERIFIED_RUNTIME` = `9df2a1a` 构建产物检查；`INFERRED` = 文档独有声明或基于 grep 的缺失判定；`NOT_VERIFIED` = 未执行。缺文档判定统一写作 `VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep）`。

## 2. 六类汇总（总 = 各类之和）

| # | 类别 | 功能域 | MATCH | MISMATCH | MISSING_FROM_DOCS | MISSING_FROM_CODE |
|---|---|---|---|---|---|---|
| C1 | 站点与全局配置 | 10 | 7 | 2 | 1 | 0 |
| C2 | 布局、导航与外观 | 19 | 11 | 6 | 2 | 0 |
| C3 | 内容、文章与 Markdown | 16 | 11 | 5 | 0 | 0 |
| C4 | 页面模块 | 14 | 6 | 4 | 4 | 0 |
| C5 | 媒体、特效与看板娘 | 7 | 1 | 4 | 2 | 0 |
| C6 | 输出、集成与工程 | 15 | 8 | 2 | 5 | 0 |
| **合计** | | **81** | **44** | **23** | **14** | **0** |

校验：10 + 19 + 16 + 14 + 7 + 15 = 81；7 + 11 + 11 + 6 + 1 + 8 = 44；2 + 6 + 5 + 4 + 4 + 2 = 23；1 + 2 + 0 + 4 + 2 + 5 = 14。

## 3. C1 站点与全局配置（10）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-01 | 站点元信息（title/subtitle/site_url/description/keywords/lang） | `MATCH` | `src/config/siteConfig.ts:43-66` | site.md:13 | VERIFIED_STATIC |
| F-02 | 主题色与明暗模式（themeColor.hue/defaultMode·card/navbar.followTheme） | `MATCH` | `src/config/siteConfig.ts:68-74` | site.md:39 | VERIFIED_STATIC |
| F-03 | 页面宽度与卡片边框（pageWidth/card.border） | `MISMATCH` | `src/config/siteConfig.ts:76-87` | site.md:53 | VERIFIED_STATIC |
| F-04 | 站点起始日期与时区（siteStartDate/timezone） | `MATCH` | `src/config/siteConfig.ts:134-139` | site.md:139 | VERIFIED_STATIC |
| F-05 | 视图设置面板（displaySettingsConfig.enable + 12 项） | `MISMATCH` | `src/config/displaySettingsConfig.ts:24-71` | display-settings.md:53 | VERIFIED_STATIC |
| F-06 | 运行时设置持久化与主题色注入（--mc-primary/localStorage/Swup 同步） | `MISSING_FROM_DOCS` | `src/components/controls/DisplaySettingsIntegrated.svelte;src/layouts/Layout.astro` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-07 | 界面多语言（lang + locale 模块） | `MATCH` | `src/config/siteConfig.ts:361;src/i18n/` | site.md:18 | VERIFIED_STATIC |
| F-08 | 字体配置（fontConfig 7 键） | `MATCH` | `src/config/fontConfig.ts` | font.md:7 | VERIFIED_STATIC |
| F-09 | 站点图标与导航栏 Logo（favicon/navbar.logo.*） | `MATCH` | `src/config/siteConfig.ts:89-100,103-132` | site.md:79 | VERIFIED_STATIC |
| F-10 | 内容集合与 Frontmatter Schema（posts/moments/projects/albums） | `MATCH` | `src/content.config.ts` | writing.md:3 | VERIFIED_STATIC |

## 4. C2 布局、导航与外观（19）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-11 | 导航栏模式与外观（navbar.*·navbarMode 派生） | `MISMATCH` | `src/config/siteConfig.ts:103-132;src/config/index.ts:12-21` | site.md:80 | VERIFIED_STATIC |
| F-12 | 导航链接与页面预设（navBarConfig·LinkPresets） | `MATCH` | `src/config/navBarConfig.ts` | navbar.md:7 | VERIFIED_STATIC |
| F-13 | 站内搜索（navBarSearchConfig.method + Pagefind） | `MATCH` | `src/config/navBarConfig.ts;src/pages/search.astro` | navbar.md:97 | VERIFIED_STATIC（配置层）；运行时 NOT_VERIFIED |
| F-14 | 侧边栏布局与可见性（enable/position/hideSidebarOnPostPage） | `MATCH` | `src/config/sidebarConfig.ts` | sidebar.md:9 | VERIFIED_STATIC |
| F-15 | 侧边栏组件编排（leftComponents/rightComponents） | `MATCH` | `src/config/sidebarConfig.ts:1-93` | sidebar.md:79 | VERIFIED_STATIC |
| F-16 | 个人资料组件（profileConfig 7 键） | `MATCH` | `src/config/profileConfig.ts` | profile.md:7 | VERIFIED_STATIC |
| F-17 | 公告组件（announcementConfig 7 键） | `MISMATCH` | `src/config/announcementConfig.ts` | announcement.md:13 | VERIFIED_STATIC |
| F-18 | 分类/标签组件（collapseThreshold 等） | `MATCH` | `src/config/sidebarConfig.ts` | widgets.md:32 | VERIFIED_STATIC |
| F-19 | 站点信息与文章统计组件（siteInfo/stats） | `MATCH` | `src/config/sidebarConfig.ts` | widgets.md:17 | VERIFIED_STATIC |
| F-20 | 日历热力图组件（calendar） | `MATCH` | `src/config/sidebarConfig.ts` | widgets.md:18 | VERIFIED_STATIC |
| F-21 | 文章目录组件（sidebarToc） | `MATCH` | `src/config/sidebarConfig.ts` | widgets.md:19 | VERIFIED_STATIC |
| F-22 | 广告组件（图片与链接） | `MISMATCH` | `src/config/sidebarConfig.ts:189` | ad.md:19 | VERIFIED_STATIC |
| F-23 | 背景壁纸模式与图源（backgroundWallpaper 43 键） | `MISMATCH` | `src/config/backgroundWallpaper.ts` | wallpaper.md:71 | VERIFIED_STATIC |
| F-24 | 壁纸轮播与过渡（common.carousel.*） | `MISMATCH` | `src/config/backgroundWallpaper.ts` | wallpaper.md:170 | VERIFIED_STATIC |
| F-25 | 波浪/渐变/Banner 文案（waves/gradient/homeText） | `MISMATCH` | `src/config/backgroundWallpaper.ts` | wallpaper.md:117 | VERIFIED_STATIC |
| F-26 | 全屏与布局切换（fullscreenLayoutSwitchable/layoutSwitchable） | `MATCH` | `src/config/displaySettingsConfig.ts` | display-settings.md:54 | VERIFIED_STATIC |
| F-27 | 页脚（FooterConfig.html + footer 键） | `MATCH` | `src/config/FooterConfig.html;src/config/siteConfig.ts` | footer.md:7 | VERIFIED_STATIC |
| F-28 | 404 页面 | `MISSING_FROM_DOCS` | `src/pages/404.astro` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-29 | Swup 页面过渡与容器生命周期 | `MISSING_FROM_DOCS` | `astro.config.mjs:190-200;src/layouts/Layout.astro` | first-paint-flash.md:140 | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |

## 5. C3 内容、文章与 Markdown（16）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-30 | 文章列表布局与元信息（postListLayout 15 键） | `MISMATCH` | `src/config/siteConfig.ts:160-217` | site.md:169 | VERIFIED_STATIC |
| F-31 | 分页（pagination.postsPerPage） | `MATCH` | `src/config/siteConfig.ts:220-223` | site.md:245 | VERIFIED_STATIC |
| F-32 | 文章元信息/相关/随机/上下篇/更新提示（post.*） | `MATCH` | `src/config/siteConfig.ts:226-260` | site.md:157 | VERIFIED_STATIC |
| F-33 | 封面图与随机封面（coverImageConfig 5 键） | `MISMATCH` | `src/config/coverImageConfig.ts` | cover-image.md:14 | VERIFIED_STATIC |
| F-34 | 文章加密（frontmatter.password + AES-256-GCM） | `MATCH` | `src/utils/crypto-utils.ts;src/components/features/EncryptedContent.astro` | password.md:3 | VERIFIED_STATIC |
| F-35 | 文章分享与分享海报（post.share + SharePoster） | `MATCH` | `src/config/siteConfig.ts:240;src/components/misc/SharePoster.svelte` | site.md:159 | VERIFIED_STATIC |
| F-36 | OG 图生成与加密页遮蔽（post.generateOgImages + /og/） | `MISMATCH` | `src/config/siteConfig.ts:248;src/pages/og/[...slug].ts` | site.md:163 | VERIFIED_STATIC |
| F-37 | 沉浸阅读（post.immersiveReading 5 键） | `MATCH` | `src/config/siteConfig.ts:250-259` | immersive-reading.md:7 | VERIFIED_STATIC |
| F-38 | 代码块增强（expressiveCodeConfig 10 键） | `MISMATCH` | `src/config/expressiveCodeConfig.ts:1-40` | code-block.md:7 | VERIFIED_STATIC |
| F-39 | Mermaid 图表（mermaidConfig 2 键） | `MISMATCH` | `src/config/mermaidConfig.ts` | mermaid.md:11 | VERIFIED_STATIC |
| F-40 | PlantUML 图表（plantumlConfig 4 键） | `MATCH` | `src/config/plantumlConfig.ts` | plantuml.md:1 | VERIFIED_STATIC |
| F-41 | KaTeX 数学公式 | `MATCH` | `astro.config.mjs;src/components/features/KatexManager.astro` | writing.md:120 | VERIFIED_STATIC |
| F-42 | Markdown 扩展语法（admonitions/tabs/steps/cards/图片网格） | `MATCH` | `astro.config.mjs;src/components/common/Steps.astro` | writing.md:3 | VERIFIED_STATIC |
| F-43 | 文章许可证块（licenseConfig 4 键） | `MATCH` | `src/config/licenseConfig.ts` | license.md:7 | VERIFIED_STATIC |
| F-44 | 评论系统（commentConfig 26 键·5 提供方） | `MATCH` | `src/config/commentConfig.ts` | comment.md:7 | VERIFIED_STATIC |
| F-45 | 文章详情路由与 slug 规则（posts/[...slug]） | `MATCH` | `src/pages/posts/[...slug].astro` | writing.md:48 | VERIFIED_STATIC |

## 6. C4 页面模块（14）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-46 | 归档页（/archive/） | `MISSING_FROM_DOCS` | `src/pages/archive.astro` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-47 | 分类/标签/系列聚合页（/categories//tags//series/） | `MISSING_FROM_DOCS` | `src/pages/categories/index.astro;src/pages/tags/index.astro;src/pages/series/index.astro` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-48 | 动态页与 Memos（dynamicConfig 9 键） | `MATCH` | `src/config/dynamicConfig.ts;src/pages/dynamic/index.astro` | dynamic.md:71 | VERIFIED_STATIC |
| F-49 | 友链页（friendsConfig 5 键） | `MATCH` | `src/config/friendsConfig.ts` | friends.md:7 | VERIFIED_STATIC |
| F-50 | 相册页与加密相册（galleryConfig 5 键） | `MATCH` | `src/config/galleryConfig.ts` | gallery.md:94 | VERIFIED_STATIC |
| F-51 | 项目页（/projects/） | `MATCH` | `src/pages/projects/index.astro;src/pages/projects/[slug].astro` | projects.md:3 | VERIFIED_STATIC |
| F-52 | 书签导航（booknavConfig 4 键） | `MATCH` | `src/config/booknavConfig.ts` | booknav.md:7 | VERIFIED_STATIC |
| F-53 | Bilibili 收藏页（bilibili.uid） | `MATCH` | `src/config/siteConfig.ts:262-266;src/pages/bilibili.astro` | bilibili.md:3 | VERIFIED_STATIC |
| F-54 | 番组计划（bangumi.* 6 键） | `MISMATCH` | `src/config/siteConfig.ts:268-290` | bangumi.md:3 | VERIFIED_STATIC |
| F-55 | VNDB 收藏（vndb.* 8 键） | `MISMATCH` | `src/config/siteConfig.ts:292-310` | vndb.md:1 | VERIFIED_STATIC |
| F-56 | MyAnimeList 收藏（mal.* 7 键） | `MISMATCH` | `src/config/siteConfig.ts:312-326` | myanimelist.md:1 | VERIFIED_STATIC |
| F-57 | 留言板（/guestbook/） | `MISSING_FROM_DOCS` | `src/pages/guestbook.astro` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-58 | 关于页（/about/） | `MISSING_FROM_DOCS` | `src/pages/about.astro` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-59 | 赞助页（/sponsor/·sponsorConfig 12 键） | `MISMATCH` | `src/config/sponsorConfig.ts` | sponsor.md:36 | VERIFIED_STATIC |

## 7. C5 媒体、特效与看板娘（7）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-60 | 樱花特效（effectsConfig 14 键） | `MATCH` | `src/config/effectsConfig.ts` | effects.md:11 | VERIFIED_STATIC |
| F-61 | Live2D 看板娘（live2dWidgetConfig 24 键） | `MISMATCH` | `src/config/pioConfig.ts` | pio.md:113 | VERIFIED_STATIC |
| F-62 | Spine 看板娘（spineModelConfig 20 键） | `MISMATCH` | `src/config/pioConfig.ts` | pio.md:160 | VERIFIED_STATIC |
| F-63 | 音乐播放器（musicConfig 14 键·Meting） | `MISMATCH` | `src/config/musicConfig.ts;src/components/features/MusicManager.astro` | music.md:15 | VERIFIED_STATIC |
| F-64 | 图片优化与防盗链（imageOptimization 3 键） | `MISMATCH` | `src/config/siteConfig.ts:328-350;astro.config.mjs` | site.md:383 | VERIFIED_STATIC |
| F-65 | 图片灯箱（Fancybox：相册/动态/正文） | `MISSING_FROM_DOCS` | `src/components/features/FancyboxManager.astro` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-66 | 入场与交互动画（transition.css/onload-animation） | `MISSING_FROM_DOCS` | `src/styles/transition.css;astro.config.mjs` | first-paint-flash.md:131 | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |

## 8. C6 输出、集成与工程（15）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-67 | RSS/Atom 输出与加密内容处理（feed.contentMode） | `MATCH` | `src/utils/feed-utils.ts;src/pages/rss.xml.ts;src/pages/atom.xml.ts` | password.md:50 | VERIFIED_STATIC |
| F-68 | sitemap 与 robots.txt | `MATCH` | `astro.config.mjs:78-131,354;src/pages/robots.txt.ts` | password.md:51 | VERIFIED_STATIC |
| F-69 | llms.txt 输出 | `MATCH` | `src/pages/llms.txt.ts` | site.md:266 | VERIFIED_STATIC |
| F-70 | 动态 JSON API（/api/dynamic.json） | `MATCH` | `src/pages/api/dynamic.json.ts` | dynamic.md:53 | VERIFIED_STATIC |
| F-71 | 分析统计（analyticsConfig 18 键·GA/Clarity/Umami/51LA） | `MISMATCH` | `src/config/analyticsConfig.ts;src/layouts/Layout.astro` | site.md:330 | VERIFIED_STATIC |
| F-72 | 部署与平台适配 | `MATCH` | `astro.config.mjs;.github/workflows/deploy.yml` | deploy.md:74-95;en/guide/deploy.md:78-147 | VERIFIED_STATIC |
| F-74 | 构建工具链与脚本 | `MATCH` | `package.json;astro.config.mjs` | getting-started.md:10 | VERIFIED_STATIC |
| F-75 | CI 工作流（lint/build/deploy） | `MISSING_FROM_DOCS` | `.github/workflows/build.yml;.github/workflows/biome.yml;.github/workflows/deploy.yml` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-76 | 组件测试（Playwright 2 spec） | `MISSING_FROM_DOCS` | `src/components/features/CodeGroupManager.spec.ts;src/components/features/EncryptedSurfaces.spec.ts;playwright.config.ts` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-77 | 配置类型与聚合导出（src/config/index.ts） | `MATCH` | `src/config/index.ts;src/types/config.ts` | getting-started.md:45 | VERIFIED_STATIC |
| F-78 | 图标系统（Icon.svelte + icons-data.json） | `MISMATCH` | `src/components/common/Icon.svelte;src/constants/icons-data.json` | navbar.md:154 | VERIFIED_STATIC |
| F-79 | 首屏闪烁治理（critical CSS/主题预置） | `MATCH` | `src/styles/;astro.config.mjs` | first-paint-flash.md:80 | VERIFIED_STATIC |
| F-80 | 许可证与上游署名（MIT + Firefly 归属） | `MISSING_FROM_DOCS` | `LICENSE;README.md;.github/workflows/deploy.yml` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-81 | 文档站与产品仓双仓同步（doc-link 检查） | `MISSING_FROM_DOCS` | `scripts/check-doc-links.mjs;.github/workflows/build.yml` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |
| F-82 | 全站文章元信息 JSON API（/api/allPostMeta.json） | `MISSING_FROM_DOCS` | `src/pages/api/allPostMeta.json.ts` | 无（zh+en 均无） | VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep） |

## 9. v1 → v1.1 差异（G2 复核修订，保留为历史记录）

| 变更 | v1 | v1.1 | 原因 |
|---|---|---|---|
| 功能域总数 | 81 | 82 | F-70 拆分出 F-82（`/api/allPostMeta.json`） |
| MATCH | 60 | 52 | F-69/F-70 改判 MATCH（+2）；9 行默认值漂移改判 MISMATCH（−9）；F-80 改判（−1） |
| MISMATCH | 11 | 20 | F-03/11/30/36/38/54/55/56/64 改判（+9） |
| MISSING_FROM_DOCS | 10 | 10 | −F-69 −F-70 +F-80 +F-82 |
| MISSING_FROM_CODE | 0 | 0 | — |
| 行级引用 | 16 行 `siteConfig.ts` 行段错误；F-68/F-75/F-81 不可打开 | 全部按 `9df2a1a` 重写；`ci.yml` 更正为 `build.yml`/`biome.yml`/`deploy.yml` | 复核 R-01/R-05/R-06 |
| `default` 列 | F-02、F-53…F-56 与代码矛盾 | 按代码字面量重填 | 复核 R-02 |
| 文档锚点 | 38 个 MATCH 行只有文件名 | 新增 `doc_line` 与 `evidence_grade` 两列 | 复核 R-08/R-10 |

## 10. MISMATCH 归因与修复归属（23）

| 类型 | 数量 | 功能域 | 修复归属 |
|---|---|---|---|
| 默认值/键存在性漂移 | 17 | F-03 F-05 F-11 F-17 F-23 F-24 F-25 F-30 F-33 F-36 F-38 F-39 F-54 F-55 F-56 F-63 F-64 | 文档默认列或代码默认值二选一，需产品决策；13 个域的键级证据见 §15.1，F-03/F-11/F-55/F-56 见 E 表与 `D-doc-vs-code.csv` |
| G1-E 资产清理未同步到文档 | 4 | F-22 F-59 F-61 F-62 | 文档仓改写示例路径 + 说明「需自备资产」 |
| 文档位置/结构错误 | 1 | F-71（`analytics.*` 写在 siteConfig 表，实际在 `analyticsConfig.ts`） | 文档仓改写 |
| 文档机制不成立 | 1 | F-78（称安装 `@iconify-json/<set>` 即可用新图标集，实际需同步 `icons-data.json`） | 文档仓补生成步骤说明 |

合计：17 + 4 + 1 + 1 = 23，与 §2 的 MISMATCH 总数一致。

## 11. MISSING_FROM_DOCS（14）

| ID | 功能域 | 代码入口 | 严重度 |
|---|---|---|---|
| F-06 | 运行时设置持久化与主题色注入（--mc-primary/localStorage/Swup 同步） | `src/components/controls/DisplaySettingsIntegrated.svelte;src/layouts/Layout.astro` | 中（用户可见功能无文档） |
| F-28 | 404 页面 | `src/pages/404.astro` | 中（用户可见功能无文档） |
| F-29 | Swup 页面过渡与容器生命周期 | `astro.config.mjs:190-200;src/layouts/Layout.astro` | 中（用户可见功能无文档） |
| F-46 | 归档页（/archive/） | `src/pages/archive.astro` | 中（用户可见功能无文档） |
| F-47 | 分类/标签/系列聚合页（/categories//tags//series/） | `src/pages/categories/index.astro;src/pages/tags/index.astro;src/pages/series/index.astro` | 中（用户可见功能无文档） |
| F-57 | 留言板（/guestbook/） | `src/pages/guestbook.astro` | 中（用户可见功能无文档） |
| F-58 | 关于页（/about/） | `src/pages/about.astro` | 中（用户可见功能无文档） |
| F-65 | 图片灯箱（Fancybox：相册/动态/正文） | `src/components/features/FancyboxManager.astro` | 中（用户可见功能无文档） |
| F-66 | 入场与交互动画（transition.css/onload-animation） | `src/styles/transition.css;astro.config.mjs` | 中（用户可见功能无文档） |
| F-75 | CI 工作流（lint/build/deploy） | `.github/workflows/build.yml;.github/workflows/biome.yml;.github/workflows/deploy.yml` | 低（维护者能力，不阻塞用户） |
| F-76 | 组件测试（Playwright 2 spec） | `src/components/features/CodeGroupManager.spec.ts;src/components/features/EncryptedSurfaces.spec.ts;playwright.config.ts` | 低（维护者能力，不阻塞用户） |
| F-80 | 许可证与上游署名（MIT + Firefly 归属） | `LICENSE;README.md;.github/workflows/deploy.yml` | 中（用户可见功能无文档） |
| F-81 | 文档站与产品仓双仓同步（doc-link 检查） | `scripts/check-doc-links.mjs;.github/workflows/build.yml` | 低（维护者能力，不阻塞用户） |
| F-82 | 全站文章元信息 JSON API（/api/allPostMeta.json） | `src/pages/api/allPostMeta.json.ts` | 中（用户可见功能无文档） |

## 12. 覆盖通道与残余未知

L1 配置叶键：`H-stream-a.csv` 450 行 = 381 个 schema 键 + 69 条实例数据（`albums[...]`、`menus.items[...]` 等用户数据）。381 个 schema 键中 378 有锚点（schema 层 360 `DOC_PATH` 表行 + 18 `DOC_FIELD` 正文；401 为含实例行在内的 `DOC_PATH` 总数），3 个未文档化（`musicConfig.showFloatingLyrics`、`siteConfig.foldArticle`、`licenseConfig.icon`）；69 条实例数据中 50 条有文档、19 条无。锚点规则见 §15 第 5 行。

L2/L3（G2 通道，口径不变，标为 G2 输入）：25 页 + 7 端点 + 22 条硬编码入口；zh 38 / en 37 页、653 行、519 去重键。L4 旧矩阵与上游开放项仅参照。

残余未知 10 项见 §16，不宣称 PASS。

## 13. 复现

```bash
git -C qv-suntory rev-parse 9df2a1a main
git -C ff-docs rev-parse f4559e6
git -C qv-suntory merge-base --is-ancestor 5de25c40cf3778451107dd2508e869536dac27ad 9df2a1a && echo ancestor
# 状态计数与总和校验
python3 -c "import csv,collections;rows=list(csv.DictReader(open('v2/E-feature-inventory.csv')));print(len(rows),collections.Counter(r['state'] for r in rows))"
# 代码路径存在性
python3 -c "import csv,os;print([(r['id'],t) for r in csv.DictReader(open('v2/E-feature-inventory.csv')) for t in r['code_entry'].split(';') if not t.startswith('N/A') and not t.startswith('无') and not os.path.exists(t.split(':')[0])])"
```

## 14. G2 输入文件哈希（sha256，口径未变）

| 文件 | 数据行 | sha256 |
|---|---|---|
| `../2026-11-29-g2-product-alignment/A-code-inventory.csv` | 472 | `bd34d27f79484391d69b84a0ba24cb9736c910a3a0eccfbc22d4a2c0162791d5` |
| `../2026-11-29-g2-product-alignment/A-notes.md` | — | `2748bf5a575b9ab5d5d93d288186923e26b22e3de097e07d8db77554dd2c9a2e` |
| `../2026-11-29-g2-product-alignment/B-doc-inventory.csv` | 653 | `d74108f9f84561496f265a6e794db43a27a0c1665c03241ef43719f4264908e0` |
| `../2026-11-29-g2-product-alignment/B-notes.md` | — | `eddd013faecc060a82d16efbf47e6475a86f49abafad18c27912ad8b67a9161d` |
| `../2026-11-29-g2-product-alignment/C-baseline-manifest.md` | — | `79ad4ac4d9146f4ad322274e26911e1123a31f28cc53f649e459ae1abb6339d8` |
| `../2026-11-29-g2-product-alignment/D-old-matrix.csv` | 124 | `3f9bd9a0dc5fea40f9404f50e6fee40added2529ca3d34c832608b6b37ed028c` |
| `../2026-11-29-g2-product-alignment/D-notes.md` | — | `24a8962dca2b726135cccc8ad989f093f1800cce7980426348aa251460aece10` |
| `../2026-11-29-g2-product-alignment/E-alignment-notes.md` | — | `95946a49956fdb72956a12bdbd2c3a6ca027054411e88912954fd58040a0558e` |

上表为 G2 证据包内的同名文件（路径相对本包目录）；G3 把流式笔记改名为 `A-stream-notes.md` / `B-issue-notes.md` / `C-pr-notes.md` 以避免同名混淆，G3 文件哈希见 §17。

## 15. v1.1 → v2 差异（G3 交叉审计）

| 变更 | v1.1 | v2 | 依据 |
|---|---|---|---|
| 可判功能域 | 82 | 81（另 1 行 `DOC_ONLY` 不入四态） | F-73 无代码轴，原 MATCH 属口径拉伸；口径见 §1 |
| MATCH | 52 | 44 | −8 默认值/键存在性漂移改判 MISMATCH（F-05 F-17 F-23 F-24 F-25 F-33 F-39 F-63）+1 F-72 回 MATCH −1 F-73 出表 = 44 |
| MISMATCH | 20 | 23 | +8 默认值漂移 −4（F-65/F-75/F-76/F-81 按「文档没写」改记 MISSING_FROM_DOCS）−1（F-72 改判 MATCH）= 23 |
| MISSING_FROM_DOCS | 10 | 14 | +F-65 正文灯箱 +F-75 CI +F-76 测试 +F-81 双仓同步 = 14 |
| 配置叶键覆盖 | 298/450 = 66.2%（自称 108 键「结构性不同」） | schema 378/381 = 99.2%（360 表行 / 18 正文），未文档化 3 | 旧数把带前缀写法 `pagination.postsPerPage` 被判为不匹配；新规则按「页内出现完整键 > 父键共现 > 仅末段」评分，并要求锚点页确实声明该配置文件 |
| 锚点有效性 | 34 行 `navBarConfig` 指向 `myanimelist.md` 等无配置名页；约 69 行跨页同名词误锚（`enable`/`name`/`description`） | 450 行全部重锚至声明该配置文件的页并按行定位 | 评审 D1/D2：锚点页必须含该键或父键，否则降级 |
| G2-02 撤回 | F-72 MISMATCH | F-72 MATCH | en 侧 5 条 `uses:` 中 4 条为公开 action（字节级核对），zh 侧该节存在标题与 3 步说明、无 YAML；原判为审计终端标识符显示替换造成的假阳性 |
| 上游 PR 判定 | 未纳入 | 557 条逐条对照 `9df2a1a`：374 COVERED / 71 NA / 58 OBSOLETE / 48 CANDIDATE / 4 PARTIAL / 2 UNKNOWN | #558 关闭未合并且代码仍 `mode:"local"`，由 COVERED 改 CANDIDATE |
| 独立评审 | 无 | 评审 1 轮 FAIL（13 缺陷），本版逐条处置 | 处置见 §15.2 |

## 15.1 默认值/键级漂移登记（35 条，全部经代码字面量核对）

| 文档 | 行 | 类型 | 键 | 文档值 | 代码值 | 功能域 |
|---|---|---|---|---|---|---|
| announcement.md | 13 | DEFAULT | `title` | 公告 | "" | F-17 |
| bangumi.md | 44 | DEFAULT | `bangumi.apiUrl` | https://api.bangumi.one | https://api.bangumi.pro | F-54 |
| bangumi.md | 45 | DEFAULT | `bangumi.subjectBaseUrl` | https://bangumi.one/subject/ | https://api.bangumi.pro/subject/ | F-54 |
| bangumi.md | 47 | DEFAULT | `bangumi.nsfw` | off | hide | F-54 |
| code-block.md | 52 | DEFAULT | `pluginLanguageBadge.enable` | false | true | F-38 |
| cover-image.md | 14 | DEFAULT | `enableInPostOverlay` | true | false | F-33 |
| cover-image.md | 18 | DOC_ONLY | `randomCoverImage.fallback` | assets/images/cover.avif | 键不存在（:30-40 仅 enable/apis） | F-33 |
| display-settings.md | 53 | DEFAULT | `wallpaperModeSwitchable` | false | true | F-05 |
| mermaid.md | 11 | DEFAULT | `lightTheme` | editor-light | editor | F-39 |
| mermaid.md | 12 | DEFAULT | `darkTheme` | editor-dark | editor | F-39 |
| music.md | 15 | DEFAULT | `mode` | meting | local | F-63 |
| music.md | 18 | DEFAULT | `showLyrics` | true | false | F-63 |
| music.md | — | KEY | `showFloatingLyrics` | 未文档化 | true | F-63 |
| site.md | 163 | DEFAULT | `post.generateOgImages` | false | true | F-36 |
| site.md | 174 | DEFAULT | `postListLayout.tagsPosition` | meta | bottom | F-30 |
| site.md | 189 | DEFAULT | `postListLayout.meta.tagCount` | 1 | 3 | F-30 |
| site.md | 190 | DEFAULT | `postListLayout.meta.showWords` | true | false | F-30 |
| site.md | 191 | DEFAULT | `postListLayout.meta.showReadingTime` | true | false | F-30 |
| site.md | 277 | DEFAULT | `pages.bangumi` | true | false | F-54 |
| site.md | 302 | DEFAULT | `bangumi.apiUrl` | https://api.bangumi.one | https://api.bangumi.pro | F-54 |
| site.md | 303 | DEFAULT | `bangumi.subjectBaseUrl` | https://bangumi.one/subject/ | https://api.bangumi.pro/subject/ | F-54 |
| site.md | 305 | DEFAULT | `bangumi.nsfw` | off | hide | F-54 |
| site.md | 385 | DEFAULT | `imageOptimization.noReferrerDomains` | [] | 4 个域名 | F-64 |
| site.md | 329-374 | LOCATION | `analytics.*` | 置于 siteConfig 表与示例中 | 实际在独立 analyticsConfig.ts | F-71 |
| wallpaper.md | 71 | DEFAULT | `playerEnable` | false | true | F-23 |
| wallpaper.md | 117 | DEFAULT | `common.homeText.titleSize` | 3.8rem | 4.5rem | F-25 |
| wallpaper.md | 170 | DEFAULT | `common.carousel.transitionEffect` | fade | zoom | F-24 |
| wallpaper.md | 218 | DEFAULT | `common.gradient.height` | 15vh | 10% | F-25 |
| wallpaper.md | 245 | DEFAULT | `common.banner.navbar.blur` | 6 | 12 | F-25 |
| wallpaper.md | 280 | DEFAULT | `common.fullscreen.navbar.blur` | 6 | 12 | F-25 |
| wallpaper.md | 315 | DEFAULT | `common.overlay.cardOpacity` | 0.5 | 0.6 | F-25 |
| pio.md | 113 | DEFAULT | `primaryColor` | rgba(96,165,250,0.9) | var(--l2d-msg-bg) | F-61 |
| navbar.md | 154 | KEY | `@iconify-json/<icon-set-name>` | 安装即可用 | 需同步 icons-data.json，构建无生成步骤 | F-78 |
| sponsor.md | 36 | KEY | `qrCode` | /assets/images/sponsor/alipay.png | G1-E 已删除，字段留空 | F-59 |
| ad.md | 53 | KEY | `src` | assets/images/cover.avif | 不在仓库 | F-22 |

同一机械扫描（zh 指南 30 个声明了配置文件路径的页面，按表头识别「默认值」列）另产出 133 条候选线索（`D-doc-vs-code.csv`），其中 100 条判定为伪差异并逐条排除，代表类型：`lang: SITE_LANG`（间接引用，实为 `zh_CN`）、`twikoo.jsUrl`「见下方」（正文叙述）、`pio model.scale` `1` vs `1.0`、`position` 的 `as const`、`tips.enable`（扫描命中同文件另一 `enable: false`）、`ad.expireDate`/`padding.*`、`announcement.icon/type`、`pio menus.extraItems`、`font display`（均由类型声明支持，配置未显式设置但可生效）；`analytics.*` 因归属错页单列为 LOCATION，不计入默认值漂移。

## 15.2 独立评审 1 轮缺陷处置（D1–D13）

| ID | 缺陷 | 处置 |
|---|---|---|
| D1 | `navBarConfig` 34 行锚在 `myanimelist.md` 等无配置名页 | 重锚至 `navbar.md:32-37`；重锚规则见 §15 |
| D2 | 交叉页同名词误锚（`enable`/`name`/`description`） | 全量重扫 450 行：12 条 navBar 预设行的 `booknav.md` 假锚改锚 `navbar.md:32-34`；`licenseConfig.icon` 原锚 `announcement.md:15`（实为 `announcementConfig.icon`）改 `NONE`；只有「键名出现在别的配置页」的 18 条 analytics 行记 `DOC_FIELD`（F-71），其余 401 条 `DOC_PATH`（schema 360 + 实例 41）为所属页表行/路径 |
| D3 | F-63 写「14 键仅 6 键有文档」 | 更正为 13/14 有文档，仅 `showFloatingLyrics` 缺 |
| D4 | F-63 `default` 列写 `false` 与证据矛盾 | 改为 `showFloatingLyrics: true` |
| D5 | C-prs #558 判 COVERED，但 PR 关闭未合并 | 改 CANDIDATE，COVERED 375→374 |
| D6 | B-issues #711 锚 `DynamicFeed.svelte:163` | 改为 `:174`（硬编码 `timeZone:"UTC"` 实际行；`:163` 为本地时间分支） |
| D7 | B-issues #704 锚 `Waline.astro:8`，键数错 | 改锚 `commentConfig.ts:24-40`，5 键含 `login` |
| D8 | F-72 写「四个 `uses:`」、zh「有 YAML」 | 改为 en 5 条 `uses:`（4 条公开 action）、zh 仅标题与 3 步说明无 YAML |
| D9 | F-73 无代码却计 MATCH；F-76/F-78/F-81 空锚却 MISMATCH | F-73 改 `DOC_ONLY` 出表；F-76/F-81 改 MISSING_FROM_DOCS；F-78 保留 MISMATCH 并给出真实锚点 `navbar.md:154` 与机制缺陷 |
| D10 | §12「6 项未知」vs 10；`230` 与 184 不一致；§14 混入 G3 文件 | 统一 10；230→184；§14 明确标注为 G2 输入并说明改名 |
| D11 | 8 个 MFD 行证据等级写法不一 | 统一为 `VERIFIED_STATIC（代码）+ INFERRED（缺文档判定基于 zh/en grep）` |
| D12 | F-22/F-59 证据描述失准（`ad.md:3`、`ad.image` 存在） | 改写为「示例资产路径不在仓库 + G1-E 后字段留空」 |
| D13 | F-31 锚被改到 `site.md:246`（空行），真实数据行为 245 | 改回 `site.md:245`（244 为表头分隔行） |

## 15.3 独立评审 2 轮缺陷处置（R2-D1–R2-D12）

| ID | 缺陷 | 处置 |
|---|---|---|
| R2-D1 | F-50 判 MISMATCH，但 `gallery.md:94` 与 `galleryConfig.ts:41` 均为 240；320 属 `siteConfig.postListLayout.grid.columnWidth` | 改判 MATCH；删 `F-doc-drift` 对应行；MATCH +1、MISMATCH −1 |
| R2-D2 | F-65 以「文档没写」记 MISMATCH，违反 §1 规则 2 | 改 MISSING_FROM_DOCS；§10 删除「文档覆盖不足」归因行；MFD +1、MISMATCH −1 |
| R2-D3 | F-22 称 padding/expireDate 缺失，但类型层（`types/sidebarConfig.ts:66-75`）与 `Advertisement.astro` 均已实现 | 证据改为唯一成立项：`ad.md:53,73` 示例 `assets/images/cover.avif` 不在仓库（`public/assets/images/` 仅 `effects/`） |
| R2-D4 | F-61/F-62 文档锚点互换，F-61 证据错位 | F-61 锚 `pio.md:113`（`rgba(96,165,250,0.9)` vs `pioConfig.ts:117 var(--l2d-msg-bg)`）；F-62 锚 `pio.md:160`（`/pio/models/spine/firefly/1310.json` 随 `public/pio` 删除） |
| R2-D5 | `I-reconciliation.md` 残留 G2 数字（375/47、448/2、52/20/10、230） | 按最终 CSV 重写：H 428/22、C 374/48、B 184、81 可判域 + 1 DOC_ONLY |
| R2-D6 | §12/§15 把含实例的 401 当作 schema 锚点数 | 改为「schema 360 表行 + 18 正文 = 378；401 为含 41 条实例的 `DOC_PATH` 总数（实例共 69 = 41 + 9 `DOC_EXAMPLE` + 19 `NONE`）」 |
| R2-D7 | §16 U4 写 `DOC_EXAMPLE` 28 条、U7 写 COVERED 375 | 改 9 / 374 |
| R2-D8 | F-67 标 `VERIFIED_RUNTIME` 但无 `9df2a1a` 运行证据 | 降为 `VERIFIED_STATIC`，证据注明「运行时未在本轮复测」 |
| R2-D9 | `A-stream-notes.md` 仍写 F-63「14 键只文档 6 键」 | 改「14 键中 13 键有文档，仅 `showFloatingLyrics` 缺」 |
| R2-D10 | `B-issue-notes.md` #711 仍锚 `DynamicFeed.svelte:163` | 改 `:174`（`timeZone:"UTC"`） |
| R2-D11 | F-31 证据被改指 `site.md:246`（空行） | 改回 `site.md:245`；244 为分隔行 |
| R2-D12 | #558 证据锚 `musicConfig.ts:27`（`meting:` 块） | 改 `:12`（`mode: "local"`） |

## 15.4 独立评审 3 轮缺陷处置（R3-D1–R3-D11）

| ID | 缺陷 | 处置 |
|---|---|---|
| R3-D1 | F-31 锚指 `site.md:246`（空行） | 改 `site.md:245`（244 分隔行，245 数据行） |
| R3-D2 | F-50 的 320 归属键写成不存在的 `workspaceDesign.grid` | 改 `siteConfig.postListLayout.grid.columnWidth`（:211）；F-50 仍 MATCH |
| R3-D3 | F-67 默认写 `fulltext`、引不存在的 `passwordConfig` | 改 `full`，证据指 `siteConfig.ts:357` + `site.md:253`；`password.md:50` 只保留加密输出行为 |
| R3-D4 | F-54 引用的 nsfw / pages.bangumi 漂移未入 §15.1 | 补 `bangumi.md:47`、`site.md:277`、`site.md:305` 三行，漂移表 32→35 |
| R3-D5 | §15.1 把 F-65 同时列入 MATCH 与 MISMATCH 行 | 删除 MATCH 行中的 F-65 子句，并写出三行增减算式 |
| R3-D6 | R2-D6 把 401 说成含 69 条实例 | 改为含 41 条；69 = 41 + 9 + 19 |
| R3-D7 | `C-pr-notes.md:14` CANDIDATE 47 与 CSV/同文件 :59 的 48 不一致 | 改 48，合计 557 自洽 |
| R3-D8 | `B-issue-notes.md` 称 #733 掉帧「可复现」，与 G3-U5「未复现」矛盾 | 改为「上游报告该现象；本次未复现」 |
| R3-D9 | `I-reconciliation.md` en `uses:` 写 4 条，实为 5 条 | 补 `:133` |
| R3-D10 | §17 E/F 行写裸文件名，包根取不到 | 改为 `v2/` 前缀 |
| R3-D11 | README 列出的验收文件未入包 | 验收记录随包提供 |

## 16. 残余未知登记（不宣称 PASS）

| ID | 面 | 说明 | 通道 |
|---|---|---|---|
| G3-U1 | 搜索索引 | Pagefind 索引在 `9df2a1a` 构建产物中的可用性未复测（沿用 G2 结论） | L1 |
| G3-U2 | 加密相册 | 浏览器端解密流程未在真实浏览器执行（仅静态路径存在） | L1 |
| G3-U3 | 分析脚本 | GA/Clarity/51LA 注入需真实 ID 与网络，未注入验证 | L1 |
| G3-U4 | 配置示例 | DOC_EXAMPLE 9 条只证明结构有示例，不证明示例覆盖全部分支取值 | L1 |
| G3-U5 | 历史 Issue GAP | 46 条 GAP 均为静态判定，未构建/未运行；视觉与性能类（如 #733 掉帧）未复现 | L2 |
| G3-U6 | 历史 Issue UNKNOWN | #615/#471/#208/#131 仅报错截图或无静态判据，保持未判定 | L2 |
| G3-U7 | 历史 PR 覆盖 | 374 条 COVERED 证明代码/版本在树内，不等于行为逐行等价 | L3 |
| G3-U8 | 历史 PR UNKNOWN | #25/#393 正文为空/模板未填，保持未判定 | L3 |
| G3-U9 | 依赖供应链 | #739 的 pnpm install 被 minimumReleaseAge 拦截一说未复现（禁构建/联网） | L3 |
| G3-U10 | 审计终端显示 | 终端会将部分标识符（如 GitHub action 名）替换为随机串；涉及专名比对的结论须以 od -c / SHA 复核（G2-02 已因此误判并撤回） | L0 |

## 17. G3 证据文件哈希（sha256）

| 文件 | 数据行 | sha256 |
|---|---|---|
| `H-stream-a.csv` | 450 | `05b5b3e7a1423f94fa09253466207d680ddf44e184dc6e2c522e60be28e44a1e` |
| `A-stream-notes.md` | — | `7856c4333d9b7addcf52c7d17380af05db76280ef92783571f06ee9cf8725c68` |
| `B-issues.csv` | 184 | `52366632d62ad57b7959f2b9c00addcce4dfa934cf17a936bd0d72cfa39d648d` |
| `B-issue-notes.md` | — | `d7337dc79051c9a65d279fd3658e33579b9feb32e237f0c002e3c2ffd58cdbfd` |
| `C-prs.csv` | 557 | `3963559382c0b753c82ba7f861475bda3f2d3ee24f9580d4dc7df88383cd5ec5` |
| `C-pr-notes.md` | — | `d61360c117076f676d37f25442506cd99fcef31dae0cf4c80309e4bef7d06d04` |
| `I-reconciliation.md` | — | `5db965616da1012b8808e7bf8ab888bc930ec6f1847da567be2288ae05a25d51` |
| `unknowns.csv` | 10 | `edcaff10d52df3e28ba2aab44f0cea3a82ee5637cd8dcc7f9f0d641e0838d9ed` |
| `D-doc-vs-code.csv` | 133 | `463eacf3820f4d70fa271c893c2ca7af2fac70c0e794b75df38a89dc90429e15` |
| `v2/E-feature-inventory.csv` | 82 | `11f531ece8121bc26d67ec8c4da67fb98e65f36ce7b0b296f956626d80066ca8` |
| `v2/F-doc-drift.csv` | 35 | `6b07d547d821317c6596bd2bdeb60477c7b0bd7671332e2f44bb03c443ddd6a1` |

表内路径均相对证据包根目录（`docs/evidence/2026-11-29-g3-cross-audit/`）；`G3-Matrix-v2.md` 自身不列入哈希表（自引用会失配）。

