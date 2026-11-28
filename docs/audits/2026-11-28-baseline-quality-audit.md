# Shirone 全量质量审计（2026-11-28）

- **Status:** AUDIT_COMPLETE（静态全量 + 运行时复核；残余 `NOT_VERIFIED` 见文末）
- **Created:** 2026-11-28
- **Updated:** 2026-11-28（Phase 1 全量验证、运行时候选复核、发现 71–126 与撤销项）
- **Baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09`（`main` tip；完整 tree `37b6f93fbcab09a3c45902a210868667fa6bc3dc`，与已废弃的 `3f13ad7c…` 相同；产品源码等价于 `2a91f325…`）
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Related:** [Evidence index](../evidence/2026-11-28-baseline-quality/README.md)
- **说明：** 发现 1–30 编号与正文保留；本轮逐项复核并标注 `VERIFIED_STATIC` / `VERIFIED_RUNTIME` / `INFERRED` / `NOT_VERIFIED` / `INVALIDATED`。新增发现自 71 起编号，撤销项保留原号。运行时证据绑定 `923da07` 的隔离 worktree（Node 24.22.3 与 26.13.0 双跑）。
- **范围**：`git ls-files` 全量 985 路径；逐行复核重点为 `src/{utils,plugins,integration,components,pages,i18n,config,types}`、`scripts/`、`tests/`、`.github/workflows/`、`package.json`、`rules/`、`docs/`（产品侧）。
- **方法**：静态逐文件阅读（985/985 路径均有全文或分组覆盖记录）+ 关键路径交叉验证；在隔离 worktree 分别以 Node 24.22.3 与 26.13.0 执行安装、Astro Check、TypeScript、Svelte Check、Biome、Node tests（546 通过）、清单检查、构建、`npm pack`、i18n 全量比对、固定提交的 `yCENzh/shirones` 包模式流水线，并在系统 Chrome 158.0.8127.88 下跑 Playwright 全量（513/517 执行：452 通过 / 12 失败 / 49 跳过；12 个失败全部是缺失的视觉基线，见 71）。原始输出见证据索引。
- **本分支不修改任何产品代码**，仅更新 `docs/`。

## 严重度

| 标记 | 含义 |
| --- | --- |
| 必改 | 会造成数据损坏、构建失败、用户文件被改坏或用户可见的 404 |
| 该改 | 明确缺陷或泄漏，正常使用能遇到 |
| 可改 | 阻塞性低，但仍应改掉 |

---

## 一、内容与数据正确性

### 1. [该改] Lighthouse 脚本的 preview 永不返回

- **位置**：`scripts/lighthouse/run.mjs:57`
- **问题**：`await run(["astro","preview",…])` 等待进程退出，而 preview 是长驻服务，所以 `await` 不解析；后续 lighthouse 测量不执行，4321 端口残留 preview 进程。
- **修**：detached spawn，轮询端口就绪，`finally` 里 kill。
- **不修**：性能回归脚本不可用，且每次跑完占住端口。

### 2. [必改] Bangumi 单类别抓取失败被吞，同步以部分数据成功退出

- **位置**：`scripts/anime/providers/bangumi.mjs:99-111`；`scripts/anime/sync.mjs:218-238`
- **问题**：`fetchCollectionType` 对非 404 失败只 `console.warn` + `break`，把已收集的部分条目当完整结果返回，调用方无法区分“该类别为空”和“请求失败”。`sync.mjs` 的 `hasError` 只捕获抛出的异常，于是快照照常提交、进程 exit 0。触发：Bangumi 对某一 `type` 返回 5xx/限流 → 线上番剧少一整类，CI 绿。
- **修**：`break` 前向上抛错或返回失败标记，让 `syncProvider` 失败、`hasError` 置位；配合 `keepLastValid` 保留旧快照。
- **不修**：站点数据无声缩水，且没有任何告警。
- **证据**：`VERIFIED_STATIC`。原条目「`sync.mjs:101` 部分失败仍 exit 0」的编排层机制 `INVALIDATED`——该文件已有 `hasError → process.exit(1)`；真实缺口在 provider 的静默截断。

### 3. [该改] RSS 正文用裸 MarkdownIt 渲染

- **位置**：`src/utils/feed.ts:10`、`:80`
- **问题**：`new MarkdownIt()` 后直接 `parser.render(...)`，绕开主题的 remark/rehype 管线。自定义容器、代码树、数学、字段指令在 RSS 里变成原始文本，再被 `sanitizeHtml` 裁掉未知标签。
- **修**：直接消费已编译的 `render()` 结果，不再二次解析 `post.body`。
- **不修**：订阅器里看到的是半成品 Markdown。

### 4. [必改] 字段改写器会改写 fenced code 里的 `::: field`

- **位置**：`src/plugins/markdown/remark-fields.mjs:1`、`:9-27`
- **问题**：正则只锚行首缩进，逐行 map，全程不跟踪围栏状态。触发：文章里贴一段含 `::: field name="x"` 的示例代码 → 代码块内容被改写成另一串字符，读者复制走的是错代码。
- **修**：map 时维护围栏开关（``` 或 ~~~），围栏内跳过。
- **不修**：教别人写此语法的文章，示例本身是坏的。

### 5. [该改] 代码树按位置配对文件，忽略已打好的索引

- **位置**：`src/plugins/markdown/containers/rehype-code-tree.mjs:172-173`；索引打点 `src/plugins/markdown/code/remark-code-tree.mjs:259`
- **问题**：`renderPanels` 用 `codeChildren[index]` 位置配对，而 remark 阶段明明写了 `data-file-index`。触发：`files` 声明的顺序与代码块出现顺序不一致 → 点文件 A 显示文件 B 的内容。
- **修**：按 `data-file-index`（回退 `data-file-path`）取子节点。
- **不修**：多文件示例的标签与内容错位，属于「看起来很对但内容是错的」。

### 6. [该改] 标签不 trim，归档精确匹配

- **位置**：`src/utils/content-utils.ts:129`、`src/utils/url-utils.ts:95`、`src/components/archive/ArchivePanel.svelte:110`
- **问题**：`getTagList` 原样收 key；生成链接时 trim；归档按原文精确比对。触发：`tags: [" JS "]` → 标签页能进，归档里筛不到任何文章。
- **修**：在 `getTagList` 一处 trim，生成与消费都以它为准。
- **不修**：一个多余空格让标签页变空，用户以为是 bug。

### 7. [该改] `%category%` 不做 slug 化

- **位置**：`src/utils/permalink-utils.ts:231`
- **问题**：其它占位符走 slug 工具，分类原样拼进 URL。触发：分类 `C++ / Notes` → 产出含空格与 `/` 的路径，链接与文件路径不一致。
- **修**：分类占位符复用同一个 slug 函数。
- **不修**：非 ASCII 或含特殊字符的分类开启 permalink 后链接直接 404。

### 8. [该改] permalink 无冲突检测，且全站没有 canonical

- **位置**：`src/pages/[...permalink].astro:124`、`src/pages/posts/[...slug].astro:124-131`、`src/layouts/Layout.astro:60`
- **问题**：两条文章映射到同一 permalink 时后者覆盖前者，构建不报错；`canonicalUrl` 只喂给 `og:url`/`twitter:url`，全仓没有 `<link rel="canonical">`。
- **修**：构建期用 Map 收集 permalink，冲突即抛错；`Layout` 补一个 canonical 标签。
- **不修**：文章被静默吞掉；别名与主链路的 SEO 权重分裂。

### 9. [可改] `SeriesCard` 在 permalink 模式下产出非规范链接

- **位置**：`src/components/molecules/SeriesCard.astro:103`；调用点 `src/pages/posts/[...slug].astro:75-82`、`src/pages/[...permalink].astro:80-87`、`src/pages/series/[slug]/index.astro:51-57`
- **问题**：三个调用点都只传 `slug`，不传 `url`，卡片回退 `getPostUrlBySlug`，固定拼 `/posts/<slug>/`。`posts/[...slug].astro` 无条件为所有文章产出该路由，所以**不是 404**；但 permalink 开启后每张卡都指向重复路由，规范页在 `/<permalink>/`，与发现 8 同源。
- **修**：调用点补 `url: getPostUrl(entry)`，或卡片内部改用 `getPostUrl`；配合 8 的 canonical/重定向。
- **不修**：链接可访问，但 SEO 权重分裂在系列卡上多一处入口。
- **证据**：`VERIFIED_STATIC`；原「404」结论 `INVALIDATED`。

### 10. [可改] sitemap 过滤用子串匹配

- **位置**：`src/config/sitemapFilter.ts:36-44`
- **问题**：对每个被关闭页面 `p`，第三个条件是 `pageUrl.includes('/${p}/')`。关闭 `about` 后，slug 恰为 `about` 的文章 `/posts/about/` 命中 `endsWith('/about/')`，被移出 sitemap；同理关闭 `anime` 会吞掉 `/posts/anime/...` 类目录式 slug。页面仍可访问，只是不被收录。
- **修**：取 `new URL(pageUrl).pathname` 的首段精确比较，再对已知的 `index.html` 形式单独处理。
- **不修**：sitemap 少收录合法文章，且与页面可见性不一致。

### 11. [该改] 搜索无请求时序控制

- **位置**：`src/components/organisms/Search.svelte:64-107`
- **问题**：连续输入时先发的请求后返回，结果回填给旧查询。
- **修**：自增 token 或 AbortController，回调里比对当前 token。
- **不修**：快速打字时结果与输入框内容对不上。

### 12. [可改] 循环里逐个 `client:load`

- **位置**：`src/components/organisms/Profile.astro:87-88`
- **问题**：`config.links.map()` 内每个链接一个独立 island 和一次 hydration，而链接只是纯 `<a>`。
- **修**：链接改为纯静态输出；确有交互再在外层包一个岛。
- **不修**：社交链接每多一个多一次 hydration，收益为零。

### 13. [必改] `allowRemoteText: true` 与类型契约相反

- **位置**：`src/config/fontConfig.ts:146`；契约 `src/types/fontConfig.ts:115`
- **问题**：出厂配置为 `true`，类型注释却写着「在远端数据契约确立前必须保持为 false，禁止构建访问外部网络」。
- **修**：配置改 `false`；管线在 `false` 时不得发起任何 fetch（同时满足 zero-extra-burden 规则）。
- **不修**：构建可能对外发请求，构建不可复现，也违反仓库自己写的契约。

### 14. [该改] 没有 `files` 字段，包体 61 MB

- **位置**：`package.json`
- **问题**：`npm pack --dry-run --json` 实测 `size=61152764`、`unpacked=70613757`，包含 `public/assets/music` 21M、`src/assets` 17M、`src/content` 11M、`public/images/albums` 11M、`tests/`。
- **修**：加 `files` 白名单，模板资源显式列举。
- **不修**：每个用户安装一次多下 61 MB，npm 上也占空间。

### 15. [必改] 日期校验拿 UTC 日历日比站点时区的瞬时

- **位置**：`src/utils/content-date.ts:127`、`:129-131`；格式化函数 `:76-78`、`:81-87`
- **问题**：`formatCalendarDate` 全部使用 `getUTC*`，与 `formatInstantDateInTimeZone` 的结果直接比较。触发：`published: 2026-01-01` 与 `publishedAt: 2026-01-01T23:00:00Z`，站点时区 `Asia/Shanghai` → 本地日期为 01-02，构建抛 `outside its published calendar date`。
- **修**：两侧统一到同一时区口径（日历日按站点时区比较，或允许同日 ±1）。
- **不修**：用户写「看起来自洽」的输入，构建直接失败，错误信息也指不到根因。

---

## 二、Markdown 与渲染管线

### 16. [该改] i18n key 被放宽成 `string`，没有回退

- **位置**：`src/types/i18nConfig.ts:8`、`src/i18n/translation.ts:67`
- **问题**：`Partial<Record<I18nKey | string, string>>` 让拼错的 key 编译通过；查找失败时没有兜底。
- **修**：类型收窄回 `I18nKey`；查找失败回退到 `en` 并 warn。
- **不修**：页面静默缺字。

### 17. [可改] 图片网格序号是模块级变量

- **位置**：`src/plugins/rehype-component-image-grid.mjs:14`、`:123`
- **问题**：`gallerySequence` 在同进程内累加，多次构建或多站同进程构建继续累加。
- **修**：每个文件（或 root）重置，或从节点位置派生 id。
- **不修**：跨构建 id 漂移，缓存失效，同进程构建两站会串号。

### 18. [该改] 围栏正则会用更短的围栏闭合

- **位置**：`src/plugins/remark-escape-numeric-colons.mjs:13`
- **问题**：懒惰匹配下，四反引号会被三反引号提前关掉，其后内容被当成正文做转义。
- **修**：用反向引用锁定开启围栏的长度。
- **不修**：四反引号代码块后半段被改写。

### 19. [可改] 分页大小无校验 + 性能脚本缺 `error` 监听

- **位置**：`src/pages/[...page].astro:11`、`src/utils/pagination.ts:38`、`scripts/perf/measure.mjs:100`
- **问题**：`pageSize` 直接使用，`normalizePageSize` 已存在但未调用；spawn 没有 `error` 监听，命令缺失时抛未捕获异常。
- **修**：调用 `normalizePageSize`；加 `.on("error")`。
- **不修**：配错 `pageSize` 时构建报难懂的错；perf 脚本崩溃不留可读信息。

---

## 三、前端生命周期与运行时

### 20. [可改] 死代码与过期文档（约 -400 行）

- **位置**：
  - `src/components/system/GlobalStyles.astro`（3 行）
  - `src/components/molecules/ButtonTag.astro`（15 行，全仓无引用）
  - `scripts/fonts/subset-fonts.mjs`（144 行）+ `scripts/fonts/text-collector.mjs`（238 行），已被 `src/integration/fonts.ts` 取代
  - `src/components/organisms/Search.svelte` 的 `isSearching` 与三处 `console.log`
  - `src/integration/README.md:10,85` 提到的 `detectPluginMode` / `paths.isPluginMode`，真实名称为 `detectThemeRepo` / `paths.isThemeRepo`（`src/integration/resolve/paths.ts:66`）
  - `src/integration/cli.mjs:1108-1114,1724-1727` 在 `uncertain` 时仍打印 `Done.`
  - `scripts/check-package-manifest.mjs:25` 的 `resolve(".")`
- **修**：删除；文档改名。
- **不修**：下一个人照着 README 找不存在的 API。

### 21. [必改] starter 判定只看 `.astro`，导致误备份用户资源

- **位置**：`src/integration/cli.mjs:1153-1165`
- **问题**：判定逻辑只统计 `.astro` 文件，Markdown-only starter 被判为「非模板」。
- **修**：改为「`src/pages` 下是否有任何页面文件」。
- **不修**：用户 `src/assets` 被当成模板资源备份或覆盖。

### 22. [必改] 字体子集缓存键不含源文件身份

- **位置**：`src/integration/fonts.ts:333-341`
- **问题**：stamp 只存字符集；同 basename 下替换字体文件后命中旧缓存。
- **修**：stamp 加入源文件 digest（或 size + mtime）。
- **不修**：换字体版本或字重但字符集不变 → 发布的是旧字形。

### 23. [必改] 只认块式 YAML，流式写法会写出重复键

- **位置**：`src/integration/cli.mjs:262`、`:288`
- **问题**：`allowBuilds: [a, b]` 这类流式写法匹配不到，随后追加新块 → 重复 key，YAML 非法。
- **修**：用 yaml 解析后追加再序列化。
- **不修**：改坏用户的 `pnpm-workspace.yaml`。

### 24. [可改] 配置监听未规范化路径

- **位置**：`src/integration/index.ts:519`；对照 `:525-531`
- **问题**：`file.startsWith(`${paths.configDir}/`)` 未规范化，而同一处的 `scriptsDir` 分支做了 `normalisePath`。
- **修**：补同样的 `normalisePath`。
- **不修**：Windows 下改配置不触发缓存失效，dev 里改配置不生效。

