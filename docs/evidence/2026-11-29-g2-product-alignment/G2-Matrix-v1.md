# G2 Matrix v1（v1.1 复核修订）— Suntory 功能 × 文档双向对齐矩阵

- 产品基线：`Skyline-Gazer/Suntory@9df2a1a`（`main`，G1 冻结）
- 文档基线：`markd3ng/Firefly-Docs@f4559e6`（`main`）
- 上游基线：`CuteLeaf/Firefly@5de25c40cf3778451107dd2508e869536dac27ad`（`9df2a1a` 的祖先；`ahead 6 / behind 0`）
- 审计文档仓：`markd3ng/Suntory@audit-and-analysis`
- 结论：**82 个功能域中 52 MATCH / 20 MISMATCH / 10 MISSING_FROM_DOCS / 0 MISSING_FROM_CODE**；无「文档声称存在但代码缺失」的功能。
- 本版为 v1 的复核修订（v1 → v1.1 差异见 §9）。修订由独立复核在固定 SHA 上逐行重推触发，未改变判定口径。

## 1. 状态与证据等级

| 状态 | 判据 |
|---|---|
| `MATCH` | 文档声明与代码实现一致（键路径、默认值或行为可逐行追溯） |
| `MISMATCH` | 文档与代码都存在，但键路径、默认值或声明的行为不一致 |
| `MISSING_FROM_DOCS` | 代码已实现且有用户可见入口，zh 与 en 指南均无对应页或段落 |
| `MISSING_FROM_CODE` | 文档描述的功能在代码中不存在 |

证据等级（逐行在 `evidence_grade` 列）：`VERIFIED_STATIC` = 固定 SHA 文件内容；`VERIFIED_RUNTIME` = `9df2a1a` 构建与 `dist` 产物检查（G1-D/G1-E 验收）；`INFERRED` = 文档独有声明；`NOT_VERIFIED` = 未执行。仅配置层一致的 `MATCH` 会在该列注明运行时未验证（F-13、F-50）。`MISSING_FROM_DOCS` 行的 `doc_line` 为空表示 zh+en 零提及；非空表示仅有顺带一句提及、无正文说明（F-29、F-66）。

## 2. 六类汇总（总 = 各类之和）

| # | 类别 | 功能域 | MATCH | MISMATCH | MISSING_FROM_DOCS | MISSING_FROM_CODE |
|---|---|---|---|---|---|---|
| C1 | 站点与全局配置 | 10 | 8 | 1 | 1 | 0 |
| C2 | 布局、导航与外观 | 19 | 15 | 2 | 2 | 0 |
| C3 | 内容、文章与 Markdown | 16 | 13 | 3 | 0 | 0 |
| C4 | 页面模块 | 14 | 6 | 4 | 4 | 0 |
| C5 | 媒体、特效与看板娘 | 7 | 2 | 4 | 1 | 0 |
| C6 | 输出、集成与工程 | 16 | 8 | 6 | 2 | 0 |
| **合计** | | **82** | **52** | **20** | **10** | **0** |

校验：10 + 19 + 16 + 14 + 7 + 16 = 82；8 + 15 + 13 + 6 + 2 + 8 = 52；1 + 2 + 3 + 4 + 4 + 6 = 20。

