# A2-types
Counts: manifest 49, rows 49.

## Findings (candidate)

### 1. [该改] RSS/Atom 自动发现链接丢掉部署 `base`，`site` 未配时还会拼出 `undefinedrss.xml`
- 位置：`src/layouts/Layout.astro:223-224`
- 问题：两条 `<link rel="alternate">` 用 `` `${Astro.site}rss.xml` `` 直接字符串拼接。`Astro.site` 只含 origin；`base` 是独立项，由集成注入 Astro 配置（`src/integration/index.ts:404` `base: siteConfig?.base ?? "/"`）。同一文件里其他绝对 URL 都用 `Astro.url.pathname`（自带 base）构造（`src/layouts/Layout.astro:60-62`）。
- 触发/影响：`site: "https://example.com"` + `base: "/blog"` 构建后，head 里给出 `https://example.com/rss.xml`，而 feed 实际在 `/blog/rss.xml`；所有浏览器/阅读器的自动发现拿到 404。`site` 为空字符串时 `Astro.site` 为 undefined，href 变成 `undefinedrss.xml`。现有用例无法发现：`tests/site/feed.spec.ts` 全文只断言默认路径 `/rss.xml`（无 base 配置）。
- 修：改用 `new URL(url("rss.xml"), Astro.site)`（或 `url-utils` 的 `url()`）生成 href；`Astro.site` 缺失时不输出这两个 link。
- 不修：子路径部署（`base ≠ "/"`）下 RSS/Atom 订阅入口全部失效，且构建、CI、测试都不会报警。
- 证据标签：VERIFIED_STATIC（链接形状、base 注入点、测试覆盖缺口均已读证）；`base` 下 404 的具体响应 INFERRED。
- verification done：读 `Layout.astro:190-232` 与 `:59-62`、`src/integration/index.ts:395-415`、`tests/site/feed.spec.ts` 全文；`grep -rn 'Astro.site' src` 确认全仓仅此两处字符串拼接。

### 2. [可改] 纹理预设枚举四处手写，boot 脚本的副本会静默否决新预设
- 位置：`src/layouts/Layout.astro:201-204`（`validPresets` 字面量）、`src/constants/constants.ts:16-23`（`TEXTURE_PRESETS`）、`src/types/textureConfig.ts:2-8`（`TexturePreset` 联合）、`src/components/organisms/DisplaySettings.svelte:85-120`（UI 选项）
- 问题：同一 6 值枚举存在 4 份独立字面量。`setting-utils.ts:22` 用 `TEXTURE_PRESETS` 校验，UI 用自己那份，首屏内联脚本用 `Layout.astro:201` 那份。
- 触发/影响：新增预设（例如 `aurora`）时改 type + constants + DisplaySettings 而漏改 `Layout.astro:201`：用户在设置面板选中 aurora，`localStorage` 写入成功（`TEXTURE_PRESET_KEY`），`setting-utils.ts:22` 也认可；但下次加载 `Layout.astro:202-204` 用旧数组判定非法 → 回退 `defaultPreset`。表现为“设置不生效/刷新后自己变回去”，无任何日志。
- 修：把 `TEXTURE_PRESETS` 序列化进 `define:vars` 供内联脚本使用；或删除客户端 allowlist，只信 `setting-utils` 的校验结果。
- 不修：每次加预设都要人肉同步 4 处，漏一处即静默行为回退，且 CI 无对应断言。
- 证据标签：VERIFIED_STATIC。
- verification done：逐处 `nl -ba`/`grep -n` 比对四份清单，当前 4 份内容一致（故今日无可见故障，属可复现的漂移路径）。

### 3. [可改] 主题模式联合类型重复定义，变更事件名被显式放宽成 `string`
- 位置：`src/constants/constants.ts:1`（`export type ThemeMode = "light" | "dark" | "auto"`）、`src/constants/constants.ts:7`（`export const THEME_CHANGE_EVENT: string = "shirone:theme-change"`）、`src/types/config.ts:189`（`LIGHT_DARK_MODE` 同义联合）
- 问题：同一枚举两份声明；`ThemeMode` 只被 `DEFAULT_THEME` 使用（`constants.ts:6`），而 `setTheme`/`applyThemeToDocument`/`getStoredTheme` 一律用 `LIGHT_DARK_MODE`（`src/utils/setting-utils.ts:132,168,173`），两套名字已在同一功能里跨用。`THEME_CHANGE_EVENT` 刻意标注 `: string`，字面量类型被抹掉。
- 触发/影响：向任一联合新增模式（如 `"high-contrast"`）而漏改另一处时，两套 API 的调用点仍各自编译通过，只有运行时分支走不到；`window.addEventListener("shirone:theme-chang", …)` 这类拼写错误同样编译通过、永不触发（对比 `WALLPAPER_MODE_CHANGE_EVENT` 在 `constants.ts:10` 无注解，保留字面量类型）。
- 修：删除 `ThemeMode`，统一 `LIGHT_DARK_MODE`；`THEME_CHANGE_EVENT` 去掉 `: string` 注解（或 `as const`），让 `addEventListener` 有字面量可校验。
- 不修：主题模式扩展与事件名拼写错误都不会被类型系统或 CI 拦下。
- 证据标签：VERIFIED_STATIC。
- verification done：`grep -rn "LIGHT_DARK_MODE\|type ThemeMode" src` 确认两处声明与三处消费点；`constants.ts:1-23` 逐行读。