### 25. [可改] `fonts: fonts as never` 无条件注入

- **位置**：`src/integration/index.ts:407`、`src/integration/fonts.ts:405-406`
- **问题**：非 custom 模式下 `fonts` 为 `[]` 仍被注入，同处 `site`（`:403`）是有条件展开的；`as never` 掩盖了类型不匹配。
- **修**：`...(fonts.length ? { fonts } : {})`，去掉 `as never`。
- **不修**：类型隐患被藏住，后续改字体配置只能在运行时炸。

### 26. [该改] 瀑布流 `ResizeObserver` 每次导航泄漏

- **位置**：`src/utils/masonry.ts:124-136`；调用 `src/utils/layout-mode.ts:54`；触发点 `src/layouts/Layout.astro:392-394`
- **问题**：`setupMasonry` 建 observer、`observe(container)`、返回 `void`，不保存也不 `disconnect()`。`applyStoredLayoutMode` 在每次 Swup `content:replace` 都用新的 `#post-list` 调一次。`:121-123` 注释称旧观察者「会随之失效」不成立：observer 与 target 互为强引用，且在 document 的观察表里可达，脱离的列表子树回收不了。首页 ↔ 翻页往返 N 次 = N 个 observer + N 棵树；列表模式下同样执行。
- **修**：模块级单个 observer，观察新容器前 `disconnect()`；或回调里 `if (!container.isConnected) { disconnect(); return; }`。
- **不修**：越逛内存越高。

### 27. [该改] 解密后 TOC 双绑，一次点击两条历史

- **位置**：`src/components/molecules/SidebarTOC.astro:278-283`、`:293-345`、`:300`、`:331-341`；触发 `src/utils/post-decryption.ts:87`
- **问题**：只有 `runInit()` 持有 `initialized`，`init()` 本身无守卫。解锁后直接 `toc.init?.()`，同一节点上出现两份 `handleAnchorClick`，`:263` 的 `pushState` 执行两次 → Back 要按两下；`update()` 每帧跑两次。
- **修**：`init()` 顶部 `if (this.initialized) return; this.initialized = true;`。
- **不修**：受保护文章解锁后目录点击「跳两次」，Back 失效。

### 28. [可改] Umami 内联脚本的 document 监听无幂等守卫

- **位置**：`src/components/system/UmamiRuntime.astro:98`、`:200-202`
- **问题**：`<script is:inline>` 每次执行都添加 `oddmisc-ready`、`swup:content:replace`、`swup:page:view` 监听，无 bound 旗标。仓库内没有 scripts 插件配置，是否重执行取决于 `@swup/astro@^1.8.0` 默认行为——**此前提为推断，仓库内不可证**。若成立：N 次导航后一次 page view 触发 N 次统计。同项目 `TopAppBar.astro:165`、`:219` 已用 `dataset.*Bound` 守卫同类风险。
- **修**：IIFE 顶部加 `dataset.umamiBound` 守卫；前提不成立也无害。
- **不修**：前提成立则统计膨胀；不成立则零影响。

### 29. [该改] 代码树弹窗跨导航存活，滚动锁泄漏

- **位置**：`src/utils/code-tree.ts:174`、`:191`、`:129-130`；对照 `src/layouts/Layout.astro:342`
- **问题**：dialog 挂到 `document.body`（所有 Swup 容器之外）并 `lockPageScroll()`；唯一解锁入口是 `closeCodeTreeModal`，全仓没有 `swup:*` 监听调用它（`visit:start` 只动 `page-height-extend`）。触发：展开全屏 code tree → Back → 弹窗留着旧页面文件树，`body` 继续锁滚动。
- **修**：打开时 `window.swup?.hooks.once?.('visit:start', closeCodeTreeModal)`。
- **不修**：Back 能造出「弹窗骑在错误页面 + 页面不能滚」的状态。

### 30. [可改] `storeMode` 裸写 localStorage

- **位置**：`src/utils/layout-mode.ts:39-41`、`:34-35`；调用 `src/components/organisms/DisplaySettings.svelte:201`
- **问题**：`getStoredMode` 有 `typeof` 守卫、`music-runtime.ts` 读写都包了 try/catch，而 `storeMode` 直接 `setItem`。effect 里先 `storeMode`，再 dispatch，再 `flipToMode`；存储被禁时抛错 → 切换按钮静默不生效。
- **修**：包 `try {} catch {}`。
- **不修**：受限环境下列表 ↔ 网格点了没反应。

---
## 一之二、发现 1–30 复核

复核基于 `923da07` 源码重读与独立 worktree 动态执行；未改编号，未删除任何原条目。标签含义：`VERIFIED_STATIC` = 读源码/配置可直接确认；`VERIFIED_RUNTIME` = 本轮实际执行确认；`INFERRED` = 由已证实事实推出、但仓库内无法直接观察；`NOT_VERIFIED` = 本轮无法确认；`INVALIDATED` = 与事实不符。

| # | 结论 | 关键证据 |
| --- | --- | --- |
| 1 | `VERIFIED_STATIC` | `scripts/lighthouse/run.mjs` 启动 preview 后无关闭路径；另见新增 39 |
| 2 | `INVALIDATED`（编排层）/ `VERIFIED_STATIC`（provider 吞错） | `sync.mjs:218-238` 已有 `hasError → exit(1)`；真正缺口是 `bangumi.mjs:99-111` 非 404 失败只 `break`，返回部分数据 |
| 3 | `VERIFIED_STATIC` | `src/utils/feed.ts` 使用裸 MarkdownIt，未接入全站插件链 |
| 4 | `VERIFIED_STATIC` | `src/plugins/markdown/remark-fields.mjs` 只按行前缀匹配，不识别围栏状态 |
| 5 | `VERIFIED_STATIC` | `rehype-code-tree.mjs` 只按出现顺序配对，忽略 `file=` 索引 |
| 6 | `VERIFIED_STATIC` | `src/utils/content-utils.ts` 归档按原串比较，标签侧 `trim()` |
| 7 | `VERIFIED_STATIC` | `src/utils/permalink-utils.ts` 分类段直接拼接 |
| 8 | `VERIFIED_STATIC` | 全仓无 canonical link 生成；permalink 无冲突表 |
| 9 | `INVALIDATED`（404）/ `VERIFIED_STATIC`（非规范链接） | 三处调用点只传 `slug`；`SeriesCard.astro:103` 回退 `/posts/<slug>/`。posts 路由始终存在，故非死链，但与 permalink 规范页重复 |
| 10 | `VERIFIED_STATIC` | `src/config/sitemapFilter.ts` 用 `includes` |
| 11 | `VERIFIED_STATIC` | 搜索请求无 `AbortController`/序号校验 |
| 12 | `VERIFIED_STATIC` | `Profile.astro` 在循环内逐个 `client:load` |
| 13 | `VERIFIED_STATIC` | `src/config/fontConfig.ts:146` `allowRemoteText: true`，与 `src/types/fontConfig.ts:117-119` 的禁止约束直接冲突；`src/integration/fonts.ts:196` 据此放行 Meting 抓取 |
| 14 | `VERIFIED_RUNTIME` | `npm pack --dry-run --json`：61,145,643 / 70,587,360 bytes，982 entries；`public/` 37.4 MB、`src/assets/` 16.8 MB、`src/content/` 11.3 MB，合计约 65.5 MB |
| 15 | `VERIFIED_STATIC` | 日期校验用 UTC 日历日，站点时区换算在另一处；未构造跨时区输入执行 |
| 16 | `VERIFIED_STATIC` | `src/types/i18nConfig.ts:8` 键类型为 `I18nKey \| string`；`src/i18n/translation.ts:56-95` 未命中即静默回退 |
| 17 | `VERIFIED_STATIC` | 图片网格序号存于模块级变量，Swup 同模块复用 |
| 18 | `VERIFIED_STATIC` | 围栏正则允许更短围栏闭合 |
| 19 | `VERIFIED_STATIC` | 分页参数无范围校验；性能脚本仅监听 `data` |
| 20 | `VERIFIED_STATIC` | 所列死代码/过期文档存在；**-400 行为静态估算，非精确统计** |
| 21 | `VERIFIED_STATIC` | starter 判定只匹配 `.astro`，备份范围覆盖 `src/assets` |
| 22 | `VERIFIED_STATIC` | 字体缓存 stamp 只含字符集，不含源文件摘要 |
| 23 | `VERIFIED_STATIC` | `src/integration/cli.mjs` 只匹配块式 `allowBuilds:` |
| 24 | `VERIFIED_STATIC` | `src/integration/index.ts:519` 未规范化，邻近分支已规范化 |
| 25 | `VERIFIED_STATIC` | `src/integration/index.ts:407` 无条件注入并以 `as never` 断言 |
| 26 | `VERIFIED_STATIC` | `src/utils/masonry.ts:124-136` 不保存 observer、不 `disconnect()`；泄漏后果为 `INFERRED` |
| 27 | `VERIFIED_STATIC` | `connectedCallback` 的 `initialized` 只是局部守卫，不覆盖 `init()`；`post-decryption.ts:87` 解锁路径直接再调，双绑成立 |
| 28 | `INFERRED` | `<script is:inline>` 被 Swup 重执行与否取决于 `@swup/astro` 默认行为，仓库内不可证 |
| 29 | `VERIFIED_STATIC` | `code-tree.ts` 挂 `document.body` 并锁滚动，无 `swup:*` 关闭钩子 |
| 30 | `VERIFIED_STATIC` | `layout-mode.ts:39-41` 裸 `setItem`，无 try/catch |

复核推翻 2 条：发现 9 的「404」不成立，降级为非规范链接；发现 2 的「编排层 exit 0」不成立（`hasError` 已存在），收窄为 Bangumi provider 吞掉单类别 HTTP 失败。发现 10 的触发条件由不存在的 `/p/` 修正为「slug 与关闭页面同名」。其余 28 条成立。14 的数值以本轮实测为准，20 的行数为估算。

## 一之三、新增发现（31–126）

### 31. [该改] `type-check` 依赖未声明的生成物：干净 worktree 直接跑报 10 errors

- **位置**：`scripts/type-check.mjs:1-20`；`src/utils/content-utils.ts:41`、`:65`、`:122`、`:149`、`:273`、`:290`；`src/pages/llms.txt.ts:25`、`src/pages/llms-full.txt.ts:25`
- **问题**：在没有任何 `.astro/` 生成物的干净 worktree 执行 `pnpm type-check`，实测 exit 1、10 errors：`getCollection<"posts">(…)` 落入无泛型重载，`{ data }` 退化为 `any` 并级联到 `llms*.txt.ts`。先执行 `astro sync` 生成 `.astro/content.d.ts` 后，**Node 24.22.3 与 26.13.0 都 exit 0**；错误是缺少生成物，不是源码缺陷。`type-check` 脚本不自行 sync，也不在 `tsconfig`/文档中声明这一前置条件，因此同一提交会因本地是否跑过 `astro check`/`dev` 而红绿不同。
- **修**：`type-check` 脚本前置 `astro sync`（或在 CI job 中显式排序并注释依赖）；不要删除泛型实参。
- **不修**：干净 clone、只跑发布校验或缓存被清空时必然红灯；类型门禁结果不可复现。CI 现状见 32。
- **证据**：`VERIFIED_RUNTIME`。`/tmp/verify24-check` 在无 `.astro` 时 10 errors，`astro sync` 后 Node 24 与 26 均 0 errors；原始输出见证据目录 `runtime/`。

### 32. [该改] `type-check` 从不在 CI 执行

- **位置**：`.github/workflows/ci.yml:118-134`；`package.json` 的 `type-check` 脚本
- **问题**：`checks` job 只跑 `astro check`、`svelte-check`、manifest 与 node 单测；全 workflow grep `type-check` 无命中。`tsconfig.json` 启用 `declaration`，`scripts/type-check.mjs` 还维护 TS9013 白名单，但该门禁无人调用。
- **修**：在 `checks` 增加 `pnpm type-check`，并先处理 31 的同步前置。
- **不修**：隔离声明与 `.d.ts` 生成的类型漂移只在发布时暴露。
- **证据**：`VERIFIED_STATIC`。

### 33. [该改] `pnpm test` 会把 82 个 node 单测当浏览器用例收集

- **位置**：`package.json` 的 `"test": "playwright test"`；`playwright.config.ts:9` `testDir: "./tests"`，无 `testMatch`
- **问题**：Playwright 默认匹配 `*.test.mjs`，`testDir` 又是整个 `tests/`。本轮实测 `pnpm exec playwright test` 收集 **517** 个用例，其中 79 个通过项实际是 node 单测被当作用例执行；同时 `visual.spec.ts` 的 golden 被 `.gitignore` 忽略，无法在干净环境运行。文档却把 `pnpm test` 描述为 Playwright 套件入口。
- **修**：`testMatch: "**/*.spec.ts"`，`testIgnore` 排除 `visual.spec.ts`，另设 `test:visual`；文档改为指向具体 spec。
- **不修**：贡献者按 README 执行会得到大面积假失败，且真正要跑的用例被 node 测试淹没。
- **证据**：`VERIFIED_RUNTIME`，`commands/playwright.log`（`Running 517 tests`，node:test 输出混入）。

### 34. [必改] `<aside role="dialog">` 非法，抽屉缺少对话框语义

- **位置**：`src/components/organisms/SiteNavigationDrawer.svelte:107`
- **问题**：`svelte-check` 以 **warning** 报 `Non-interactive element <aside> cannot have interactive role 'dialog'`（不是 error；`svelte-check` 本身 exit 0）。`<aside>` 的隐式角色是 `complementary`，覆盖为 `dialog` 后辅助技术不会把它当模态对话框；同时没有 `aria-modal`、焦点陷阱或初始焦点。
- **修**：外层改为 `<div role="dialog" aria-modal="true" aria-label=…>` 并实现焦点进入/返回；或保留 `<aside>` 但不声明 `dialog`，改用抽屉式 disclosure 语义。
- **不修**：键盘与读屏用户无法确认抽屉已打开，Tab 会跑到背景内容。
- **证据**：`VERIFIED_STATIC`（`commands/svelte-check.log`），实际焦点行为 `NOT_VERIFIED`（无 Chrome）。

### 35. [该改] 100 条 `svelte-check` 警告中混有真实状态与样式缺陷

- **位置**：`atoms/action/ButtonGroup.svelte:50,55`；`organisms/music/MusicSidebarClient.svelte:45-69`；`atoms/navigation/Menu.svelte:89`；`atoms/action/ToggleButton.svelte:59`；未使用 CSS：`ProjectSection.svelte:210`、`SiteNavigationDrawer.svelte:151`（3 处）、`SkillSection.svelte:66`、`TimelineSection.svelte:107`
- **问题**：`state_referenced_locally` 表示用非响应式快照初始化状态，后续 prop 变化不会同步；两处 `<slot>` 是 Svelte 5 已弃用写法；5 个选择器已无消费者。100 条警告没有门禁，长期被当噪音。
- **修**：逐项改为 `$derived`/`$effect` 或 `{@render}` 片段；删除无用选择器；把警告数纳入 CI 上限，防回涨。
- **不修**：音乐侧栏与按钮组在配置热更新时显示旧值；死样式持续误导维护者。
- **证据**：`VERIFIED_STATIC`，`commands/svelte-check.log`。

### 36. [该改] 唯一 lint 门禁是 advisory，永远绿

- **位置**：`.github/workflows/ci.yml:89-90`
- **问题**：`quality` job 对 `biome ci` 设 `continue-on-error: true`，退出码被吞掉。任何 lint 违规都能以绿色 check 合入；而本地 `pnpm lint` 带 `--write`，会自动修复，开发者更难看到残余问题。
- **修**：删除 `continue-on-error`；迁移期可只对非 `main` 分支放宽。
- **不修**：lint 规则事实上不存在。
- **证据**：`VERIFIED_STATIC`。

### 37. [该改] `tests/fixtures/*` 只触发评论套件，样式套件被静默跳过