## 3. C1 站点与全局配置（10）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-01 | 站点元信息（title/subtitle/site_url/description/keywords/lang） | `MATCH` | `src/config/siteConfig.ts:43-66` | site.md:13 | VERIFIED_STATIC |
| F-02 | 主题色与明暗模式（themeColor.hue/defaultMode·card/navbar.followTheme） | `MATCH` | `src/config/siteConfig.ts:68-74` | site.md:39 | VERIFIED_STATIC |
| F-03 | 页面宽度与卡片边框（pageWidth/card.border） | `MISMATCH` | `src/config/siteConfig.ts:76-87` | site.md:53 | VERIFIED_STATIC |
| F-04 | 站点起始日期与时区（siteStartDate/timezone） | `MATCH` | `src/config/siteConfig.ts:134-139` | site.md:139 | VERIFIED_STATIC |
| F-05 | 视图设置面板（displaySettingsConfig.enable + 12 项） | `MATCH` | `src/config/displaySettingsConfig.ts:1-120` | display-settings.md:19 | VERIFIED_STATIC |
| F-06 | 运行时设置持久化与主题色注入（--mc-primary/localStorage/Swup 同步） | `MISSING_FROM_DOCS` | `src/components/controls/DisplaySettingsIntegrated.svelte;src/layouts/Layout.astro` | 无（zh+en 均无） | VERIFIED_STATIC（zh+en 指南均无对应页/段） |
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
| F-17 | 公告组件（announcementConfig 7 键） | `MATCH` | `src/config/announcementConfig.ts` | announcement.md:7 | VERIFIED_STATIC |
| F-18 | 分类/标签组件（collapseThreshold 等） | `MATCH` | `src/config/sidebarConfig.ts` | widgets.md:32 | VERIFIED_STATIC |
| F-19 | 站点信息与文章统计组件（siteInfo/stats） | `MATCH` | `src/config/sidebarConfig.ts` | widgets.md:17 | VERIFIED_STATIC |
| F-20 | 日历热力图组件（calendar） | `MATCH` | `src/config/sidebarConfig.ts` | widgets.md:18 | VERIFIED_STATIC |
| F-21 | 文章目录组件（sidebarToc） | `MATCH` | `src/config/sidebarConfig.ts` | widgets.md:19 | VERIFIED_STATIC |
| F-22 | 广告组件（图片与链接） | `MISMATCH` | `src/config/sidebarConfig.ts:189` | ad.md:3 | VERIFIED_STATIC |
| F-23 | 背景壁纸模式与图源（backgroundWallpaper 43 键） | `MATCH` | `src/config/backgroundWallpaper.ts` | wallpaper.md:7 | VERIFIED_STATIC |
| F-24 | 壁纸轮播与过渡（common.carousel.*） | `MATCH` | `src/config/backgroundWallpaper.ts` | wallpaper.md:168 | VERIFIED_STATIC |
| F-25 | 波浪/渐变/Banner 文案（waves/gradient/homeText） | `MATCH` | `src/config/backgroundWallpaper.ts` | wallpaper.md:101 | VERIFIED_STATIC |
| F-26 | 全屏与布局切换（fullscreenLayoutSwitchable/layoutSwitchable） | `MATCH` | `src/config/displaySettingsConfig.ts` | display-settings.md:54 | VERIFIED_STATIC |
| F-27 | 页脚（FooterConfig.html + footer 键） | `MATCH` | `src/config/FooterConfig.html;src/config/siteConfig.ts` | footer.md:7 | VERIFIED_STATIC |
| F-28 | 404 页面 | `MISSING_FROM_DOCS` | `src/pages/404.astro` | 无（zh+en 均无） | VERIFIED_STATIC（zh+en 指南均无对应页/段） |
| F-29 | Swup 页面过渡与容器生命周期 | `MISSING_FROM_DOCS` | `astro.config.mjs:190-200;src/layouts/Layout.astro` | first-paint-flash.md:140 | VERIFIED_STATIC（代码存在）+ INFERRED（缺文档判定基于 grep） |

