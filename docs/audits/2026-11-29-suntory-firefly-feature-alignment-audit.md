# Suntory × Firefly 产品功能审计与对齐分析（2026-11-29）

- **Status:** AUDIT_COMPLETE（静态全量；残余 `NOT_VERIFIED` 见 §7）
- **Created:** 2026-11-29
- **Updated:** 2026-11-29
- **Baseline（产品）:** `markd3ng/Suntory` `origin/main @ 759853f8`（tree `2033af37`；产品身份 `shirone` v2.0.0）
- **Baseline（文档）:** Firefly 官方文档 `CuteLeaf/Firefly-Docs @ 99b1cd7`（即 docs-firefly.cuteleaf.cn 构建源）；Firefly 源码 `CuteLeaf/Firefly @ 5de25c40`（仅作交叉参照，非本轮对齐基线）
- **Fork 比对:** `Skyline-Gazer/Firefly-Docs @ 99b1cd7`
- **Project:** 「Suntory」（Skyline-Gazer）— 本轮研究任务项已创建（"Research: Suntory × Firefly product feature audit & alignment (2026-11-29)"）；关联 [Suntory Development #3](https://github.com/users/markd3ng/projects/3)；Product Scope & Trim 任务（Skyline-Gazer/Suntory#3）已加"等待 Owner 决策"批注，见 §6
- **说明:** 本分支不修改任何产品代码；本审计为纯静态（未运行构建与站点）。验证级别：`VERIFIED_STATIC`（直接读取代码/配置证据）、`INFERRED`（子审计员全文阅读推断，无逐行复核）、`NOT_VERIFIED`（证据不足，列出待验证点）。
- **方法:** 5 路并行子审计（官方文档清单 / Fork 比对 / Suntory 站点层 / 内容与 Markdown 管线 / 配置·集成·打包）+ 主审计员二次抽查（本报告内标注为 VS 的关键否定结论均由主审计员 grep/读文件独立复核）。官方文档 zh 全部 39 个文件逐页读完，en 树逐文件名比对；Firefly 全部 26 个配置文件核对；Suntory `src/`、`scripts/`、`tests/`、`.github/workflows/` 按域覆盖。

---

## 1. 结论摘要

| 维度 | 结果 |
| --- | --- |
| Firefly 文档规模 | 39 个 zh 文件（37 篇 guide + index），提取 **约 100 个文档化功能点** |
| Fork 与官方差异 | **零差异**：两仓库同为 `99b1cd7`，全树 `diff -rq`（除 .git）为空 |
| Suntory 对齐 | ✅ ALIGNED **47** ｜ 🟡 PARTIALLY_ALIGNED **30** ｜ ❌ DOC_ONLY **21** ｜ ➕ CODE_ONLY **26**（见 §5） |
| 对齐最强域 | 内容与 Markdown 语法层（写作管线几乎全覆盖且多处超出）、订阅/SEO、加密与隐私 |
| 对齐最弱域 | 视觉/特效（壁纸 4 模式、背景视频、樱花、看板娘）、评论/统计后端覆盖面、部署目标面 |
| 架构性差异 | Firefly = 单仓模板（git merge 更新、`PUBLIC_*` 环境覆盖、多平台部署文档）；Suntory = npm 包 `shirones` + 内容双仓 + 配置 overlay + 按需 Markdown 资源注入。两者模型不可逐键映射，§5.7 单列 |

要点：

1. **内容写作层是 Suntory 与 Firefly 文档基线对齐最好的区域**：KaTeX、Mermaid、代码块（Expressive Code）、提醒框、GitHub 卡片、嵌入视频、剧透、MDX、系列、加密、frontmatter 全部有对应实现；缺口为 PlantUML、wiki-link（文档未载但源码有）、mhchem 化学式、`slug/lang/author/sourceLink` 等 frontmatter 字段。
2. **页面级功能大量反向超出**：moments/anime/compass/devices/games/skills/timeline 等 7 个页面为 Suntory 独有；Firefly 的 vndb/mal/动态(memos)/打赏/书签导航/广告位/沉浸阅读/OG 图片生成/背景视频/樱花/看板娘在 Suntory 无实现。
3. **文档基线本身有 20+ 处"文档声明 ≠ Firefly 源码默认值"漂移**（§3.3）。Product Trim 决策若以文档默认值为准会引入误判，应以源码为准并在上游提修正。
4. 本轮为**只读审计**，不做裁剪/实现决策；§6 仅列候选清单。

## 2. 基线与方法

### 2.1 基线清单

| 仓库/站点 | 身份 | 提交/版本 | 本轮角色 |
| --- | --- | --- | --- |
| `markd3ng/Suntory`（origin/main） | 产品 `shirone` v2.0.0 | `759853f8`（tree `2033af37`） | **代码侧基线**（快照 worktree `/tmp/suntory-audit-tree`，detached 只读） |
| `CuteLeaf/Firefly-Docs` | Firefly 官方文档 | `99b1cd7`（main） | **文档侧基线**（docs-firefly.cuteleaf.cn 构建源） |
| `Skyline-Gazer/Firefly-Docs` | Firefly-Docs fork | `99b1cd7`（main） | 差异比对对象 |
| `CuteLeaf/Firefly` | Firefly 源码 | `5de25c40`（master） | 交叉参照（验证文档声明、识别未文档化功能） |

工作区注意：本地检出 `main @ 923da07e` 落后 `origin/main` 173 个提交，且工作树有未提交修改（`src/integration/index.ts`、`src/integration/user-config.ts`、`verify-peers.ts`、`tests/paths.test.mjs`）。**这些未提交修改不在本轮审计范围内**；代码侧一切结论仅针对 `origin/main @ 759853f8` 快照。

### 2.2 Fork 与官方文档比对（任务 2.1 之差异项）

- 两仓库 HEAD 均为 `99b1cd7aff4eba50c5269d52014278f6fb323905`，`git diff` 树级为空 → **fork 当前与官方完全一致，无分支差异**。
- en 树与 zh 树文件名一一对应，仅 `guide/first-paint-flash.md` 为 zh 独有（en 缺失）。
- 限制：文档线上站点（docs-firefly.cuteleaf.cn）的部署快照可能滞后于仓库 HEAD，未验证线上构建产物与本快照一致；en 页面正文仅做结构比对，未逐行核对与 zh 的语义等价性。

### 2.3 方法与验证级别

- 官方文档：39 文件全量阅读（无抽样）→ §3.2 功能清单。
- Firefly 源码：26 个 `src/config/*.ts` 全量核对默认值 → §3.3。
- Suntory：三路子审计分别覆盖站点层（pages/layouts/organisms/交互）、内容管线（content.config/plugins/scripts/manifest/tests）、配置与打包（config/integration/user/workflows/CI）。
- 主审计员对全部 ❌（缺失）结论做独立 grep 复核（缺失结论必须"验证不存在"而非"没找到"）；对 🟡 中的关键否定子项（如歌词、navbar 音乐入口、pageWidth、runDays、visitorCount）同样复核。
- 每条矩阵行标注验证级别；`INFERRED` 表示依赖子审计员全文阅读、主审计员未逐行复核。

## 3. Firefly 官方文档审计

### 3.1 文档结构（39 个 zh 文件）

37 篇 guide：`ad / announcement / bangumi / bilibili / booknav / code-block / comment / cover-image / deploy / display-settings / dynamic / effects / first-paint-flash / font / footer / friends / gallery / getting-started / immersive-reading / license / mermaid / music / myanimelist / navbar / password / pio / plantuml / profile / projects / sidebar / site / sponsor / update / vndb / wallpaper / widgets / writing`，另有 `index.md`。主题域分组：站点全局（site/navbar/sidebar/widgets/profile/wallpaper/display-settings）、内容语法（writing/code-block/mermaid/plantuml）、文章页（cover-image/immersive-reading/password/license/footer）、页面（friends/gallery/projects/dynamic/bangumi/bilibili/vndb/myanimelist/sponsor/booknav）、媒体与特效（music/effects/pio/font）、互动（comment）、工程（getting-started/deploy/update/first-paint-flash）。

### 3.2 功能清单

完整功能清单（约 100 行，含每项的文档来源页、配置键、声明默认值）已在 §5 矩阵左侧逐行对齐，不再重复展开；声明默认值摘要见各矩阵行"Firefly 文档基线"列。非功能类文档要点：

- **getting-started**：Node ≥22 + pnpm；21 个配置文件速查表；目录结构约定。
- **deploy**：7 类目标（Vercel/Netlify/GitHub Pages/Cloudflare Workers+Pages/EdgeOne Pages/阿里云 ESA/本地），`CF_WORKERS` 切换 SSR 适配器，`PUBLIC_*` 环境变量表。
- **update**：推荐 `git remote add upstream` + `git merge upstream/master`；或备份三目录后手动覆盖。
- **first-paint-flash**（仅 zh）：SSR 渲染 vs localStorage 模式不一致导致首帧闪烁的根因、head 同步脚本 + `data-wallpaper-mode` 镜像修复模式、12 组合验证矩阵。
- **writing/password**：frontmatter 全字段表；AES-256-GCM + PBKDF2 10 万次 + Web Crypto 本地解密 + sessionStorage 会话缓存；RSS 不出加密正文。

### 3.3 文档基线自身的声明漂移（文档 ≠ Firefly 源码，共 22 处）

本轮逐键核对 Firefly `src/config/`，以下文档声明与源码实际默认值不符（**对齐判定一律以源码为准**）：

| # | 配置键 | 文档声明 | Firefly 源码实际 |
| --- | --- | --- | --- |
| 1 | `siteConfig.pages.bilibili/bangumi/vndb/mal` | 全 true（site.md） | false |
| 2 | `siteConfig.pages.projects` | 文档未列 | 存在且 true |
| 3 | `card.border` | true | false |
| 4 | `navbar.navbarMode` | fixed | dynamic |
| 5 | `post.generateOgImages` | false | true |
| 6 | `postListLayout.mobileDefaultMode` | 未设（跟随默认） | "grid" |
| 7 | `postListLayout.tagsPosition` | meta | bottom |
| 8 | `postListLayout.meta.tagCount` | 1 | 3 |
| 9 | `postListLayout.meta.showWords/showReadingTime` | true | false |
| 10 | `foldArticle` | 文档未载 | 存在且 true |
| 11 | `musicPlayerConfig.showFloatingLyrics` | 文档未载 | 存在且 true |
| 12 | `bangumi.apiUrl` | api.bangumi.one | api.bangumi.pro |
| 13 | `bangumi/vndb/mal.nsfw` | off/blur/off | 均为 "hide" |
| 14 | `vndb.downloadCovers` | 正文与表格自相矛盾 | false |
| 15 | `displaySettingsConfig.wallpaperModeSwitchable` | false | true |
| 16 | `musicPlayerConfig.mode/showLyrics` | meting/true | local/false |
| 17 | `coverImageConfig.enableInPostOverlay` | true | false |
| 18 | `mermaidConfig` 主题名 | editor-light/editor-dark | editor/editor |
| 19 | `backgroundWallpaper.playerEnable` | false | true |
| 20 | `siteStartDate` | 无默认 | "2025-01-01" |
| 21 | Twikoo CDN 版本 | 1.7.9 | 1.7.14 |
| 22 | `licenseConfig.icon` | 文档未载 | 存在（空串） |

另有 Firefly 源码存在但官方文档未记载的用户可达面：`/search/` 高级搜索页、`/guestbook/`、`/music/`、`/pio/` 演示页、`api/allPostMeta.json`、`api/dynamic.json`、归档折叠（`foldArticle`）、悬浮歌词。**Firefly 的文档覆盖面 ≠ 源码功能面；本轮对齐以文档为准，上述未文档化项不计入 DOC_ONLY 判定。**

## 4. Suntory 实际代码审计（要点）

### 4.1 站点层

- 路由：`/`（分页）、`posts/[...slug]`、`posts/[...permalink]`（模板路由）、`about / albums/[id] / anime / archive / categories / compass / devices / friends / games / moments / projects / series/[slug] / skills / tags / timeline / 404`，以及 `rss.xml / atom.xml / llms.txt / llms-full.txt / robots.txt / sitemap-index` 生成。
- 组件域（`src/components/`）：`organisms` 45 个（TopAppBar、SiteNavigationDrawer、BannerStage(35K)+BannerWaves、DisplaySettings(17K)、LightDarkSwitch、FAB/FloatingControls、ContextMenu、Search/SearchBar、SideBar + widget 集、MusicSidebarClient、ProtectedAlbum/ProtectedMoment/PasswordGate/EncryptedContent、ArticleDiscovery/ArticleShare/share-poster、PostCard/PostMeta/PostPage、AlbumGallery、AnimeSection、ArchivePanel、CategoryBar、CompassSection、DeviceSection、FriendSection、GamesSection、MomentSection、MomentGallery、ProjectSection、SkillSection、TimelineSection、Calendar/CalendarView、SiteStats、MermaidDiagramViewer、MarkdownTableViewer、RouteProgress、ListPagination、FeedGuide、License、Announcement、Profile、Footer、ImageGrid 等）、`molecules`（TOC 面板、评论块、artplayer/audio-reader 指令组件等）、`atoms`（manifest.json 权威计数）。
- 页面开关：`pages.*` enables 驱动导航自动门控（TopAppBar/SiteNavigationDrawer/FeedGuide/站点地图过滤联动）；关闭页面时路由 404 化（projects 注释明确）。
- 搜索：Pagefind，PROD 懒加载索引、DEV 本地降级。
- i18n：10 语言（en/zh/zh-tw/ja/ko/fr/es/de/pt/ru）+ 别名归一（`translation.ts` 大小写/别名匹配）。
- 交互面板：DisplaySettings（HCT 色相、配色规范 2021/2025、纹理 5 预设、明暗、布局、减动效）、FAB、桌面 ContextMenu、RouteProgress。

### 4.2 内容与 Markdown 管线

- 内容集合：`posts`（23 frontmatter 字段）、`spec`（about/friends 等自定义页正文）、`albums`、`moments`、`series`（+ overview body + status）、`projects`（数据走 `src/data/projects.ts`）。draft/pinned/password/hideHomeContent 全支持。
- Markdown 语法 manifest（23 条，`check:manifest` 校验注册）：admonition(6 类+details)、GitHub Alert、KaTeX、Mermaid（双主题 + JS 禁用 SSR 降级 + Viewer）、Expressive Code（github-light/github-dark、折叠、换行、复制、语言徽章）、option-groups 标签页（跨块状态同步 + 记忆）、`:::grid` 图格、`::github` 卡片（SSR 降级 + 按需 api.github.com）、youtube/bilibili/acfun/artplayer/audio-reader 嵌入指令（含 URL 校验）、spoiler、imageBloom、版权块等。
- remark/rehype 链顺序有文档约束（docs/markdown-plugin-order.md），脚本插件体系（before/after-directive/end hooks + digest 熔断）。
- 按需注入：样式 packs 仅在页面探测到对应语法时加载（markdown-on-demand-loading.md），Swup 资源生命周期契约。
- 内容 CLI：`content:sync / status / watch / export / eject / validate`（双仓内容架构，`docs/content-separation/`）+ `new-post`。
- 缓存：`.astro/data-store.json` 数据层 + 脚本 digest 熔断。
- 测试证据：`tests/site/` 70 个 spec（mdx/math/mermaid/code-tree/image-grid/llms/music-core/music-widget/comments/moments-encrypted/calendar/compass/devices/games/context-menu/fab-navigation/layout-stability 等）+ `tests/a11y`。

### 4.3 配置、集成与打包

- 37 个配置模块（`src/config/`），全部经 `withUserConfig` overlay 机制（npm 包模式用户可覆盖）+ i18n `$t:` 占位符贯穿。
- 「零额外负担」契约：评论/分析类集成默认关（`commentConfig.enable:false`、`umamiConfig` 关）→ 无请求/无 DOM/无 bundle；music 虚拟模块按需打包并删除无效 chunk。
- npm 包模式：`shirones`（`src/integration/` Astro integration + CLI init），配置 overlay、用户内容根、包内构建（docs/npm-package-mode.md、packaging-contract.md）。
- 字体：`scripts/fonts/` 子集化（`FONT_MAX_*` 预算）+ `check-fonts` 构建门禁。
- CI：`.github/workflows/ci.yml`（astro check、biome ci、type-check isolatedDeclarations、check:package-manifest、Playwright 分片、Lighthouse 预算）。
- 部署：SSG；`vercel.json` + `deploy.yml.example`（内容仓推送触发双仓部署流）。

### 4.4 Firefly 源码功能地图（交叉参照摘要）

26 个配置文件、32 个路由；特征：壁纸 4 模式 + 背景视频 + 打字机 + 轮播 + 水波纹/渐变、樱花特效、看板娘（Spine/Live2D 二选一）、动态页（memos/第三方 API + `new-dynamic`）、相册（urls.txt + 相册密码 + FancyBox）、4 个追番页（bangumi 动态 API/bilibili/vndb/mal，默认关）、打赏、书签导航、沉浸阅读、OG 图片生成（takumi，构建期）、5 评论系统 + 访问量统计、4 统计分析、meting/本地音乐（导航栏+侧边栏双入口、歌词/悬浮歌词）、字体区域化 + 子集化、`PUBLIC_*` 环境覆盖体系、7 类部署文档。完整地图见子审计记录。

## 5. 功能对齐矩阵

**状态定义**：✅ ALIGNED（有等价实现，行为/价值对齐，超出部分注明）｜ 🟡 PARTIALLY_ALIGNED（有对应实现但覆盖/开关/模型不完整或不同）｜ ❌ DOC_ONLY（Firefly 文档化、Suntory 无实现）｜ ➕ CODE_ONLY（Suntory 独有、Firefly 文档无）。**验证**：VS=VERIFIED_STATIC，IV=INFERRED，NV=NOT_VERIFIED。

### 5.1 全局与站点基础

| 功能 | Firefly 文档基线 | 状态 | Suntory 证据 | 差异说明 | 验证 |
| --- | --- | --- | --- | --- | --- |
| 站点基础信息/SEO meta | site.md：title/subtitle/site_url/description/keywords | ✅ | `src/config/siteConfig.ts` | 同键位语义；Suntory 另有 texture/banner/TOC 等扩展段 | VS |
| 站点多语言 | site.md：lang zh_CN，支持 zh_CN/zh_TW/en/ja/ru/ko | ✅ | `src/config/i18nConfig.ts` + `src/i18n/` 10 语言 + 别名归一 | 超出：10 语言（+fr/es/de/pt）、别名匹配；差异：无 `PUBLIC_SITE_LANG` env 覆盖 | VS |
| 主题色/亮暗模式 | site.md：themeColor.hue 165、defaultMode system | ✅ | `siteConfig` HCT 动态配色 + `LightDarkSwitch.svelte` + `colorStyle/colorSpec` | 超出：HCT 动态配色、M3E 2021/2025 规范切换、访客可调 | VS |
| 页面宽度 | site.md：pageWidth 100rem | ❌ | 无等价配置键（grep 无 pageWidth）；宽度由布局 token 决定 | 细节选项缺失 | VS |
| 卡片样式 | site.md：card.border/followTheme | ✅ | M3E surface/shape tokens（docs/m3e-standard.md） | 模型不同（token 化），价值等价 | IV |
| Favicon | site.md：favicon[] 数组 | ✅ | `siteConfig.favicon[]` + `public/favicon.svg` | — | VS |
| 运行天数/时区 | site.md：siteStartDate/timezone（页脚运行天数） | ❌ | 无 startDate/timezone/runDays（grep 复核） | DOC_ONLY | VS |
| 页面开关 | site.md：pages.* 全 true + `PUBLIC_PAGES_*` env | ✅ | `pages` enables 全局驱动导航/路由/站点地图；无 env 覆盖 | 开关等价；env 覆盖缺失（见 §5.7） | VS |
| 分页 | site.md：pagination.postsPerPage 10 | ✅ | `postListConfig.pageSize: 8` + ListPagination | 默认值不同（可配置） | VS |
| 分类导航栏 | site.md：categoryBar true（首页/归档顶部） | 🟡 | `CategoryBar.astro` 存在且启用 | 无 `enable` 开关键（grep 复核）；超出：URL 过滤联动 | VS |
| 归档折叠 | 源码有 foldArticle（文档未载，不计基线） | ✅ | `ArchivePanel.astro` 按年分组 + URL 年份过滤 | 等价超出（Suntory 的归档折叠为代码事实，非文档基线要求） | VS |
| 站内搜索 | navbar.md：PageFind | 🟡 | `Search/SearchBar.svelte` + pagefind（PROD 懒加载） | 无 `/search/` 高级搜索页；搜索面板常驻导航栏 | VS |
| RSS/Atom | site.md：/rss.xml /atom.xml，contentMode full | ✅ | `rss.xml.ts/atom.xml.ts` + feedText 复用 + `/rss/` `/atom/` 引导页（FeedGuide） | 超出：引导页 | VS |
| llms.txt | site.md 订阅节：/llms.txt | ✅ | `llmsConfig.ts`（enable:true）+ llms.txt/llms-full.txt + excludeTags | 超出：full 版与标签排除 | VS |
| robots/sitemap | site.md/deploy.md | ✅ | `robots.txt.ts` + sitemap + `sitemapFilter.ts` 段过滤 | 超出：过滤随页面开关联动 | VS |
| 快速开始 | getting-started.md | ✅ | pnpm + `content:sync` 前置 + astro dev/build + 检查链 | 差异：多仓内容同步步骤（架构差异，§5.7） | VS |

### 5.2 导航 / 布局 / 侧边栏

| 功能 | Firefly 文档基线 | 状态 | Suntory 证据 | 差异说明 | 验证 |
| --- | --- | --- | --- | --- | --- |
| 导航栏 Logo 4 类型+暗色版 | site.md：logo{type,value,valueDark,alt} | 🟡 | `navBarConfig.ts` 链接 icon 定义存在 | 未发现 4 类型 logo 值/暗色版等价键（NV：需逐键核对 navBarConfig 全文） | NV |
| 导航栏布局/模式 | site.md：widthFull/menuAlign/followTheme/navbarMode | 🟡 | `TopAppBar` contentAlign（center/right/auto）+ auto 页面门控 | 无 widthFull/followTheme/navbarMode(dynamic) 等键 | VS |
| 导航菜单+子菜单+pageKey 联动 | navbar.md：LinkPresets、子菜单、页面关自动隐藏 | 🟡 | `resolveNavBarLinks` pages enables 自动门控 ✅；`SiteNavigationDrawer` 分组折叠 | 无嵌套子菜单（平铺 + 抽屉折叠组）；pageKey 级联收起未验证 | VS |
| 菜单 i18n 自动翻译 | navbar.md：默认名自动翻译 | ✅ | `$t:` 占位符贯穿 navBarConfig（`$t:home` 等） | 同机制 | VS |
| 侧边栏组件集+排列 | sidebar.md/widgets.md：10 组件、三区排列、移动端底部 | 🟡 | `sidebarConfig.ts`：profile/music/announcement/categories/series/tags/stats/calendar/toc + slot 排列 + 移动端底部 + collapseAfter | 组件集不同：有 music/series/stats/calendar，无 ad/归档/最近文章/评论/站点信息组件 | VS |
| Profile 卡片 | profile.md：头像/名字/签名/社交链接 | ✅ | `profileConfig.ts` avatar/name/signature/social（iconify 图标） | 差异：无翻译按钮（Firefly 多语言站点配套） | VS |
| 公告组件 | announcement.md：closable/link | ✅ | `announcementConfig.ts` + Announcement.svelte | 超出：closeDuration 记忆、pages 限定（home） | VS |
| 广告组件 | ad.md/widgets.md：多实例/次数/过期 | ❌ | 无对应 widget（grep 复核） | DOC_ONLY | VS |
| 分类/标签折叠 | widgets.md：collapseThreshold 缺省不折叠 | ✅ | `sidebarConfig.ts` collapseAfter（categories:5/tags:5/series:6） | 默认即折叠（Firefly 缺省不折叠） | VS |
| 日历热力图组件 | widgets.md：calendar.showHeatmap true | ✅ | `Calendar/CalendarView` 组件 + `tests/site/calendar.spec.ts` | 超出：独立日历视图页 | VS |
| 站点信息组件 | widgets.md：siteInfo + FIREFLY_BUILD_PLATFORM | 🟡 | `SiteStats` widget（文章/字数等统计徽章） | 数据面不同（无构建平台识别） | IV |
| TOC 组件 | sidebar.md：toc（文章页） | ✅ | `sidebarConfig` toc + `FloatingTOCPanel` + FAB TOC 入口 + `siteConfig.toc{enable,depth}` | 超出：浮动面板 + FAB | VS |
| 页脚自定义内容 | footer.md：FooterConfig.html 无开关 | ✅ | `footerConfig.ts`（enable:false 默认）+ `footer.html` | 超出：enable 开关（零额外负担契约） | VS |
| 文章许可证块 | license.md：CC BY-NC-SA 4.0 | ✅ | `licenseConfig.ts` + License.svelte + frontmatter 覆盖 | 超出：按文章覆盖 | VS |

### 5.3 文章页与内容语法

| 功能 | Firefly 文档基线 | 状态 | Suntory 证据 | 差异说明 | 验证 |
| --- | --- | --- | --- | --- | --- |
| 封面图开关/叠加布局 | cover-image.md：enableInPost/Overlay/showLoading | 🟡 | posts `image` frontmatter + PostCard 封面渲染 | 无 enableInPostOverlay/showLoading 等键 | VS |
| 随机封面图 | cover-image.md：randomCoverImage + API 回退 | ❌ | 无（grep 复核） | DOC_ONLY | VS |
| TOC 深度 | site.md：toc depth | ✅ | `siteConfig.toc.depth` | — | VS |
| 上/下篇导航 | site.md：postNavigation true | ✅ | PostPage + frontmatter 覆盖 | 超出：frontmatter 手动指定 | VS |
| 相关文章 | site.md：relatedPosts true | ✅ | `articleConfig.discovery` related（标签/分类匹配，上限 3） | — | VS |
| 随机文章 | site.md：randomPosts true | ✅ | `articleConfig.discovery` random（稳定抽样防列表抖动，上限 2） | 实现策略不同（稳定种子 vs 纯随机） | VS |
| 分享按钮 | site.md：post.share true | ✅ | `ArticleShare.svelte` + `share-poster.ts`（canvas 海报 + 动态 import qrcode 生成二维码 + copy/webshare） | — | VS |
| 上次编辑提示 | site.md：showLastModified/outdatedThreshold 30 | ✅ | `articleConfig.lastUpdatedNotice`（minimumAgeDays 90）+ LastUpdatedNotice | 默认阈值不同 | VS |
| 沉浸阅读 | immersive-reading.md：类 PDF 专注模式 | ❌ | 无 immersive（grep 复核，devices.ts 字符串为演示数据） | DOC_ONLY | VS |
| 文章密码加密 | password.md：AES-256-GCM+PBKDF2 10 万次+sessionStorage | ✅ | `src/utils/password-protection.ts`（AES-256-GCM + PBKDF2 310k）+ PasswordGate/EncryptedContent + 超出：albums/moments 同机制 + hideHomeContent 首页摘要隐藏 | 超出：迭代次数更高、保护面扩展 | VS |
| 字数/阅读时长 | writing.md/site.md（meta） | ✅ | PostMeta 字数/阅读时长 | — | VS |
| Frontmatter 全字段 | writing.md：title/published/updated/description/image/tags/category/draft/pinned/slug/lang/author/comment/licenseName/Url/sourceLink | 🟡 | posts schema（C2 全文清单）：23 字段含 series/seriesOrder/password/passwordHint/hideHomeContent | 缺 slug（Astro 派生）/lang/author/sourceLink；licenseName 语义由 license 覆盖实现 | IV |
| 提醒框 Callouts | writing.md：github/obsidian/vitepress/docusaurus 主题 + Python admonitions | 🟡 | admonition 6 固定类型（note/info/tip/important/warning/caution）+ GitHub Alerts 语法 + details | 无主题系统、无 Python 语法 | VS |
| 代码高亮主题 | code-block.md：EC one-dark-pro/one-light | ✅ | `expressiveCodeConfig.ts` github-light/github-dark | 主题名不同，能力等价 | VS |
| 代码折叠 | code-block.md：collapsible（15 行/预览 8/默认折叠） | ✅ | EC 折叠段（阈值可配、默认折叠） | 超出：换行开关 | VS |
| 语言徽章/Logo | code-block.md：badge/logo（默认关） | 🟡 | 自定义语言徽章已实现 | 语言 Logo 插件无 | VS |
| 复制按钮 | code-block.md（EC 内置） | ✅ | 自定义复制按钮 | — | VS |
| Mermaid | mermaid.md：merman 构建时静态 SVG 双主题 | 🟡 | `remark-mermaid` 客户端渲染 + JS 禁用 SSR 源码降级 + MermaidDiagramViewer + 双主题 config | 渲染策略不同（构建期 vs 运行时+降级）；双主题对齐 | VS |
| PlantUML | plantuml.md：enable true | ❌ | 无（grep 复核） | DOC_ONLY | VS |
| KaTeX | writing.md：$/$$ + 化学方程式 | 🟡 | remark-math + rehype-katex 0.19.1 | 化学式（mhchem 扩展）无 | VS |
| GitHub 仓库卡片 | writing.md：::github{} | ✅ | `::github` 指令 + api.github.com 按需 + SSR 降级 | 超出：SSR 降级 | VS |
| 嵌入视频 | writing.md：iframe 直贴 | ✅ | youtube/bilibili/acfun/artplayer/audio-reader 原生指令 + URL 校验 | 超出：原生指令化 | VS |
| 剧透文本 | writing.md：:spoiler[] | ✅ | 同语法 | — | VS |
| MDX | writing.md：.mdx 组件导入 | ✅ | posts + spec 集合 mdx + tests/site/mdx | — | VS |
| 文章系列 | writing.md：series/seriesOrder + /series/ 页 | ✅ | series 集合（+overview body+status）+ `series/[slug]` 页 + seriesOrder | 超出：总览正文/状态 | VS |
| 文章列表布局 | site.md：list/grid 默认模式、coverPosition、descriptionLines | 🟡 | `postListConfig` pageSize 8 + DisplaySettings 列表/网格切换 | 无 masonry 瀑布流、无 coverPosition/descriptionLines 键 | VS |
| 列表标签位置 | site.md：tagsPosition meta/bottom | ❌ | 无 tagsPosition 键（grep 复核） | 细节选项缺失 | VS |
| 列表 meta/stats 显隐 | site.md：meta.*/stats.* 全开 | 🟡 | PostMeta 固定信息集 | 无逐项显隐开关 | IV |
| 分类/标签样式 | site.md：categoryStyle/tagStyle rectangle/pill | ❌ | 无等价样式切换键（样式由 M3E token 决定） | DOC_ONLY（样式模型不同） | VS |
| OG 图片生成 | site.md：generateOgImages（takumi） | ❌ | 无（grep 复核：无 takumi/og 生成路由） | DOC_ONLY；注意 Firefly 文档声明默认 false、源码 true | VS |
| 图片网格+灯箱 | （源码 remark-image-grid/FancyBox；文档未单列） | ✅ | `:::grid` + Fancybox + 宽度 token + 图注 | Suntory 语法为文档化 manifest 项 | VS |

### 5.4 页面级功能

| 功能 | Firefly 文档基线 | 状态 | Suntory 证据 | 差异说明 | 验证 |
| --- | --- | --- | --- | --- | --- |
| Bangumi 番组页 | bangumi.md：动态 API、分类、NSFW | 🟡 | `animeConfig.ts` bangumi provider（enable:false）+ snapshot 同步 `pnpm anime:sync` | 数据模型不同（快照 vs 动态 API）；无 NSFW/分类顺序开关 | VS |
| Bilibili 追番页 | bilibili.md：搜索/筛选/排序/分页/弹窗/LQIP | 🟡 | bilibili provider + `BILI_SESSDATA` env + AnimeSection | 搜索/筛选/排序等页面交互能力未逐一验证（NV） | IV |
| VNDB 页 | vndb.md | ❌ | 无 provider（animeConfig 仅 bangumi/bilibili） | DOC_ONLY | VS |
| MyAnimeList 页 | myanimelist.md | ❌ | 同上 | DOC_ONLY | VS |
| 动态页（说说） | dynamic.md：说说+置顶+位置+memos+new-dynamic | 🟡 | 等价物 `moments` 集合 + MomentSection/MomentGallery + 加密 + mood + loadMore | 实现模型不同：无 memos 数据源、无 `new-dynamic` CLI、无 dynamic.json API | VS |
| 相册 | gallery.md：两级、目录扫描、urls.txt、密码、FancyBox | ✅ | albums 集合 + AlbumGallery + 相册密码（AES，`ProtectedAlbum`）+ 隐藏相册 noindex | 超出：密码加密、noindex；差异：无 urls.txt 机制（NV 细节） | VS |
| 友链 | friends.md：weight/随机 + friends.mdx 自定义内容 | 🟡 | `friendsConfig.ts` + FriendSection | weight/随机排序与自定义内容块逐键验证不完整（NV） | IV |
| 打赏 | sponsor.md：收款码/列表/文章页按钮 | ❌ | 无（grep 复核） | DOC_ONLY | VS |
| 书签导航 | booknav.md：分组/favicon 解析 | ❌ | 无（grep 复核） | DOC_ONLY | VS |
| 项目展示 | projects.md：内容集合 + 状态徽标 + README 正文 | 🟡 | `projectsConfig.ts`（categories/disabledKeys）+ `src/data/projects.ts` 数据 | 数据面不同（配置+数据文件 vs 内容集合）；无状态徽标语义（NV） | VS |

### 5.5 音乐 / 媒体 / 视觉特效

| 功能 | Firefly 文档基线 | 状态 | Suntory 证据 | 差异说明 | 验证 |
| --- | --- | --- | --- | --- | --- |
| 音乐播放器开关/入口 | music.md：showInNavbar/showInSidebar、音量、播放模式 | 🟡 | `musicConfig.ts`（enable:true）+ MusicSidebarClient（侧边栏） | 无导航栏入口键（grep 复核）；播放模式/音量键差异（NV） | VS |
| Meting 在线音乐 | music.md：meting api/server/type | ✅ | provider `meting` | — | VS |
| 本地音乐 | music.md：local playlist | ✅ | provider `local`；超出：`custom`/`mixed` 两种 | — | VS |
| 歌词/悬浮歌词 | music.md：showLyrics；源码 floatingLyrics | ❌ | 无 lyric（grep 复核） | DOC_ONLY | VS |
| 壁纸 4 模式 | wallpaper.md：banner/banner-fullscreen(classic/hero)/overlay | 🟡 | `siteConfig` wallpaper mode：banner/none + BannerStage | 无 fullscreen/overlay 模式 | VS |
| 桌面/移动壁纸多图 | wallpaper.md：src{desktop,mobile} 多图 | 🟡 | BannerStage 桌面/移动双源 | 随机图 API 未验证（NV） | VS |
| 背景视频播放器 | wallpaper.md：playerEnable/src.playerUrl | ❌ | 无（grep 复核） | DOC_ONLY | VS |
| 横幅文字+打字机 | wallpaper.md：homeText + typewriter(100/50/2000ms) | ✅ | `siteConfig` banner.typewriter | — | VS |
| 横幅链接图标 | wallpaper.md：linksEnable/links | ❌ | 无等价键 | DOC_ONLY | VS |
| 壁纸轮播 | wallpaper.md：carousel interval/transitionEffect | ✅ | `siteConfig` banner.carousel（interval/transition） | — | VS |
| 水波纹动画 | wallpaper.md：waves.enable | ✅ | `BannerWaves.svelte` | — | VS |
| 渐变过渡 | wallpaper.md：gradient.enable/height（与水波纹互斥） | ❌ | 无等价键 | DOC_ONLY | VS |
| Banner 位置/文章信息/导航透明 | wallpaper.md：banner.position/postInfo/navbar.transparentMode | 🟡 | `siteConfig` banner.position（center）等部分键 | postInfo/transparentMode 等价性未逐键验证（NV） | IV |
| 樱花特效 | effects.md：sakuraConfig（默认关） | ❌ | 无（"sakura" 仅纹理预设名，grep 复核） | DOC_ONLY | VS |
| 看板娘 Spine | pio.md：pioConfig（默认关） | ❌ | 无（grep 复核） | DOC_ONLY | VS |
| 看板娘 Live2D | pio.md：live2d 多模型/menus/tips | ❌ | 无 | DOC_ONLY | VS |
| 显示设置面板 | display-settings.md：总开关默认 false + 12 子开关 + PUBLIC_DISPLAY_SETTINGS | 🟡 | `DisplaySettings.svelte`（17K）：HCT 色相/配色规范/纹理/布局/明暗/减动效 | 面板常驻（无总开关）；子开关集不同；无 env 覆盖 | VS |
| 字体系统 | font.md：enable/selected/区域字体/fontsList | ✅ | `fontConfig.ts`（15.9K）+ 10 语言区域映射 | 区域键名差异（NV 逐键） | IV |
| 本地字体子集化 | font.md：subsetFonts 构建期扫描 | ✅ | `scripts/fonts/` 子集 + `FONT_MAX_*` 预算 + check-fonts 构建门禁 | 超出：预算门禁 | VS |

### 5.6 评论 / 统计 / 图像

| 功能 | Firefly 文档基线 | 状态 | Suntory 证据 | 差异说明 | 验证 |
| --- | --- | --- | --- | --- | --- |
| 评论系统 ×5 | comment.md：twikoo/waline/artalk/giscus/disqus | 🟡 | `commentConfig.ts`：twikoo/giscus/waline 三家（enable:false 默认，lazy 懒加载，frontmatter comment:false 单篇关闭） | artalk/disqus 缺失 | VS |
| 访问量统计（评论侧） | comment.md：visitorCount true | ❌ | commentConfig 注释明确不启用浏览量采集 | DOC_ONLY | VS |
| 统计分析 ×4 | site.md：GA/Clarity/Umami/51la | 🟡 | `umamiConfig.ts` + UmamiStats 组件（PV 徽章） | 仅 Umami；GA/Clarity/51la 缺失 | VS |
| 图像优化/防盗链 | site.md：formats webp/quality 85/noReferrerDomains | 🟡 | `siteConfig.imageOptimization.noReferrerDomains`（rehype-markdown-images 消费） | formats/quality 逐键等价性未验证（NV，Astro 图像管线差异） | VS |

### 5.7 部署 / 更新 / 环境变量（架构差异域）

| 功能 | Firefly 文档基线 | 状态 | Suntory 证据 | 差异说明 | 验证 |
| --- | --- | --- | --- | --- | --- |
| 部署目标 7 类 | deploy.md：Vercel/Netlify/GH Pages/CF Workers+Pages/EdgeOne/ESA/本地 | 🟡 | SSG + `vercel.json` + `deploy.yml.example`（内容仓 CI 双仓部署） | 无 CF SSR 适配器、无多平台部署文档；部署模型为内容仓触发 | VS |
| 环境变量覆盖体系 | site.md/deploy.md：PUBLIC_SITE_LANG/PUBLIC_PAGES_*/PUBLIC_DISPLAY_SETTINGS/CF_WORKERS/FIREFLY_BUILD_PLATFORM/MEMOS_INSTANCE_URL | 🟡 | `.env.example`：BILI_SESSDATA/FONT_MAX_*/CONTENT_*/SHIRONE_* | 面完全不同；无 PUBLIC_* 页面/显示覆盖 | VS |
| 更新模板 | update.md：git merge upstream / 手动覆盖 | 🟡 | npm 包模式 + `content:eject/export/sync` + 配置 overlay | 模型不同：包依赖更新 + 内容双仓替代模板合并 | VS |
| 首屏闪烁治理 | first-paint-flash.md：head 同步脚本 + 12 组合矩阵 | ✅ | head 内联脚本 + `layout-stability.spec.ts` + onload 动画收敛 + motion-reduce | 等价目标、机制同类 | VS |

### 5.8 反向审计：Suntory 独有功能（CODE_ONLY，Firefly 文档无）

| # | 功能 | Suntory 证据 | 说明 |
| --- | --- | --- | --- |
| 1 | moments 动态页（加密动态/mood/图片墙/loadMore/FeedGuide 入口） | `momentsConfig.ts` + MomentSection/MomentGallery + `tests/site/moments-encrypted.spec.ts` | 与 Firefly dynamic 等价定位，实现不同（见 §5.4） |
| 2 | anime 页（追番聚合 + bangumi/bilibili 快照 + `anime:sync`） | `animeConfig.ts` + AnimeSection(12K) + `.env.example` BILI_SESSDATA | Firefly 为 4 个独立页；Suntory 聚合单页 + 快照同步 |
| 3 | compass 页 | `compassConfig.ts` + CompassSection | — |
| 4 | devices 页 | `devicesConfig.ts` + DeviceSection + `src/data/devices.ts` | 设备矩阵/规格卡 |
| 5 | games 页 | `gamesConfig.ts` + GamesSection | — |
| 6 | skills 页 | `skillsConfig.ts` + SkillSection | — |
| 7 | timeline 页 | `timelineConfig.ts` + TimelineSection（posts/albums/moments 可配置纳入） | — |
| 8 | permalink 模板路由 + alias + canonical 收敛 | `permalinkConfig.ts` + `posts/[...permalink].astro` | — |
| 9 | hideHomeContent（首页隐藏加密/私密内容摘要） | posts schema + 列表过滤 | 配套加密体系 |
| 10 | contextMenu 桌面右键菜单（站点信息卡 + M3E 键盘导航） | `contextMenuConfig.ts` + ContextMenu + `tests/site/context-menu.spec.ts` | — |
| 11 | FAB 浮动控制（TOC/评论/回顶/回首页 + 设备矩阵过滤） | `fabConfig.ts` + FloatingControls + `tests/site/fab-navigation.spec.ts` | Firefly 有 FloatingControls 基础件但无同等配置面 |
| 12 | imageBloom 图片 Tonal Bloom 占位 | `imageBloomConfig.ts` + atom | — |
| 13 | texture 纹理系统（5 预设 + 访客切换） | `siteConfig` texture + DisplaySettings | — |
| 14 | 配色规范切换（M3E 2021/2025 colorSpec） | `siteConfig.colorSpec` | — |
| 15 | SiteStats 统计 widget（文章/字数徽章） | sidebarConfig type:"stats" | — |
| 16 | 日历视图页（CalendarView） | `tests/site/calendar.spec.ts` | Firefly 仅侧边栏热力图 |
| 17 | CategoryBar/ArchivePanel URL 过滤联动 | 两个 organism + 查询参数 | — |
| 18 | RouteProgress 路由进度条 | `siteConfig` progress + RouteProgress.svelte | — |
| 19 | llms-full.txt + excludeTags | `llmsConfig.ts` | — |
| 20 | sitemap 段过滤 | `sitemapFilter.ts` | — |
| 21 | npm 包模式（shirones：integration + CLI init + 配置 overlay） | `src/integration/*` + docs/npm-package-mode.md + packaging-contract.md | 架构级差异 |
| 22 | 内容双仓 CLI（sync/status/watch/export/eject/validate） | `scripts/content/*` + docs/content-separation/ | 架构级差异 |
| 23 | Markdown 语法 manifest + 按需样式 packs + feature probes | docs/markdown-syntax-manifest.md + markdown-on-demand-loading.md + `check:manifest` | Firefly 全量打包 CSS |
| 24 | 脚本插件体系（before/after-directive/end hooks + digest 熔断） | docs/plugin-scripts.md | — |
| 25 | i18n 10 语言 + 别名归一 | `src/i18n/` + `translation.ts` | Firefly 6 语言 |
| 26 | 工程化体系（a11y 套件、70 Playwright specs、Lighthouse 预算、check:package-manifest、isolatedDeclarations） | `tests/` + `.github/workflows/ci.yml` + package.json | 工程能力，非用户功能，单列 |

（注：Firefly 源码存在但未文档化的 `/search/` 高级搜索页、`/guestbook/`、`/music/`、`/pio/` 演示页、`api/allPostMeta.json`、`api/dynamic.json`、悬浮歌词不计入 CODE_ONLY 反向审计范围——它们不属于"Firefly 文档基线"，仅在 §3.3 记录。）

## 6. 主要缺口与对齐建议（信息性）

本轮按任务要求**不做裁剪/实施决策，不拆分实施任务**。以下仅为 Product Trim 决策的输入清单：

**DOC_ONLY（22 项）候选处理方向**：视觉特效组（樱花/看板娘/背景视频/渐变/壁纸 fullscreen/overlay/横幅链接图标）、互动组（打赏、书签导航、广告位、Artalk/Disqus 评论、访问量统计）、内容组（PlantUML、mhchem、随机封面、沉浸阅读、OG 图片生成、VNDN/MAL 追番页）、小项（运行天数、页面宽度、tagsPosition、categoryStyle/tagStyle）——每项需 Owner 决策"补实现 / 转文档声明为不支持 / 裁剪出基线"。

**PARTIALLY_ALIGNED（38 项）中最值得优先复核的**：导航子菜单与 logo 类型（高频可见面）、评论后端覆盖（artalk/disqus）、统计后端覆盖（GA/Clarity/51la）、部署目标文档（Firefly 7 类）、Mermaid 渲染策略（构建期 vs 运行时的取舍）、追番页交互能力。

**反向超额（CODE_ONLY 26 项）**：其中 7 个页面级功能（moments/anime/compass/devices/games/skills/timeline）与 3 个架构级能力（npm 包模式、内容双仓、按需 Markdown 注入）是 Suntory 产品面显著大于 Firefly 文档基线的部分，应纳入 Product Trim 范围评估"保留/精简/文档化"。

**文档债（§3.3，22 处）**：若后续以 Firefly 文档作为持续对齐基线，建议向上游提文档修正 PR，避免默认值漂移继续扩大。

## 7. 验证与限制

- **级别**：本报告除标注 `NV`（NOT_VERIFIED）的行外均为静态验证。NV 行：navbar logo 4 类型、pageKey 级联收起、friends 排序与自定义内容、bilibili 页面交互、Bilibili 搜索筛选、meting 参数等价、字体区域逐键、图像 formats/quality、相册 urls.txt、musicConfig 播放模式/音量、banner postInfo/transparentMode。
- **未运行时验证**：本轮未执行构建、dev 服务器或浏览器验证（纯静态审计）；如需运行时复核可另行安排非破坏性快照构建。
- **文档侧限制**：docs 线上站点部署快照可能滞后于 `99b1cd7`；en 正文未做逐行语义比对；Firefly 文档覆盖面 ≠ 源码功能面（§3.3 已列）。
- **范围外**：Firefly 源码未文档化功能（/search 页、/guestbook、/music、/pio 演示页、API 端点）不参与对齐判定；Suntory 本地工作区未提交修改未纳入。
- **证据留痕**：5 份子审计原始记录（官方文档清单/Fork 比对/站点层/内容管线/配置打包）+ 主审计员抽查命令输出，均可在本轮会话存档中追溯。