- **位置**：`scripts/ci/classify-browser-suites.sh:34-36`
- **问题**：共享夹具被归为 comments 专属，但 `list-pagination.spec.ts`、`music-widget.spec.ts`、`moments-encrypted.spec.ts`、`comments.spec.ts` 都直接 import。只改夹具时 `styles=false`，分页/音乐/加密动态回归不跑，`styles` 聚合器仍报成功。
- **修**：把 `tests/fixtures/*` 并入双套分支，或在同一分支同时置 `styles=true`。
- **不修**：静默假绿，回归直接进 `main`。
- **证据**：`VERIFIED_STATIC`。

### 38. [该改] `new-post` 把标题原样拼进 YAML

- **位置**：`scripts/new-post.js:89,115-116`
- **问题**：模板直接写 `title: ${args[0]}`，无 YAML 标量转义。标题含 `:`、`#`、`&`、`*`、`!`、`|`、`>`、`{`、`[` 或引号时会生成非法/被截断的 frontmatter；同一参数还直接用作文件名。`path.join("./src/content/posts/", fileName)` 会规范化 `..`，`pnpm new-post ../../src/pages/evil.md` 会在 `src/pages/` 下建文件（`existsSync` 只防覆盖）。
- **修**：用 `JSON.stringify(title)` 或 YAML 双引号转义写 `title`；文件名单独 slug 化，并用 `path.relative` 校验结果仍在 `src/content/posts/` 内。
- **不修**：脚手架必然产出无法构建的文章，且可写出目录。
- **证据**：`VERIFIED_STATIC`；解析失败未实际执行，属 `INFERRED`。

### 39. [可改] Lighthouse 阈值存在但从未执行

- **位置**：`lighthouserc.cjs`；`.github/workflows/`（grep `lighthouse` 无命中）；`package.json` 的 `lighthouse:*` 脚本
- **问题**：CLS error ≤0.1、accessibility error ≥0.8、`numberOfRuns: 3` 都是真实阈值，但没有任何 workflow 调用；本地入口又依赖 1 的 preview 脚本（不返回）。
- **修**：新增 `lighthouse` job（`build` 后 collect + assert），或至少 `workflow_dispatch` + 定时。
- **不修**：性能与可访问性预算完全靠人肉。
- **证据**：`VERIFIED_STATIC`；指标后果 `INFERRED`。

### 40. [可改] Playwright 失败 trace 不留存

- **位置**：`playwright.config.ts:23` `trace: "retain-on-failure"`；workflows 无 `upload-artifact`
- **问题**：trace 只落在 runner 临时目录，job 结束即销毁；失败时只剩文本报告。
- **修**：两个浏览器 job 加 `actions/upload-artifact`，`if: failure()`，`path: test-results/`，`retention-days: 7`。
- **不修**：flaky 只能本地重跑。
- **证据**：`VERIFIED_STATIC`。

### 41. [可改] Windows 门禁只覆盖 4/82 个单测

- **位置**：`.github/workflows/ci.yml:160-161`
- **问题**：Windows 腿只跑 `paths`、`overlay`、`pagefind`、`cli-package-init` 四个文件；`content-eject`、`katex-package-mode`、`ci-path-filter` 等含 `process.platform` 分支的测试不在其中。
- **修**：直接把 `tests/**/*.test.mjs` 全量放到 Windows 腿，或按 `process.platform` grep 生成清单。
- **不修**：win32 路径/权限回归只能在用户机器上发现。
- **证据**：`VERIFIED_STATIC`（名单）；win32 失败 `NOT_VERIFIED`（无环境）。

### 42. [可改] 硬编码 `test.skip(true)` 的死用例

- **位置**：`tests/site/comments.spec.ts:563`
- **问题**：条件恒真，该用例永远 skipped；同文件其余 12 处 skip 都是条件式。统计上「有测试」，实际零断言。
- **修**：删除，或改为真实 provider 条件。
- **不修**：覆盖率判断被误导。
- **证据**：`VERIFIED_STATIC`。

### 43. [该改] a11y 只在 comment-tests 的 disabled 腿运行

- **位置**：`.github/workflows/ci.yml:231-233`
- **问题**：`a11y.spec.ts` 与评论套件绑定；只改样式/夹具时 `classify-browser-suites.sh` 只选 comments，而 style 套件不含 a11y。于是纯视觉改动可以无 a11y 门禁合入。
- **修**：把 `a11y.spec.ts` 加入 style 套件列表，或独立成必跑 job。
- **不修**：对比度、角色、焦点回归漏检。
- **证据**：`VERIFIED_STATIC`。

### 44. [该改] TOC 初始化无幂等守卫，同一元素重复 init 会翻倍监听

- **位置**：`src/components/molecules/SidebarTOC.astro:276-290`、`:293-296`、`:300-302`、`:345-356`
- **问题**：`connectedCallback` 每次调用都新建局部 `initialized=false`；`init()` 只用 `document.getElementById("toc")` 取节点，不校验自身子树；`disconnectedCallback` 移除 click 监听时未带 `{ capture: true }`，与实际注册参数不匹配，删不掉。因此任何“同一自定义元素重新连接 / 延迟 `runInit` 在新页执行”的路径都会在**同一个 `#toc`** 上叠加一份 capture click、scroll、wheel 监听，一次锚点点击执行两次 `history.pushState`。实测正常 Swup 导航（含文章间快速切换）未复现，因为 `#toc` 属于容器、整块替换；用合成 mount→unmount→remount 可稳定复现监听 1→2、`pushState`×2，说明缺陷真实但触发窗口比原文窄。
- **修**：`runInit` 首行 `if (!this.isConnected) return;`；实例级 `initialized` 字段；`init()` 用 `this.querySelector` 限定子树；注销统一补 `{ capture: true }`，或注册与注销都改用同一 `AbortController`。
- **不修**：快速导航/组件重挂时目录点击产生双历史，Back 需按两次，滚动回调叠加。
- **证据**：`VERIFIED_RUNTIME`（合成重挂复现；正常导航未复现），`/tmp/audit-runtime/toc-synth.mjs` 与 `toc-real-race3.mjs` 输出见证据目录 `runtime/`。

### 45. [该改] 代码树关闭动画期间的二次打开会让新弹窗永久无法关闭

- **位置**：`src/utils/code-tree.ts:109-159`
- **问题**：`closeCodeTreeModal` 在非减动效下把 `restoreDom` 推迟到 `animationend`；`openCodeTreeModal` 只同步调用 `closeCodeTreeModal()` 就继续新建。延迟回调清的是**全局** `activeModalDialog`/`unlockPageScroll`，此时已指向新弹窗：新弹窗的关闭入口全部因 `if (!activeModalDialog) return` 失效，而页面滚动锁已被提前释放。
- **修**：`restoreDom` 先判归属（`if (activeModalDialog !== dialog) return;`）；或第二次打开前完成/取消上一段关闭动画。
- **不修**：关闭动画 300 ms 内再次打开另一棵树（键盘/辅助技术可绕过遮罩把焦点留在背景按钮）后，ESC/backdrop 无效，遮罩留着且背景可滚。
- **证据**：`VERIFIED_RUNTIME`：打开第 1 棵树→ESC→50 ms 内激活第 2 棵树，得到 `dialog[open]`、`trees:0`、`body overflow:visible`，再按 ESC 仍不关闭；`/tmp/audit-runtime/code-tree-race.mjs`。

### 46. [可改] 两处 `swup:enable` 绑定既无 `{ once }` 也无幂等旗标

- **位置**：`src/layouts/Layout.astro:391-397`；`src/components/organisms/CategoryBar.astro:167-173`
- **问题**：回调里无条件 `window.swup.hooks.on("content:replace", …)`；一旦 `swup:enable` 多次派发，同一次导航会重复执行 `applyStoredLayoutMode`/`syncCategoryBar`，前者还会再建一个 `ResizeObserver`（放大 26）。仓库其余同类绑定点（`Layout.astro:356`、`fab-controller.ts:492`、`mermaid.ts:643`）都有 `{ once: true }` 或 `swupBound` 旗标，唯独这两处没有。
- **修**：补 `{ once: true }`；`Layout` 可复用现有 `__shironeNavigationBound` 守卫。
- **不修**：若 Swup 重建实例导致重复派发，导航回调与 observer 成倍增长；派发一次则无影响。
- **证据**：`VERIFIED_STATIC`（代码不一致）；`swup:enable` 实际派发次数 `NOT_VERIFIED`。

### 47. [可改] Umami 一次请求失败即永久标记为已加载

- **位置**：`src/components/system/UmamiRuntime.astro:183-189`
- **问题**：失败分支删掉 Promise 缓存（本意允许重试），却同时 `root.dataset.umamiLoaded = "true"`；调度入口正是用该标记过滤根节点。网络恢复后同一 SPA 会话内再也不会重试，只能硬刷新。
- **修**：失败分支不写 `umamiLoaded`，只复位 `aria-busy`；退避重试或等下次导航。
- **不修**：统计区永久停在 `--`。
- **证据**：`VERIFIED_STATIC`。

### 48. [可改] `postIdMap` 缓存永不失效，dev 新增文章编号陈旧

- **位置**：`src/utils/permalink-utils.ts:48-81`、`:219-229`；唯一清除入口 `clearPostIdMap` 仅测试调用
- **问题**：`initPostIdMap` 见缓存即返回，生产构建单进程内正确；dev 模式模块常驻，新增/改日期文章后 `%post_id%` 仍用旧序号，可能重复。`getPostNumericId` 在未初始化时静默返回 `0`，`%post_id%` 会渲染成字面 `0`。
- **修**：dev 下按文章集合摘要比对后重建，或 `initPostIdMap` 接受 `force`；未初始化时抛错而非返回 0。
- **不修**：本地预览的固定链接与实际构建不一致，难以察觉。
- **证据**：`VERIFIED_STATIC`（缓存与调用点）；dev 复现 `NOT_VERIFIED`。

### 49. [可改] RSS `<language>` 未转义

- **位置**：`src/pages/rss.xml.ts:21`
- **问题**：`customData: \`<language>${siteConfig.lang}</language>\`` 直接插值；`feed.ts` 的 `escapeXml` 只覆盖条目内容。`siteConfig.lang` 含 `&`/`<` 时整份 RSS 变成非法 XML。
- **修**：复用 `escapeXml(siteConfig.lang)`。
- **不修**：用户可配置字段能破坏 feed。
- **证据**：`VERIFIED_STATIC`；非法配置触发 `INFERRED`。

### 50. [该改] 用户 `sitemapFilter` 覆盖漏导出时，构建期才以 `TypeError` 崩溃

- **位置**：`src/integration/index.ts:693-695`、`:745`
- **问题**：只做 `as (page: string) => boolean` 类型断言，无运行时存在性检查；`loadConfigModule` 仅保证文件加载成功。覆盖文件存在但漏导出 `isSitemapPageAllowed` 时，`filter: (page) => sitemapFilter(page)` 在构建中抛 `TypeError`，栈指向 sitemap 插件而非配置根因。
- **修**：断言前 `if (typeof sitemapModule.isSitemapPageAllowed !== "function") throw new Error("config/sitemapFilter.ts must export isSitemapPageAllowed")`。
- **不修**：错误信息远离根因，用户难以定位。
- **证据**：`VERIFIED_STATIC`。

### 51. [可改] 重复标签会触发 Svelte keyed each 重复键

- **位置**：`src/components/organisms/ArchivePanel.svelte:148`；`src/components/atoms/blog/ArchiveList.svelte:115`
- **问题**：归档按标签逐个 push，key 用 `it.href`；文章写 `tags: [Foo, Foo]` 时同一 bucket 出现两个相同 key，Svelte 5 运行时报 `each_key_duplicate`。
- **修**：push 前对 `p.data.tags` 去重，或 key 改为 `href + index`。
- **不修**：一条脏 frontmatter 就能让归档页运行时炸。
- **证据**：`VERIFIED_STATIC`（机制）；当前内容库零样本，触发 `INFERRED`。

### 52. [可改] 标签页副标题把多标签文章重复计数

- **位置**：`src/pages/tags.astro:18-19`、`:27`
- **问题**：`totalPosts = tags.reduce((sum, tag) => sum + tag.count, 0)` 统计的是「标签出现次数」，不是文章数；一篇文章挂 3 个标签就被计 3 次，副标题总数大于真实文章数。
- **修**：按文章 id 去重后取 `size`。
- **不修**：页面文案长期虚高。
- **证据**：`VERIFIED_STATIC`。

### 53. [可改] `is-hidden` / `is-page-hidden` 与 `hidden` 两套可见性机制并存

- **位置**：`src/components/organisms/FloatingControls.astro:63-129`；`src/components/molecules/FloatingActionButton.astro:87-92`；`src/utils/fab-controller.ts:396-432`；`src/utils/motion.ts:210-249`
- **问题**：客户端终态已统一为 `hidden`，旧 `is-*` 类仍由 SSR 输出、CSS 保留，且只在发生可见性切换时才被清除。首屏即隐藏且用户不滚动时两套类同时存在；后续只改其中一套会出现「隐藏但可聚焦」。
- **修**：删除旧类输出、CSS 与 `clearLegacyVisibilityClasses`，只保留 `hidden`。
- **不修**：双语义继续漂移，主题使用方也可能依赖旧类。
- **证据**：`VERIFIED_STATIC`。


### 54. [该改] `themePeers()` 只读 `peerDependencies`，源码仓库态恒为空

- **位置**：`src/integration/cli.mjs:474-481`；对照 `src/integration/verify-peers.ts:168-174`
- **问题**：CLI 只从主题 `package.json` 读 `peerDependencies`，读不到或解析失败就返回 `{}`；本仓库 `package.json` 没有该字段。集成侧 `verify-peers.ts` 却按 `peerDependencies → dependencies → devDependencies` 三源兜底。两套口径不一致：在空目录用源码仓库跑 `init`，补全的依赖只有 `astro` 与主题自身，缺 `svelte`/`sharp`/iconify，首次构建失败。
- **修**：`themePeers()` 复用 `verify-peers.ts` 的三源顺序，或抽公共函数。
- **不修**：从源码仓库创建的新项目起不来；集成侧能报出缺失，CLI 却修不好。
- **证据**：`VERIFIED_STATIC`（代码）；首建失败 `INFERRED`。

### 55. [该改] 多配置文件时先备份再早退，留下半修改状态

- **位置**：`src/integration/cli.mjs:1098-1116`（逐个文件判定：当前文件命中 `wired`/`uncertain` 即 `return`；此前迭代的 `backup(name)` 已执行）
- **问题**：同时存在 `astro.config.ts`（未 wire）与 `astro.config.mjs`（已 wire）时，循环先处理 `.ts` 并把它 `rename` 进 `.shirones-backup/`，再处理 `.mjs` 命中 `wired` 直接 `return`。早退前已搬走的 `.ts` 不回滚，Astro 实际加载的配置被静默改变；备份目录也不在 `.gitignore` 内。
- **修**：先扫描全部候选、确定唯一目标后再备份；或在早退前恢复本轮已备份文件。
- **不修**：`init` 声称“无需修改”，用户却少了一个配置文件。
- **证据**：`VERIFIED_STATIC`；用户侧表现 `INFERRED`。

### 56. [该改] 裸 `JSON.parse` 包在 `init` 主流程里，坏 `package.json` 半初始化

- **位置**：`src/integration/cli.mjs:346`；`init` 尾部 `mkdir`/`ensurePackageJson`（约 `:1699-1703`）
- **问题**：已有 `package.json` 解析失败时直接抛 `SyntaxError`，`init` 没有外层 try/catch；此时模板文件与部分目录可能已写入，用户得到堆栈而非可操作的报错，重跑又会撞上残留状态。`--update` 同样路径。
- **修**：解析失败时给出文件名与 JSON 错误位置并 `process.exit(1)`；把初始化写成“先校验、后落盘”。
- **不修**：用户只能手改 JSON 后猜测哪些步骤已执行。
- **证据**：`VERIFIED_STATIC`。