## 5. C3 内容、文章与 Markdown（16）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-30 | 文章列表布局与元信息（postListLayout 15 键） | `MISMATCH` | `src/config/siteConfig.ts:160-217` | site.md:169 | VERIFIED_STATIC |
| F-31 | 分页（pagination.postsPerPage） | `MATCH` | `src/config/siteConfig.ts:220-223` | site.md:245 | VERIFIED_STATIC |
| F-32 | 文章元信息/相关/随机/上下篇/更新提示（post.*） | `MATCH` | `src/config/siteConfig.ts:226-260` | site.md:157 | VERIFIED_STATIC |
| F-33 | 封面图与随机封面（coverImageConfig 5 键） | `MATCH` | `src/config/coverImageConfig.ts` | cover-image.md:7 | VERIFIED_STATIC |
| F-34 | 文章加密（frontmatter.password + AES-256-GCM） | `MATCH` | `src/utils/crypto-utils.ts;src/components/features/EncryptedContent.astro` | password.md:3 | VERIFIED_STATIC |
| F-35 | 文章分享与分享海报（post.share + SharePoster） | `MATCH` | `src/config/siteConfig.ts:240;src/components/misc/SharePoster.svelte` | site.md:159 | VERIFIED_STATIC |
| F-36 | OG 图生成与加密页遮蔽（post.generateOgImages + /og/） | `MISMATCH` | `src/config/siteConfig.ts:248;src/pages/og/[...slug].ts` | site.md:163 | VERIFIED_STATIC |
| F-37 | 沉浸阅读（post.immersiveReading 5 键） | `MATCH` | `src/config/siteConfig.ts:250-259` | immersive-reading.md:7 | VERIFIED_STATIC |
| F-38 | 代码块增强（expressiveCodeConfig 10 键） | `MISMATCH` | `src/config/expressiveCodeConfig.ts:1-40` | code-block.md:7 | VERIFIED_STATIC |
| F-39 | Mermaid 图表（mermaidConfig 2 键） | `MATCH` | `src/config/mermaidConfig.ts` | mermaid.md:1 | VERIFIED_STATIC |
| F-40 | PlantUML 图表（plantumlConfig 4 键） | `MATCH` | `src/config/plantumlConfig.ts` | plantuml.md:1 | VERIFIED_STATIC |
| F-41 | KaTeX 数学公式 | `MATCH` | `astro.config.mjs;src/components/features/KatexManager.astro` | writing.md:120 | VERIFIED_STATIC |
| F-42 | Markdown 扩展语法（admonitions/tabs/steps/cards/图片网格） | `MATCH` | `astro.config.mjs;src/components/common/Steps.astro` | writing.md:3 | VERIFIED_STATIC |
| F-43 | 文章许可证块（licenseConfig 4 键） | `MATCH` | `src/config/licenseConfig.ts` | license.md:7 | VERIFIED_STATIC |
| F-44 | 评论系统（commentConfig 26 键·5 提供方） | `MATCH` | `src/config/commentConfig.ts` | comment.md:7 | VERIFIED_STATIC |
| F-45 | 文章详情路由与 slug 规则（posts/[...slug]） | `MATCH` | `src/pages/posts/[...slug].astro` | writing.md:48 | VERIFIED_STATIC |

## 6. C4 页面模块（14）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-46 | 归档页（/archive/） | `MISSING_FROM_DOCS` | `src/pages/archive.astro` | 无（zh+en 均无） | VERIFIED_STATIC（zh+en 指南均无对应页/段） |
| F-47 | 分类/标签/系列聚合页（/categories//tags//series/） | `MISSING_FROM_DOCS` | `src/pages/categories/index.astro;src/pages/tags/index.astro;src/pages/series/index.astro` | 无（zh+en 均无） | VERIFIED_STATIC（zh+en 指南均无对应页/段） |
| F-48 | 动态页与 Memos（dynamicConfig 9 键） | `MATCH` | `src/config/dynamicConfig.ts;src/pages/dynamic/index.astro` | dynamic.md:71 | VERIFIED_STATIC |
| F-49 | 友链页（friendsConfig 5 键） | `MATCH` | `src/config/friendsConfig.ts` | friends.md:7 | VERIFIED_STATIC |
| F-50 | 相册页与加密相册（galleryConfig 5 键） | `MATCH` | `src/config/galleryConfig.ts` | gallery.md:9 | VERIFIED_STATIC（配置层）；浏览器解密 NOT_VERIFIED |
| F-51 | 项目页（/projects/） | `MATCH` | `src/pages/projects/index.astro;src/pages/projects/[slug].astro` | projects.md:3 | VERIFIED_STATIC |
| F-52 | 书签导航（booknavConfig 4 键） | `MATCH` | `src/config/booknavConfig.ts` | booknav.md:7 | VERIFIED_STATIC |
| F-53 | Bilibili 收藏页（bilibili.uid） | `MATCH` | `src/config/siteConfig.ts:262-266;src/pages/bilibili.astro` | bilibili.md:3 | VERIFIED_STATIC |
| F-54 | 番组计划（bangumi.* 6 键） | `MISMATCH` | `src/config/siteConfig.ts:268-290` | bangumi.md:3 | VERIFIED_STATIC |
| F-55 | VNDB 收藏（vndb.* 8 键） | `MISMATCH` | `src/config/siteConfig.ts:292-310` | vndb.md:1 | VERIFIED_STATIC |
| F-56 | MyAnimeList 收藏（mal.* 7 键） | `MISMATCH` | `src/config/siteConfig.ts:312-326` | myanimelist.md:1 | VERIFIED_STATIC |
| F-57 | 留言板（/guestbook/） | `MISSING_FROM_DOCS` | `src/pages/guestbook.astro` | 无（zh+en 均无） | VERIFIED_STATIC（zh+en 指南均无对应页/段） |
| F-58 | 关于页（/about/） | `MISSING_FROM_DOCS` | `src/pages/about.astro` | 无（zh+en 均无） | VERIFIED_STATIC（zh+en 指南均无对应页/段） |
| F-59 | 赞助页（/sponsor/·sponsorConfig 12 键） | `MISMATCH` | `src/config/sponsorConfig.ts` | sponsor.md:7 | VERIFIED_STATIC |

