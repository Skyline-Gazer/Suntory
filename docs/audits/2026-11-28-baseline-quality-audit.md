# Shirone 全量质量审计（2026-11-28）

- **Status:** AUDIT_PARTIAL（静态与动态验证已执行；覆盖缺口与阻断项见文末）
- **Created:** 2026-11-28
- **Updated:** 2026-11-28（Phase 1 动态验证、基线纠正、发现 31–70）
- **Baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09`（`main` tip；完整 tree `37b6f93fbcab09a3c45902a210868667fa6bc3dc`，与已废弃的 `3f13ad7c…` 相同；产品源码等价于 `2a91f325…`）
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Related:** [Evidence index](../evidence/2026-11-28-baseline-quality/README.md)
- **说明：** 发现 1–30 编号与正文保留；本轮逐项复核并标注 `VERIFIED_STATIC` / `VERIFIED_RUNTIME` / `INFERRED` / `NOT_VERIFIED` / `INVALIDATED`。新增发现 31–70。运行时证据绑定 `923da07` 的隔离 worktree。
- **范围**：`git ls-files` 全量 985 路径；逐行复核重点为 `src/{utils,plugins,integration,components,pages,i18n,config,types}`、`scripts/`、`tests/`、`.github/workflows/`、`package.json`、`rules/`、`docs/`（产品侧）。
- **方法**：静态逐文件阅读 + 关键路径交叉验证；在隔离 worktree 执行安装、Astro Check、TypeScript、Svelte Check、Biome、Node tests、清单检查、构建、`npm pack`、i18n 全量比对。Playwright 因缺 Chrome 阻断。原始输出见证据索引。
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

## 一之三、新增发现（31–70）

### 31. [必改] 基线 `type-check` 失败：10 个错误，泛型调用不存在

- **位置**：`src/utils/content-utils.ts:41`、`:65`、`:122`、`:149`、`:273`、`:290`；`src/pages/llms.txt.ts:25`、`src/pages/llms-full.txt.ts:25`
- **问题**：`pnpm type-check` 在 `923da07` 实测 exit 1、10 errors。根因是 `getCollection<"posts">("posts", …)` 使用了不存在的泛型重载，`{ data }` 退化为 `any` 并级联；`llms*.txt.ts:25` 再对该 `any` 调 `.some((t) => …)`，产生隐式 `any`。这与 `AGENTS.md`「提交前 0 errors」及发布前必须跑 `type-check` 的约定直接冲突。
- **修**：删除泛型实参，改用集合名推断；或先 `await getCollection("posts")` 再窄化 `data`。修复后把 10 个错误清零，并让 CI 执行该命令（见 32）。
- **不修**：任何按文档执行 `pnpm type-check` 的贡献者都会得到红灯；发布校验无法通过。
- **证据**：`VERIFIED_RUNTIME`，`docs/evidence/2026-11-28-baseline-quality/commands/type-check.log`。

### 32. [该改] `type-check` 从不在 CI 执行

- **位置**：`.github/workflows/ci.yml:118-134`；`package.json` 的 `type-check` 脚本
- **问题**：`checks` job 只跑 `astro check`、`svelte-check`、manifest 与 node 单测；全 workflow grep `type-check` 无命中。`tsconfig.json` 启用 `declaration`，`scripts/type-check.mjs` 还维护 TS9013 白名单，但该门禁无人调用。
- **修**：在 `checks` 增加 `pnpm type-check`；先修 31。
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
- **问题**：`svelte-check` 报 `Non-interactive element <aside> cannot have interactive role 'dialog'`。`<aside>` 的隐式角色是 `complementary`，覆盖为 `dialog` 后辅助技术不会把它当模态对话框；同时没有 `aria-modal`、焦点陷阱或初始焦点。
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

- **位置**：`scripts/new-post.js:115-116`
- **问题**：模板直接写 `title: ${args[0]}`，无 YAML 标量转义。标题含 `:`、`#`、`&`、`*`、`!`、`|`、`>`、`{`、`[` 或引号时会生成非法/被截断的 frontmatter；同一参数还直接用作文件名。
- **修**：用 `JSON.stringify(title)` 或 YAML 双引号转义写 `title`；文件名单独 slug 化。
- **不修**：脚手架必然产出无法构建的文章。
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

### 44. [必改] 首屏 300 ms 内导航：旧 TOC 实例延迟初始化并劫持新页目录