### 57. [该改] `src/pages` 冲突检查只看顶层

- **位置**：`src/integration/cli.mjs:1175`
- **问题**：`readdir(pagesDir)` 不递归，`pnpm create astro --template blog` 生成的 `src/pages/blog/*.astro` 不会被列入 `leftovers`，与主题注入路由同路径冲突时也没有提示。
- **修**：`readdir(..., { recursive: true, withFileTypes: true })` 或递归 walk，按相对路径报告。
- **不修**：starter 页面残留，覆盖关系由 Astro 路由顺序决定，升级后排障困难。
- **证据**：`VERIFIED_STATIC`；冲突表现 `INFERRED`。

### 58. [可改] `uncertain` 配置后仍打印 `Done.` 且退出 0

- **位置**：`src/integration/cli.mjs:1107-1110`、`:1616-1617`
- **问题**：`ensureAstroConfig` 遇到无法识别的主题注册方式只 `warn` 后 `return`，状态没有回传；`init` 末尾只判断 `clean`，仍打印 `Done.`。CI 或用户据此认为更新成功，直到构建才失败。
- **修**：把 `wired`/`uncertain`/`failed` 状态回传并累加，`uncertain` 时至少不打印 `Done.`，可选中止非零退出。
- **不修**：CLI 的成功文案不可信。
- **证据**：`VERIFIED_STATIC`。

### 59. [可改] `version-range` 遇 `||` 直接判为不可读，永不校验

- **位置**：`src/integration/version-range.mjs:432-434`、`:577`；消费方 `cli.mjs:378-393`、`verify-peers.ts:271`
- **问题**：`text.includes("||")` 一律返回 `UNREADABLE`，而 `rangesIntersect` 对不可读区间直接返回 `true`。用户写 `astro: "^5 || ^6 || ^7"` 时，CLI 判定“已满足”不改写，`verify-peers` 也永不报 mismatch——表面兼容，实际没有校验。
- **修**：按 `||` 拆分候选区间逐一求交；至少让 `verify-peers` 对不可读区间输出“无法校验”。
- **不修**：合法的 npm 范围语法成为校验盲区。
- **证据**：`VERIFIED_STATIC`。

### 60. [可改] 不兼容的 devDependency 被搬进 `dependencies`

- **位置**：`src/integration/cli.mjs:390-394`
- **问题**：区间不相交时无条件 `pkg.dependencies[dep] = range` 并 `delete pkg.devDependencies[dep]`，不保留原所属字段。`@astrojs/check` 这类纯开发依赖被改写后，`pnpm install --prod` 也会安装，用户原声明消失。
- **修**：按 `declared` 来源就地更新同一字段。
- **不修**：生产安装体积与 CI 缓存行为被悄然改变。
- **证据**：`VERIFIED_STATIC`。

### 61. [可改] 硬编码 `node_modules` 解析主题路径

- **位置**：`src/integration/cli.mjs:748-751`；`src/integration/verify-peers.ts:150-153`
- **问题**：直接拼 `resolve(CWD, "node_modules", packageName, "src")`，在 pnpm workspace、`--filter` 或非 hoist 布局下解析不到真实安装位置，随后的回退路径掩盖失败。
- **修**：用 `require.resolve(\`${packageName}/package.json\`)` 或 `import.meta.resolve` 反查。
- **不修**：monorepo 用户得到错误路径或静默回退。
- **证据**：`VERIFIED_STATIC`；具体失败表现 `NOT_VERIFIED`。

### 62. [可改] `check-package-manifest` 依赖 cwd 且手写 JSONC 剥离

- **位置**：`scripts/check-package-manifest.mjs:25`、`:50-56`
- **问题**：`ROOT = resolve(".")` 未用 `import.meta.url`，从子目录或不同工作目录调用会读错文件；用正则剥 `//` 与尾逗号会误删 URL 中的 `//`，校验结果不可信。
- **修**：`ROOT` 基于脚本位置解析；JSONC 改用 `jsonc-parser`。
- **不修**：CI 之外的本地调用可能给出假绿/假红。
- **证据**：`VERIFIED_STATIC`。


### 63. [必改] JSON-LD 用 `set:html` 直出，标题可闭合脚本块并执行脚本

- **位置**：`src/pages/posts/[...slug].astro:231`；`src/pages/[...permalink].astro:224`
- **问题**：`<script type="application/ld+json" set:html={JSON.stringify(jsonLd)}>` 未转义 `<`。`jsonLd.headline` 来自文章标题，标题含 `</script><svg onload=…>` 时 HTML 解析器在 `</script>` 处提前闭合，剩余内容成为页面标记。`og:title`/`<title>` 走 Astro 属性转义，只有 JSON-LD 这条 `set:html` 路径可执行——已用构建产物 + 浏览器实测：标题 `</script><svg onload=document.title=1>` 在文章页执行，`document.title` 被改写。
- **修**：`JSON.stringify(jsonLd).replace(/</g, "\\u003c")`，两处同步；加一条构建后断言/单测。
- **不修**：任何能写 frontmatter 的作者都能在文章页执行任意脚本；代码示例含 `</script>` 也会破坏页面。
- **证据**：`VERIFIED_RUNTIME`：探测 worktree 构建 `/tmp/xss-build/dist/posts/xss2/index.html`，Chrome 打开后 SVG `onload` 执行；双引号包裹的 `onerror` 变体被属性转义中和，未执行（说明入口唯一）。脚本与产物摘要见证据目录 `runtime/xss.md`。

### 64. [该改] 音乐默认开启并每页 `client:load` 水合

- **位置**：`src/config/musicConfig.ts:52-53`、`:67`；`src/config/sidebarConfig.ts:31`；`src/components/organisms/SideBar.astro:64-66`；`src/components/organisms/music/MusicSidebar.astro:112`
- **问题**：默认 `enable: true`、`provider: "mixed"`，且 `meting.id` 带非空默认值，`resolveMusicOptions` 不会短路；侧栏音乐以 `client:load` 水合，所有页面都下载播放器 chunk。`preload: "none"` 使网络请求推迟到交互，但“默认关闭时零包体”的要求已被违反。
- **修**：默认改 `false`（与配置文档一致，见 66），或改为 `client:visible`/`client:idle` 且默认不挂载。
- **不修**：每个访客为未使用的功能付出 JS 解析与执行成本。
- **证据**：`VERIFIED_RUNTIME`：首页加载播放器 JS chunk，但 `preload:"none"` 下无音频/封面请求；配置默认值见静态证据。

### 65. [该改] Umami 采集被 `shareUrl` 绑架，文档化的最小配置不生效

- **位置**：`src/config/umamiConfig.ts:26-35`；`src/layouts/Layout.astro:157`；`src/config/README.md:127`；`docs/umami-guide.md:53`、`:59`
- **问题**：`resolveUmamiOptions` 在 `enable` 之后还要求 `shareUrl` 非空，否则返回 `null`，`Layout.astro` 据此完全不注入采集脚本。`shareUrl` 的文档语义是“分享面板链接”；指南又告诉用户只填 `websiteId` + `scriptUrl` 就能采集。结果：按最小配置接入的站点静默零数据，且无警告。
- **修**：拆分两个门控——采集看 `enable` + `websiteId`/`scriptUrl`；分享面板才要求 `shareUrl`。若确实要求 `shareUrl`，删掉文档中的最小配置说法并在 `resolveUmamiOptions` 输出警告。
- **不修**：文档与实现互相矛盾，用户无法通过配置判断统计为何为空。
- **证据**：`VERIFIED_STATIC`（三处门控与两处文档逐行比对）。

### 66. [该改] 配置文档声称音乐默认关闭，代码默认开启

- **位置**：`src/config/README.md:122`、`:205`、`:209`；`src/config/musicConfig.ts:52`；`src/config/sidebarConfig.ts:31`
- **问题**：README 三处写“默认关闭 / 默认条目为 `false`”，代码两处 `enable: true`。用户据文档认为不会加载音乐，实际每页水合（64）。
- **修**：二者统一；若保留默认开启，改文档并说明包体成本。
- **不修**：配置文档失去可信度，零负担审计无法据文档判定。
- **证据**：`VERIFIED_STATIC`。

### 67. [可改] `IconButton` 默认触控面 40×40，低于 44px 增强目标

- **位置**：`src/components/atoms/action/IconButton.svelte:23`、`:197-199`、`:221`、`:230-231`
- **问题**：默认 `size="small"` 即 `2.5rem`（40px）。WCAG 2.5.8（AA）要求 24×24，40px 已通过；2.5.5（AAA）要求 44×44，40px 未达。`rules/a11y.md` 没有 44px 条款，所以这是增强目标而非现行规范违规。M3E 的 `medium` 是 56px，不是 44px，不能作为最小改动。
- **修**：保持 40px 视觉尺寸，用伪元素/负 margin 把命中区扩到 ≥44px；或在粗指针媒体查询下提升到 `2.75rem`。
- **不修**：触控误击率高于必要水平，但未违反项目声明的 AA 基线。
- **证据**：`VERIFIED_STATIC`（尺寸表与规则文件逐行核对）。

### 68. [可改] 默认 `lang: "en"` 与示例中文内容不一致

- **位置**：`src/config/siteConfig.ts:30`
- **问题**：示例内容以中文为主，`lang` 默认却是 `en`；不改配置直接上线时 `<html lang="en">`，读屏按英语音素朗读中文，浏览器翻译提示也可能误判。主题本身可用英文，故这是示例/初始化一致性问题，不是渲染缺陷。
- **修**：初始化时根据内容语言写入 `lang`，或在 `README`/初始化输出置顶提示；保留 `en` 作为国际模板默认值也可接受。
- **不修**：未改配置的中文站点带错误语言标记。
- **证据**：`VERIFIED_STATIC`。

### 69. [已撤销 / INVALIDATED] 原“CI action 非官方仓库”判断不成立

- **原判断**：`actions/checkout`、`pnpm/action-setup`、`actions/setup-node` 不是官方仓库，SHA 与注释版本无法对应；`deploy.yml.example` pin 错 action。
- **复核**：三个 `uses:` 指向的 GitHub 仓库均真实存在，提交历史与标签和注释版本一致（`v7.0.1`/`v6.1.0`/`v7.1.0`）。`deploy.yml.example:116` 的 `0057852b…` 是 `actions/cache` v4.3.0，该步骤正是 “Restore build caches”，不是 artifact upload。原判断无法证明这些仓库是“非官方”，证据不足。
- **结论**：撤销该发现，不计入严重度统计。供应链固定仍建议交给 Dependabot/Renovate 自动更新（见 90）。
- **证据**：`VERIFIED_RUNTIME`（GitHub API 查询仓库与提交，2026-11-28）。

### 70. [该改] 主题引导脚本无 `try/catch`，禁用存储即整段失效

- **位置**：`src/layouts/Layout.astro:167-217`
- **问题**：内联脚本首行读 `localStorage`，后续读 `theme`、`hue`、`mc-motion`、`wallpaper-mode`、`texture-opacity` 均无保护。浏览器禁止站点数据时访问抛 `SecurityError`，`dark` 类、`--hue`、`--banner-height-extend` 全部不生效。
- **修**：读取统一包一层 `try/catch`，失败时用 `DEFAULT_THEME` 与默认 hue 继续。
- **不修**：隐私模式/企业策略下首屏主题错误、banner 高度塌陷。
- **证据**：`VERIFIED_RUNTIME`（storage-denied 页面实测：主题/横幅类未生效且有 `SecurityError`；见证据目录 `runtime/out.json`）。

### 71. [该改] 视觉回归 spec 在 CI 永不执行，基线也不入库

- **位置**：`scripts/ci/list-style-regression-specs.mjs:8`；`.github/workflows/ci.yml:332-333`；`.gitignore:71`；`tests/site/visual.spec.ts:12,103`
- **问题**：`visual.spec.ts` 被 `EXCLUDED_STYLE_SPECS` 排除，而 style 分片是唯一批量执行 `tests/site/*.spec.ts` 的 job；comments 分支只点名五个 spec。唯一的 `toHaveScreenshot` 基线目录又被 gitignore。CI 中它不运行；本地首次运行会写出基线并把 6 个页面 × 2 主题全部判失败（本轮实测 12 例）。
- **不修**：像素级回归（间距、阴影、圆角、暗色对比）零拦截，文件只留下维护成本。
- **证据**：`VERIFIED_RUNTIME`；Node 26.13.0 全量套件 12 个失败全是 `visual.spec.ts:112` 的缺失基线；基线生成后单跑该 spec 得 10 passed / 2 failed，`文章页` light+dark 在 `waiting for fonts to load` 处 5 s 超时（`maxDiffPixelRatio: 0.01` 未参与比较）——即使补上基线，该页整页截图仍不稳定。详见 `verify26/playwright-summary.md`；静态侧读 `visual.spec.ts`、`list-style-regression-specs.mjs`、`ci.yml`、`.gitignore:71`。

### 72. [该改] CI 从不构建，子路径构建测试永远空通过

- **位置**：`.github/workflows/ci.yml:116-132`；`tests/subpath-build.test.mjs:8-10,26-29`
- **问题**：`checks` job 只跑 check/lint/单测，没有任何 `astro build`。测试在 `dist/` 不存在时直接 `return`；即使存在，不包含 `href="/Shirone/` 也直接 `return`。CI 无子路径构建 job，所以该用例在 CI 里 100% 空通过。
- **修**：CI 增加一次 `base: "/Shirone"` 的构建后再跑该测试；或在测试内显式 `test.skip` 并让 job 明确报告跳过，而不是静默成功。
- **不修**：子路径部署的断链回归永远无人拦截，测试数量具有误导性。
- **证据**：`VERIFIED_STATIC`；读 CI job 与测试全文。

### 73. [该改] 条件式 `test.skip` 让布局与音乐契约静默消失

- **位置**：`tests/site/layout-stability.spec.ts:169,182,202,211,257,295`；`tests/site/music-widget.spec.ts:63,107,132`
- **问题**：`layout-stability` 以运行时页面几何/滚动条形态决定是否跳过；内容增删或 overlay scrollbar 环境会让“锁滚动不改变宽度”等唯一护栏整条消失。音乐三条互斥：关闭音乐时后两条永久 skip，开启且 provider 为 `mixed`/`local` 时第一条永久 skip。
- **修**：把前提改成硬断言并在失败信息中说明“内容长度已变，请重选短/长页”；音乐按 provider 参数化或拆成两份 CI 配置。
- **不修**：skip 数持续增长，最贵的布局回归只在本地偶然执行。
- **证据**：`VERIFIED_STATIC`；读上述文件与跳过条件；未执行。

### 74. [该改] Playwright 夹具直接写产品源码树，中断后残留

- **位置**：`tests/fixtures/pagination-pages.mjs:5-11,49,55`；`tests/fixtures/moments-encrypted.mjs:5,35,47`
- **问题**：夹具在 `src/pages/pagination-regression/` 与 `src/content/moments/` 创建真实文件，清理只挂在 fixture teardown。Ctrl-C、30s 超时或 dev server 重启后残留；下次 `mkdir`/`flag:"wx"` 抛 `EEXIST`，整套 spec 失败，残留 `.astro` 路由还可能被发布。
- **修**：注册 `process.once("exit"/"SIGINT", cleanup)`，只删除本次创建的路径；错误信息打印待删路径。
- **不修**：每个被打断的开发者都要手工定位残留，`src/` 长期存在被误提交的测试路由风险。
- **证据**：`VERIFIED_STATIC`；未复现 `EEXIST`。

### 75. [该改] 加密文章的会话存储安全契约只断言“非 null”

- **位置**：`tests/site/post-encryption.spec.ts:178-182`
- **问题**：注释承诺“绝不存储密码明文字段”，断言只检查 `sessionStorage` 值不为 `null`，并只验证 `content` 包含成功文案。载荷改成 `{ password: "..." }` 仍然全绿。
- **修**：解析载荷并断言不含密码字段，另加 `expect(sessionRaw).not.toContain(PASSWORD)`；spec 已有密码常量。
- **不修**：安全承诺没有测试背书，后续重构可无声回归。
- **证据**：`VERIFIED_STATIC`；读 `post-encryption.spec.ts:160-185`。

