# B-atoms

Counts: manifest 68, rows 68.

范围：`/tmp/audit-groups/B-atoms.txt`（`src/components/atoms/**` 全 68 个文本文件），基线 `923da07`。
方法：逐文件读脚本与模板；样式段按需通读或扫描可见性/焦点相关规则（详见 CSV `Method` 列与文末说明）。
已排除的既有 finding，未重复：67 IconButton 40px 触摸目标；34 `<aside role="dialog">`；35 `state_referenced_locally`（ButtonGroup/Menu/ToggleButton）；51 归档重复 key（ArchiveList:115）。

## Findings (candidate)

### A1 [必改] LoadingIndicator 的 progressbar 语义：中文名硬编码、determinate 缺 valuemin/valuemax、无 label 入口

- 位置：`src/components/atoms/feedback/LoadingIndicator.svelte:179-181`（`role="progressbar"` / `aria-label="加载中"` / 仅 `aria-valuenow`），props 定义 `:24-30`（无 `label`）。
- 问题：可访问名固定为中文且不可覆盖；determinate 分支只输出 `aria-valuenow={detProgress}`（0–1），没有 `aria-valuemin`/`aria-valuemax`。ARIA 在缺少 max 时默认 `valuemax=100`，于是 `progress=0.6` 被播报成 “0.6” 而不是 “60%”。
- 触发/影响：`siteConfig.lang` 默认 `"en"`（`src/config/siteConfig.ts:30`）；任意页面加载态（`src/components/organisms/GamesSection.svelte:176`、`MomentSection.svelte:185`、`AlbumSection.svelte:124`、`ProjectSection.svelte:188`、`CompassSection.svelte:176`、`DeviceSection.svelte:190`、`MomentGallery.svelte:202`、`comment/Giscus.astro:146`、`comment/Twikoo.astro:503`、`comment/Waline.astro:917`，共 10 处，均未传 label）→ 读屏播报 “加载中, progress bar”；determinate 用法见组件自述 `:15-16`（`<LoadingIndicator progress={0.6} />`）→ 数值被当作 0.6/100 播报，数值失真 100 倍。
- 修：增加 `label` prop 并默认取 i18n key；determinate 时 `aria-valuemin={0} aria-valuemax={100}` 且 `aria-valuenow={Math.round(detProgress*100)}`，与同目录 `ProgressIndicator.svelte:299-304` 的三属性写法对齐。
- 不修：默认英文站点的每个加载态都用中文向读屏用户播报；determinate 数值错误。
- 证据标签：`VERIFIED_STATIC`。
- verification done：读取全文件 212 行；`rg "<LoadingIndicator"` 核对全部 10 处调用无 `label`；核对 `ProgressIndicator.svelte:46` 有 `label` prop 与 `:302-304` 有完整三元组。

### A2 [该改] atoms 内 ARIA 文案硬编码（中英混用），未接 i18n

- 位置（英文硬编码）：`src/components/atoms/blog/TagBadge.astro:19`、`src/components/atoms/blog/PostMeta.astro:72`、`:97`；中文硬编码：`src/components/atoms/action/Chips.svelte:122`、`action/ButtonGroup.svelte:219`、`display/DataTable.svelte:106`、`:138`、`input/SearchBar.svelte:100`、`:113`、`input/SearchView.svelte:199`、`:211`、`input/Autocomplete.svelte:157`、`input/DatePicker.svelte:129`、`:133`、`input/DateRangePicker.svelte:143`、`:147`、`input/TimePicker.svelte:218,223,231,236,242,253,264,313,332`。
- 问题：同一原子的可访问名语言不随 `siteConfig.lang` 变化：TagBadge/PostMeta 固定英文，其余固定中文；`i18nKey.ts` 已有可用 key（如 `tagsViewAll`，`src/i18n/i18nKey.ts:298`，`en.ts:290`/`zh_CN.ts:281` 均有译值）却未使用。且 `PostMeta.astro:9-10` 已经 import 了 `i18n`/`I18nKey` 并对外暴露 `uncategorizedLabel`/`noTagsLabel` props（`:32-34`），唯独两处 `aria-label` 漏接，属遗漏而非设计取舍。
- 触发/影响：`lang: "zh_CN"` 时，`PostCard.astro:126` 渲染的每个标签链接（`TagBadge.astro:19`）读屏为 “View all posts with the X tag”，文章页元信息里的分类/标签链接（`PostMeta.astro:72`/`:97`）同样为英文；默认 `en` 时 `Chips` 的移除按钮（`:122`，input 变体）读 “移除 X”。PostCard 的消费者为 `organisms/PostCard.astro:10`。
- 修：TagBadge 直接删除 `aria-label`（可见文本 `# 名称` 已构成可访问名，`:21`），或改用 i18n；PostMeta 两处改用已 import 的 `i18n(...)`（key 形如 `tagsViewAll`，需要名称参数就加一个含占位符的 key）；中文硬编码项加 `label` prop（默认空，调用方注入 i18n），原子内部已是纯展示层不宜再引 i18n。
- 不修：双语站两种语言的 ARIA 文案互串，新增语种无法本地化；这与既有 finding 16（i18n key 放宽）不同，是硬编码绕过 i18n。
- 证据标签：`VERIFIED_STATIC`。
- verification done：`rg 'aria-label="'` + `rg 'aria-label=\{\`'` 列出全部字面量；`rg "atoms/blog/PostMeta"` 确认消费者 `molecules/PostMeta.astro:2`；`rg TagBadge` 确认 `PostCard.astro:126`。