- **位置**：`src/components/molecules/SidebarTOC.astro:276-290`、`:293-296`、`:300-302`、`:345-356`
- **问题**：`connectedCallback` 用 `setTimeout(runInit, 300)` 延迟初始化，句柄不保存；`disconnectedCallback` 不 `clearTimeout`。`#toc` 属于 Swup 容器（`integrationsConfig.ts:89`），导航时整块替换。若 300 ms 内发生导航，旧元素已断开，`init()` 仍执行，并用 `document.getElementById("toc")` 抓到**新页**节点，把 capture 级 `click`、`scroll`、`wheel` 等监听绑到新页。旧实例此后永不再 `disconnect`：一次点击执行两次 `history.pushState`，Back 需按两次；每次快速导航累积一组 window 监听与旧 DOM 引用。`removeEventListener` 未带 `{ capture: true }`，即使修复导航路径也删不掉该监听。
- **修**：`runInit` 首行 `if (!this.isConnected) return;`；定时器存字段并在 `disconnectedCallback` 清除；`init()` 改用 `this.querySelector` 限定自身子树；注销时补 `{ capture: true }`。
- **不修**：首屏动画期导航是常态操作（`.onload-animation` 必然触发 300 ms 分支），会得到双历史、滚动回调叠加和内存滞留。
- **证据**：`VERIFIED_STATIC`；浏览器行为 `NOT_VERIFIED`（无 Chrome）。

### 45. [该改] 代码树关闭动画期间的二次打开会让新弹窗永久无法关闭

- **位置**：`src/utils/code-tree.ts:109-159`
- **问题**：`closeCodeTreeModal` 在非减动效下把 `restoreDom` 推迟到 `animationend`；`openCodeTreeModal` 只同步调用 `closeCodeTreeModal()` 就继续新建。延迟回调清的是**全局** `activeModalDialog`/`unlockPageScroll`，此时已指向新弹窗：新弹窗的关闭入口全部因 `if (!activeModalDialog) return` 失效，而页面滚动锁已被提前释放。
- **修**：`restoreDom` 先判归属（`if (activeModalDialog !== dialog) return;`）；或第二次打开前完成/取消上一段关闭动画。
- **不修**：快速连开两棵树后 ESC/backdrop 无效，遮罩留着且背景可滚。
- **证据**：`VERIFIED_STATIC`。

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

### 63. [必改] JSON-LD 用 `set:html` 直出，标题可闭合脚本块

- **位置**：`src/pages/posts/[...slug].astro:231`；`src/pages/[...permalink].astro:224`
- **问题**：`<script type="application/ld+json" set:html={JSON.stringify(jsonLd)}>` 未转义 `<`。`jsonLd.headline` 来自文章标题，标题含 `</script><img src=x onerror=…>` 时 HTML 解析器在 `</script>` 处提前闭合，剩余内容成为页面标记。这不是 Astro 的自动转义路径——`set:html` 明确跳过转义。
- **修**：`JSON.stringify(jsonLd).replace(/</g, "\\u003c")`，两处同步。
- **不修**：任何能写 frontmatter 的作者都能在文章页注入脚本；代码示例里出现 `</script>` 也会直接破坏页面。
- **证据**：`VERIFIED_STATIC`。

### 64. [该改] 音乐默认开启并每页 `client:load` 水合

- **位置**：`src/config/musicConfig.ts:52-53`、`:67`；`src/config/sidebarConfig.ts:31`；`src/components/organisms/SideBar.astro:64-66`；`src/components/organisms/music/MusicSidebar.astro:112`
- **问题**：默认 `enable: true`、`provider: "mixed"`，且 `meting.id` 带非空默认值，`resolveMusicOptions` 不会短路；侧栏音乐以 `client:load` 水合，所有页面都下载播放器 chunk。`preload: "none"` 使网络请求推迟到交互，但“默认关闭时零包体”的要求已被违反。
- **修**：默认改 `false`（与配置文档一致，见 66），或改为 `client:visible`/`client:idle` 且默认不挂载。
- **不修**：每个访客为未使用的功能付出 JS 解析与执行成本。
- **证据**：`VERIFIED_STATIC`；实际网络时序 `NOT_VERIFIED`（无 Chrome）。

### 65. [该改] Umami 采集被 `shareUrl` 绑架