### 76. [该改] a11y 扫描全局禁用 `page-has-heading-one`

- **位置**：`tests/site/a11y.spec.ts:39,112-114`
- **问题**：22 页面 × 2 主题共 44 次 axe 扫描统一禁用 h1 规则。删掉 `<h1>` 或输出两个 `<h1>` 时测试仍然全绿，而 WCAG 1.3.1/2.4.6 正依赖该结构。
- **修**：移除禁用并逐页修复；确需例外的页面（如 404）按页面名限定，另加 `expect(page.locator("h1")).toHaveCount(1)`。
- **不修**：主题的语义结构卖点没有可执行护栏。
- **证据**：`VERIFIED_STATIC`；读 `a11y.spec.ts` 全文。

### 77. [可改] 测试期望值硬编码内容数量

- **位置**：`tests/site/taxonomy.spec.ts:88,91`；`tests/site/skills.spec.ts:4-5,20,31`；`tests/site/timeline.spec.ts:4-5`；`tests/site/image-grid.spec.ts:25,296`
- **问题**：标签数 27、技能 21、时间线 5、图片网格 19 都写死在断言里。新增一条内容就红，维护者通常直接改数字，测试逐渐失去锁值意义。
- **修**：从内容源推导期望值（`getCollection`/`readdir`），或改自洽断言（索引 chip 数 === 去重标签数）。
- **不修**：每次内容改动都产生可预期的测试摩擦。
- **证据**：`VERIFIED_STATIC`。

### 78. [可改] `http://localhost:4321` 字面量散布在断言与权限授予中

- **位置**：`tests/site/feed.spec.ts:78,81,97`；`tests/site/post.spec.ts:125,135`；`tests/site/article-share.spec.ts:277,325`；`tests/site/context-menu.spec.ts:77,156`
- **问题**：断言文本、剪贴板内容与 `grantPermissions` 的 origin 都写死端口。改端口或复用既有 server 时，权限落到错误 origin，剪贴板读到空串；需要同时改 config 与九处字面量。
- **修**：统一取 `new URL(page.url()).origin` 或 `test.info().project.use.baseURL`；`grantPermissions` 沿用在 `post-encryption.spec.ts:64` 的无 origin 写法。
- **不修**：端口灵活性丧失，失败表现为难懂的剪贴板空值。
- **证据**：`VERIFIED_STATIC`；`grep` 定位全部行号。

### 79. [该改] Swup 导航后复制链接的异步竞态与子串断言

- **位置**：`tests/site/article-share.spec.ts:329-336`
- **问题**：点击复制后立刻读剪贴板，没有等待 success 状态；`toContain("/posts/")` 在前一个用例已复制过文章 URL 时几乎恒真，真正的失败被推迟到下一行等式比对，报错具有误导性。
- **修**：沿用 `post-encryption.spec.ts:172` 的 `toHaveClass(/success/)` 等待，并用 `expect.poll` 读剪贴板后做完整相等断言。
- **不修**：慢 runner 上随机失败，或“复制到上一页 URL”的回归被隐藏。
- **证据**：`VERIFIED_STATIC`。

### 80. [可改] 浏览器测试中 45 处固定 `waitForTimeout` 后裸读

- **位置**：`tests/site/**/*.spec.ts`（`grep -rn waitForTimeout tests/site | wc -l` = 45，例：`layout-stability.spec.ts:46,68,233,242,269`）
- **问题**：用固定睡眠代替状态等待，在慢 runner 上过短即 flaky，在快 runner 上纯增时长；失败信息也无法指出等待的真实条件。
- **修**：改为 `expect.poll`、`locator.waitFor`、`waitForFunction` 或具体 success 状态；仅动画帧对齐保留 sleep 并注明原因。
- **不修**：套件时长与 flaky 率随机器负载波动。
- **证据**：`VERIFIED_STATIC`；计数与抽样行号已核对。

### 81. [该改] `dryRun` 测试先写受版本控制的 `src/user/user-config.ts`

- **位置**：`tests/content/content-config.test.mjs:332-347`；`scripts/content/config-overlay.mjs:473-496`
- **问题**：`dryRun` 为让 `tsc` 读盘会先写真实文件，`finally` 再还原。测试进程被 Ctrl-C/OOM 杀死时，fixture（My Blog/zh_CN/pageSize 12）永久留在受版本控制的主题默认配置里；仓库在 `config-introspect.mjs:15-17` 已记录同类风险。
- **修**：把生成目标指向临时目录后让 `tsc` 使用临时 tsconfig；或注册 `process.once("exit", restore)` 并校验还原失败时非零退出。
- **不修**：一次中断即污染工作区，后续提交可能带入测试 fixture。
- **证据**：`VERIFIED_STATIC`；读测试与 `syncUserConfig` 写盘/还原分支。

### 82. [可改] 契约测试断言源码文本而非渲染行为

- **位置**：`tests/font-css-contract.test.mjs:18-30`；`tests/giscus-shell-contract.test.mjs:13,23-24`（`icon-call-site`、`style-regression`、`page-scope`、`wavy`、`font-asset-path` 同型）
- **问题**：用正则匹配源码字符串。改格式/提取变量即假失败；反过来，规则被 CSS 覆盖或运行时未生效时仍可假通过。
- **修**：对构建产物或实际组件输出断言；确需源码约束的，改为结构化 AST 检查。
- **不修**：测试维护成本高且不能证明行为。
- **证据**：`VERIFIED_STATIC`。

### 83. [可改] `locale-utils` 用默认 `Intl` 输出作基准，测的是 ICU 数据

- **位置**：`tests/locale-utils.test.mjs:42-44,54`
- **问题**：用 `notEqual` 对比默认 `Intl` 输出。CLDR 把 fa-IR 默认数字系统改为 latn、或 Node 使用 small-icu 时，正确代码会红；同文件 `:46-53` 已覆盖真实契约。
- **修**：删除对默认 ICU 的对比，只保留显式 locale/选项的行为断言。
- **不修**：Node/ICU 升级产生与代码无关的失败。
- **证据**：`VERIFIED_STATIC`；ICU 变体触发为 `INFERRED`。

### 84. [该改] 代码树操作按钮使用未定义的 `--m3e-space-7`

- **位置**：`src/styles/markdown/trees.css:225-226`；令牌定义 `src/styles/variables.styl:194-201`
- **问题**：间距刻度只有 1–6、8、10，没有 7。`width`/`height` 在计算值阶段失效，操作按钮退化为内容尺寸，与相邻 24px 图标按钮不一致。
- **修**：改用 `--m3e-space-6`（24px）或补定义 `--m3e-space-7`；按 M3E 触控目标优先 6。
- **不修**：不同代码树/不同浏览器的按钮尺寸漂移。
- **证据**：`VERIFIED_STATIC`；`grep -- "--m3e-space-7"` 仅命中该文件两行。

### 85. [可改] 12 个无 `src` 的 `@font-face` 让 KaTeX `swap` 声明失效

- **位置**：`src/styles/font-faces.css:25-36`
- **问题**：只有 `font-family` 与 `font-display`、没有 `src` 的 `@font-face` 会被浏览器丢弃，KaTeX 仍使用其自带的 `font-display: block`；注释声称的非阻塞公式渲染从未生效。
- **修**：删除这 12 条空规则，或复制 KaTeX 字体 URL 并完整声明 `src`/`unicode-range`。
- **不修**：公式文本在字体加载前保持不可见，注释误导维护者。
- **证据**：`VERIFIED_STATIC`；读 `font-faces.css` 与 KaTeX 样式来源。

### 86. [可改] Fancybox 背景变量名不存在

- **位置**：`src/styles/fancybox-custom.css:7`
- **问题**：设置 `--fancybox-bg`，而 `@fancyapps/ui` 6.1.15 的钩子是 `--fancybox-backdrop-bg`；预期的 `rgba(0,0,0,.88)` 从未应用。
- **修**：改用 `--fancybox-backdrop-bg`，或删除该覆盖。
- **不修**：灯箱背景与设计稿不一致，且变量看似已配置。
- **证据**：`VERIFIED_STATIC`；对照依赖包内 CSS 变量名。

### 87. [可改] VSCode 未推荐 YAML/Front Matter 扩展，32 个 schema 在干净安装下失效

- **位置**：`.vscode/extensions.json:2`；`.vscode/settings.json:21-22`
- **问题**：仓库生成 32 个 `.vscode/schemas/*.json` 并配置 `yaml.schemas` 与 `frontMatter.*`，但推荐列表只有 Biome 与 Astro。新贡献者安装推荐扩展后，schema 校验与 Front Matter 面板都不工作。
- **修**：加入 `redhat.vscode-yaml` 与 Front Matter 扩展（或删除未使用的 schema 生成）。
- **不修**：配置存在但默认不生效，贡献者得到无提示的错误 frontmatter。
- **证据**：`VERIFIED_STATIC`；读 `extensions.json`、`settings.json` 与 `.vscode/schemas/`。

### 88. [该改] Markdown 样式文档描述了两条不存在的导入，且 160 行死样式无人引用

- **位置**：`docs/markdown-extensions.md:55,58`；`src/styles/markdown.css:3`；`src/components/content/Markdown.astro:12`；`src/styles/markdown-extend.styl`
- **问题**：文档称 `markdown.css` 导入 `markdown/*.css`、`Markdown.astro` 导入 `markdown-extend.styl`。实际 `markdown.css` 只导入 `disclosures.css`，其余 20 个经 `stylesheetPacks` 按需加载；`Markdown.astro` 导入 `markdown/generic.styl`；全仓无人导入 `markdown-extend.styl`（160 行，含重复的 `card-github` 样式）。
- **修**：按实际加载链重写文档；删除 `markdown-extend.styl`，或把它接回并说明 ownership。
- **不修**：维护者按文档改样式不会生效；死样式持续漂移。
- **证据**：`VERIFIED_STATIC`；`grep -rn "markdown-extend" src` 无导入命中。

### 89. [可改] 组件数量与动效时长文档已过期

- **位置**：`docs/m3e-standard.md:34`（60）、`:70`（列出不存在的 `--btn-card-bg-*`）；`docs/atomic-structure.md:40`（64）、`:121`（63）；`docs/fab-system.md:89`（350ms）；`src/styles/variables.styl:226`（250ms）
- **问题**：`atoms/manifest.json` 实际 65 个原子，三处文档给出三个不同旧值；FAB 展开写 350ms，令牌是 250ms。
- **修**：数量改为引用 manifest 单一真源（不写死数字）；时长改为令牌名或 250ms。
- **不修**：设计/实现对照失真，评审以错误数字为依据。
- **证据**：`VERIFIED_STATIC`；manifest 计数 65，令牌值已读。

### 90. [该改] 默认 favicon 是 1.18 MB webp，15 KB 的 PNG 集被覆盖成死代码

- **位置**：`src/config/siteConfig.ts:122-124`；`src/layouts/Layout.astro:105-106,159-163`；`src/constants/icon.ts:3-40`
- **问题**：默认 favicon 只声明 `/logo/icon.webp`（1,184,416 B）。`siteConfig.favicon.length > 0` 使 `defaultFavicons` 的 8 个 PNG（合计 15,402 B）永远不被引用；该条目也没有 `sizes`/`type`/深浅色 `media`。每个页面固定多付约 77 倍字节。
- **修**：默认指回 `defaultFavicons`，或列出 8 个 PNG；若保留 webp，至少补 `sizes`、`type` 与 PNG 回退。
- **不修**：每页加载 1.18 MB 图标，暗色/多尺寸图标全部失效。
- **证据**：`VERIFIED_STATIC`；文件大小与条件表达式已读；浏览器兼容性为 `INFERRED`。

### 91. [该改] 图片网格演示单篇携带 10.98 MB 原图，正文图片不发 `srcset`

- **位置**：`src/content/posts/image-grid-demo/index.md` 及同目录 32 个 webp；`src/plugins/rehype-markdown-images.mjs:176-192`；`src/plugins/rehype-component-image-grid.mjs:131`
- **问题**：32 个 webp 合计 10,980,048 B，7 个 >500 KB；`extreme-3.webp` 为 1,652,896 B / 16048×3952。插件只加 `loading`/`decoding`/宽高，`src/plugins/` 下 `srcset` 零命中；几百像素的网格单元下载 16K 宽原图。
- **修**：演示图压到最长边 ≤1600 px；在正文/网格图片节点生成 `srcset`+`sizes`（复用仓库已有 `astro:assets` 用法）。
- **不修**：移动端为一张图解码数十兆像素，用户复制 demo 后继承同一模式。
- **证据**：`VERIFIED_STATIC`；体积与 RIFF 尺寸已解析；构建产物形态未验证。

### 92. [可改] 入门文章的两段表格演示不渲染，且含两个不可达链接

- **位置**：`src/content/posts/markdown.md:99-100,105-115,117-134`
- **问题**：Pandoc 表格段落没有任何以 `|` 开头的行，`---` 被解析为分隔线，`Table:` 标题与裸文本成为正文；全文件 `grep '^|'` 为空。另含 `foo.bar` 占位域与不存在的 `local-doc.html`。
- **修**：用仓库内已验证的 GFM 管道表重写（参见 `encrypted-demo.md:148-155`）；替换两个链接为真实目标或删除。
- **不修**：Markdown 文档首页展示“表格长这样”却没有表格，读者会原样复制死链。
- **证据**：`VERIFIED_STATIC`；`grep` 与逐行阅读；渲染后果为 CommonMark 解析结论。

### 93. [可改] 已发布演示文章仍带 Fuwari 品牌和无关第三方仓库卡片

- **位置**：`src/content/posts/markdown-extended.md:5,7,16`
- **问题**：`description` 写 “Read more about Markdown features in Fuwari”，`tags` 含 `Fuwari`，正文用 `:::github{repo="Fabrizz/MMM-OnSpotify"}` 渲染一张 MagicMirror 插件卡片。该文 `draft: false`，这些文本进入卡片、OG、搜索与标签云。
- **修**：改为本站语义的 description/tags；卡片换成站内已使用的仓库（如 `guide/index.md` 的写法）。
- **不修**：站点把访客导向无关第三方项目，标签体系混入上游品牌。
- **证据**：`VERIFIED_STATIC`。

### 94. [可改] 音乐封面两套字节相同的副本，`public` 那套无引用

- **位置**：`public/assets/music/cover/{dazbee,hitori,xryx,cl}.webp` vs `src/assets/images/music/` 同名 4 文件
- **问题**：两套各 101,076 B，逐文件 sha256 相同；`src/data/music.ts:20-44` 只引用 `src/` 侧，`public/` 侧仅出现在配置注释，且 `tests/site/music-widget.spec.ts:142` 明确断言渲染结果不得包含该路径。
- **修**：删除 `public/assets/music/cover/`；若保留为用户可替换资源，在数据/文档中说明取舍。
- **不修**：纯死重量，改封面时极易只改一套。
- **证据**：`VERIFIED_STATIC`；全量 sha256 对比与引用 grep。

### 95. [该改] `package-skills --force` 会先删目标目录再写入，可删掉非本工具生成的目录

- **位置**：`scripts/package-skills.mjs:96-106`；入口 `package.json:42`
- **问题**：`!force && !existsSync(marker)` 才抛错；一旦传 `--force`，即使目标是没有 `.shirone-skills-package` 标记的任意目录，也会 `rmSync(destination, { recursive: true, force: true })`。错误文案还把 `--force` 描述成“更换路径”的替代。`assertSafeOutputPath`（`:38-49`）只拒绝“等于项目根 / 落在 skills 源目录内”，不拒绝项目根的祖先：`--output ~` 会递归删除整个家目录。
- **修**：`--force` 只跳过“输出已存在”的拒绝，不跳过标记校验；`assertSafeOutputPath` 增加“目标包含项目根”的反向检查；对非标记目录要求第二个显式参数，或改为写入临时目录后原子替换。
- **不修**：误传一个路径即不可恢复地删除该目录内容。
- **证据**：`VERIFIED_STATIC`；读 `preparePlugin` 全文与错误文案。

