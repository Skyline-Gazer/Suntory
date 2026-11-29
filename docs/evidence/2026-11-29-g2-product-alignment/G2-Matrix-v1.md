# G2 Matrix v1 — Suntory 功能 × 文档双向对齐矩阵

- 产品基线：`Skyline-Gazer/Suntory@9df2a1a`（`main`，G1 冻结）
- 文档基线：`markd3ng/Firefly-Docs@f4559e6`（`main`）
- 上游基线：`CuteLeaf/Firefly@5de25c40cf3778451107dd2508e869536dac27ad`（是 `9df2a1a` 的祖先；`ahead_by=6 / behind_by=0`）
- 审计文档仓：`markd3ng/Suntory@audit-and-analysis`
- 结论：**81 个功能域中 60 MATCH / 11 MISMATCH / 10 MISSING_FROM_DOCS / 0 MISSING_FROM_CODE**；无「文档声称存在但代码缺失」的功能。

## 状态与证据等级

| 状态 | 判据 |
|---|---|
| `MATCH` | 文档与代码在键路径、默认值或声明的行为上一致，可逐行追溯 |
| `MISMATCH` | 文档与代码都存在，但至少一项声明不一致 |
| `MISSING_FROM_DOCS` | 代码有用户可见入口，用户指南无对应页面或段落 |
| `MISSING_FROM_CODE` | 文档描述的功能在代码中不存在 |

证据等级按 #3 定义：`VERIFIED_STATIC`（固定 SHA 文件内容）、`VERIFIED_RUNTIME`（`9df2a1a` 构建与 `dist` 产物检查，来自 G1-D/G1-E 验收）、`INFERRED`（文档独有声明）、`NOT_VERIFIED`（未执行）。本矩阵所有代码侧行均为 `VERIFIED_STATIC`；涉及构建产物的 `MATCH` 另有 `VERIFIED_RUNTIME` 支撑。

## 六类汇总（总 = 各类之和）

| # | 类别 | 功能域 | MATCH | MISMATCH | MISSING_FROM_DOCS | MISSING_FROM_CODE |
|---|---|---|---|---|---|---|
| C1 | 站点与全局配置 | 10 | 9 | 0 | 1 | 0 |
| C2 | 布局、导航与外观 | 19 | 16 | 1 | 2 | 0 |
| C3 | 内容、文章与 Markdown | 16 | 16 | 0 | 0 | 0 |
| C4 | 页面模块 | 14 | 9 | 1 | 4 | 0 |
| C5 | 媒体、特效与看板娘 | 7 | 3 | 3 | 1 | 0 |
| C6 | 输出、集成与工程 | 15 | 7 | 6 | 2 | 0 |
| **合计** | | **81** | **60** | **11** | **10** | **0** |

校验：`10+19+16+14+7+15 = 81`；`9+16+16+9+3+7 = 60`；`0+1+0+1+3+6 = 11`；`1+2+0+4+1+2 = 10`。

## C1 站点与全局配置（10）

| ID | 功能域 | 状态 | 文档 | 代码 |
|---|---|---|---|---|
| F-01 | 站点元信息 | MATCH | site.md | `siteConfig.ts:17-46` |
| F-02 | 主题色与明暗模式 | MATCH | site.md | `siteConfig.ts:48-62` |
| F-03 | 页面宽度与卡片边框 | MATCH | site.md | `siteConfig.ts:57-62` |
| F-04 | 起始日期与时区 | MATCH | site.md | `siteConfig.ts:107-110` |
| F-05 | 视图设置面板 | MATCH | display-settings.md | `displaySettingsConfig.ts` |
| F-06 | 设置持久化与主题色注入 | MISSING_FROM_DOCS | — | `DisplaySettingsIntegrated.svelte` |
| F-07 | 界面多语言 | MATCH | site.md | `siteConfig.ts:203`、`src/i18n/` |
| F-08 | 字体配置 | MATCH | font.md | `fontConfig.ts` |
| F-09 | 站点图标与导航栏 Logo | MATCH | navbar.md | `siteConfig.ts:63-92` |
| F-10 | 内容集合与 Frontmatter Schema | MATCH | writing.md | `content.config.ts` |

