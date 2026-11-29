# 代码约定

Biome 是唯一格式化/静态检查工具；TypeScript 严格度以 `tsconfig.json` 为准（`strictNullChecks` 开，未开全量 `strict`；`allowJs` 关）。

## Biome 规则

- 缩进：tab；引号：double；规则集：recommended + style。
- `.svelte` / `.astro` / `.vue` 文件放宽：`useConst`、`useImportType`、`noUnusedVariables`、`noUnusedImports` 关闭。
- 作用域：`pnpm lint` / `pnpm format` 处理 `./src ./scripts`（biome.json 未排除 `scripts/`，会重写其中文件）；两棵树的只读检查当前均为 0 findings，但无关改动仍只对 `src/` 运行 lint/format，避免无关重排。
- 评审用只读检查：`pnpm exec biome ci ./src ./scripts`（CI 中 `./src` 与 `./scripts` 分两步执行）。
- `scripts/subset-font.d.ts` 是手写的 ambient 声明（`subset-font` 包无类型）。
- `src/constants/icons-data.json` 等 JSON 生成物在 Biome 忽略清单中。

## 命名

| 对象 | 规则 | 例 |
| --- | --- | --- |
| Astro/Svelte 组件 | PascalCase 文件 | `FloatingTOC.astro` |
| 配置模块 | camelCase + `Config` 后缀 | `musicConfig.ts` |
| 类型文件 | 与配置文件同名镜像 | `src/types/musicConfig.ts` |
| 工具模块 | kebab-case（个别历史文件 camelCase，新文件用 kebab） | `crypto-utils.ts` |
| 路由 | Astro 文件路由小写 | `src/pages/booknav.astro` |

## 导入

- 跨目录一律用别名：`@components/*`、`@assets/*`、`@constants/*`、`@utils/*`、`@i18n/*`、`@layouts/*`、`@/*`。
- 配置只从 `@/config` 桶导入；类型从 `src/types/` 导入。

## 滚动性能约束（硬性）

`src/utils/` 中滚动联动代码已按 rAF 节流，必须保持移动端低成本，禁止回归：

- `fullscreen-wallpaper-utils.ts` — fullscreen 模式标题渐隐 + 模糊渐变。模糊值 `--fullscreen-blur` 按 **2px 步进量化**（值不变则跳过写入）；最大模糊 `--overlay-blur` **缓存读取**（只读一次，由 `#wallpaper-wrapper` style 的 MutationObserver 刷新）。禁止每帧 `getComputedStyle` 或持续写全屏 `filter: blur()`——每次变更都会让移动端整屏重栅格化。
- `grid-layout-utils.ts` — `updateSidebarStickySpacing()` 是滚动热路径，**不得读布局**（`offsetHeight` 等）；侧边栏顶部容器可见性由 `refreshSidebarStickyState()` 缓存，仅在初始化/导航时执行。
- fullscreen 模糊渐变可按设备关闭：`backgroundWallpaper.fullscreen.blurRamp.enable.{desktop,mobile}`；关闭后 fullscreen 模式在该设备无模糊（首页与其他页），设置面板的模糊滑条隐藏。
- 新增滚动监听必须 rAF 节流并在组件卸载/页面替换时移除。

## i18n 与文案

- 用户可见文案走 `src/i18n/i18nKey.ts` + `src/i18n/languages/`（zh_CN, zh_TW, en, es, ja, ko, ru）；新增键七个语言文件必须同步。
- 组件内不得出现硬编码面向用户的字符串。

## 提交与 PR

- Conventional Commits：`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`。
- 一个 PR 一个关注点；UI 改动附截图；验证矩阵见 [`../rules/quality.md`](../rules/quality.md)。

## 验证缓存

开发期 Stylus/Svelte 改动未生效：清 `node_modules/.vite` 与 `.astro` 后重启；Markdown/rehype/remark 改动未生效：清 `.astro/data-store.json` 后重启。