### 96. [该改] 固定提交的外部打包流水线把 daemon 化 dev server 当作“提前退出”

- **位置**：`yCENzh/shirones@4291a59d63b3aa3e4b9a5e954c9b518598573724` 的 `scripts/validate.mjs:641-700`；证据 `pipeline/dev.log`
- **问题**：`spawn("pnpm", ["exec","astro","dev",…])` 后等待子进程 stdout 出现 `ready in`，并把子进程退出视为失败。Astro 7.4.13 的 dev 已 daemon 化：父进程打印 `Dev server running at … (pid …)` 后退出，真实服务继续监听 4331 并返回 200。validate 因此误判，`pnpm all` 在 dev smoke 阶段失败，尽管 package-mode 构建与路由探测均已通过。
- **修**：该仓库改为按 `dev.json`/日志确认就绪并探测端口，退出时用 `astro dev stop` 清理；或显式禁用 daemon。
- **不修**：发布流水线永久卡在同一阶段；这是外部仓库缺陷，不是 Shirone 产品缺陷。
- **证据**：`VERIFIED_RUNTIME`：`/tmp/shirones-all.log`、`pipeline/dev.log`、`ps` 显示 pid 1641653 存活并提供 200。

### 97. [必改] 内容同步裁剪把根级文件当作内容仓所有，静默删除用户 `public/` 根文件

- **位置**：`scripts/content/sync.mjs:338,366,378`；`scripts/content/resolve-source.mjs:153-156`
- **问题**：`topSegment("CNAME")` 不含 `/`，返回空串（`resolve-source.mjs:155`）。内容仓 `public/` 只要有一个根级文件，`ownedSegments` 就含 `""`，裁剪循环于是把目标 `public/` 下所有源集合之外的根级文件判定为“内容仓所有”并 `rmSync`。全流程无备份（对比 `clean.mjs:519-560` 会先写入 `.shirones-clean-backup`），只能靠 git 找回。
- **修**：`topSegment` 对根级文件返回永不相交的哨兵（如 `"."`），或裁剪时跳过 `relativePath` 不含 `/` 的条目。
- **不修**：内容仓不提供根级文件时不触发；主题自身 `public/` 只有 `assets/ favicon/ images/ logo/` 四个子目录，默认模板不受影响。
- **证据**：`VERIFIED_STATIC`；逐行读 `sync.mjs:331-387` 与 `resolve-source.mjs:143-160`；`ls public/` 确认默认配置不触发。

### 98. [该改] 生成配置 schema 用 `JSON.parse` 读 `.vscode/settings.json`，失败即整文件覆写

- **位置**：`scripts/content/generate-config-schemas.mjs:221-235`；入口 `package.json:56`（`pnpm schemas`）
- **问题**：`try { settings = JSON.parse(...) } catch { settings = {} }`，随后写回 `settings["yaml.schemas"]` 并整文件 `JSON.stringify`。`.vscode/settings.json` 是 JSONC（VS Code 允许 `//` 注释与尾逗号），解析失败即被当作空文件，用户的 `editor.*`、`files.exclude`、语言覆盖全部永久丢失，无备份。同仓其它配置写入走 `jsonc-parser`（`cli.mjs:686,802-804`），此处是唯一例外。
- **修**：改用 `jsonc-parser` 的 `parse`/`modify` 并保留原文本格式；解析失败直接报错退出，不写文件。
- **不修**：当前 `.vscode/settings.json` 是严格 JSON，默认路径不触发；用户加一行注释后必中。
- **证据**：`VERIFIED_STATIC`；读 `generate-config-schemas.mjs:192-237`；`head .vscode/settings.json` 确认现状无注释。

### 99. [该改] `init` 只预校验 tsconfig；带 BOM 的 `package.json` 在已搬走内容后才崩栈

- **位置**：`src/integration/cli.mjs:346`、`:1637`、`:1660-1703`、`:1926-1943`
- **问题**：注释声明畸形配置不会造成半初始化，但只有 `validateExistingTsConfig()` 走 `jsonc-parser` 预检。`package.json` 在第 5 步裸 `JSON.parse`，Node 拒绝 U+FEFF（Windows 编辑器常见），抛 `SyntaxError`；此时第 1、2 步已把 `src/content`、`public/` 移入 `.shirones-backup/`，`clearStarterFiles` 也已搬走用户页面。入口 `switch` 无顶层 `try/catch`，用户只看到原始栈与非零退出。
- **修**：把 `package.json` 的 BOM/JSON 预检并入 `validateExistingTsConfig()` 同一预检阶段，或用同一容错读法并在失败时给出友好报错。
- **不修**：无 BOM 时正常；崩溃本身不写入，但前序步骤的搬移已发生，重跑只能从备份找回。
- **证据**：`VERIFIED_STATIC`；读 `cli.mjs:1620-1712` 全序列与入口 switch；`JSON.parse("\uFEFF{}")` 抛错属 ECMAScript 语义。

### 100. [该改] dev 监听器两处路径前缀比较漏了 `normalisePath`，Windows 下热更新不生效

- **位置**：`src/integration/index.ts:519`、`:544-546`；对照同函数 `:525-531` 已对两侧 `normalisePath`
- **问题**：`paths.configDir` 与 `createOverlayTargets().userDir` 是 `path.resolve` 的本机分隔符路径，chokidar 回传的 `file` 未规范化，`file.startsWith(`${dir}/`)` 在 Windows 上恒为 false（同函数 `:531` 的正反例证明两种写法必有一种错）。
- **触发/影响**：Windows `astro dev` 改 `src/config/*.ts` 不会 `invalidateConfigCache()`，旧配置持续生效到重启；改 `shirones/` 覆盖文件不重建 override registry，新增覆盖需重启。`scripts/type-check.mjs:82-84` 把 Windows 称为主要开发平台。
- **修**：两处两只都改为 `normalisePath(file).startsWith(`${normalisePath(dir)}/`)`。
- **不修**：macOS/Linux 与全部 build 流程不受影响，仅 Windows 交互式 dev 的即时性丢失。
- **证据**：`INFERRED`；代码内部不一致已静态确认，chokidar 在 Windows 回传的分隔符未实机验证。

### 101. [该改] Issue 模板把新 issue 自动指派给上游作者，并把仓库 owner 写成 `@saicaca`

- **位置**：`.github/ISSUE_TEMPLATE/01-bug_report.yml:5-7`；`02-feature_request.yml:5-6,41`；对照 `README.md:11,230,238`
- **问题**：bug 模板 `assignees: [L4Ph, saicaca]`，feature 模板 `assignees: [saicaca]`，正文还写“repository owner, @saicaca”。本仓库 owner 是 `LyraVoid`（`README.md:11` 的 issues 链接），`saicaca` 是上游 Fuwari 作者（`README.md:230` 致谢行）。
- **修**：删除两个模板的 `assignees:`；`02-feature_request.yml:41` 改为不点名或当前 owner。
- **不修**：每个新 issue 携带错误指派；feature 模板向报告者传达错误的责任归属。
- **证据**：`VERIFIED_STATIC`；`grep -n 'assignees\|saicaca' .github/ISSUE_TEMPLATE/*.yml` 与 README 对照。

### 102. [可改] a11y 与组件规范仍要求往已删除的 `tests/atoms/` 补测试

- **位置**：`rules/a11y.md:5,108-109`；`rules/component-api.md:102-107`；对照 `rules/project-rules.md:55`
- **问题**：`rules/a11y.md:5` 把 `tests/atoms/a11y.spec.ts`、`tests/atoms/interaction-depth.spec.ts` 写成配套门禁，`:108-109` 要求把新组件加进其 `pages` 数组；`rules/component-api.md:106-107` 同样要求。`tests/` 实际只有 `content/ fixtures/ plugins/ site/ utils/`，`rules/project-rules.md:55` 已注明 atoms 级测试体系 2026-08 移除。
- **修**：改为“在 `tests/site/a11y.spec.ts` 增页 + 组件断言落在现有 site/plugins 测试”，或显式标注重建前的适用范围。
- **不修**：按规范做的动作没有落点，组件级 a11y 覆盖被高估。
- **证据**：`VERIFIED_STATIC`；`ls tests`、`grep -rn 'tests/atoms' rules/`。

### 103. [可改] 文档把 `pnpm format` 定为提交前唯一强制步骤，CI 却按 lint 规则拦截

- **位置**：`README.md:180,226`、`README.ja.md:163,201`、`README.zh-CN.md:163,205`、`README.zh-TW.md:163,201`、`CONTRIBUTING.md:117,132,152`；`package.json:58-59`；`.github/workflows/ci.yml:90`
- **问题**：`format` 只跑 `biome format --write ./src`，CI 跑 `pnpm exec biome ci ./src`（同时校验 lint）；`biome.json:28-45` 对 `src/**/*.ts` 启用 recommended 规则，overrides 只放宽 `.svelte/.astro`。能自动修 lint 的 `pnpm lint` 只出现在 `AGENTS.md:46`，四份 README 与 CONTRIBUTING 的命令表都没有它。
- **修**：命令表统一写 `pnpm lint`（或让 `format` 同时执行 `biome check --write`），并标注 CI 同名检查。
- **不修**：贡献者按文档执行后 `src/**/*.ts` 的未使用 import 仍让 Code quality job 失败，文档又不给修复命令。
- **证据**：`VERIFIED_STATIC`；读 `package.json` scripts、`biome.json`、`ci.yml:85-96`；`grep -n 'pnpm lint' README*.md CONTRIBUTING.md` 无命中。

### 104. [可改] Dependabot 只覆盖 npm，全部 GitHub Actions 靠 SHA 固定且跨大版本漂移

- **位置**：`.github/dependabot.yml:2-4`；`.github/workflows/ci.yml:27`；`content-validate.yml:55`；`deploy.yml.example:81`（三个文件共 31 处 `uses:`）
- **问题**：dependabot 只有 `package-ecosystem: npm`；workflow 里每个 action 都用 40 位 SHA 固定，注释里的版本无人自动更新，且同一 action 已分叉到 v7.0.1 与 v4.2.2 两个大版本。
- **修**：新增 `package-ecosystem: github-actions`（`directory: "/"`），沿用现有分组；把 v4 系列对齐到 v7 或注明原因。
- **不修**：上游安全修复不会产生 PR，供应链补丁靠人肉发现。
- **证据**：`VERIFIED_STATIC`；读 `dependabot.yml` 全文，`grep -n 'uses:' .github/workflows/*` 逐一核对 SHA 与版本注释。

### 105. [可改] `FONT_MAX_*_BYTES` 传带单位的值时预算校验静默失效

- **位置**：`scripts/fonts/check-fonts.mjs:10-16,111,124`
- **问题**：`Number(process.env.FONT_MAX_TOTAL_BYTES ?? default)`；`Number("8MB")` 为 `NaN`，`size > NaN` 与 `totalBytes > NaN` 恒为 false，两处预算检查全部跳过，日志打印 `NaN KB budget` 后仍输出 “✓ Passed” 并以 0 退出。
- **修**：解析后校验 `Number.isFinite(n) && n > 0`，否则报错并置退出码 1。
- **不修**：默认值来自 `resolvedFontOptions.budget`（number），未设置该 env 时行为正确；一旦按带单位写法配置，`check:fonts` 这道体积闸门彻底失效。
- **证据**：`VERIFIED_STATIC`；读 `check-fonts.mjs:1-145`；`Number("8MB")` 语义由 JS 规范确定。

### 106. [可改] 部署示例与 pitfalls 中 3 个仓库内路径不存在

- **位置**：`.github/workflows/deploy.yml.example:12`；`rules/pitfalls.md:597,601`
- **问题**：示例写“前置条件见 docs/content-separation.md”，实际是 `docs/content-separation/README.md`；pitfalls 写 `vite/icon/collections.ts`，实际在 `src/integration/vite/icon/collections.ts`；pitfalls 称 local 集合来自 `src/icons/*.svg`，但该目录不存在（实现自身注释也只把该路径记为历史来源）。
- **修**：三处改为真实路径，并说明 local 集合来源已迁走。
- **不修**：照文档操作的人得到 404 或 ENOENT，示例流水线的启用入口在第一步被文档阻断。
- **证据**：`VERIFIED_STATIC`；对 `rules/`、`README*.md`、`AGENTS.md`、`CONTRIBUTING.md`、`DESIGN.md`、`.github/workflows/*` 中 199 个路径引用做 `existsSync`，排除示例内容目录与约定生成目录后剩这 3 处真实断链。

### 107. [该改] llms.txt 的代码块保护不认属性型 info string，围栏内容被后续清洗误伤

- **位置**：`src/utils/llms-utils.ts:5-6`（`CODE_BLOCK_RE`）、`:25-29`（保护分支）、`:38-83`（后续剔除/改写）
- **问题**：info string 捕获组是 `([\s\w-]*)`，只允许空白/字母数字/下划线/连字符且须紧跟换行。` ```js title="a" ` 这类带属性围栏整段不匹配，不进占位符保护，于是围栏内的 `<llm-exclude>` 被删除、`<!-- -->` 被剥离、`:::` 被改写成引用块。
- **修**：info string 改为 `([^\n]*)`，或逐行切分围栏起止，不再用单条正则匹配整块。
- **不修**：只影响 `/llms-full.txt` 导出文本，不影响页面渲染；但示例被静默改写后难以排查。
- **证据**：`VERIFIED_STATIC`；node 用同一正则跑 ` ```js title="a" ` 样例确认未匹配保护分支。

### 108. [该改] Atom/RSS 正文用裸 markdown-it 渲染，`:::` 指令容器原样进订阅输出

- **位置**：`src/utils/feed.ts:10`（`new MarkdownIt()`）、`:76-82`；对照站点管线 `src/utils/markdown-processor.mjs:30`
- **问题**：`getFeedPosts` 只做 `MarkdownIt().render`，未接 `remarkAdmonitions`，`:::note` 不会变成提示块。
- **修**：feed 复用 `markdown-processor` 的 remark/rehype 链，或直接复用已渲染 HTML。
- **不修**：网页阅读正常，订阅者看到与站点不一致的排版（示例见 `src/content/posts/admonitions.md:23`）。
- **证据**：`VERIFIED_STATIC`；grep 上述文章中的 `:::note`/`:::tip`；node + 同版本 markdown-it 复现输出。

### 109. [该改] `.mdx` 的 feed 清洗在代码围栏内删除 `import`/`export` 行，示例变为空块

- **位置**：`src/utils/feed.ts:38-52`（`sanitizeMdxForFeed`）、调用点 `:73-78`
- **问题**：按行正则删除 `^import … "…"` 与 `^export …;`，不区分围栏；`isMdx` 为真时整篇都过它。
- **修**：先按围栏切分（或复用 `llms-utils` 占位符保护），只清洗围栏外文本。
- **不修**：现仓库 `.mdx` 未在围栏内写 import（`mdx-showcase.mdx:11-20` 是真实顶部导入，应删）；作者一写示例即触发。
- **证据**：`VERIFIED_STATIC`；node 复现清洗后 `<pre><code class="language-ts">\n\n</code></pre>`。

### 110. [该改] 非法 `hue` 存储值被规范化为字符串 `"NaN"` 并持久化

