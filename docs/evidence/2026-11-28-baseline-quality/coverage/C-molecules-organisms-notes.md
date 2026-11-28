# C-molecules-organisms

Counts: manifest 83, rows 83.

## Findings (candidate)

### F1 关闭态的浮动面板仍留在 Tab 顺序与无障碍树中 [该改]
位置: src/components/organisms/DisplaySettings.svelte:261、src/components/organisms/Search.svelte:180、src/styles/main.css:73-75
问题: `.float-panel-closed` 只声明 `-translate-y-1 opacity-0 pointer-events-none`，没有 `visibility: hidden`、`inert` 或 `aria-hidden`。配色面板与搜索面板默认就带该类（DisplaySettings.svelte:261、Search.svelte:180），面板内的按钮始终在 DOM 里（DisplaySettings.svelte:269、293、366）。`pointer-events-none` 只挡鼠标，不挡键盘焦点。
触发/影响: 任意页面从顶栏按钮往后按 Tab，焦点会进入不可见的配色面板控件——屏幕上看不到焦点框，读屏仍会朗读这些控件（WCAG 2.4.3 / 4.1.2）。搜索面板同理：搜索过一次后再收起，结果链接依旧可 Tab 到。
修: 关闭态用 `inert` + `visibility: hidden`（保留 transition 时可只加 `visibility`，并在 .float-panel 打开时覆盖），由 TopAppBar.astro:142-147 的切换点同步 `aria-expanded`。
不修: 若产品认为该面板是"始终可见的工具条"，则至少要给它 `aria-hidden="true"` 并把内部控件 `tabindex="-1"`，否则键盘用户会遇到"焦点消失"。
证据标签: VERIFIED_STATIC
verification done: 读取 main.css:66-80、DisplaySettings.svelte:253-270、Search.svelte:170-185、TopAppBar.astro:135-150；对三个文件 rg `visibility|inert|aria-hidden` 于面板相关行无命中。

### F2 CategoryBar 用绝对根路径比较，非根 base 部署下首页/归档选中态全丢 [该改]
位置: src/components/organisms/CategoryBar.astro:120、125、129
问题: 客户端同步把 `pathname` 去尾斜杠后与字面量 `"/"`、`"/archive"` 比较；而 `base` 是受支持配置：src/config/siteConfig.ts 的 `base` 经 src/integration/index.ts 的 `base: siteConfig?.base ?? "/"` 注入 Astro。
触发/影响: 设 `siteConfig.base = "/blog"`，首页 pathname 为 `/blog` → 走 else 分支 `active = ""`（:132）；:164 的初始 `syncCategoryBar()` 随即在 :153 把 SSR 已经打好的 `m3-chip--selected` 全部去掉，首页 pill 无选中态；`/blog/archive/` 同理（:129 不成立，归档 pill 走不到 :151 分支）。分类筛选（:127 `category` 参数）不受影响，所以只有首页/归档两处静默失效。
修: 用 `import.meta.env.BASE_URL` 归一化后再比较（或直接与 `url("/")`、`url("/archive/")` 的 pathname 对比）。
不修: 若官方只支持根部署，则应把 `siteConfig.base` 约束为 `"/"` 并在配置注释里写明，别留下能生效却半坏的开关。
证据标签: VERIFIED_STATIC
verification done: 读取 CategoryBar.astro:104-173 全文；确认 src/integration/index.ts:404 为 `base: siteConfig?.base ?? "/"`；确认 `syncCategoryBar()` 在 :164 无条件执行。

### F3 AlbumCard.astro 是无人引用的重复实现，且嵌套 Stylus 选择器永不命中 [可改]
问题: 两件事叠加。(1) 全仓没有任何文件 import 这个 .astro 版本，相册页用 AlbumCard.svelte（AlbumSection.svelte 引用）。(2) 样式块里 `&__badges`、`&__count`、`&__protected` 的缩进位于 `&__cover-fallback` 内部，Stylus 会把 `&` 展开为父选择器，编译结果是 `.album-card__cover-fallback__badges` 之类的选择器；而标记中 badges 是 `album-card__cover-fallback` 的兄弟节点（`album-card__badges`），选择器永远匹配不到。
触发/影响: 一旦有人按 .astro 版本接线相册（或把 .svelte 换回 .astro），封面数量徽章、受保护徽章、计数样式全部丢失且无报错；当前状态是 189 行死代码与一份活代码双份维护。
修: 删除 AlbumCard.astro（推荐），或修正缩进并把 AlbumSection 切到它上面。
不修: 至少修正缩进，避免下一个人踩到"看着有样式却不生效"的坑。
证据标签: VERIFIED_STATIC
verification done: `cat -T` 逐行确认 108-133 的缩进层级（`&__badges` 比 `&__cover-fallback` 多一级）；`rg -rln "AlbumCard" src` 只命中 src/components/organisms/AlbumSection.svelte 对 `@components/molecules/AlbumCard.svelte` 的引用。