## 7. C5 媒体、特效与看板娘（7）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-60 | 樱花特效（effectsConfig 14 键） | `MATCH` | `src/config/effectsConfig.ts` | effects.md:11 | VERIFIED_STATIC |
| F-61 | Live2D 看板娘（live2dWidgetConfig 24 键） | `MISMATCH` | `src/config/pioConfig.ts` | pio.md:163 | VERIFIED_STATIC |
| F-62 | Spine 看板娘（spineModelConfig 20 键） | `MISMATCH` | `src/config/pioConfig.ts` | pio.md:194 | VERIFIED_STATIC |
| F-63 | 音乐播放器（musicConfig 14 键·Meting） | `MATCH` | `src/config/musicConfig.ts;src/components/features/MusicManager.astro` | music.md:7 | VERIFIED_STATIC |
| F-64 | 图片优化与防盗链（imageOptimization 3 键） | `MISMATCH` | `src/config/siteConfig.ts:328-350;astro.config.mjs` | site.md:383 | VERIFIED_STATIC |
| F-65 | 图片灯箱（Fancybox：相册/动态/正文） | `MISMATCH` | `src/components/features/FancyboxManager.astro` | gallery.md:113 | VERIFIED_STATIC |
| F-66 | 入场与交互动画（transition.css/onload-animation） | `MISSING_FROM_DOCS` | `src/styles/transition.css;astro.config.mjs` | first-paint-flash.md:131 | VERIFIED_STATIC（代码存在）+ INFERRED（缺文档判定基于 grep） |

## 8. C6 输出、集成与工程（16）