### A3 [该改] ArchiveList 折叠分组的内容仍在无障碍树与 Tab 序列

- 位置：`src/components/atoms/blog/ArchiveList.svelte:106-113`（`use:collapse` 包裹 `<ul>`，内部 `:117` 是链接）、`:32-33`+`:49-56`（`collapsedByDefault` 默认 `"firstExpanded"`，分组数 >1 时仅首组展开）、`src/utils/motion.ts:68-73`（只设 `height: 0/auto` 与 `overflow: hidden`）；唯一生产调用方 `src/components/organisms/ArchivePanel.svelte:219-224` 未覆盖该 prop。
- 问题：折叠态仅靠高度裁剪隐藏，没有 `aria-hidden`/`inert`/`tabindex="-1"`，标题按钮已有 `aria-expanded`（`:92`）但缺 `aria-controls`。
- 触发/影响：`/archive` 存在 ≥2 个年份分组时，除第一组外全部折叠；Tab 越过分组标题后焦点继续落入高度为 0 的容器内链接（`:117`），焦点框不可见（`&__item:focus-visible` 的 outline 在 `:248-250`，被 0 高度裁掉），键盘用户“焦点消失”；读屏浏览模式仍读出全部已折叠条目，与 `aria-expanded=false` 矛盾。
- 修：`collapse` 动作在关闭时给节点加 `inert`（或 `aria-hidden="true"` + 内部可聚焦元素 `tabindex="-1"`），打开时移除；`__header` 补 `aria-controls`。
- 不修：WCAG 2.4.3/2.4.7 失败，键盘用户无法判断焦点位置。
- 证据标签：`VERIFIED_STATIC`（DOM/CSS 已核对）；真实焦点顺序未在浏览器执行 → 焦点表现 `INFERRED`。
- verification done：读取 `ArchiveList.svelte:60-96`、`:95-160`、`:225-265`；读取 `motion.ts:62-80`；`rg "collapse\(" -A18`；核对 `ArchivePanel.svelte:219-224` 的 props 列表。

### A4 [该改] Snackbar 关闭后残留 `role="status"` 文本（启用 action 时还留下不可见的可聚焦按钮）

- 位置：`src/components/atoms/overlay/Snackbar.svelte:45-53`（根节点常驻 `role="status" aria-live="polite"`，`{#if actionLabel}` 的按钮不随 `visible` 移除）、`:75-76`（关闭态 `opacity: 0` + `pointer-events: none`）、`:19-27`（`show()` 只改 message，不清旧值）、`:29-33`（`handleAction` 仅置 `visible=false`）。
- 问题：隐藏靠 opacity，不 `display:none`/`aria-hidden`/`inert`，也不清空文本；`pointer-events: none` 不影响键盘聚焦。
- 触发/影响：任意复制操作（`src/utils/copy-page-link.ts:11`、`src/utils/code-copy.ts:29`、`organisms/ArticleShare.svelte:116`、`organisms/FeedGuide.astro:212`）→ 3.5s 后提示消失但 `<div role="status">链接已复制</div>` 仍在 DOM 且对 AT 可见，读屏虚拟光标可读到“已消失”的提示。若调用方传 `action`（`src/utils/snackbar.ts:18` 支持该字段，当前产品无调用者），隐藏后的 `<button>` 仍在 Tab 序列中，焦点落到不可见按钮。
- 修：`{#if visible}` 包裹根节点（重进时重新触发 live region），或在关闭时清空 `message`/`actionLabel` 并对根节点加 `aria-hidden={!visible}`；action 按钮随 `visible` 条件渲染。
- 不修：读屏用户会遇到幽灵状态条；action 能力一旦启用即产生不可见焦点目标。
- 证据标签：`VERIFIED_STATIC`。
- verification done：读取全文件 108 行；`rg "showSnackbar\("` 核对 4 个调用方的 options（均无 `action`）；读取 `utils/snackbar.ts:1-40`。