- **位置**：`src/config/umamiConfig.ts:26-35`；`src/layouts/Layout.astro:157`
- **问题**：`resolveUmamiOptions` 在 `enable` 之后还要求 `shareUrl` 非空，否则返回 `null`。用户按常规只填 `websiteId` + `scriptUrl` 时，统计脚本完全不注入，且无提示；`shareUrl` 本是分享面板字段。
- **修**：`shareUrl` 只门控分享入口，不门控采集；采集只看 `enable` + `websiteId`/`scriptUrl`。
- **不修**：文档化的统计配置项填了也不生效。
- **证据**：`VERIFIED_STATIC`。

### 66. [该改] 配置文档声称音乐默认关闭，代码默认开启

- **位置**：`src/config/README.md:122`、`:205`、`:209`；`src/config/musicConfig.ts:52`；`src/config/sidebarConfig.ts:31`
- **问题**：README 三处写“默认关闭 / 默认条目为 `false`”，代码两处 `enable: true`。用户据文档认为不会加载音乐，实际每页水合（64）。
- **修**：二者统一；若保留默认开启，改文档并说明包体成本。
- **不修**：配置文档失去可信度，零负担审计无法据文档判定。
- **证据**：`VERIFIED_STATIC`。

### 67. [可改] `IconButton` 默认触控面 40×40

- **位置**：`src/components/atoms/action/IconButton.svelte:23`、`:197-199`、`:221`、`:230-231`
- **问题**：默认 `size="small"` 即 `2.5rem`（40px），移动端密集操作区低于 WCAG 2.5.5 的 44×44 建议；`rules/a11y.md` 未写死 44px，因此这是实践建议而非既有规范违规。
- **修**：默认改 `medium`（44px），或小屏媒体查询提升到 `2.75rem`。
- **不修**：触控误击率高于必要水平。
- **证据**：`VERIFIED_STATIC`。

### 68. [可改] 默认 `lang: "en"` 与中文模板内容不一致

- **位置**：`src/config/siteConfig.ts:30`
- **问题**：主题面向中文内容，但 `lang` 默认 `en`；不改配置直接上线时 `<html lang="en">`，读屏按英语音素朗读中文，浏览器翻译提示也会误判。
- **修**：默认改为与文档/i18n 主语言一致，或在初始化清单置顶提示。
- **不修**：所有未改配置的中文站点都带错误的语言标记。
- **证据**：`VERIFIED_STATIC`。

### 69. [必改] CI 引用的 action 不是官方仓库，pin 与注释版本无法对应

- **位置**：`.github/workflows/ci.yml:27`、`:70`、`:101`、`:143`、`:176`、`:212`、`:314`、`:373`；`:73`、`:104`、`:146`、`:179`、`:215`、`:317`、`:376`；`:79`、`:110`、`:151`、`:185`、`:221`、`:323`、`:382`；`content-validate.yml:55`、`:69`、`:79`；`deploy.yml.example:100`、`:109`、`:116`
- **问题**：三条 `uses:` 分别指向 Checkout、pnpm 安装、Node 安装，但所有者与仓库名都不匹配各自官方 Marketplace action；注释却标 `# v7.0.1`/`# v6.1.0`/`# v7.1.0`，与 SHA 的对应关系在仓库内无法验证。这些 action 在 PR 上以仓库 token 权限执行。
- **修**：换回 `actions` 与 `pnpm` 组织下的官方 action，逐个核对 SHA 与版本注释，并用 Dependabot/Renovate 固定。
- **不修**：供应链信任建立在无法核验的仓库名上；一旦上游被替换，构建与发布凭据暴露。
- **证据**：`VERIFIED_STATIC`（名称与注释）；是否已被利用 `INFERRED`，本轮未做外部归属核验。

### 70. [该改] 主题引导脚本无 `try/catch`，禁用存储即整段失效

- **位置**：`src/layouts/Layout.astro:167-217`
- **问题**：内联脚本首行读 `localStorage`，后续读 `theme`、`hue`、`mc-motion`、`wallpaper-mode`、`texture-opacity` 均无保护。浏览器禁止站点数据时访问抛 `SecurityError`，`dark` 类、`--hue`、`--banner-height-extend` 全部不生效。
- **修**：读取统一包一层 `try/catch`，失败时用 `DEFAULT_THEME` 与默认 hue 继续。
- **不修**：隐私模式/企业策略下首屏主题错误、banner 高度塌陷。
- **证据**：`VERIFIED_STATIC`。