| ID | 功能域 | 状态 | 代码 | 文档行 | 证据等级 |
|---|---|---|---|---|---|
| F-67 | RSS/Atom 输出与加密内容处理（feed.contentMode） | `MATCH` | `src/utils/feed-utils.ts;src/pages/rss.xml.ts;src/pages/atom.xml.ts` | password.md:50 | VERIFIED_STATIC + VERIFIED_RUNTIME |
| F-68 | sitemap 与 robots.txt | `MATCH` | `astro.config.mjs:78-131,354;src/pages/robots.txt.ts` | password.md:51 | VERIFIED_STATIC |
| F-69 | llms.txt 输出 | `MATCH` | `src/pages/llms.txt.ts` | site.md:266 | VERIFIED_STATIC |
| F-70 | 动态 JSON API（/api/dynamic.json） | `MATCH` | `src/pages/api/dynamic.json.ts` | dynamic.md:53 | VERIFIED_STATIC |
| F-71 | 分析统计（analyticsConfig 18 键·GA/Clarity/Umami/51LA） | `MISMATCH` | `src/config/analyticsConfig.ts;src/layouts/Layout.astro` | site.md:330 | VERIFIED_STATIC |
| F-72 | 部署与平台适配 | `MISMATCH` | `astro.config.mjs;.github/workflows/deploy.yml` | deploy.md:103 | VERIFIED_STATIC |
| F-73 | 升级与迁移指引 | `MATCH` | `N/A（文档型指引）` | update.md:1 | INFERRED |
| F-74 | 构建工具链与脚本 | `MATCH` | `package.json;astro.config.mjs` | getting-started.md:10 | VERIFIED_STATIC |
| F-75 | CI 工作流（lint/build/deploy） | `MISMATCH` | `.github/workflows/build.yml;.github/workflows/biome.yml;.github/workflows/deploy.yml` | getting-started.md:37 | VERIFIED_STATIC |
| F-76 | 组件测试（Playwright 2 spec） | `MISMATCH` | `src/components/features/CodeGroupManager.spec.ts;src/components/features/EncryptedSurfaces.spec.ts;playwright.config.ts` | 无（zh+en 均无） | VERIFIED_STATIC |
| F-77 | 配置类型与聚合导出（src/config/index.ts） | `MATCH` | `src/config/index.ts;src/types/config.ts` | getting-started.md:45 | VERIFIED_STATIC |
| F-78 | 图标系统（Icon.svelte + icons-data.json） | `MISMATCH` | `src/components/common/Icon.svelte;src/constants/icons-data.json` | 无（zh+en 均无） | VERIFIED_STATIC |
| F-79 | 首屏闪烁治理（critical CSS/主题预置） | `MATCH` | `src/styles/;astro.config.mjs` | first-paint-flash.md:80 | VERIFIED_STATIC |
| F-80 | 许可证与上游署名（MIT + Firefly 归属） | `MISSING_FROM_DOCS` | `LICENSE;README.md;.github/workflows/deploy.yml` | 无（zh+en 均无） | VERIFIED_STATIC（zh+en 指南均无对应页/段） |
| F-81 | 文档站与产品仓双仓同步（doc-link 检查） | `MISMATCH` | `scripts/check-doc-links.mjs;.github/workflows/build.yml` | 无（zh+en 均无） | VERIFIED_STATIC |
| F-82 | 全站文章元信息 JSON API（/api/allPostMeta.json） | `MISSING_FROM_DOCS` | `src/pages/api/allPostMeta.json.ts` | 无（zh+en 均无） | VERIFIED_STATIC（zh+en 指南均无对应页/段） |

## 9. v1 → v1.1 差异（复核修订）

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
| 缺陷引用 | G2-01 326-380；G2-03/G2-06 缺 MAL 文档行 | 325-380；补 `myanimelist.md:58-59,63`；G2-07 补 `pio.md:194` | 复核 R-09 |

## 10. MISMATCH 归因与修复归属

| 类型 | 数量 | 功能域 | 修复归属 |
|---|---|---|---|
| 默认值漂移 | 9 | F-03 card.border、F-11 navbar.title/navbarMode、F-30 tagsPosition/tagCount/showWords/showReadingTime、F-36 generateOgImages、F-38 pluginLanguageBadge、F-54 G2-03/04/06/09、F-55 G2-03/06、F-56 G2-03/06、F-64 noReferrerDomains | 代码默认值与文档默认列二选一，需产品决策；本轮只记录 |
| G1-E 资产清理未同步 | 4 | F-22 广告位、F-59 赞助收款、F-61 Live2D、F-62 Spine | 文档仓补丁 + 代码默认路径改为空/远程（G3 之后） |
| 文档键路径错误 | 1 | F-71 `siteConfig.analytics.*` | 文档仓改写为 `analyticsConfig.ts` |
| 文档站内容缺陷 | 1 | F-72 en deploy YAML 4 个无效 action | 文档仓修正 |
| 文档覆盖不足 | 5 | F-65 灯箱（仅相册/动态）、F-75 CI、F-76 测试、F-78 图标表、F-81 双仓同步 | 文档补充；代码无缺陷 |

## 11. MISSING_FROM_DOCS（10）