## C2 布局、导航与外观（19）

| ID | 功能域 | 状态 | 文档 | 代码 |
|---|---|---|---|---|
| F-11 | 导航栏模式与外观 | MATCH | navbar.md | `siteConfig.ts:63-92`、`config/index.ts:12-21` |
| F-12 | 导航链接与页面预设 | MATCH | navbar.md | `navBarConfig.ts` |
| F-13 | 站内搜索 | MATCH | navbar.md | `navBarConfig.ts`、`pages/search.astro` |
| F-14 | 侧边栏布局 | MATCH | sidebar.md | `sidebarConfig.ts` |
| F-15 | 侧边栏组件编排 | MATCH | widgets.md | `sidebarConfig.ts:1-93` |
| F-16 | 个人资料组件 | MATCH | profile.md | `profileConfig.ts` |
| F-17 | 公告组件 | MATCH | announcement.md | `announcementConfig.ts` |
| F-18 | 分类/标签组件 | MATCH | widgets.md | `sidebarConfig.ts` |
| F-19 | 站点信息与统计组件 | MATCH | widgets.md | `sidebarConfig.ts` |
| F-20 | 日历热力图组件 | MATCH | widgets.md | `sidebarConfig.ts` |
| F-21 | 文章目录组件 | MATCH | widgets.md | `sidebarConfig.ts` |
| F-22 | 广告组件 | MISMATCH | ad.md | `sidebarConfig.ts:189`（G1-E 清空） |
| F-23 | 壁纸模式与图源 | MATCH | wallpaper.md | `backgroundWallpaper.ts` |
| F-24 | 壁纸轮播与过渡 | MATCH | wallpaper.md | `backgroundWallpaper.ts` |
| F-25 | 波浪/渐变/Banner 文案 | MATCH | wallpaper.md | `backgroundWallpaper.ts` |
| F-26 | 全屏与布局切换 | MATCH | display-settings.md | `displaySettingsConfig.ts` |
| F-27 | 页脚 | MATCH | footer.md | `FooterConfig.html` |
| F-28 | 404 页面 | MISSING_FROM_DOCS | — | `pages/404.astro` |
| F-29 | Swup 过渡与容器生命周期 | MISSING_FROM_DOCS | 仅 first-paint-flash.md 顺带提及 | `astro.config.mjs:190-200` |

## C3 内容、文章与 Markdown（16）— 全部 MATCH

| ID | 功能域 | 状态 | 文档 | 代码 |
|---|---|---|---|---|
| F-30 | 文章列表布局与元信息 | MATCH | site.md | `siteConfig.ts:111-150` |
| F-31 | 分页 | MATCH | site.md | `Pagination.astro` |
| F-32 | 文章元信息/相关/随机/上下篇 | MATCH | site.md | `siteConfig.ts:153-178` |
| F-33 | 封面图与随机封面 | MATCH | cover-image.md | `coverImageConfig.ts` |
| F-34 | 文章加密 | MATCH | password.md | `crypto-utils.ts`、`EncryptedContent.astro` |
| F-35 | 分享与分享海报 | MATCH | site.md:120,159 | `SharePoster.svelte` |
| F-36 | OG 图生成与加密页遮蔽 | MATCH | site.md | `pages/og/[...slug].ts` |
| F-37 | 沉浸阅读 | MATCH | immersive-reading.md | `siteConfig.ts:176-180` |
| F-38 | 代码块增强 | MATCH | code-block.md | `expressiveCodeConfig.ts` |
| F-39 | Mermaid | MATCH | mermaid.md | `mermaidConfig.ts` |
| F-40 | PlantUML | MATCH | plantuml.md | `plantumlConfig.ts` |
| F-41 | KaTeX | MATCH | writing.md:120 | `KatexManager.astro` |
| F-42 | Markdown 扩展语法 | MATCH | writing.md | `astro.config.mjs`、`Steps.astro` |
| F-43 | 许可证块 | MATCH | license.md | `licenseConfig.ts` |
| F-44 | 评论系统 | MATCH | comment.md | `commentConfig.ts` |
| F-45 | 文章详情路由与 slug | MATCH | writing.md | `pages/posts/[...slug].astro` |