- **位置**：`src/utils/setting-utils.ts:117-120`（`getHue`）、`:122-129`（`setHue`）；启动调用 `src/layouts/Layout.astro:311`
- **问题**：`getHue` 直接 `Number.parseInt(stored, 10)`，无 NaN 校验；`loadHue(){ setHue(getHue()) }` 随即把 `NaN` 写回 `localStorage` 成 `"NaN"`，`--hue` 变 `NaN`，所有基于 `oklch(… var(--hue))` 的兜底色失效，且坏值粘性存在。
- **修**：`const n = Number.parseInt(stored, 10); return Number.isFinite(n) ? n : getDefaultHue();`，启动脚本对 `localStorage.hue` 做同样校验。
- **不修**：只有外部写入非法值才触发，但写入后用户只能手清存储。
- **证据**：`VERIFIED_STATIC`；读 `setting-utils.ts:108-135`、`Layout.astro:300-317`。

### 111. [该改] 比例冒号转义在缩进代码块与 autolink 中泄漏反斜杠

- **位置**：`src/plugins/remark-escape-numeric-colons.mjs:13-14`（保护集合）、`:30`（替换）
- **问题**：保护集合只含围栏与行内反引号代码；缩进代码块与 `<…>` autolink 也被 `(?<=\d):(?=\d)` → `\:` 注入反斜杠，而这两处不解析反斜杠转义：缩进代码渲染出 `12\:30`，autolink 的 url 与文本都带上 `\`，链接 404。
- **修**：改为解析后按节点处理（跳过 `code`/`inlineCode`/`link`），或至少把缩进代码块与 autolink 加入保护集合。
- **不修**：纯文本 `16:9` 依赖该转义避免 `remark-directive` 把 `:9` 当指令；修复需保留纯文本分支。
- **证据**：`VERIFIED_RUNTIME`；`node --input-type=module` 跑 `unified().use(remarkEscapeNumericColons)` 后遍历 mdast，观察 `code.value` 与 `link.url` 中被注入 `\\:`。

### 112. [该改] code-tree 容器硬编码中文标签，对应 i18n 键无人消费

- **位置**：`src/plugins/markdown/containers/rehype-code-tree.mjs:157,191,209,217-220`；对照 `src/i18n/i18nKey.ts:174-175`、`src/i18n/languages/en.ts:184-185`
- **问题**：SSR 时把「文件导航 / 代码内容 / 放大代码树 / 退出放大」写进 `aria-label` 与 `title`，与 `siteConfig.lang` 无关；`codeTreeExpand`/`codeTreeCollapse` 键已定义但全仓无读取点。缺省标题回退英文 `"Project"`，与中文 aria 混杂。
- **修**：由 `markdown-processor` 侧从 `i18n()` 取标签注入插件，删除中文字面量。
- **不修**：不影响代码树可用性；但违反 WCAG 3.1.2，且与 10 语言卖点冲突。
- **证据**：`VERIFIED_STATIC`；双向 grep（键定义 / 键消费点）+ 逐行读插件。

### 113. [该改] option-groups：`@tab C#` 使整组标签页降级为原文，`@tab Issue #5` 标题被截断

- **位置**：`src/plugins/markdown/containers/rehype-option-groups.mjs:77-86,94-96`；降级出口 `:110,124,184-187`
- **问题**：value 用行尾 `#([^#\n]+)$` 从标题里切；标题以 `#` 结尾时命中 `valueMatchWasEmpty` → `parseItems` 返回 `null`，`OptionGroupsComponent` 走 fallback，读者看到字面量 `@tab C#`、`@tab Go`，控件消失。`@tab Issue #5` 的可见标题变 `Issue`。
- **修**：只有 `#` 前有空白才当 value 分隔，行尾单个 `#` 归标题，并给分隔符加转义。
- **不修**：需在「标题含 `#`」与 value 语法之间取舍；至少应保持标题完整。
- **证据**：`VERIFIED_RUNTIME`；node 直接调用 `OptionGroupsComponent`，5 组输入逐一比对 fallback/组件与标题文本。

### 114. [该改] `--m3e-space-7` 未定义，代码树操作按钮尺寸失效

- **位置**：`src/styles/markdown/trees.css:225-226`；令牌真源 `src/styles/variables.styl:194-201`
- **问题**：`.m3-code-tree__action-btn` 的 `width/height: var(--m3e-space-7)` 无回退值，间距标度只定义 1–6、8、10，全仓零定义；声明 guaranteed-invalid → `auto`，按钮不再是固定方形，点击区域小于相邻 20px header icon。
- **修**：改 `var(--m3e-space-6)`，或在 `variables.styl` 补 `--m3e-space-7: 28px`。
- **不修**：仍可点击，属尺寸/点击目标偏差。
- **证据**：`VERIFIED_STATIC`；`grep -c -- "--m3e-space-7" src/styles/variables.styl` = 0，全仓仅该文件 2 处使用。

### 115. [可改] 12 条无 `src` 的 `@font-face` 被整条丢弃，注释宣称的 KaTeX `font-display: swap` 从未生效

- **位置**：`src/styles/font-faces.css:25-37`；引用点 `src/layouts/Layout.astro:37`
- **问题**：注释写 “KaTeX font-display swap override”，但 12 条 `@font-face` 均无 `src`；规范要求 `src`，无 `src` 规则无效被丢弃，既不改已有 face 的 `font-display`，也不定义字体。KaTeX 自身样式表仍是 `font-display: block`（20 个面）。
- **修**：删除该块；确需 swap 时须在 KaTeX 样式表之后覆盖其 `@font-face src` 或构建期改写 `katex.min.css`。
- **不修**：`block` 是上游防闪烁默认；当前为死代码 + 误导注释。
- **证据**：`VERIFIED_STATIC`；读 `font-faces.css` 全文；统计 `node_modules/katex/dist/katex.min.css` 的 `font-display:block` 次数。

### 116. [可改] `--fancybox-bg` 在 Fancybox v6 中不存在，灯箱背景覆盖静默失效

- **位置**：`src/styles/fancybox-custom.css:7`；依赖 `@fancyapps/ui` 6.1.15；引用点 `src/utils/fancybox-handler.ts:14`
- **问题**：文件头注释明确针对 v6，但变量名是 v3 时代的 `--fancybox-bg`；v6 钩子是 `--fancybox-backdrop-bg`。库 CSS 中 `--fancybox-bg` 出现 0 次，作者意图的 `rgba(0,0,0,.88)` 不生效，实际为默认 `rgba(24,24,27,.95)`。
- **修**：改为 `--fancybox-backdrop-bg`，或删除该行接受默认。
- **不修**：仅背景色差，不影响交互。
- **证据**：`VERIFIED_STATIC`；对同文件全部 `--f-*` 变量逐一核对库 CSS 出现次数，仅此条为 0。

### 117. [可改] `.vscode` 注册 32 个 YAML schema，却不推荐提供该能力的扩展

- **位置**：`.vscode/settings.json:21-22`；`.vscode/extensions.json:2`
- **问题**：`yaml.schemas` 是 `redhat.vscode-yaml` 的设置，`frontMatter.*` 属 Front Matter CMS；`recommendations` 只有 `biomejs.biome` 与 `astro-build.astro-vscode`，干净编辑器里 32 份生成 schema 零生效、无补全、无 `additionalProperties:false` 报错。
- **修**：补 `redhat.vscode-yaml`（需要面板再加 `eliostruyf.vscode-front-matter`），或删除未配套的 `frontMatter.dashboard.openOnStart`。
- **不修**：不影响构建，只让 schema 投入产出为零。
- **证据**：`VERIFIED_STATIC`；读两个文件；`.vscode/schemas` 32 个文件与 32 条映射一一对应。

### 118. [该改] `docs/markdown-extensions.md` §3 的样式入口与实际按需加载链路相反

- **位置**：`docs/markdown-extensions.md:55,58`；实际 `src/styles/markdown.css:3`、`src/plugins/markdown/manifest.json`（21 个 pack）、`src/utils/markdown-assets.ts:19-21`
- **问题**：文档称 `markdown.css` 再导入全部 `src/styles/markdown/*.css`、新组件样式由 `markdown.css` 显式导入；实际 `markdown.css` 只有 1 条 `@import`（`disclosures.css`），其余 20 个由 manifest 的 `stylesheetPacks` 按语法注入。按文档新增样式会进入全局常驻包，失去按需分发，与 `docs/markdown-on-demand-loading.md` 的单一索引直接冲突。
- **修**：§3 改为「基础样式留在 `markdown.css`，独立语法样式登记到 manifest 对应 pack」。
- **不修**：不报错，只让包变大且规范腐化。
- **证据**：`VERIFIED_STATIC`；`grep -c "@import" src/styles/markdown.css` = 1；`jq -r '.stylesheetPacks[].styles[]'` 得 21 条。

### 119. [可改] 设计文档里的原子计数与动效时长与真源不符

- **位置**：`docs/m3e-standard.md:34`（60 个）、`docs/atomic-structure.md:40`（64）、`:121`（63）；真源 `src/components/atoms/manifest.json`（65）；`docs/fab-system.md:89`（350ms）vs `src/styles/variables.styl:225-227`（medium 250ms，`docs/m3e-standard.md:98` 亦为 250ms）
- **问题**：三处计数互不相同且都 ≠ 65，`atomic-structure.md:40` 还自称「单一真源见 manifest」；FAB 文档把 250ms 写成 350ms，仓库无 350ms 令牌。
- **修**：计数统一删去具体数字只留 manifest 引用；`fab-system.md:89` 改 250ms。
- **不修**：纯文档漂移，但会让覆盖率评估与动效调参得出互相矛盾的基数。
- **证据**：`VERIFIED_STATIC`；`jq '.atoms|length' src/components/atoms/manifest.json` = 65；逐行读四处原文；`grep -rn "350ms" src` 无命中。

### 120. [可改] llms 代码块还原用字符串替换，代码里的 `$&`/`$$` 被当成替换模式

- **位置**：`src/utils/llms-utils.ts:86-88`
- **问题**：`content.replace(key, code.trim())` 的第二参数是字符串，`$&`、`` $` ``、`$'`、`$$` 会被解释；代码示例含 `s/a/$&/` 时输出变成占位符 key。
- **修**：`content.replace(key, () => code.trim())`。
- **不修**：只影响含替换模式的示例，概率低但输出错误且无提示。
- **证据**：`VERIFIED_STATIC`；node 复现 `"A __KEY__ B".replace("__KEY__", 'sed -e "s/a/$&/"')` 得到 `s/a/__KEY__/`。

### 121. [该改] `hidden: true` 只从列表隐藏：详情页仍进 sitemap，且全站无 `noindex`

- **位置**：`src/pages/albums/[id]/index.astro:16`（`scanAllAlbums()`）；`src/pages/albums.astro:19`（`scanVisibleAlbums()`）；`src/config/sitemapFilter.ts:36-48`（只接受 `pageUrl` 字符串，无相册维度）；`src/utils/album-scanner.ts:214-216`；`public/images/albums/HiddenExample/info.json`
- **问题**：`hidden` 的既定语义写在仓库自带演示相册里——“omitted from the index but remains available by direct URL”，因此生成详情页是**设计内**行为（本轮不再按“私密图集被构建”报告）。缺陷在发现面：`sitemapFilter.ts:38-47` 只判断页面名是否被整体关闭，`hidden` 相册与普通相册同等收录；全仓 `grep -rn noindex src` 零命中，详情页 head 没有任何 robots 指令。
- **触发/影响**：`hidden: true` 的相册既“不在列表”，又出现在 `dist/sitemap-0.xml`，等价于主动告诉搜索引擎“这里有一页图集”。用户用 `hidden` 表达“不公开”时，图片与标题一条搜索即可命中。
- **修**：`isSitemapPageAllowed` 需要拿到相册对象的 `hidden`（或集成层按 `dist/albums/<id>/` 与 `scanAllAlbums()` 的 `hidden` 集合求差），把 hidden 相册从 sitemap 剔除；同时在 hidden 相册页注入 `<meta name="robots" content="noindex">`，让直链可访问但不被收录。若确实允许收录，则删掉 `hidden` 字段的隐私暗示并在文档写明。
- **不修**：字段名承诺“隐藏”，实际只隐藏列表项，发现面完全不设防。
- **证据**：`VERIFIED_RUNTIME`；Node 26.13.0 全量构建产物 `Suntory-verify-26/dist/albums/HiddenExample/index.html`（179.5 KB）存在，`dist/sitemap-0.xml` 含 `albums/HiddenExample/`，`dist/albums/index.html` 中 `HiddenExample` 命中 0 次；`HiddenExample/info.json` 原文见上。静态侧：`sitemapFilter.ts` 全文、`grep noindex` 零命中。

### 122. [该改] `llmsConfig.enable=false` / `generateFull=false` 仍产出静态文件，线上是 200 + “Not Found”

- **位置**：`src/pages/llms.txt.ts:8-10`；`src/pages/llms-full.txt.ts:8-10`；`src/config/llmsConfig.ts:33,51`
- **问题**：配置注释承诺“返回 404 / 不生成任何静态文件”。端点返回 `new Response("Not Found", { status: 404 })`，但 Astro 静态构建只在 4xx **且 body 为空**时跳过写文件（`node_modules/astro/dist/core/build/generate.js:435-441`），body 非空即照常写入 `dist/llms.txt`。
- **触发/影响**：`enable=false` → `dist/llms.txt` 内容为 `Not Found`，静态托管返回 200 text/plain，AI 抓取器把它当有效文档；dev server 正确 404，因此现有 `tests/site/llms.spec.ts` 发现不了。
- **修**：两处改为 `new Response(null, { status: 404 })`（空 body 才会被跳过）。若接受静态站无法真 404，则必须删掉 `llmsConfig.ts:33,51` 的承诺。
- **不修**：文档与行为保持相反，抓取器持续收到 200 空壳。
- **证据**：`VERIFIED_STATIC`；读两个端点头部、`llmsConfig.ts:28-53`、Astro `generate.js:395-445`。

### 123. [该改] 自定义 `permalink`/`alias` 无唯一性校验，冲突时构建成功但静默丢页

- **位置**：`src/pages/[...permalink].astro:96-133`；`src/pages/posts/[...slug].astro:115-139`；Astro 去重 `node_modules/astro/dist/core/build/generate.js:112-142`
- **问题**：两个路由把 `alias`/`permalink` 直接 push 进 `getStaticPaths`，不与静态页名、`[...page]` 的分页 `/2/`、其他文章的默认 `/posts/<id>/` 做冲突检查。Astro 按 normalized pathname 去重，默认 `prerenderConflictBehavior: "warn"`，冲突时只警告并丢弃后生成的那条。
- **触发/影响**：`permalink: "tags"` → 文章页与 `src/pages/tags.astro` 同路径，文章被静默丢弃；`permalink: "2"` → 与第 2 页 `/2/` 冲突；文章 A `alias: "post-b"` 而 B 的 id 是 `post-b` → 其中一页永久不可达。失败模式是“页面消失 + 一行 warn”，构建仍成功。
- **修**：汇总前建立保留集合（静态页名 + `posts/<id>` + alias + permalink + 分页号），重复即 `throw`；或在配置里把 `prerenderConflictBehavior` 设为 `"error"`。
- **不修**：内容作者只能靠翻构建日志发现丢页。
- **证据**：`VERIFIED_STATIC`；读两个路由 60-145 行与 Astro `generate.js:100-150`。

### 124. [该改] permalink 双路由且全站无 `<link rel="canonical">`，同文两份都可索引

- **位置**：`src/layouts/Layout.astro:60-62,129,140`；`src/pages/[...permalink].astro:195,197-217`；`src/pages/posts/[...slug].astro:202`
- **问题**：`Layout.astro:60-62` 算出 `canonicalUrl`，但全仓没有 `<link rel="canonical">`（`grep -rn 'rel="canonical"' src` 零命中），只有 `og:url`/`twitter:url`。`permalinkConfig.enable=true` 或任意文章写 `permalink` 时，`/posts/<id>/` 与 `/<permalink>/` 同时构建，各自 `og:url` 指向自己；JSON-LD 只有 headline/author/date，无 `url`/`mainEntityOfPage`；sitemap 也不去重。
- **触发/影响**：任一篇带 `permalink`，`dist/sitemap-0.xml` 同时出现两条 URL，两页 head 相同且都无 canonical → 搜索引擎按重复内容处理，权重被拆分；评论/统计已按 permalink 归并，说明“唯一 URL”存在但没告诉爬虫。
- **修**：`Layout.astro` 增加 `<link rel="canonical" href={canonicalUrl}>`，post 页把 `canonicalPostUrl` 作为 prop 传入，`og:url` 同步改用该值。
- **不修**：双路由只作历史别名时，别名不应进 sitemap；否则同等代价下应只生成一条 URL。
- **证据**：`VERIFIED_STATIC`；`grep -rn 'rel="canonical"' src` 无命中；读 `Layout.astro:55-145` 与 JSON-LD 块。

