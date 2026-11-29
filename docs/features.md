# 功能地图

每个功能域列出：入口文件、配置、关闭时的行为。配置含义见 [`configuration.md`](configuration.md)。

## 搜索（Pagefind）

- 入口：`src/pages/search.astro`（内联 Pagefind 加载器）；构建期 `scripts/run-pagefind.ts` 对 `dist/` 建索引；`pagefind.yml` 控制排除项。
- 关闭：索引不生成，搜索页无结果——本基线无「关闭搜索」的配置开关，搜索始终构建。

## 评论

- 配置：`commentConfig.type` ∈ `twikoo | waline | artalk | giscus | disqus | none`，对应组件在 `src/components/comment/`。
- 文章级开关：frontmatter `comment: false`。动态页评论页：`src/pages/dynamic/comments.astro`。
- 关闭（`none`）：不渲染评论组件、不加载第三方脚本。

## 统计分析

- 配置：`analyticsConfig`（GA / Clarity / Umami / 51la，多选），组件在 `src/components/analytics/`。
- 关闭：不注入任何统计脚本。

## 音乐播放器

- 配置：`musicPlayerConfig`（`playerEnable`、`playerUrl` Meting API 或本地曲目）。
- 入口：`src/components/features/MusicPlayer.astro` / `MusicPlayerView.astro` / `MusicManager.astro`；侧边栏 `src/components/widget/Music.astro`；歌词 `FloatingLyrics.astro`；`BackgroundPlayer.astro` 背景播放。
- 关闭：组件不挂载、不请求 Meting API。

## 看板娘（pio）

- 配置：`pioConfig` → `live2dWidgetConfig`（Live2D）、`spineModelConfig`（Spine）。
- 入口：`src/components/features/Live2DWidget.astro`、`SpineModel.astro`；演示模型与 Spine 运行时均已按许可移除（`1f57a0d` 与当前 G1 清理，见 [`asset-provenance.md`](asset-provenance.md)）。启用时自备资源放在 `public/pio/`（Spine 运行时需自行取得 Esoteric Software 授权）。
- 关闭：`scripts/prune-pio-assets.ts` 在构建后从 `dist/` 删除未用模型目录与孤儿 chunk（两者全关时约省 15 MiB）。

## 加密文章

- 机制与作者流程：[`content-guide.md`](content-guide.md) §加密文章。
- 入口：`src/utils/crypto-utils.ts`（AES-256-GCM + PBKDF2 100k）、`src/components/features/EncryptedContent.astro`、`EncryptedPost.astro`；客户端解密后派发 `password:decrypted`，FloatingTOC / FancyboxManager / GithubCardManager / SidebarTOC 监听重初始化。

## 动态（说说）

- 数据：`src/content/dynamic/` 集合；`src/utils/memos-adapter.ts` 提供 Memos 兼容数据适配（`fetchMemos`）。
- 入口：`src/pages/dynamic/index.astro`、`comments.astro`；JSON API：`src/pages/api/dynamic.json.ts`；侧边栏 `DynamicSidebar.svelte`。
- 配置：`dynamicConfig`。

## 相册

- 配置：`galleryConfig`（`albums` 列表，相册可单独加密）。
- 入口：`src/pages/gallery/index.astro`、`gallery/[album].astro`；工具 `src/utils/gallery-utils.ts`；灯箱样式 PhotoSwipe（`src/styles/`）。

## 外部数据页

- 追番/追书：`src/pages/bangumi.astro`（Bangumi）、`bilibili.astro`（B 站收藏夹）、`myanimelist.astro`（MAL）、`vndb.astro`（VNDB）；工具 `src/utils/bilibili-utils.ts`、`src/utils/mal-utils.ts`、`src/utils/vndb-utils.ts`（Bangumi 数据逻辑内联在页面组件中）。
- VNDB 封面下载：`scripts/generate-vndb-covers.ts`，产出 `public/vndb-covers/`（gitignored）；仅当 `siteConfig.vndb` 配置 `userId` + `downloadCovers: true` + `mode: "static"` 时生效，否则 no-op。
- 构建期会请求外部 API——离线/CI 环境注意（见 [`../rules/safety.md`](../rules/safety.md)）。

## 特效

- 樱花：`sakuraConfig` + `src/components/features/SakuraEffect.astro`（Web Worker 计算）。
- 水波纹：`backgroundWallpaper.waves` + `src/utils/waves-draw.ts` + `WavesEffect.astro`；`prefers-reduced-motion` 时停用。
- 打字机：`TypewriterText.astro`（首屏文字）。

## 目录（TOC）

- 工具：`src/utils/toc-utils.ts`（生成）、`toc-shared.ts`（共享状态）。
- 组件：`src/components/controls/FloatingTOC.astro`（浮动）、`src/components/widget/SidebarTOC.astro`（侧边栏）；沉浸阅读 `src/utils/immersive-reading-utils.ts`。

## 显示设置面板

- 配置：`displaySettingsConfig`（面板各开关）；`PUBLIC_DISPLAY_SETTINGS` 环境变量可 JSON 覆盖。
- 运行时状态持久化在浏览器 `localStorage`（`src/utils/setting-utils.ts`）。

## 其他

- 友链：`friendsConfig`（`getEnabledFriends()` 过滤）+ `src/pages/friends.astro`。
- 书签导航：`booknavConfig` / `booknavPageConfig` + `src/pages/booknav.astro` + `src/utils/booknav-utils.ts`。
- 打赏：`sponsorConfig` + `src/pages/sponsor.astro`。
- 分享海报：文章页分享组件（`src/components/misc/`）。
- 邮箱防爬：Markdown 内裸邮箱经 base64 混淆（[`markdown-pipeline.md`](markdown-pipeline.md)）。
- 图标：astro-icon，7 个图标集（`material-symbols, fa7-brands, fa7-regular, fa7-solid, simple-icons, mdi, mingcute`），消费端 `src/components/common/Icon.svelte` 读取已提交的 `src/constants/icons-data.json`（无生成脚本）。

## 无障碍与动效偏好

- 常用控件带 ARIA 属性：`src/components/common/`（ButtonLink、ButtonTag、ClientPagination、CoverImage、FloatingButton、Icon.svelte、ImageWrapper、PageJump、Pagination、StepItem、TabNav、TimelineItem 等）。
- `prefers-reduced-motion` 守卫：ClientPagination、FloatingLyrics、WavesEffect、NavMenuPanel、Advertisement、`src/styles/expressive-code.css`、`src/styles/pages/dynamic.css`、`src/utils/floating-panel-utils.ts`。
- 键盘焦点样式 `:focus-visible`：`main.css`、`display-settings.css`、`expressive-code.css`、`dynamic.css`；Swup 开启 `accessibility: true`。