## C4 页面模块（14）

| ID | 功能域 | 状态 | 文档 | 代码 |
|---|---|---|---|---|
| F-46 | 归档页 | MISSING_FROM_DOCS | — | `pages/archive.astro` |
| F-47 | 分类/标签/系列聚合页 | MISSING_FROM_DOCS | — | `pages/{categories,tags,series}/index.astro` |
| F-48 | 动态页与 Memos | MATCH | dynamic.md | `dynamicConfig.ts` |
| F-49 | 友链页 | MATCH | friends.md | `friendsConfig.ts` |
| F-50 | 相册页与加密相册 | MATCH | gallery.md | `galleryConfig.ts` |
| F-51 | 项目页 | MATCH | projects.md | `pages/projects/*` |
| F-52 | 书签导航 | MATCH | booknav.md | `booknavConfig.ts` |
| F-53 | Bilibili 收藏页 | MATCH | bilibili.md | `siteConfig.ts:183` |
| F-54 | 番组计划 | MATCH | bangumi.md | `siteConfig.ts:184-190` |
| F-55 | VNDB 收藏 | MATCH | vndb.md | `siteConfig.ts:191-199` |
| F-56 | MyAnimeList 收藏 | MATCH | myanimelist.md | `siteConfig.ts:200-202` |
| F-57 | 留言板 | MISSING_FROM_DOCS | — | `pages/guestbook.astro` |
| F-58 | 关于页 | MISSING_FROM_DOCS | — | `pages/about.astro` |
| F-59 | 赞助页 | MISMATCH | sponsor.md | `sponsorConfig.ts`（G1-E 清空收款方式） |

## C5 媒体、特效与看板娘（7）

| ID | 功能域 | 状态 | 文档 | 代码 |
|---|---|---|---|---|
| F-60 | 樱花特效 | MATCH | effects.md | `effectsConfig.ts` |
| F-61 | Live2D 看板娘 | MISMATCH | pio.md | `pioConfig.ts`（本地模型已删） |
| F-62 | Spine 看板娘 | MISMATCH | pio.md | `pioConfig.ts:11`（同上） |
| F-63 | 音乐播放器 | MATCH | music.md | `musicConfig.ts` |
| F-64 | 图片优化与防盗链 | MATCH | site.md:381-392 | `siteConfig.ts`、`astro.config.mjs` |
| F-65 | 图片灯箱 | MISMATCH | gallery.md 仅有相册/动态 | `FancyboxManager.astro` |
| F-66 | 入场与交互动画 | MISSING_FROM_DOCS | 仅 first-paint-flash.md 提及 | `styles/transition.css` |

## C6 输出、集成与工程（15）

| ID | 功能域 | 状态 | 文档 | 代码 |
|---|---|---|---|---|
| F-67 | RSS/Atom 与加密内容处理 | MATCH | password.md | `feed-utils.ts`、`rss.xml.ts` |
| F-68 | sitemap 与 robots.txt | MATCH | password.md:51（仅 sitemap） | `astro.config.mjs`、`robots.txt.ts` |
| F-69 | llms.txt | MISSING_FROM_DOCS | — | `pages/llms.txt.ts` |
| F-70 | 全站 JSON API | MISSING_FROM_DOCS | — | `pages/api/*` |
| F-71 | 分析统计 | MISMATCH | site.md:326-380 写 `siteConfig.analytics.*` | `analyticsConfig.ts` |
| F-72 | 部署与平台适配 | MISMATCH | deploy.md（en YAML 无效 action） | `.github/workflows/deploy.yml` |
| F-73 | 升级与迁移指引 | MATCH | update.md | — |
| F-74 | 构建工具链与脚本 | MATCH | getting-started.md | `package.json` |
| F-75 | CI 工作流 | MISMATCH | 用户指南未描述 | `ci.yml`、`deploy.yml` |
| F-76 | 组件测试 | MISMATCH | 用户指南未给测试入口 | `playwright.config.ts`、2 spec |
| F-77 | 配置类型与聚合导出 | MATCH | getting-started.md | `config/index.ts` |
| F-78 | 图标系统 | MISMATCH | 仅在链接语法处提图标名 | `common/Icon.svelte`、`icons-data.json` |
| F-79 | 首屏闪烁治理 | MATCH | first-paint-flash.md | `styles/`、`astro.config.mjs` |
| F-80 | 许可证与上游署名 | MATCH | license.md | `LICENSE`、`README.md` |
| F-81 | 文档站与产品仓双仓同步 | MISMATCH | 用户指南未描述 | `scripts/check-doc-links.mjs`、`ci.yml` |