### 125. [可改] 12 个 feature 页用 `Astro.redirect` 关闭，静态产物是 200 + meta-refresh 空壳

- **位置**：`src/pages/{about,albums,anime,compass,devices,friends,games,moments,projects,series,skills,timeline}.astro:9-17`；对照 `src/pages/series/[slug]/index.astro:26-30`
- **问题**：静态构建对“3xx 且 body 为空”的页面会写 `dist/<page>/index.html` 的 redirect 模板（`generate.js:409-436`），静态托管按 200 返回。`series/[slug]/index.astro:26-30` 已用注释记录该行为并在 `getStaticPaths` 返回 `[]`，其余 12 页没有跟进。
- **触发/影响**：`skillsConfig.enable=false` 构建后 `/skills/` 返回 200 + meta refresh，而 sitemap 已排除它 → 既不是 404 也不在 sitemap；`llms.txt` 的默认 `corePages` 含 `/about/`，会指向 200 空壳。
- **修**：与 `series/[slug]` 统一——在构建期不注册路由（`getStaticPaths`/集成层），不要依赖运行期 redirect。
- **不修**：两套关闭语义并存，读者/爬虫看到 200 空页。
- **证据**：`VERIFIED_STATIC`；`grep -c "Astro.redirect" src/pages/*.astro` 得 12 个文件；读 Astro `generate.js:395-445`。

### 126. [可改] `/tags/` 顶部统计把多标签文章重复计数

- **位置**：`src/pages/tags.astro:18-19`；`src/utils/content-utils.ts:126-139`
- **问题**：`totalPosts = tags.reduce((sum, tag) => sum + tag.count, 0)`，`tag.count` 是“该标签被多少篇文章使用”，一篇文章 N 个标签就贡献 N。
- **触发/影响**：默认示例文章即多标签，`/tags/` 副标题“N 个标签 · M 篇文章”的 M 大于站内实际文章数；`/categories/` 用同一算法但 category 单值，两页并列时口径不一致更明显。
- **修**：改用 `(await getSortedPosts()).length`，或按 post id 去重。
- **不修**：仅统计数字错误，不影响导航。
- **证据**：`VERIFIED_STATIC`；读 `tags.astro:14-24`、`content-utils.ts:120-140`、`en.ts:205`。

## 首选 10 处（按收益排序）

| 序 | 为什么排前面 | 影响 |
| --- | --- | --- |
| 63 | JSON-LD 未转义 | 文章标题即可注入脚本 |
| 121 | `hidden` 相册进 sitemap 且无 `noindex` | 私密图集可被搜索收录 |
| 97 | 同步裁剪把根级文件当内容仓所有 | 静默删除用户 `public/` 根文件 |
| 71 | 视觉回归在 CI 永不执行 | 像素级回归零拦截 |
| 21 | starter 判定只看 `.astro` | 污染用户 `src/assets` |
| 22 | 字体子集缓存键缺源身份 | 静默发布旧字形 |
| 23 | 流式 YAML 被追加重复键 | 改坏用户 `pnpm-workspace.yaml` |
| 4 | 字段改写器穿透 fenced code | 代码示例被篡改 |
| 15 | UTC 日历日 vs 站点时区瞬时 | 合法输入构建失败 |
| 29 | 弹窗跨导航 + 滚动锁 | 页面「卡死」 |

## 覆盖矩阵

`inventory/files.csv` 登记 985 个路径。下表按子系统说明本轮实际读到什么；“全覆盖”指该子系统内所有关键实现被静态阅读或动态执行覆盖，不指每一行都被逐行审阅。

| 子系统 | 路径数 | 本轮覆盖 | 结论 |
| --- | --- | --- | --- |
| root | 61 | G：57 全文 + 1 分组；构建、依赖与规范配置逐文件 | 全覆盖 |
| ci | 8 | G 全文 + 各 job 实际执行结果对照 | 全覆盖 |
| integration | 28 | F：`cli`、content sync、fonts、version-range 等逐文件 | 全覆盖 |
| config | 37 | E：默认值与类型契约逐文件对照 | 全覆盖 |
| types | 37 | A2：20 全文 + 29 分组（i18n/comment 契约） | 全覆盖（分组） |
| i18n | 15 | 10 locale × 318 key 全量脚本比对 | 全覆盖（动态） |
| utils | 93 | A1：93 文件逐文件阅读 | 全覆盖 |
| components/atoms | 68 | B：15 全文 + 52 分组 + manifest/svelte-check | 全覆盖（分组） |
| components/molecules | 39 | C：TOC、SeriesCard、卡片、分页等逐文件 | 全覆盖（分组） |
| components/organisms | 44 | C：Search、Drawer、Music、Archive、评论挂载 | 全覆盖（分组） |
| layouts | 2 | `Layout.astro` 全文、`BaseLayout` 引用链 | 全覆盖 |
| pages | 29 | D：40 路径（页面 + data）逐文件 | 全覆盖 |
| styles | 37 | H：45 个样式文件全文 | 全覆盖 |
| markdown-plugins | 58 | E：100 文件全文（插件 + 配置） | 全覆盖 |
| scripts | 43 | F+H：构建、发布、字体、lighthouse、CI 辅助 | 全覆盖（分组） |
| tests | 161 | I1/I2：全部 spec 与 fixture 阅读；Node 546 与 Playwright 动态执行（513/517，452 通过 / 12 失败 / 49 跳过 / 4 未执行） | 全覆盖（动态），失败项已归因到测试装置 |
| docs | 36 | H：规则、打包、Markdown、设计文档全文/分组 | 全覆盖（分组） |
| skills | 17 | `check-skills.mjs` 动态校验 13 skills / 172 引用 + G | 全覆盖（结构） |
| public | 76 | K：112 个资产逐项核对体积、格式与引用 | 全覆盖 |
| src/assets | 10 | K：同上（含图片 RIFF 尺寸解析） | 全覆盖 |
| sample-content | 65 | K：逐篇/逐资源读取，并经受构建验证 | 全覆盖 |
| data | 10 | D：逐文件 | 全覆盖 |
| components/other、src-other | 11 | G 分组阅读 | 全覆盖（分组） |

“未检查”不等于“无缺陷”；它只表示本轮没有证据支持任何结论（见文末）。

## Feature Inventory

35 个配置模块中可开关的功能如下。外部依赖列只列运行时网络/二进制；“零负担”按 `AGENTS.md` 的四项要求（默认关闭时零请求、零 DOM、零包体、无需改内容）判定。

| 功能 | 开关 / 默认 | 用户价值 | 外部依赖 | 维护成本 | 零负担 |
| --- | --- | --- | --- | --- | --- |
| 评论 | `commentConfig.enable: false`，`provider: "none"` | 互动 | Twikoo/Giscus/Waline 动态脚本 | 高（三套 provider + 懒加载） | 合规（关闭时零加载） |
| Umami 统计 | `umamiConfig.enable: false` | 访问分析 | Umami 脚本 | 低 | 合规 |
| 番剧同步 | `animeConfig.enable: true`，Bangumi/Bilibili 各自 `false` | 追番展示 | Bangumi/Bilibili API（构建期） | 高（限流、快照、封面策略） | 合规（provider 默认关） |
| 字体子集化 | `fontConfig.subsetting.enable: true` | 首屏体积 | 无（但 `allowRemoteText: true` 会抓 Meting） | 高（缓存、stamp、字符集） | **不合规**：默认开启且默认允许外网抓取（13） |
| Permalink | `permalinkConfig.enable: false` | 自定义 URL | 无 | 中（与 canonical/sitemap/series 交叉） | 合规 |
| 音乐 | `musicConfig.enable: true`（文档称默认关） | 侧栏播放器 | Meting API（交互后） | 中 | **不合规**：默认每页 `client:load`（64） |
| 搜索 | 内置 | 站内搜索 | Pagefind（构建产物） | 中 | 本地 |
| 图集 / 瞬间 / 设备 / 游戏 / 好友 / 技能 / 时间线 | 各 `enable: true` | 内容类型 | 无 | 低–中 | 合规 |
| 目录 TOC | `siteConfig` 默认启用 | 长文导航 | 无 | 中（Swup + 解锁路径） | 合规 |
| 侧栏小部件 | `sidebarConfig` 组件表 | 信息密度 | 音乐/日历等按部件 | 中 | 按部件 |
| 图片网格 / Bloom | `imageBloomConfig.enable: true` | 视觉 | 无 | 低 | 合规 |
| 页脚 | `footerConfig.enable: false` | 自定义页脚 | 无 | 低 | 合规（注释明示零 DOM） |
| llms.txt | `llmsConfig.enable: true` | AI 可读摘要 | 无 | 低 | 合规 |
| 上下文菜单 | `contextMenuConfig` 默认启用 | 桌面体验 | 无 | 中 | 合规 |
| RSS / Atom / sitemap | 内置端点 | 订阅/收录 | 无 | 低 | 合规 |

## Lean Opportunities

| 机会 | 依据 | 预期收益 | 标签 |
| --- | --- | --- | --- |
| `files` 白名单排除演示内容与截图 | 实测 pack 982 entries / 61.1 MB；`src/content` 11.3 MB、`public` 37.4 MB | 估算 -20～-45 MB，需重新 pack 验证 | 收益估算 |
| 删除发现 20 所列死代码/过期文档 | 逐项静态确认存在 | 约 -400 行（原估算） | 行数估算 |
| 消除重复 schema/路由辅助实现 | 两份 schema 定义 + 多处 URL 拼接 | 未量化；先统一再谈收益 | 未量化 |
| 合并两套可见性类（53） | SSR 输出 + CSS + 清理函数三处 | 少量 CSS/JS | 估算 |

61 MB 的包体是唯一有字节级实测的 Lean 证据；其余为静态估算，不能当作已实现的节省。

## Engineering Standards Assessment

| 维度 | 现状 | 判定 |
| --- | --- | --- |
| 类型安全 | 干净 worktree 未 `astro sync` 时 `type-check` 10 errors，sync 后 Node 24/26 均为 0；`as never` 至少 6 处；`getCollection` 泛型误用 | 部分达标（31、25） |
| 可访问性 | `<aside role="dialog">` 无 `aria-modal`/焦点陷阱；a11y 扫描全局禁用 h1 规则；默认触控面 40px | 不达标（34、67、76） |
| 测试可信度 | 546 个 node 断言全绿；但 `pnpm test` 收集错乱、视觉 spec 永不进 CI、子路径测试空通过、条件 skip 吞掉布局/音乐契约 | 部分可信（33、71–73） |
| Lint | 唯一 CI lint 为 `continue-on-error`，本地命令默认 `--write` | 不达标（36） |
| Svelte 5 迁移 | 100 warnings，含已弃用 `<slot>` 与 `state_referenced_locally` | 未完成（35） |
| i18n | 10 locale × 318 key，缺失/多余/占位符差异均为 0 | 达标 |
| 构建 | `astro check` 0 errors；生产构建成功；Atom/Markdown/skills/font schema 校验全绿 | 达标 |
| 依赖与打包 | `check:package-manifest` 通过；但 `themePeers()` 与 `verify-peers` 口径不一致 | 部分（54） |
| 文档一致性 | `AGENTS.md` 称提交前 0 errors，未写 `astro sync` 前置；文档仍指向不存在的样式导入；组件数量/动效时长过期 | 不达标（31、88、89） |

## 结论

125 条（含 1 条已撤销）：必改 10、该改 63、可改 52。四个系统性主题：

1. **输出转义是唯一可直接升级为安全事故的条目**：63 的 JSON-LD 注入已用真实 Chrome 执行验证；69 的“非官方 action”判断因仓库与提交均可核验而撤销。
2. **集成 / 打包层会静默改变用户项目**：21、22、23、54–62、97，覆盖备份、依赖、配置判定、同步裁剪与包体 61 MB。
3. **持久 shell 与 Swup 生命周期没有统一所有权**：26、29、44–46；28 的第三方默认值仍不可证。
4. **测试门禁存在大量“看似有、实际不跑”**：71（视觉）、72（子路径）、76（h1）、43（a11y 仅在禁用腿）、40（无 trace）。

内容管线的正确性缺陷集中在 4–9、15；`type-check`/`svelte-check` 的 Node 24 红灯已归因于缺失 `.astro` 生成物（31），执行 `astro sync` 后两种 Node 均为 0 errors。测试数量不是问题，入口与门禁才是。

## 未检查

- **Windows 专属行为**：无 Windows runner 可用；`process.platform === "win32"` 分支（路径分隔符、watcher、权限）只做静态推断，`NOT_VERIFIED`。
- **第三方服务的真实网络行为**：Twikoo/Giscus/Waline、Bangumi/Bilibili、Meting 均无凭据或未连接生产实例；只验证“关闭时零请求”和本地失败路径。
- **部署面**：未执行 Vercel/EdgeOne 发布，也未验证真实域名下的 CSP、缓存头与重定向。
- **28**：`<script is:inline>` 是否被 `@swup/astro` 重执行取决于第三方默认值，仓库内不可证。
- **Playwright 尾部**：作业 60 分钟上限在第 513 个用例后终止，末 4 个用例（`waline.spec.ts`、`layout-stability.spec.ts` 末尾）未执行；49 个 `-` 是用例内条件 skip（Waline 需真实服务等），非本轮遗漏。视觉用例的 12 个失败已在基线生成后单跑复核（`verify26/playwright-summary.md`）。
- **外部流水线的发布后半段**：`yCENzh/shirones` 在 dev smoke 阶段因 96 失败，tarball 安装后的 CLI/覆盖测试未能继续执行。

## 已排除候选（读过但不可报告）

内容导出丢数据、eject 覆盖、字体重命名原子性、`loadScriptOnce` 泄漏、Waline 卸载泄漏、TopAppBar 监听重复、fab-responsive 泄漏、番剧全失败快照、`text-collector` 网络抓取、tag/分类聚合重复查询、`rehype-fields` 标签、series 排序忽略 `publishedAt`、escape-numeric 注册顺序。i18n 十语言 key 集合与占位符已全量核对，0 差异。


集成/打包复核另否决：未知命令 exit 0（`default:` 已设 `exitCode = 1`）、CLI 缺 `--dry-run`（未承诺）、obsolete icon sets 未自动删除（文案明示手工处理）、`ensureAstroConfig` 缺 `template/` 抛 ENOENT（入口已 `existsSync` 守卫）、`GlobalStyles`/`ButtonTag` 死引用（全仓零命中）、`info` 引擎版本误报（无可复现输入）、`preinstall: npx only-allow pnpm` 破坏非 pnpm 安装（未复现）、`content-validate.yml` 从未被调用（文件头声明供内容仓 `workflow_call`）、Biome 只扫 `src`（`package.json` 的 lint/format 同为 `./src`，范围一致）。

再否决两条运行时候选：`pnpm lighthouse` 挂起（`scripts/lighthouse/run.mjs:57` 的 `await run(["astro","preview",...])` 在 Astro 7 下并不阻塞——preview 已 daemon 化，实测 `astro preview --port 4399` 打印 pid 后 exit 0，`waitForServer` 随后可达，`finally` 的 `preview stop` 负责收尾）；`hidden` 相册“生成详情页即泄漏”（`HiddenExample/info.json` 的原描述明示 “omitted from the index but remains available by direct URL”，故只保留 121 的 sitemap/`noindex` 收录面缺陷）。