## 首选 10 处（按收益排序）

| 序 | 为什么排前面 | 影响 |
| --- | --- | --- |
| 63 | JSON-LD 未转义 | 文章标题即可注入脚本 |
| 69 | CI action 仓库名不可核验 | 构建凭据暴露面 |
| 21 | starter 判定只看 `.astro` | 污染用户 `src/assets` |
| 22 | 字体子集缓存键缺源身份 | 静默发布旧字形 |
| 23 | 流式 YAML 被追加重复键 | 改坏用户 `pnpm-workspace.yaml` |
| 4 | 字段改写器穿透 fenced code | 代码示例被篡改 |
| 15 | UTC 日历日 vs 站点时区瞬时 | 合法输入构建失败 |
| 26 | 每次回首页泄漏列表 + observer | 内存单调上涨 |
| 27 | 解锁后 TOC 双绑 | Back 要按两次 |
| 29 | 弹窗跨导航 + 滚动锁 | 页面「卡死」 |

## 覆盖矩阵

`inventory/files.csv` 登记 985 个路径。下表按子系统说明本轮实际读到什么；“全覆盖”指该子系统内所有关键实现被静态阅读或动态执行覆盖，不指每一行都被逐行审阅。

| 子系统 | 路径数 | 本轮覆盖 | 结论 |
| --- | --- | --- | --- |
| root | 61 | `package.json`、lockfile、`tsconfig.json`、`astro.config.mjs`、`playwright.config.ts` 逐文件读 | 部分 |
| ci | 8 | `ci.yml` 全读，含 job 依赖、`continue-on-error`、Windows leg | 全覆盖 |
| integration | 28 | `cli.mjs`、`index.ts`、`verify-peers.ts`、`version-range.mjs`、`fonts.ts` 静态全读 | 全覆盖（静态） |
| config | 37 | 35 个模块的开关默认值全量 grep；关键类型契约逐文件对照 | 全覆盖（默认值/契约） |
| types | 37 | i18n、font、sidebar、comment 契约抽读 | 部分 |
| i18n | 15 | 10 locale × 318 key 全量脚本比对（缺/多/占位符） | 全覆盖（动态） |
| utils | 93 | Swup 生命周期、URL、feed、masonry、code-tree、TOC 等 20 余文件逐文件读；其余按调用点抽查 | 部分 |
| components/atoms | 68 | manifest 校验 + svelte-check + Icon/Button/Menu/ToggleButton 抽读 | 部分 |
| components/molecules | 39 | TOC、SeriesCard、卡片、分页等 12 个逐文件读 | 部分 |
| components/organisms | 44 | Search、Drawer、Music、Archive、FloatingControls、评论挂载等 10 个逐文件读 | 部分 |
| layouts | 2 | `Layout.astro` 全文、`BaseLayout` 引用链 | 全覆盖 |
| pages | 29 | 路由参数、`getStaticPaths`、RSS/llms/sitemap 端点全量 grep + 关键页读 | 部分 |
| styles | 37 | 仅经组件与 token 引用间接覆盖 | 未逐文件检查 |
| markdown-plugins | 58 | 注册链 + fields/code-tree/admonition 等 8 个插件逐文件读 | 部分 |
| scripts | 43 | anime、lighthouse、CI 辅助脚本读；`scripts/fonts/**` 未读 | 部分 |
| tests | 161 | 82 个 `node:test` 文件动态执行；Playwright spec 因缺 Chrome 未执行 | 部分（动态） |
| docs | 36 | SPEC、PLAN、`rules/`、packaging/markdown 文档抽读 | 部分 |
| skills | 17 | `check-skills.mjs` 动态校验 13 skills / 172 路径引用 | 部分（结构） |
| public | 76 | 只统计体积（37.4 MB），未审阅资产内容 | 未检查 |
| src/assets | 10 | 只统计体积（16.8 MB） | 未检查 |
| sample-content | 65 | 未作为产品逻辑阅读，仅作为构建输入 | 未检查 |
| data | 10 | 未检查 | 未检查 |
| components/other、src-other | 11 | 未检查 | 未检查 |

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
| 类型安全 | `type-check` 10 errors；`as never` 至少 6 处；`getCollection` 泛型误用 | 不达标（31、25） |
| 可访问性 | `<aside role="dialog">` 无 `aria-modal`/焦点陷阱；a11y spec 只在被注释掉的分支运行 | 不达标（34、43） |
| 测试可信度 | 546 个 node 断言全绿；但 `pnpm test` 收集错乱、visual golden 被忽略、评论用例整段 `test.skip` | 部分可信（33、40、42） |
| Lint | 唯一 CI lint 为 `continue-on-error`，本地命令默认 `--write` | 不达标（36） |
| Svelte 5 迁移 | 100 warnings，含已弃用 `<slot>` 与 `state_referenced_locally` | 未完成（35） |
| i18n | 10 locale × 318 key，缺失/多余/占位符差异均为 0 | 达标 |
| 构建 | `astro check` 0 errors；生产构建成功；Atom/Markdown/skills/font schema 校验全绿 | 达标 |
| 依赖与打包 | `check:package-manifest` 通过；但 `themePeers()` 与 `verify-peers` 口径不一致 | 部分（54） |
| 文档一致性 | `AGENTS.md` 声称提交前 0 errors，与实测 `type-check`/`svelte-check` 冲突；注释引用已删符号 | 不达标（31、35、20） |