| ID | 功能域 | 代码入口 |
|---|---|---|
| F-06 | 运行时设置持久化与主题色注入（--mc-primary/localStorage/Swup 同步） | `src/components/controls/DisplaySettingsIntegrated.svelte;src/layouts/Layout.astro` |
| F-28 | 404 页面 | `src/pages/404.astro` |
| F-29 | Swup 页面过渡与容器生命周期 | `astro.config.mjs:190-200;src/layouts/Layout.astro` |
| F-46 | 归档页（/archive/） | `src/pages/archive.astro` |
| F-47 | 分类/标签/系列聚合页（/categories//tags//series/） | `src/pages/categories/index.astro;src/pages/tags/index.astro;src/pages/series/index.astro` |
| F-57 | 留言板（/guestbook/） | `src/pages/guestbook.astro` |
| F-58 | 关于页（/about/） | `src/pages/about.astro` |
| F-66 | 入场与交互动画（transition.css/onload-animation） | `src/styles/transition.css;astro.config.mjs` |
| F-80 | 许可证与上游署名（MIT + Firefly 归属） | `LICENSE;README.md;.github/workflows/deploy.yml` |
| F-82 | 全站文章元信息 JSON API（/api/allPostMeta.json） | `src/pages/api/allPostMeta.json.ts` |

## 12. 覆盖通道与残余未知

见 `E-alignment-notes.md`「覆盖通道（4 lanes）」与「残余未知」。摘要：L1 450/450 配置叶键枚举；L2 25 页 + 7 端点 + 22 条硬编码入口；L3 zh 38 / en 37 页、653 行、519 去重键、70 条行为声明；L4 旧矩阵与上游开放项仅参照。6 项残余未知不宣称 PASS，覆盖 F-13（Pagefind）、F-50（加密相册浏览器解密）、F-71（分析脚本注入）等运行时面。

## 13. 复现

```bash
git -C qv-suntory rev-parse 9df2a1a main
git -C ff-docs rev-parse f4559e6
git -C qv-suntory merge-base --is-ancestor 5de25c40cf3778451107dd2508e869536dac27ad 9df2a1a && echo ancestor
# 状态计数与总和校验
python3 -c "import csv,collections;rows=list(csv.DictReader(open('E-feature-inventory.csv')));print(len(rows),collections.Counter(r['state'] for r in rows))"
# 代码路径存在性
python3 -c "import csv,os;print([ (r['id'],t) for r in csv.DictReader(open('E-feature-inventory.csv')) for t in r['code_entry'].split(';') if not t.startswith('N/A') and not os.path.exists(t.split(':')[0])])"
```

## 14. 文件哈希（sha256）

| 文件 | 数据行 | sha256 |
|---|---|---|
| `A-code-inventory.csv` | 472 | `bd34d27f79484391d69b84a0ba24cb9736c910a3a0eccfbc22d4a2c0162791d5` |
| `A-notes.md` | — | `2748bf5a575b9ab5d5d93d288186923e26b22e3de097e07d8db77554dd2c9a2e` |
| `B-doc-inventory.csv` | 653 | `d74108f9f84561496f265a6e794db43a27a0c1665c03241ef43719f4264908e0` |
| `B-notes.md` | — | `eddd013faecc060a82d16efbf47e6475a86f49abafad18c27912ad8b67a9161d` |
| `C-baseline-manifest.md` | — | `79ad4ac4d9146f4ad322274e26911e1123a31f28cc53f649e459ae1abb6339d8` |
| `D-old-matrix.csv` | 124 | `3f9bd9a0dc5fea40f9404f50e6fee40added2529ca3d34c832608b6b37ed028c` |
| `D-notes.md` | — | `24a8962dca2b726135cccc8ad989f093f1800cce7980426348aa251460aece10` |
| `E-feature-inventory.csv` | 82 | `af5229ec72748f48438b419f719fc52b431d1545a8916441a05b1b6e73078bbb` |
| `E-alignment-notes.md` | — | `95946a49956fdb72956a12bdbd2c3a6ca027054411e88912954fd58040a0558e` |

`G2-Matrix-v1.md` 自身不列入哈希表（自引用会失配）；其校验值由审计仓提交后的 `git show` 给出。