### F4 FeedGuide 推荐区块硬编码英文，绕过 i18n [可改]
位置: src/components/organisms/FeedGuide.astro:102、105、111、114
触发/影响: 站点语言设为中文（`siteConfig.lang = "zh"`）时打开 /feed 页，这一张卡片里中英混排；I18nKey 覆盖检查与语言包缺项检测都发现不了。
修: 为两段标题与两段阅读器列表新增 I18nKey 并在各语言模块补齐；如果决定品牌名不翻译，就把它们提为配置常量而不是散落在模板里。
不修: 记录为已知 i18n 缺口，后续统一补语言键。
证据标签: VERIFIED_STATIC
verification done: 逐行读取 FeedGuide.astro:1-150 与 :150-219（含脚本段），确认上述四行为纯文本节点且无 i18n 调用。

## Feature / lean / standards notes

- Swup 生命周期约定（本批的正面模式）：外壳组件（TopAppBar、SideBar、CategoryBar、BannerStage）都在 `#swup-container` 之外，脚本只在整页加载执行一次，因此统一用 `window.swup?.hooks.on("content:replace", …)` + `swup:enable` 兜底 + `window.__shirone*Bound` 全局守卫（SideBar.astro:322-323、CategoryBar.astro:164-173、BannerStage.astro:840-1015）。容器定义见 src/config/integrationsConfig.ts:89 `containers: ["main", "#toc"]`；`#toc` 在侧栏内所以每次导航被替换（MainGridLayout.astro:65 有注释说明）。
- 未关闭的重载插件：主题没有设 `reloadScripts`，而 @swup/astro 1.8.0 默认 `reloadScripts = true`（node_modules/.pnpm/@swup+astro@1.8.0/…/dist/script.js），即 SwupScriptsPlugin 常开并默认 `head: true`。这使 head 内的模块脚本在每次导航被重新插入；ESM 模块注册表会去重，因此组件脚本实际不会重复求值——但"脚本是否重跑"完全依赖这条隐含规则，没有测试守护。
- 死代码（0 importer，rg 全仓确认）：src/components/molecules/ButtonTag.astro、src/components/molecules/ButtonLink.astro、src/components/organisms/BackToTop.astro、src/components/molecules/AlbumCard.astro。前三个仅在注释/类型文件里被提到名字（src/types/fabConfig.ts、src/styles/variables.styl）。
- 生产环境残留日志：Search.svelte:118 `console.log("Pagefind status on init")`、:130 `console.log("Pagefind ready event received")`、:124（DEV 分支内，可留）；错误路径 :94/:103 用 `console.error`、:134 `console.warn`，属有意诊断。ImageWrapper.astro:64 的 `console.error` 只在 SSR 缺图时触发，算构建期诊断。
- 六份同构的筛选编排：AnimeSection / DeviceSection / GamesSection / FriendSection / MomentSection / ProjectSection 各写一遍 `query/selectedTag/phase/phaseTimers/shownCount` + URL 同步（MomentSection.svelte:38-127 为样本）。其中 URL 同步（MomentSection.svelte:102-117）在每次输入键上执行一次 `history.replaceState`；WebKit 对 replaceState 有"30 秒 100 次"节流，快速长输入会抛 SecurityError。属可延后再收口的重复，不单独立缺陷。
- DisplaySettings.svelte:132-144 的面板开启观察器在首次打开时 `disconnect()`，`panelOpened` 之后永不复位为 false；它只影响 :256 的 `styleColors` 计算是否继续执行（性能），不影响开合。
- Announcement.astro:212-217 把 `closeAnnouncement` 挂到 window 以支持 :65 的 inline `onclick="closeAnnouncement()"`（Astro 脚本是 module，不挂 window 会 ReferenceError）。当前实现正确，但这是本仓唯一依赖全局函数名的交互写法，重构时容易踩空。
- 缺失测试：仓库无组件级测试；F1（关闭态可聚焦）、F2（base 非根）、以及"页面脚本在 Swup 导航后是否重跑"这三类风险都没有自动化覆盖。

## Coverage exceptions
无。清单内 83 个文件全部为文本文件（.astro / .svelte / .ts），已逐个打开逐行阅读，无二进制、无生成产物、无 vendored 副本。