## 结论

70 条：必改 12、该改 30、可改 28。三个系统性主题：

1. **输出转义与供应链**：63 的 JSON-LD 注入、69 的不可核验 action 是唯二可直接升级为安全事故的条目。
2. **集成 / 打包层会静默改变用户项目**：21、22、23、54–62，覆盖备份、依赖、配置判定与包体 61 MB。
3. **持久 shell 与 Swup 生命周期没有统一所有权**：26、27、29、44–46，外加 28 的第三方默认值仍不可证。

内容管线的正确性缺陷集中在 4–9、15；`type-check`/`svelte-check` 红灯与 CI 门禁缺失（31–36）使这些问题无法在合并前暴露。测试数量不是问题，测试入口和门禁才是。

## 未检查

- **浏览器可观察行为**：Chrome 缺失，411 个使用 `channel: "chrome"` 的 Playwright 用例全部在 `browserType.launch` 阶段失败；通过的 79 条实际是被 Playwright 误收集执行的 `node:test`。焦点陷阱、滚动锁、Swup 动画竞态均无运行时证据。
- **包模式消费者**：本仓库 `package.json` 无 `bin`/`main`/`exports`，npm 包由外部 `yCENzh/shirones` 组装；未运行其流水线，`NOT_VERIFIED`。
- **Windows 专属路径**：CI Windows leg 只跑 4/82 个 node 测试；watcher 分隔符等结论为静态推断。
- **Node 26**：全部动态结果来自 Node v24.22.3，低于 `engines.node >=26.13.0`。
- **28**：`<script is:inline>` 是否被 `@swup/astro` 重执行取决于第三方默认值，仓库内不可证。
- **未逐文件检查**：`styles/`、`public/`、`sample-content/`、`data/`、`scripts/fonts/`、部分 atoms/organisms/pages，以及 `src/utils` 中未被调用点触达的实现。

## 已排除候选（读过但不可报告）

内容导出丢数据、eject 覆盖、字体重命名原子性、`loadScriptOnce` 泄漏、Waline 卸载泄漏、TopAppBar 监听重复、fab-responsive 泄漏、番剧全失败快照、`text-collector` 网络抓取、tag/分类聚合重复查询、`rehype-fields` 标签、series 排序忽略 `publishedAt`、escape-numeric 注册顺序。i18n 十语言 key 集合与占位符已全量核对，0 差异。


集成/打包复核另否决：未知命令 exit 0（`default:` 已设 `exitCode = 1`）、CLI 缺 `--dry-run`（未承诺）、obsolete icon sets 未自动删除（文案明示手工处理）、`ensureAstroConfig` 缺 `template/` 抛 ENOENT（入口已 `existsSync` 守卫）、`GlobalStyles`/`ButtonTag` 死引用（全仓零命中）、`info` 引擎版本误报（无可复现输入）、`preinstall: npx only-allow pnpm` 破坏非 pnpm 安装（未复现）、`content-validate.yml` 从未被调用（文件头声明供内容仓 `workflow_call`）、Biome 只扫 `src`（`package.json` 的 lint/format 同为 `./src`，范围一致）。