### A5 [该改] `manifest.json` 的 `landed` 与真实引用不符，且无任何校验

- 位置：`src/components/atoms/manifest.json:399-403`（TextField `"landed": false`）、`:499-503`（Dialog `"landed": false`）、`:61-66`（FloatingToolbar `"landed": false`）；校验器 `scripts/check-manifest.mjs:14-25` 只比对 tier/source/文件存在性，从不读 `landed`。
- 问题：manifest 声明“未落地”，实际已在生产组件中引用；`landed` 字段没有消费方（除人工阅读），且无测试覆盖，漂移不会被发现。
- 触发/影响：直接引用计数（`rg -l "atoms/[a-z]+/<Name>" src --glob '!src/components/atoms/**'`）：TextField 10 个文件（`organisms/GamesSection.svelte:13`、`AnimeSection.svelte:13`、`MomentSection.svelte:12`、`AlbumSection.svelte:5`、`ProjectSection.svelte:6`、`FriendSection.svelte:5`、`PasswordGate.svelte:4`、`CompassSection.svelte:16`、`DeviceSection.svelte:11`、`content/posts/mdx-showcase.mdx:20`）；Dialog 3 个（`organisms/ArticleShare.svelte:4`、`molecules/MarkdownTableViewer.svelte:3`、`molecules/MermaidDiagramViewer.svelte:4`）；FloatingToolbar 1 个（`molecules/MermaidDiagramViewer.svelte:2`，且在 `:94`、`:155` 实际渲染）。Badge/Divider/Checkbox 仅 `content/posts/mdx-showcase.mdx`（演示稿，不计生产漂移）。
- 修：更新这三处为 `true`；并在 `check-manifest.mjs` 中加一条校验（如 `landed:true` 的条目必须能在 `src` 内找到引用），或删除 `landed` 字段避免双份真相。
- 不修：后续按 manifest 判断“可删除/未使用”会误删在用组件，审计与实现事实脱节。
- 证据标签：`VERIFIED_STATIC`。
- verification done：`jq` 导出 65 条 atoms 的 `name/landed`；对每条做引用计数；读取 `manifest.json:390-510` 与 `scripts/check-manifest.mjs:1-40`。

### A6 [可改] IconButton 在 `href` 模式下忽略 `disabled`

- 位置：`src/components/atoms/action/IconButton.svelte:97-119`（`<a>` 分支无 `disabled`/`aria-disabled`）、`:88-94`（`handleClick` 不判断 `disabled`）、`:183-186`（仅 `pointer-events: none`）。
- 问题：`disabled` 只影响 `<button>` 分支（`:133`）；链接分支只剩 CSS 变暗（`:255` 起 38% opacity）与 `pointer-events`，键盘 Enter 与读屏激活不受影响，也没有禁用语义。
- 触发/影响：`<IconButton href="/x" disabled label="…">` → 显示为禁用但可点击/可回车跳转，AT 不报 disabled。当前产品调用点无此组合（`rg` 核对：`organisms/Profile.astro:89` 传 `href` 未传 `disabled`；`CalendarView.svelte:178,198`、`MomentGallery.svelte:188,222` 只传 `disabled`），故为公开 API 的潜在缺陷。
- 修：链接分支补 `aria-disabled={disabled}`、`tabindex={disabled ? -1 : undefined}`，并在 `handleClick` 与渲染前早退。
- 不修：任何调用方按 button 语义复用该原子时，会得到一条“看起来禁用、实际可激活”的链接。
- 证据标签：`VERIFIED_STATIC`；现网影响 `INFERRED`（无触发点）。
- verification done：读取 `IconButton.svelte:60-180`；`rg "<IconButton" -A7` 检查所有调用点的 `href`/`disabled` 组合。

