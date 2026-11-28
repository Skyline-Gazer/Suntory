# Shirone 全量质量审计（2026-11-28）

- **Status:** DRAFT（覆盖缺口仍未完成）
- **Created:** 2026-11-28
- **Updated:** 2026-11-28（仅补充迁移元数据）
- **Baseline:** `ea3372de72f51e5680771345892cfc844dc1e434`（原始审计基线；该提交仅添加 SPEC / PLAN，产品源码等价基线为 `2a91f32510384f7c26dfa5984ab47721a836ecf2`）
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Related:** [Evidence index](../evidence/2026-11-28-baseline-quality/README.md)
- **说明：** 原始 1–30 项发现及结论原样保留；静态发现、报告所述测量与独立运行时验证不可混淆。当前仍有未检查范围，不能认定全量审计完成。
- **范围**：`src/`、`src/integration/`、`scripts/`、`tests/`、`package.json`、`docs/`
- **方法**：逐文件阅读定位；`npm pack --dry-run --json` 实测包体；i18n 十语言 key 集合与占位符全量比对；未运行测试（见「未检查」）
- **本提交不修改任何代码**，仅新增本报告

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

### 2. [必改] 番剧同步部分失败也提交快照，exit 0

- **位置**：`scripts/anime/providers/bangumi.mjs:111`、`scripts/anime/sync.mjs:101`
- **问题**：任一 provider 抓取失败仍把已抓到的部分写成新快照并成功退出。触发：Bangumi 限流一次 → 线上番剧列表少一半，CI 绿。
- **修**：任一 provider 失败则保留旧快照，非零退出。
- **不修**：站点数据无声缩水，且没有任何告警。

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

### 9. [该改] `SeriesCard` 不给 `url`，permalink 模式下 404

- **位置**：`src/components/molecules/SeriesCard.astro:103`；调用点 `src/pages/posts/[...slug].astro:78`、`src/pages/[...permalink].astro:84`、`src/pages/series/[slug]/index.astro:53`
- **问题**：缺 `url` 时回退默认 `/posts/<slug>`，三个调用点都没传。
- **修**：卡片内部调 `getPostUrl`，或三个调用点补 `url`。
- **不修**：开启 permalink 后系列卡片全是死链。

### 10. [可改] sitemap 过滤用子串匹配

- **位置**：`src/config/sitemapFilter.ts:42`
- **问题**：`pageUrl.includes('/p/')` 把任何含 `/p/` 段的路径都当成短链排除。
- **修**：取 pathname 首段精确比较。
- **不修**：误排除部分正常页面，sitemap 少条目。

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

## 首选 8 处（按收益排序）

| 序 | 为什么排前面 | 影响 |
| --- | --- | --- |
| 21 | starter 判定只看 `.astro` | 污染用户 `src/assets` |
| 22 | 字体子集缓存键缺源身份 | 静默发布旧字形 |
| 23 | 流式 YAML 被追加重复键 | 改坏用户 `pnpm-workspace.yaml` |
| 4 | 字段改写器穿透 fenced code | 代码示例被篡改 |
| 15 | UTC 日历日 vs 站点时区瞬时 | 合法输入构建失败 |
| 26 | 每次回首页泄漏列表 + observer | 内存单调上涨 |
| 27 | 解锁后 TOC 双绑 | Back 要按两次 |
| 29 | 弹窗跨导航 + 滚动锁 | 页面「卡死」 |

## 结论

30 条，无 P0。两个主题：

1. **集成 / 打包层静默损坏用户文件**：21、22、23，加上 14 的 61 MB 包体。
2. **Swup 生命周期边缘**：26、27、29 已确认，28 的前提待证。

真正的正确性缺陷集中在内容管线（4、5、6、7、8、9、15），其余是资源与体验问题。

## Lean

约 **-400 行 + -50 MiB**（20 的死代码 + 14 的 `files` 白名单）。26–30 净增约 10 行守卫，不计入 Lean。

## 未检查

- 仓库无 `node_modules`：`astro check`、`tsc`、`biome ci`、Playwright、`check:package-manifest`、41 个 `tests/*.test.mjs` 均未运行。
- 28 的触发机制依赖第三方默认值，仓库内不可证。
- 未读：`src/utils/{mermaid,mermaid-interaction,waline-runtime,emoji-input,fancybox-runtime,github-cards}.ts` 生命周期段；`src/components/organisms/{Search,ContextMenu,FABMenu,SiteNavigationDrawer}.svelte`；`src/components/organisms/comment/{Giscus,Twikoo,Waline}.astro` 挂载路径；`src/pages/*.astro` 页脚本；Swup head 插件持久化。

## 已排除候选（读过但不可报告）

内容导出丢数据、eject 覆盖、字体重命名原子性、`loadScriptOnce` 泄漏、Waline 卸载泄漏、TopAppBar 监听重复、fab-responsive 泄漏、番剧全失败快照、`text-collector` 网络抓取、tag/分类聚合重复查询、`rehype-fields` 标签、series 排序忽略 `publishedAt`、escape-numeric 注册顺序。i18n 十语言 key 集合与占位符已全量核对，0 差异。