### 4. [可改] 首屏脚本对已存的纹理不透明度只挡 NaN，不夹取范围，与服务端读取路径语义不一致
- 位置：`src/layouts/Layout.astro:206-210`
- 问题：`const textureOpacity = storedTextureOpacity ? parseFloat(storedTextureOpacity) : defaultTextureOpacity; if (!isNaN(textureOpacity)) { setProperty('--texture-opacity', String(textureOpacity)); }` —— 只拒绝 NaN。而 `src/utils/setting-utils.ts:50-60` 的读取路径会把值夹到 `0..1`，两条路径对同一 key 的解释不同。
- 触发/影响：`localStorage` 里 `texture-opacity` 为 `5`、`-1`、`1e9`（旧版本写入、同源其他页面写入、手工改）时，首帧即把 `--texture-opacity` 设成越界值，纹理层变成全不透明盖住背景或彻底不可见；React/组件层读到的却是夹取后的值，首屏与后续状态互相矛盾，且值一直留在存储里每次复现。
- 修：读入后 `Math.min(1, Math.max(0, v))`；或改为只读 `#config-carrier` 的 `data-texture-opacity`（服务端已解析值，`src/components/system/ConfigCarrier.astro:10-15`、`src/utils/setting-utils.ts:54-55`）。
- 不修：越界存储值永久驻留，每次加载都重现；文档声明范围 `0.05 ~ 0.25`（`src/types/textureConfig.ts:16`）与两处实现三方不一致。
- 证据标签：VERIFIED_STATIC（缺夹取、两条路径不一致）；越界值的视觉后果 INFERRED。
- verification done：读 `Layout.astro:196-215`、`setting-utils.ts:1-60`、`textureConfig.ts:1-28`。

## Feature / lean / standards notes

- 空壳类型：`src/types/aboutConfig.ts:3`、`albumsConfig.ts:3`、`compassConfig.ts:3`、`momentsConfig.ts:3` 全是 `export interface X extends PageMeta {}`（各 3 行），可以被 `PageMeta` 直接替代；`sidebarConfig.ts` 174 行里真正承载契约的是 `SidebarPage` 与 `pages` 过滤字段。
- 两个状态载体并存：`Layout.astro:197`/`:205` 把 wallpaper/texture 状态写到 `document.documentElement.dataset`，而组件读取走 `#config-carrier`（`ConfigCarrier.astro:7-15`，消费方 `setting-utils.ts:31`、`:55`、`:96`）。同一事实两条来源，`ConfigCarrier` 仅在 `textureOptions.enable` 为真时才输出 texture 两项（`ConfigCarrier.astro:10-15`）。
- 首屏脚本注入面：`Layout.astro:167` 用 `define:vars` 一次性注入 13 个值（主题、横幅高度、hue、纹理默认值），其中 `BANNER_HEIGHT_EXTEND` 同时参与 CSS 与 JS 计算（`Layout.astro:213`、`:374`）。
- Markdown 运行时所有权清晰：`bindMarkdownRuntime` 唯一调用点是 `src/components/content/Markdown.astro:18`，`markdown-runtime.ts:144` 自带 dataset 幂等键；swup 只替换 `["main", "#toc"]`（`src/config/integrationsConfig.ts:89`），组件脚本在 head，不受容器替换影响。
- 类型目录里混了运行期值：`src/types/fontConfig.ts:9` 导出常量 `FONT_ROLES`（`src/constants/constants.ts` 才是常量层）。
- 同一份“禁用列表”字段双写：`gamesConfig.ts:71-72`、`devicesConfig.ts:71-72`、`timelineConfig.ts:61-62` 都同时有 `disabledIds`/`disabledTitles` 与 `disabledKeys` 两套等价字段。
- 页面标识契约只写在注释里：`sidebarConfig.ts:6-10` 与 `MainGridLayout.astro:36-38` 声明“每页通过 `page` prop 声明自身”，`page` 与 `Layout.astro:46` 的 prop 均为 `SidebarPage` 强类型；全仓 `src/pages` 中所有 `MainGridLayout` 调用点都已传 `page`（逐文件 grep 校验），无遗漏，故不构成发现。
- 加密契约是 fail-closed 的：`src/utils/post-encryption.ts:11-17` 对 `encrypted: true` + 空密码直接抛错；`src/content.config.ts:56-59` 的 `password` 允许 `string|number` 并 `String()` 化，空串时按明文发布（作者未声明 `encrypted`），行为自洽。
- 测试缺口：feed 自动发现无 `base` 用例（`tests/site/feed.spec.ts` 全文只有默认路径）；纹理预设清单与主题模式联合均无单测，因此本文件发现 2、3 的漂移只能靠人工审查发现。
- 已知发现去重：`src/components/system/GlobalStyles.astro` 是 9 字节空文件（`---\n\n---\n`），全仓仅 `docs/atomic-structure.md:31`、`:124` 提及、零 import —— 属已知发现 20 的范畴，未重复立项。`src/components/system/UmamiRuntime.astro:140-158` 的 promise 缓存与失败后不重试属已知发现 47；该文件 document 监听无幂等守卫属已知发现 28；`Layout.astro:167-215` 首屏脚本无 try/catch 属已知发现 70。

## Coverage exceptions
无（49/49 全部读取）。标 `REVIEWED_GROUP` 的行是以多文件批量 `nl -ba` 读取的短类型/声明文件，其关键结论另以定点 `grep -n` 与 `sed -n` 复核并在 EvidenceRefs 列出具体行。
