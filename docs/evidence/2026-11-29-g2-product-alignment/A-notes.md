# A-notes — Suntory 代码功能清单（基线 `9df2a1a`）

## 方法

- 配置侧：解析 `src/config/*.ts` 的对象字面量叶键与默认值（去注释，保留字面量原文），共 **25 个配置组**；`FooterConfig.html` 单独统计（HTML 片段，仅注释模板）。
- 硬编码侧：不来自配置键但构成用户可见能力的入口（路由页、端点、加密/遮蔽逻辑、CI、测试、图标表、持久化），逐条列 `code_entry`。
- 所有默认值取自 `Skyline-Gazer/Suntory@9df2a1a`（G1 冻结基线），未运行构建；`ASTRO_PREVIEW_BACKGROUND` 类运行期行为不在本表断言。
- `enabled_by_default` 为机械派生：`true`→true、`false`→false、`""`/`[]`/`{}`→empty、其余→configured，不做语义推断。

## 计数

| 项 | 数量 | 证据 |
|---|---|---|
| 配置文件（`.ts`） | 24 | `src/config/` 目录（含聚合器 `index.ts`） |
| 配置组（导出对象） | 25 | 23 个含配置对象的文件；`navBarConfig.ts` 与 `pioConfig.ts` 各导出 2 个对象 |
| 配置叶键 | **450** | `A-code-inventory.csv` 中 `area=config` |
| 硬编码/非配置功能行 | **22** | 同文件 `area=hardcoded` |
| 页面文件 | 25 | `src/pages/**/*.astro` |
| 端点 | 7 | `api/allPostMeta.json`、`api/dynamic.json`、`llms.txt`、`og/[...slug].png`、`robots.txt`、`rss.xml`、`atom.xml` |
| Playwright spec | 2 | `CodeGroupManager.spec.ts`、`EncryptedSurfaces.spec.ts`（`testMatch` 显式列出） |

## 叶键分布

| 配置组 | 叶键 | 域 |
|---|---|---|
| `siteConfig` | 85 | F-01…F-04、F-09、F-11、F-30…F-32、F-36、F-37、F-53…F-56、F-64 |
| `navBarConfig`（含 `LinkPresets` 62 键） | 62 | F-12/F-13 |
| `sidebarConfig` | 47 | F-14/F-15/F-18…F-22 |
| `backgroundWallpaper` | 43 | F-23…F-25 |
| `commentConfig` | 26 | F-44 |
| `pioConfig`（Live2D+Spine） | 24 | F-61/F-62 |
| `analyticsConfig` | 18 | F-71 |
| `displaySettingsConfig` | 15 | F-05/F-26 |
| `musicConfig` | 14 | F-63 |
| `effectsConfig` | 14 | F-60 |
| `sponsorConfig` | 12 | F-59 |
| `expressiveCodeConfig` | 10 | F-38 |
| `dynamicConfig` | 9 | F-48 |
| `announcementConfig` / `fontConfig` / `profileConfig` | 7 / 7 / 7 | F-17 / F-08 / F-16 |
| `coverImageConfig` / `friendsConfig` / `galleryConfig` | 5 / 5 / 5 | F-33 / F-49 / F-50 |
| `booknavConfig` / `licenseConfig` / `plantumlConfig` | 4 / 4 / 4 | F-52 / F-43 / F-40 |
| `mermaidConfig` | 2 | F-39 |

## 死配置与孤儿配置（基线时点）

| 项 | 状态 | 证据 |
|---|---|---|
| `spineModelConfig.model.path` | 默认 `/pio/models/spine/firefly/1310.json`，但 `public/pio/` 已在 G1-E 移除 → 开启 Spine 即 404 | `src/config/pioConfig.ts`；`9df2a1a:public/pio` 不存在 |
| `live2dWidgetConfig.model` | 默认首项 `/pio/models/live2d/snow_miku/model.json`（本地已删），次项为远程 CDN；默认关闭 | `src/config/pioConfig.ts:90-105` |
| `sidebarConfig` 广告位 `src`/`link` | G1-E 后为空字符串；`ad.md` 仍描述可配置图片 | `src/config/sidebarConfig.ts:189` |
| `sponsorConfig` 收款码/图片 | G1-E 后方法数组清空；`sponsor.md` 未同步 | `src/config/sponsorConfig.ts` |
| `galleryConfig` `encrypted-test` | 内置示例加密相册（有 `password` 字段），与 `gallery.md` 说明不冲突，但常被误当模板 | `src/config/galleryConfig.ts:27` |

## 源码独有（文档无对应指南页）

`404`、`/archive/`、`/categories/`、`/tags/`、`/series/`、`/guestbook/`、`/about/`、`llms.txt`、`api/allPostMeta.json`、`api/dynamic.json`、Swup 容器生命周期、Fancybox 正文灯箱、`transition.css` 入场动画、`--mc-primary`/localStorage 持久化、Playwright `testMatch` 约定、CI 工作流。

## 限制

- 解析器只覆盖 `export const x = { ... }` 字面量；由函数/变量拼装的默认值（如 `siteConfig.pages` 之外的派生值）不计入 450。
- 未验证外部 API 的运行时契约（Bilibili / Bangumi / VNDB / MAL / Meting / 评论提供方 / Pagefind 索引产物）；这些在 F-notes 中列为残余未知。
- `siteConfig.ts:317` `mal.clientId` 字面量含前导制表符（`"\t0ef…"`），属真实默认值缺陷，已在 E-notes G2-03 记录。