## Feature / lean / standards notes

- 原子规模与落地率：manifest 共 65 条 atoms 条目（68 个文件 = 65 原子 + `Icon.svelte.d.ts` + `manifest.json`，manifest 无 `Icon.svelte.d.ts` 条目），`landed:true` 31 条、`false` 34 条；`rg` 反向核对显示 34 条 `landed:false` 中仅 TextField/Dialog/FloatingToolbar 有生产引用（见 A5），其余确为未落地，属“移植但未接线”的既有成本。
- 组件可达性分层：大量无引用的 C 级原子（`input/DatePicker`、`DateRangePicker`、`TimePicker`、`SearchView`、`navigation/*`、`overlay/AlertDialog|Banner|BottomSheet`、`selection/RadioButton`、`display/DataTable|Carousel`）仍带完整交互与文案，是 ARIA 漂移（A2）的主要来源；它们同时也是后续接入时的隐藏缺陷面。
- 已核对且正确的无障碍实现（不计入 finding）：`Chips.svelte:108`/`:135` 用 `aria-pressed`，`:114`/`:140` 装饰图标 `aria-hidden`；`SplitButton.svelte:52-53` 的 `aria-haspopup="menu"` + `aria-expanded`；`ProgressIndicator.svelte:299-304`（及 `:357-362`、`:408-413`）的 progressbar 三元组；`IconButton.svelte:115`/`:137` 图标 `aria-hidden`；`TocList.astro`、`TagList.astro`、`CategoryList.astro`、`PageHeader.astro`、`TagBadge.astro`（除 A2 的文案）结构简单无脚本。
- 分页 DOM 双份不构成缺陷：`PagePagination.astro:57`（`__mobile`）与 `:93`（`__desktop`）同时渲染，但 `src/styles/pagination.styl:10-23` 用 `display: none` 互斥，被隐藏的一份不会进入 Tab/无障碍树，故只记事实不提 finding。
- 未落地但存在隐藏态可聚焦风险：`FABMenu.svelte:173`、`:251-252` 折叠项用 `opacity: 0` + `pointer-events: none`（与 A4 同型问题）；因无任何引用（`rg` 0 命中）未计入 finding。
- 样式与脚本分界清晰：所有 atoms 采用 `<style lang="stylus">` 作用域样式，无外部样式依赖；`loadingShapes.ts` 为纯数据模块（无 `if/for/function`），由 `LoadingIndicator.svelte:22` 导入。
- 测试现状：`tests/site/a11y.spec.ts:103-129` 用 axe 扫描真实页面（首页/归档/关于/文章页，仅禁用 `page-has-heading-one`，`:39`），但 axe 规则不检查“文案语种/折叠容器可聚焦/隐藏 live region”，且用例未断言 A1/A2/A3/A4 的任何属性（`rg "LoadingIndicator|ArchiveList|Snackbar|aria-label" tests/site/a11y.spec.ts` 0 命中）。该文件 `:6` 声称与 `tests/atoms/a11y.spec.ts` 互补，而该路径不存在（`fd -t f a11y tests` 仅 1 个文件）——原子层无障碍无任何独立测试。
- 配置漂移：`manifest.json` 的 `landed`、`tier`、`note` 三字段混在一个文件，只有 `tier` 被 `check-manifest.mjs:14-25` 校验，`note` 中“P2/P1”排期信息无人消费 → 与 A5 同源，属可删字段候选。

## Coverage exceptions

- `src/components/atoms/feedback/loadingShapes.ts` — `EXCLUDED_GENERATED`。原因：文件 `:2-4` 自述 “Generated from androidx.graphics.shapes (RoundedPolygon + Morph feature matching)”，3280 行纯路径表，`rg "function|if \(|for \(|while \("` 0 命中，唯一消费点 `LoadingIndicator.svelte:22`；按生成来源 + 结构（无控制流）判定，未逐行核对坐标数值。
- 说明（非排除）：CSV 中 `REVIEWED_GROUP` 的 52 个文件均已读脚本与模板全文，样式段按其是否影响可见性/焦点/命中（`opacity`、`display`、`visibility`、`pointer-events`、`outline`）逐条扫描，未逐行读完全部装饰性样式；这些行没有 `EXCLUDED`/`NOT_REVIEWED`。