## 11 项 MISMATCH 归因

| 归因 | 功能域 | 修复归属 |
|---|---|---|
| G1-E 资产清理后文档未同步 | F-22 广告、F-59 赞助 | 文档仓补丁（不改代码） |
| G1-E 移除模型后默认路径未改 | F-61、F-62 | 代码默认值改为空/远程，文档示例同步 |
| 用户指南键路径错误 | F-71 分析统计 | 文档仓改写为 `analyticsConfig.ts` |
| 文档站内容缺陷 | F-72（en deploy YAML 无效 action） | 文档仓修正 4 个 action 名 |
| 文档覆盖不足（非错误） | F-65 灯箱范围、F-75 CI、F-76 测试、F-78 图标表、F-81 双仓同步 | 文档补充；代码无缺陷 |

## 覆盖通道与残余未知

见 `E-alignment-notes.md`「覆盖通道（4 lanes）」与「残余未知」。摘要：L1 450/450 配置叶键枚举；L2 25 页 + 7 端点 + 22 条硬编码入口；L3 zh 38 / en 37 页、653 行、519 去重键、70 条行为声明；L4 旧矩阵与上游 24 open Issue / 30 open PR 仅参照。6 项残余未知（外部 API 失败形态、Pagefind 运行时、加密相册浏览器解密、分析脚本注入、文档独有声明、上游未闭环项）本轮不宣称 PASS。

## 复现

```bash
git -C qv-suntory rev-parse 9df2a1a main
git -C ff-docs rev-parse f4559e6
sha256sum A-code-inventory.csv B-doc-inventory.csv E-feature-inventory.csv
# 状态计数
python3 - <<'PY'
import csv,collections
rows=list(csv.DictReader(open('E-feature-inventory.csv')))
print(len(rows), collections.Counter(r['state'] for r in rows))
PY
```

## 文件哈希（sha256）

| 文件 | 行/字节 | sha256 |
|---|---|---|
| `A-code-inventory.csv` | 472 数据行 | `bd34d27f79484391d69b84a0ba24cb9736c910a3a0eccfbc22d4a2c0162791d5` |
| `A-notes.md` | — | `2748bf5a575b9ab5d5d93d288186923e26b22e3de097e07d8db77554dd2c9a2e` |
| `B-doc-inventory.csv` | 653 数据行 | `d74108f9f84561496f265a6e794db43a27a0c1665c03241ef43719f4264908e0` |
| `B-notes.md` | — | `eddd013faecc060a82d16efbf47e6475a86f49abafad18c27912ad8b67a9161d` |
| `C-baseline-manifest.md` | — | `79ad4ac4d9146f4ad322274e26911e1123a31f28cc53f649e459ae1abb6339d8` |
| `D-old-matrix.csv` | — | `3f9bd9a0dc5fea40f9404f50e6fee40added2529ca3d34c832608b6b37ed028c` |
| `D-notes.md` | — | `24a8962dca2b726135cccc8ad989f093f1800cce7980426348aa251460aece10` |
| `E-feature-inventory.csv` | 81 数据行 | `2e81e777419e63683a8680d630c435c4662676a895047022f49bb184c00ff2cd` |
| `E-alignment-notes.md` | — | `d2090a0ff6b80e6474c194a6f2af266b3f77896e6adfcf2d11d4cba54a28d22d` |
