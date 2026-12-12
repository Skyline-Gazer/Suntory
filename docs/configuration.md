# 配置体系

所有功能开关集中在 `src/config/`：22 个 `*Config.ts` 配置模块 + `backgroundWallpaper.ts`（共 23 个配置模块），`index.ts` 桶导出，另有 `README.md`（上游说明）与 `FooterConfig.html`（页脚注入模板）。每个配置模块在 `src/types/` 有对应类型文件，组件消费配置一律通过 `@/config` 桶导出（`src/config/index.ts`）。

## 配置模块清单

| 配置文件 | 导出 | 职责 |
| --- | --- | --- |
| `siteConfig.ts` | `siteConfig` | 站点基础：标题、URL、分页、主题色、文章列表布局等 |
| `navBarConfig.ts` | `navBarConfig`, `navBarSearchConfig` | 导航栏与站内搜索 |
| `sidebarConfig.ts` | `sidebarLayoutConfig` | 侧边栏左右布局与组件编排 |
| `profileConfig.ts` | `profileConfig` | 用户资料卡 |
| `announcementConfig.ts` | `announcementConfig` | 侧边栏公告 |
| `analyticsConfig.ts` | `analyticsConfig` | 统计分析（GA / Clarity / Umami / 51la） |
| `commentConfig.ts` | `commentConfig` | 评论系统选择与接入参数 |
| `backgroundWallpaper.ts` | `backgroundWallpaper` | 壁纸模式（banner / fullscreen / overlay / none）与首屏效果 |
| `coverImageConfig.ts` | `coverImageConfig` | 文章列表封面位置与元信息 |
| `displaySettingsConfig.ts` | `displaySettingsConfig` | 显示设置面板开关 |
| `dynamicConfig.ts` | `dynamicConfig` | 动态（说说）页面 |
| `effectsConfig.ts` | `sakuraConfig` | 樱花等特效 |
| `expressiveCodeConfig.ts` | `expressiveCodeConfig` | 代码高亮 |
| `fontConfig.ts` | `fontConfig`, `fontsList` | 字体来源与子集化 |
| `friendsConfig.ts` | `friendsPageConfig`, `getEnabledFriends()` | 友链页 |
| `galleryConfig.ts` | `galleryConfig` | 相册 |
| `licenseConfig.ts` | `licenseConfig` | 站点默认许可 |
| `mermaidConfig.ts` | `mermaidConfig` | Mermaid 图表 |
| `musicConfig.ts` | `musicPlayerConfig` | 音乐播放器 |
| `pioConfig.ts` | `live2dWidgetConfig`, `spineModelConfig` | 看板娘（Live2D / Spine） |
| `plantumlConfig.ts` | `plantumlConfig` | PlantUML |
| `sponsorConfig.ts` | `sponsorConfig` | 打赏 |
| `booknavConfig.ts` | `booknavConfig`, `booknavPageConfig` | 书签导航页 |

桶导出还带 `resolveNavbarMode()`：`navbarMode` 优先，否则按旧 `stickyNavbar` 布尔值兼容映射（`true→fixed`、`false→static`）。

## 类型镜像

`src/types/` 下每个配置模块有同名类型文件；大量组件级类型聚合在 `src/types/config.ts`，由 `src/config/index.ts` re-export。改配置值时**同步改类型文件**，不要让两边漂移；类型是唯一契约。

## 环境变量

构建期读取（`PUBLIC_*` 为 Astro 客户端可见约定）：

| 变量 | 读取处 | 作用 |
| --- | --- | --- |
| `CF_WORKERS` | `astro.config.mjs` | 设置后启用 Cloudflare Workers 部署适配器（见 [`deployment.md`](deployment.md)） |
| `PUBLIC_DISPLAY_SETTINGS` | `displaySettingsConfig.ts` | JSON 覆盖显示设置面板开关 |

## 新增配置项

1. 在 `src/config/<name>Config.ts` 添加字段与默认值；
2. 在 `src/types/` 对应类型文件补类型（组件级类型进 `src/types/config.ts`）;
3. 在 `src/config/index.ts` 桶导出；
4. 组件从 `@/config` 导入，禁止组件内硬编码行为开关。

## 基线事实

- `package.json` 的 `name` 仍为 `firefly`（版本 6.17.0）——不存在 `suntory` npm 包名。
- 功能开关关闭（`enable: false`）时的裁剪行为见 [`features.md`](features.md)；构建产物裁剪见 [`deployment.md`](deployment.md)。


## 可选配置默认值

- 公告正文和链接默认留空，链接关闭。
- 保留本地静态壁纸。视频、波浪、渐变、打字和首页自定义链接默认关闭。
- 书签的 favicon 自动获取与随机远程封面关闭，服务地址为空。
- 友链清单为空，底部自定义内容和评论默认关闭。填写内容后可以显式开启。
- 打赏方式、文章按钮、打赏列表和评论默认关闭，用途说明留空。
- 评论类型默认是 `none`，服务端点和接入标识为空。统计标识为空，Umami 外链跟踪和 51la 录屏关闭。

## 主题包的旧预览配置

请从 `suntory.config.yaml` 删除 `devPrivatePreview`。该配置仅产生 `CONFIG_REMOVED_KEY` 警告，不影响运行。开发预览使用文章的 `draft: true`。未知配置键仍会导致构建失败。
