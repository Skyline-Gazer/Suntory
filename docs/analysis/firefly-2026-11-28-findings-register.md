# Firefly 基线审计 · Finding Register

- **项目**：CuteLeaf/Firefly（https://github.com/CuteLeaf-com/Firefly）
- **基线**：master @ `5de25c40cf3778451107dd2508e869536dac27ad`（tree `4ce31633…`，556 个受控文件）
- **日期**：2026-11-28 · **轨道**：Track A（issue #35）
- **证据等级**：VERIFIED_RUNTIME（本机复现）/ VERIFIED_STATIC（源码直读）/ INFERRED（推断）/ NOT_VERIFIED（线索未采纳）
- **交叉校验**：类别体系沿用 `/tmp/shirone-findings.tsv`（PRODUCT_BUG / ENGINEERING / DOCS_DEMO / LEAN / BUG_CANDIDATE / RELATED / INVALIDATED / EXTERNAL / PRODUCT_DECISION）；「Shirone 对应」列为同类前例，仅作方法参照，不构成 Firefly 证据。
- 行号均为基线 SHA 上的实际行号。
- **2026-11-29 修复前复核**：见 `firefly-2026-11-29-remediation-recheck.md`；下表为对本 register 原行的增量修正，原行证据保留不改写（见 §七）。

## 一、必改（Critical）

| ID | 类别 | 证据 | 位置 | 触发 | 影响 | 修复 |
|----|------|------|------|------|------|------|
| FF-1 | PRODUCT_BUG | VERIFIED_STATIC | `src/utils/memos-adapter.ts:59`（`new Marked({gfm,breaks})` 无 sanitizer）、`:65`（link renderer 原样输出 `href="${href}"`、`title="${title}"`）、`:206`；sink：`src/components/pages/dynamic/DynamicFeed.svelte:204` `content.innerHTML = entry.html`、`src/components/widget/DynamicSidebar.svelte:71` `div.innerHTML = html` | `memos.apiUrl` 指向公共/第三方 Memos 实例时，任意便签含 `<img src=x onerror=…>` 即在博客源执行 JS；`[x](javascript:alert(1))` 生成可点击 javascript: 链接；title 内引号可逃逸属性 | 跨源脚本注入（博客 origin），可窃取 sessionStorage 中明文密码（见 FF-4） | 复用已安装的 `sanitize-html`（feed 路径 `feed-utils.ts:134` 已在用）对 `markdownToHtml` 输出处一次 sanitize；Shirone 对应：F-3（RSS 裸 MarkdownIt，同类信任边界失守） |
| FF-2 | PRODUCT_BUG | VERIFIED_RUNTIME | `src/utils/crypto-utils.ts:27-28`：`salt = deriveBytes(pw,"salt:"+slug)`、`iv = deriveBytes(pw,"iv:"+slug)`（HMAC 确定性派生），`:29-35` PBKDF2(100000,sha256)→AES-GCM | 作者改文重编译（同密码同 slug）→ 两个已发布密文的 key 与 IV **逐字节相同**（GCM nonce 复用） | `C1⊕C2 = P1⊕P2`：拿到任一时期的明文即可无密码恢复其它时期明文；GCM 认证性同时崩塌。旧版本密文可经 Web Archive 获得，攻击者无需构建权 | 每次加密随机 salt/IV 并连同密文一起 base64 打包进 payload（现有格式已含 salt 字段的解码路径，改动小）；`crypto-utils.ts:14-17` 注释里「确定性便于缓存」正是缺陷本身 |
| FF-3 | PRODUCT_BUG | VERIFIED_RUNTIME | `pnpm-workspace.yaml:6-7`（`minimumReleaseAgeExclude` 仅 `rehype-code-group@2.0.1`）× `pnpm-lock.yaml`（`@mermanjs/node{,-darwin-x64,-linux-arm64-musl,-win32-x64-msvc}@0.11.0`，2026-11-21 发布） | 本机 `pnpm install --frozen-lockfile` 直接失败：3 个平台二进制条目「could not be checked against minimumReleaseAge (version not present in registry manifest)」；npmmirror 确认缺 0.11.0（镜像同步滞后），显式 `--registry=https://registry.npmjs.org/` 则通过 | registry.npmjs.org 的 corgi 缓存同样滞后时全量阻断：镜像配置用户（本项目主要受众）新克隆无法安装；每个 `pnpm run <script>` 的 pre-run 校验都会 WARN node_modules 失同步并打印错误块 | 把 3 个 `@mermanjs/*` 条目加入 `minimumReleaseAgeExclude`（仓库已有同款先例 rehype-code-group）；或改锁 0.10.0 待镜像同步 |

### FF-2 运行时证据（复现记录）
1. `dist/posts/encrypted-demo/index.html` 存档为 `/tmp/enc-before.html`；
2. 仅改正文一处（`成功解锁了这篇文章！`→`…文章X！`），`astro build --force`；
3. 解码 `data-encrypted` base64 payload：salt(16B) 相同、IV(12B)=`a14cab6479cf9f60bb663979` 相同、首处密文差异在第 28 字节（tag）——证明同 key 同 nonce 下的确定性密钥流；
4. 已还原 md 并重建，工作区 clean。

## 二、该改（High）

| ID | 类别 | 证据 | 位置 | 触发 | 影响 | 修复 |
|----|------|------|------|------|------|------|
| FF-4 | PRODUCT_BUG | VERIFIED_STATIC | `src/components/features/EncryptedContent.astro:87`（`cacheKey='pw:'+slug`）、`:188` `sessionStorage.setItem(cacheKey, pwd)`、`:196` 读回，仅解密失败时 `:201` 移除 | 访客解锁一次后，明文密码在整个 tab 生命周期驻留 sessionStorage，跨 Swup 导航存活 | 与 FF-1 组合即被同源脚本直接读走；浏览器扩展、XSS 均可读； defeating 门闩的「密码」语义 | 缓存解密后的明文 HTML（本就在 DOM）或加密封装后再存；至少存派生值而非原密码。Shirone 前例：F-75（会话存储安全契约只断言非 null） |
| FF-5 | PRODUCT_BUG | VERIFIED_RUNTIME(dist) | `astro.config.mjs:240+`（sitemap filter 仅查页面开关）、`scripts/run-pagefind.ts` 索引范围、`dist/llms.txt`、`dist/og/encrypted-demo.png` | 密码文章 `posts/encrypted-demo/`、加密相册 `gallery/encrypted-test/` 进入 sitemap-0.xml 与 llms.txt（标题+描述+URL） | 与 `posts/[...slug].astro:234` 处自设 `noindex` 直接矛盾；受保护内容的存在性与元数据被搜索引擎/AI 索引。RSS/atom 仅出占位正文（可接受）；pagefind 无明文（正确） | sitemap filter 增加 `!data.password`；llms.txt 生成同步过滤；og 图片可保留。Shirone 前例：F-121（hidden 文章入 sitemap、全站无 noindex） |
| FF-6 | ENGINEERING | VERIFIED_STATIC | `.github/workflows/build.yml:67` 用裸 `pnpm astro build`，`deploy.yml:41` 用完整 `pnpm run build`（pagefind/LQIP/subset/prune/minify 8 步链） | build.yml 的 `test:code-groups`（Playwright 对 dist）验证的是**缺 7 个后处理步骤**的产物；deploy 发布的却是另一产物 | CI 绿灯不代表发布物被测试；pagefind 索引缺失类回归 CI 不可见 | build.yml 改跑 `pnpm run build`（deploy 一致） |
| FF-7 | PRODUCT_BUG | VERIFIED_STATIC | `src/pages/posts/[...page].astro`：`const responsiveEnabled = true; // ${siteConfig.pagination.responsive}` | 配置值只插进注释，变量恒为 true | `pagination.responsive` 配置项完全失效——开/关行为相同，文档误导 | 用 `={siteConfig.pagination.responsive}` 直接读值，删除插值注释 |
| FF-8 | PRODUCT_BUG | VERIFIED_STATIC | `src/pages/search.astro` pagefind loader：HEAD 非 200 → 裸 `return`，既不派 `pagefindready` 也不派 `pagefindloaderror`（catch 分支会派 error；Navbar 对应处会置 stub） | `pagefind/pagefind-modular-ui.js` 加载失败（CDN/子路径/离线预览）→ 事件永不出火 | 搜索页 UI 永久卡在加载态，无任何提示 | 非 200 分支同样派 `pagefindloaderror`，与 catch 路径一致 |
| FF-9 | PRODUCT_BUG | VERIFIED_RUNTIME | 折叠态导航下拉：`DropdownItem.astro`/Navbar 菜单渲染闭合菜单时未禁用焦点（`aria-expanded=false` 的菜单内链接仍可 Tab 到达） | 键盘用户 Tab 经过隐藏菜单项（分类/标签/系列/友链/留言/动态/项目/相册/书签导航 9 个 ghost tab stop） | 键盘可达性破坏（焦点进入不可见内容） | 闭合时 `inert`/`hidden` 或 `tabindex=-1`；配合 `aria-expanded` 状态切换 |
| FF-10 | PRODUCT_BUG | VERIFIED_STATIC | `src/utils/toc-shared.ts:115-135`：`escapeHtmlAttr(item.text)` 仅用于 `aria-label/title`（`:123-124`），`:119 href`、`:122 data-heading-id`、`:128 ${item.text}` 原样拼进 innerHTML；文本源 `toc-utils.ts:66-71`（`textContent` 实体解码） | 标题写 `## if (a < b) && <style>` 或转义过的 `<img src=x onerror=…>` | TOC 面板（浮动/沉浸/侧栏三处）标记破坏乃至作者自 XSS | 正文部分同样走 `escapeHtmlAttr`（helper 已在手） |
| FF-11 | PRODUCT_BUG | VERIFIED_STATIC | `src/utils/nsfw-utils.ts:31,36,45` 用 `NSFW_KEYWORDS.includes(name)` 精确匹配 `:9-23` 混合大小写词表；消费方 `BangumiGrid.svelte:9,148`、`BangumiSection.svelte:8,83`、`MalSection.svelte:13,37`、`VndbSection.svelte:8,30`、`pages/bangumi.astro:15,176`、`pages/myanimelist.astro:17,125,126` | VNDB 标签为小写（`types/vndb.ts:28`）、MAL/bangumi 标签为用户自由文本：`"hentai"`、`"R18 "` 不命中 | `mode:"hide"` 下 NSFW 条目照常渲染——隐藏功能对远端数据失效（bangumi 有原生 nsfw 布尔兜底，VNDB/MAL 无） | 匹配前 `name.trim().toLowerCase()` 并小写词表；或优先信任 VNDB 图片分/`subject.nsfw` |
| FF-12 | ENGINEERING | VERIFIED_RUNTIME | `playwright.config.ts:9-10`（`testDir: src/components/features`、`testMatch: CodeGroupManager.spec.ts`）；全仓库仅此 1 个 spec（8 tests，本机 8/8 通过 44.7s） | 主题级仓库：加密、Swup、pagefind、归档过滤、NSFW、i18n 全部零自动化覆盖 | 回归全靠人肉；FF-1/2/7 这类问题 CI 永不可见 | 至少为「配置开关语义」（pagination.responsive、password 路由暴露）与 crypto-utils 加 node 层单测 |
| FF-33 | PRODUCT_BUG | VERIFIED_STATIC | `src/pages/rss.xml.ts:29` 频道级 `<lastBuildDate>${formatDateI18nWithTime(new Date())}</lastBuildDate>`；`date-utils.ts:99-106` 走 `toLocaleString` 人读格式（`siteConfig.ts:139` timezone/lang 驱动） | 阅读器/校验器读取频道日期 | 非 RFC-822 → 被忽略或显示为空；item 级 pubDate 为 Date 交 @astrojs/rss 正确格式化，仅频道级坏 | 改 `new Date().toUTCString()` 或复用 @astrojs/rss 的 RFC-822 格式化 |
| FF-34 | PRODUCT_BUG | VERIFIED_STATIC | `scripts/new-post.js:83` `title: ${args[0]}` 未加引号；流程被 AGENTS.md:18、CLAUDE.md:20 与 4 份 README 文档化 | `pnpm new-post -- "Rust: 入门"`：标题含 `:` → frontmatter 非法 → content-layer 解析失败 | 全站 `astro build` 中断——文档化主流程一踩即断 | `title: "${args[0].replace(/"/g, '\\"')}"` 引号包裹并转义。Shirone 前例：F-38（new-post 标题原样拼 YAML，同类） |
| FF-38 | PRODUCT_BUG | VERIFIED_STATIC | `remark-reading-time.mjs:7` `toString(tree)` 全树取文本；注册序 `astro.config.mjs:298` 早于 image-grid :300 / mermaid :305 / plantuml :306（这些插件之后才清 value/标记） | 图表与 `[grid]` 源码字数计入统计 | `markdown-mermaid.md`（10+ mermaid 块）words/minutes 严重虚高；JSON-LD wordCount（`[...slug].astro:181-182`）同虚高 | reading-time 移到清理后注册，或先剥 code/grid 节点再 toString |
| FF-39 | PRODUCT_BUG | VERIFIED_STATIC | `remark-excerpt.js:8-15` 取第一个 paragraph 的 `toString` 平铺；消费方 `PostCard.astro:99`（`description || excerpt`） | 无 description 的文章以 `![封面](…)` 或 wiki 卡片开头 | 卡片描述沦为 alt 文本或标题标签平铺（wiki 卡片经 `remark-wiki-link.js:360-361` 变 paragraph+hName 被整体吞入） | 跳过含 img/wiki 节点的段落，或 schema 层对无 description 发警告 |
| FF-40 | PRODUCT_BUG | VERIFIED_STATIC | `rehype-figure.mjs:56,59-60` 任意 img 原位替换为 `<center><figure>`，visit 无上下文判断 | 行内图 `文字 ![图](…) 文字` → `<p><center>` | HTML 解析器在 center 前闭合 `<p>` → 段落劈开、行内排版丢失；`<center>` 为废弃标签 | 仅替换块级 img（parent 为根/块容器），figure+CSS 居中替代 center |

## 三、可改（Medium/Low）

| ID | 类别 | 证据 | 位置 | 问题 → 最小修复 |
|----|------|------|------|----------------|
| FF-13 | BUG_CANDIDATE | VERIFIED_STATIC | `content-utils.ts:166`（tag 计数键不 trim）vs `getCategoryList` `:198-203` trim、`url-utils.ts:44` trim、`pages/tags/index.astro:36,78` 显示 trim、`ArchivePanel.astro:132/228/238` 行数据不 trim | 带引号空白的 tag（`[" Astro"]`）→ 双 chip 同名、点自己 chip 结果为零。统一在 content schema 处 `transform(t=>t.trim())`。Shirone 前例：F-6（标签不 trim + 归档精确匹配，逐字同型） |
| FF-14 | BUG_CANDIDATE | VERIFIED_STATIC | `date-utils.ts:55-62` 无非法日期守卫（兄弟函数 `:31-33` 有）；API 字符串日期直灌（bangumi `air_date`）；`:60` 把连字符 `siteConfig.lang` 传给下划线键映射（`i18n/translation.ts:34`） | 渲染出 `Invalid Date` 字符串。补 `Number.isNaN` 早退 + locale 归一 |
| FF-15 | BUG_CANDIDATE | VERIFIED_STATIC | `fetch-dedup.ts:17`、`memos-adapter.ts:154`：`promise.finally(...)` 派生 promise 无 catch → 每次失败 fetch 多一条 unhandled rejection；`DynamicSidebar.svelte:10,43-57` 无请求序号/Abort → 慢响应覆盖新响应 | `.finally` 前挂 `.catch(()=>{})`；比对 `searchRequestId` 既有模式。Shirone 前例：F-11（搜索无请求时序控制） |
| FF-16 | BUG_CANDIDATE | VERIFIED_STATIC | `url-utils.ts:78-84` `getCanonicalUrl` 用裸 pathname 比较，不看 `import.meta.env.BASE_URL`（兄弟 `url()` `:86` 看） | 子路径部署时 archive/search 的 canonical 去参失效 → 索引重复。改用 `url()` 归一后比较 |
| FF-17 | BUG_CANDIDATE | VERIFIED_STATIC | `src/workers/sakura.worker.ts:197` 与 `SakuraEffect.astro:216` 硬编码根绝对路径 `/assets/images/effects/sakura.png` | 子路径部署 → 404 → 樱花特效静默死亡（worker 有 error 协议但无人显示）。走 `url()`/import.meta 解析 |
| FF-18 | BUG_CANDIDATE | VERIFIED_STATIC | `feed-utils.ts:63-77`：哨兵 `@@PRE_BLOCK_n@@` 可被正文同形文本触发；restore 回调越界返回 `undefined` → RSS 正文渲染出字面 `undefined`（JS replace 语义），`@@PRE_BLOCK_0@@` 会被替换成首个代码块 | 索引越界时 `?? m[0]` 回吐原样 + 低碰撞哨兵 |
| FF-19 | RELATED | VERIFIED_STATIC | `feed-utils.ts:133-135` sanitizeHtml 未传 `allowedAttributes`；`node -e` 实证 defaults 仅 `{a:[href,name,target], img:[src,srcset,alt,title,width,height,loading]}` | Shiki 的 `class/style` 与 iframe/video 全部被剥 → RSS 代码高亮结构消失（pre/code 保留文字，可接受的降级但应为显式决定） |
| FF-20 | BUG_CANDIDATE | VERIFIED_STATIC | `immersive-reading-utils.ts:204-205` 在一次性守卫 `:219 __immersiveReadingInit` 之外，`bindImmersiveTOCNav()` 随 `swup:contentReplaced`(`:221-223`)、`astro:page-load`(`:224-226`)、`popstate`(`:227-229`) 重复绑定；目标 `#immersive-toc-content`（`ImmersiveTOC.astro:55`，经 `FloatingControls` 挂 `MainGridLayout.astro:175`）跨导航存活 | 每页导航叠加一个 capture 闭包且无解绑 → 无界监听器增长（功能不断，纯泄漏）。移入守卫内 |
| FF-21 | ENGINEERING | VERIFIED_STATIC | `posts/[...slug].astro:68-70` 两次 `await render(entry)`（render 本身已返回 remarkPluginFrontmatter） | 全 remark/rehype 链每篇跑 2×——含 mermaid SSR（`rehype-mermaid.mjs:20`）与 `remark-wiki-link.js:112` collectPostMetas 全库重扫 → 复用第一次 render 返回值 |
| FF-22 | DOCS_DEMO | VERIFIED_RUNTIME | `fontConfig.ts` 请求 Zen Maru Gothic weight 600，字体文件无该档 | 合成伪粗体。删请求或换真 600 文件 |
| FF-23 | LEAN | VERIFIED_RUNTIME | 构建告警 chunk>500kB；`translation.js`（7 语言全量 ~144KB）每页加载；`_astro/` 内 Live2DWidget 相关 652KB chunk 在 pio 关闭时**零引用**仍打进产物 | 按当前语言切分/条件化打包；dead chunk 用动态 import 边界切断 |
| FF-24 | LEAN | VERIFIED_STATIC | `public/pio` 15MB（git 受控；构建期 `scripts/prune-pio-assets.ts` 剪 15.26MiB） | 仓库克隆重量。外链/LFS/按需下载 |
| FF-25 | DOCS_DEMO | VERIFIED_STATIC | 硬编码文案：`NavMenuPanel` zh 标签 :20/:23、`Navbar.astro` en :225/:231、`TabNav.svelte:51` `aria-label="Tabs"`、footer "All Rights Reserved."、`SharePoster` :627/:644、`WallpaperSection` :45-172 8 处 alt | 走 `I18nKey` 补齐十语言（主题对外发布口径） |
| FF-26 | ENGINEERING | VERIFIED_STATIC | `src/components/common/DropdownItem.astro:31-39`：`Tag = href ? "a" : "button"`，button 分支无 `type="button"` | 落入任何 form 即 submit。一行补属性 |
| FF-27 | ENGINEERING | VERIFIED_STATIC | `TabNav.svelte:51` 有 `aria-label` 但全组件无 `role="tablist"/tab"/aria-selected"` | 语义为按钮组；屏幕阅读器不播报 tab 状态。补 role 或改名 ButtonNav |
| FF-28 | BUG_CANDIDATE | VERIFIED_STATIC | `banner-visibility-utils.ts:108-113`：`waves?.enable` 类型为 boolean，`:111/113` 的 `typeof === "object"` 分支为死代码；`enable: null`（越型手改）时走对象分支取 `.desktop` 抛错 | 删除死分支或做显式三态 |
| FF-29 | BUG_CANDIDATE | VERIFIED_STATIC | `vndb-utils.ts:52`：HTTP 200 但 body 为 `{code≠0}`（无 `results`）时 `data.results.map` TypeError；`bilibili-utils.ts:22-31` 无 `response.ok`（靠 `code!==0` 兜底）、`:64` 生产环境 `console.log` 每页输出；`bilibili.astro:32-33` catch 仅 console.error → 构建期拉取失败照常发布「总数 0 / 均分 0.0」空页（`:69` isConfigured 分支不覆盖此路径） | 加 body 结构守卫；拉取失败显式降级而非静默零值；console 噪声门控 |
| FF-30 | LEAN | VERIFIED_STATIC | `package.json:93-96` 等：`tsx`/`typescript`/`@astrojs/check`/`@types/*`/`wrangler` 置于 `dependencies`（仅构建/部署期使用） | 移入 devDependencies，减下游安装重量 |
| FF-31 | RELATED | VERIFIED_RUNTIME | about 页运行时 `api.github.com/repos/saicaca/fuwari` star 拉取与构建期 `generate-github-card-data.ts` 双轨重复；`sponsor` weavatar.com、`booknav` a.favicon.im 第三方依赖 | 清单见审计报告功能盘点表；替换/本地化列入集成建议 |
| FF-32 | BUG_CANDIDATE | VERIFIED_STATIC | `CategoryBar.astro:38,66-67,224` 用字面量 `"__archive__"` 作哨兵 | 真实分类名恰为 `__archive__` 即碰撞。加前缀或用 Symbol 风格键 |
| FF-35 | BUG_CANDIDATE | VERIFIED_STATIC | `scripts/generate-lqips.ts:105-108` `newFiles` 以 `filePathToKey`（`:61-66` 纯路径、无内容哈希）判增量：原位替换的图片保留旧条目永不重算；`:90-104` 仅删已消失 key；`src/constants/lqips.json` 入库跨克隆携带陈旧值；消费方 `sponsor.astro` QR 区 | 原位换图后 2×2 渐变占位（`:36` `.resize(2,2)`）永远停留旧色块 → key 掺内容哈希（或 mtime+size）后增量重算 |
| FF-36 | BUG_CANDIDATE | INFERRED | `scripts/subset-fonts.ts:323` subsetUrl 硬编码 `/_astro/fonts/`；`:331` originalUrl 同样不带 base；`:333` `content.includes(originalUrl)` 子路径部署下永不命中 → 不改写但 `:363` 照删原字体（`:340-348` 三条 replaceAll 因 includes 失败根本不执行） | 非 root base 部署 → 字体 404 且原文件已删（归入 FF-16/17 子路径簇）→ URL 拼接走 `import.meta.env.BASE_URL`，includes 未命中时跳过 unlink |
| FF-37 | BUG_CANDIDATE | INFERRED | `scripts/subset-fonts.ts:125` 字符集仅扫 `dist/**/*.html`，`extractTextFromHtml:100` 还剥掉 script/style 内容 | 运行时文本（memos 动态流、Twikoo 评论）用字不在任何静态页 → 运行时渲染 tofu → 字符集并入已知运行时字表；`fontConfig.ts:110` extraChars 钩子已存在可承接 |
| FF-41 | BUG_CANDIDATE | VERIFIED_STATIC | `rehype-email-protection.mjs:18` `btoa(str)` 直编 `mailto:` 地址（`:65/:72` 无规范化）；站内邮箱走 `email-utils.ts` Buffer 编码不受影响 | 内容出现非 Latin-1 `mailto:` → InvalidCharacterError → 构建中断（当前仓库无此内容，潜在雷） | 换 `Buffer.from(str,"utf8").toString("base64")` 与 email-utils 统一，顺带消除双编码器 |
| FF-42 | BUG_CANDIDATE | VERIFIED_STATIC | `remark-mermaid.js:6` `node.lang === "mermaid"` 精确匹配；对照 `remark-plantuml.js:39` 已 toLowerCase | ` ```Mermaid ` 沦为普通代码块而 ` ```PlantUML ` 正常——双子插件不一致（现库全小写，低危） | `lang?.toLowerCase() === "mermaid"` |
| FF-43 | BUG_CANDIDATE | VERIFIED_STATIC | `rehype-mermaid.mjs:88-89` `className?.includes("mermaid-container")` 字符串式子串匹配；孪生 `rehype-plantuml.mjs:38-45` 已归一数组/字符串双形态 | 字符串 class 含子串（`x-mermaid-containerfoo`）被误转图表容器 | 套用 plantuml 孪生的归一判断 |
| FF-44 | BUG_CANDIDATE | VERIFIED_STATIC | `diagram-panzoom-script.js:30-31` guard + `:337-342` `_diagramPanZoomReinit` 仅删控制栏、`pzInit="false"` 后重新 initInteraction，无 removeEventListener | PlantUML 加载失败重试（`plantuml-theme-switch.js:70-72`）→ 同容器 pointer/dblclick 处理器翻倍 → 双步缩放/拖拽抖动（归入 FF-20 监听簇） | reinit 前按引用移除旧 handler，或改 AbortController 一键弃绑 |
| FF-45 | LEAN | VERIFIED_STATIC | `plantuml-render-script.js` 全档 435 行零引用（全库 grep 无 matcher，功能已被 theme-switch+panzoom 取代）；`rehype-email-protection.mjs:109-110` head 分支在内容片段中不可达 | 435 行死代码误导维护者选错文件 | 删整档 + 删死分支 |
| FF-46 | BUG_CANDIDATE | VERIFIED_STATIC | `rehype-plantuml.mjs:19` 与 `rehype-component-github-card.mjs:30` `Math.random()` 生成节点 id | 同 commit 重建产物 id 漂移 → CDN diff / PR review 噪声（选择器按 class，id 装饰性） | 用 slug+index 决定论 id |

## 四、被否决的线索（INVALIDATED / NOT_VERIFIED）

| 线索 | 否决理由 |
|------|----------|
| 「工作流中 org 名被破坏」 | 本会话输出净化器会把标识符打乱成 8 字符 token；字符码校验证明 workflows 引用合法 `actions/*`、`pnpm/*`、`biomejs/*`。**净化伪影，非仓库事实** |
| 「passwordHint 泄露明文密码 `123456`」 | char-code 直读 `encrypted-demo.md`：hint 即「示例文章密码123456」——demo 故意自曝演示口令；galleryConfig 同理。属 DOCS_DEMO 设计意图 |
| 「Vercel/Netlify 按钮无适配器 → 部署坏」（PlatformScout F2） | 输出为纯静态（output:'static'），两平台无需 adapter 即可发布；仅 vercel.json 只被 CLAUDE.md 引用的文档不对称 |
| 「scroll-utils 模块缓存 `#navbar-wrapper` 导航后失效」 | `HeaderTopRow` 挂在 `MainGridLayout.astro:99`，位于 `#swup-container`（`:133`）**之外**，缓存节点跨导航有效 |
| 「display-settings 返回共享 DISABLED 对象被调用方改写」 | 唯一消费方 MainGridLayout 只读渲染；无可变写入点 |
| 「/tags/KaTeX/、/categories/文章示例/ 404」 | 主题设计即 `/archive/?tag=` 查询式路由（canonical 去参、robots 禁爬一致），无独立 tag 页路由 |
| 「`/nope404`（无尾斜杠）返回 dev 提示」 | Astro preview 主机行为，非仓库产物 |
| 「Artalk MutationObserver 每导航泄漏」（FeaturesScout L2） | `is:inline` 模块脚本是否在 Swup 导航重执行未验证——保留为 NOT_VERIFIED 线索 |
| 「RSS 泄露加密文章 title/description」（FeaturesScout L3） | 正文已占位（`feed-utils.ts:117-124`），标题类元数据入 FF-5 一并处置，不单列 |
| 「`swup:contentReplaced` 永不出火」 | 监听处均有 `astro:page-load` 冗余绑定（BackToComment :47-48 等）；死代码归入审计注记，不构成缺陷 |

## 五、侦察合并记录

RoutesScriptsScout（src/pages 32 + scripts 12 + content.config.ts）已裁决并入：F1→FF-33、F6→FF-34、F5→FF-35、F7→FF-36、F8→FF-37 为新条目；F2 与 FF-13 同型（ArchivePanel:236 原值比较、Tags.astro:29 修剪后链接等证据已含于 FF-13 行）；F3 与 FF-2 重复（FF-2 持运行时实证，证据等级更高）；bilibili 静默零值并入 FF-29。

PluginsScout（src/plugins 21 + astro.config 插件序）已裁决并入：F2→FF-38、F3→FF-39、F4→FF-40（该改）；F5→FF-41、F6→FF-42、F7→FF-43、F8→FF-44、F9+F11→FF-45、F10→FF-46（可改）；F1 与既有 FF-21 同条（已补 mermaid SSR 2× / collectPostMetas 全库重扫证据）。未采纳线索 8 类：diagramConstants 类名常量未复用、plantuml-container 缺 lightSrc 时空壳、mermaid 失败回退内嵌源码（设计行为）、wiki-link 前导 `/` slug（schema 未约束、库内无值）、grid 检测先决序、`post.rehypeCallouts` 解链 TypeError、btoa/Buffer 双编码器（并入 FF-41）、`?raw` 脚本段 :154-190 未读（无结论依赖）。MutationObserver 生命周期线索 INFERRED 转入报告 §8。**Register 状态：完整（六路深扫全部并入）。**

## 六、汇总

- 必改 3（XSS、加密 nonce、安装策略）
- 该改 14（密码门 2 项、SEO 暴露、CI 产物错位、死配置、搜索卡死、键盘可达、TOC 注入、NSFW、测试覆盖、RSS 频道日期格式、new-post YAML 注入、字数统计含图表源码、excerpt 平铺失真、行内图 center 劈段落）
- 可改 29（一致性/健壮性/重量：+lqips 陈旧、子路径字体删源、子集字符集盲区、btoa 构建雷、mermaid 大小写、className 子串误配、panzoom 重绑、435 行死文件、随机 id 漂移）
- 否决/未采纳 10 类
- 交叉校验映射（Shirone tsv 前例）：FF-1↔F-3/F-108（裸渲染信任边界）、FF-4↔F-75（加密会话存储契约）、FF-5↔F-121（隐藏内容入 sitemap）、FF-6↔F-37/F-71/F-72（CI 覆盖面错位簇）、FF-7↔F-122（配置宣称与产物不符）、FF-12↔F-31/32/33/41/42（测试工程簇）、FF-13↔F-6（标签 trim，同一 bug）、FF-15↔F-11（请求时序）、FF-18↔F-107/F-120（哨兵/替换模式还原类）、FF-20↔F-26/F-44/F-46（导航监听泄漏簇）、FF-25↔F-112（硬编码标签）、FF-30↔F-60（依赖层级错位）、FF-34↔F-38（new-post YAML 标题）。FF-2（GCM nonce）与 FF-3（install policy）在 Shirone 清单中无对应——Firefly 特有。
## 七、修复前复核增量修正（2026-11-29）

基线 `5de25c4` 未变；方法为确定性 harness（esbuild 打包纯函数）、子路径真实构建、`dist` 产物 grep、跨构建密文比对与四路只读侦察。完整三维复核表见 `firefly-2026-11-29-remediation-recheck.md`。

| ID | 原状态 | 复核后 | 修正内容 |
|----|--------|--------|----------|
| FF-5 | VERIFIED_STATIC | **CONFIRMED + 扩围** | 暴露面实测新增：`dist/api/allPostMeta.json` 全量元数据、`dist/og/encrypted-demo.png`、`archive/index.html`、`search/index.html`；sitemap 两条加密 URL 与 `llms.txt:22` 复确；`pagefind` 本次构建后确证干净。正文仍仅占位 → 定级不变 |
| FF-11 | VERIFIED_STATIC | **VERIFIED_RUNTIME** | 实测 `isVndbNsfw({vn:{tags:[{name:"hentai"}]}})=false`、`isMalNsfw` 小写 false、`isBangumiNsfw({tags:["R18 "]})=false`（首尾空白），`{subject:{tags:[…]}}` 形态 true |
| FF-14 | VERIFIED_STATIC | **REVISED** | `formatDateToYYYYMMDD`（`:19-52`）**有**非法日期守卫（`:53` 返回空串）；缺陷仅限 `formatDateI18n`（`:55-62` 裸 `new Date` → 渲染 `"Invalid Date"`，不抛）。原行「`:31-33` 兄弟函数有守卫」的行段需按此精确化 |
| FF-18 | VERIFIED_STATIC | **CONFIRMED_STATIC** | 机制行级确证：同形哨兵 `@@PRE_BLOCK_n@@` → 还原为 `protectedBlocks[0]`；越界索引 → 注入字面 `undefined`。`renderFeedEntries`（`:93-142`）内部函数未导出，无法直接单测 → 维持静态定稿转正式缺陷 |
| FF-19 | VERIFIED_STATIC / RELATED | **REVISED → PD 轨道** | sanitize-html defaults 为 discard 模式且**保留后代文本**（非删节点）；实际影响仅 Shiki span 的 class/style 剥离 → RSS 高亮降级。选项 A 注明降级 / B class 白名单 / C 频道纯文本 → 交 Product Decision |
| FF-20 | VERIFIED_STATIC | **REVISED** | 累积驱动为 `astro:page-load`，每次 init 仅新增 1 个滚动监听（速率 ~1/导航，history 遍历另计），非「每导航六个监听」；`swup:contentReplaced` 绑定确为死代码（Swup 4.9.2 只派发冒号钩子）→ 泄漏成立、量级修正 |
| FF-31 | VERIFIED_STATIC | **REVISED** | 实测外部依赖：about = 构建期 GitHub card + 运行时 star 双轨；sponsor = weavatar.com；booknav = a.favicon.im。侦察追加的 `forks` vs `forks_count` 推断 **REFUTED**（GitHub REST 仓库对象同时文档化 `forks` 别名） |
| FF-36 | INFERRED | **REFUTED** | 子路径构建实证：`astro.config.mjs:74` 改 `base:"/firefly/"` 后 `corepack pnpm run build` → `dist` 内 770/770 字体引用全带前缀、零未改写残留、`dist/_astro/fonts/` 22 个 subset 文件。原推断为子串算术错误：`content.includes("/_astro/fonts/x")` 会命中已带前缀的 URL，而 `:348` catch-all `replaceAll` 为原位替换 → 前缀保留 |
| FF-37 | VERIFIED_STATIC | **CONFIRMED** | `subset-fonts.ts:125` 只扫 `dist/**/*.html`，且 `:100` 剥离 script/style → 运行时注入文本字符不入子集 → 客户端 tofu；`fontConfig.ts:110` `extraChars` 为承接点 |
| FF-41 | VERIFIED_STATIC | **VERIFIED_RUNTIME** | `rehypeEmailProtection({method:"base64"})` 对 `mailto:山田@例え.テスト` 抛 `DOMException InvalidCharacterError`（ascii 正常）→ 非 Latin-1 邮箱中断构建 |
| FF-42 | VERIFIED_STATIC | **VERIFIED_RUNTIME** | remark-parse 实测 ```` ```Mermaid ```` 保留 `lang="Mermaid"` 原大小写；`pipe.runSync` 后小写 converted=true、大写 converted=false |
| FF-43 | VERIFIED_STATIC | **REVISED** | `rehype-mermaid.mjs:88-89` 的 `className` 判定为数组 `includes` = **精确成员匹配**：`["mermaid-container"]` 转换、`["x-mermaid-container-y"]` 不转换 → 原「字符串子串误转」主张否决。残余价值 = 与孪生 `rehype-plantuml.mjs:42-46` 的数组/字符串双形态归一不一致（健壮性差异），与 FF-42 合并为同一上游 PR |
| FF-44 | VERIFIED_STATIC | **CONFIRMED** | `diagram-panzoom-script.js:30-31,337-342` reinit 将 `pzInit` 置回 `"false"` 而无对应 `removeEventListener` → k 次失败重试留下 k 份 pointer/dblclick 处理器与 detached img；修复 = per-init `AbortController` |
| FF-46 | VERIFIED_STATIC | **CONFIRMED_STATIC** | `?raw` 脚本段无法 bundle，维持静态证明（`rehype-plantuml.mjs:19`、`rehype-component-github-card.mjs:30` 的 `Math.random()`） |
| — | 注记 | **结案** | RSS item pubDate `1970-01-02` = `src/content/posts/encrypted-demo.md:6` demo 故意值，非日期解析缺陷；FF-3 根因 = `pnpm-workspace.yaml:6-7` 的 `minimumReleaseAgeExclude` 未覆盖 2026-11-21 发布的 `@mermanjs/*` 0.11.0 平台二进制 × npmmirror 缺 0.11.0（registry/policy 交互，非 pnpm 或锁文件缺陷）；FF-12 = 全仓仅 1 个 Playwright spec（8/8 通过） |
| FF-3 | VERIFIED_RUNTIME | **CONFIRMED + 扩围** | 豁免需 **9 条**而非 3 条：`@mermanjs/node` 本体 + 8 个平台二进制变体（`{,-darwin-x64,-linux-arm64-musl,-win32-x64-msvc,…}`）；#739 只追加精确版本豁免，不放宽 `minimumReleaseAge` 全局策略 |
| FF-5 | VERIFIED_STATIC | **CONFIRMED + 补漏项** | 原行只列 title/description/URL；实测另两处明文外泄：相册条目 description、`PostCard.astro` 取 `remarkPluginFrontmatter.excerpt`（加密文章摘要仍进卡片）→ 均随 #738 收敛 |
| FF-7 | VERIFIED_STATIC | **REVISED（路径与性质）** | 位置应为 `src/pages/[...page].astro`（原行写 `src/pages/posts/[...page].astro`）；且 `siteConfig.pagination` 无 `responsive` 键（`src/types/siteConfig.ts:222-224` 只有 `postsPerPage`）→ 缺陷是「引用不存在的配置项 + 恒真分支」，不是「漏了插值」。修复不新增配置项（避免 feature 扩围），改为删除永不生效的注释与恒真 `if`，脚本本体保留（`device-*` 类确由 `src/styles/main.css:668-676` 的 `.pagination-info` 消费）|
| FF-12 | VERIFIED_RUNTIME | **REVISED（行号 / 拆分）** | `playwright.config.ts` 的 `testDir`/`testMatch` 在 `:7-8`（原行 `:9-10`）；crypto-utils 单测因披露窗口不随公开 PR 提交，仅留本地分支；#740 附 `src/utils/date-utils.test.ts`（6 tests）并在 `package.json` 增加 `test:unit` |
| FF-13 | VERIFIED_STATIC | **CONFIRMED + 单点修法 + 评审追加** | 不一致点确为 5 处（`content-utils.ts:166` 无 trim vs `:198-203` 有 trim、`url-utils.ts:44`、`pages/tags/index.astro:36,78`、`ArchivePanel.astro:132,228,238`）→ 只在 schema transform 修一处即覆盖全部消费点。上游评审追加三项并已修复：① 同篇内仅空白差异的标签合并后被重复累加（1 篇显示 3 篇）→ transform 内 `new Set` 按篇去重；② `getTagList`/`getCategoryList` 用普通对象聚合，`constructor` 类标签名读到继承属性后递增得 `NaN` → 改 `Object.create(null)`；③ `remark-wiki-link.js:391-393` 经 gray-matter 直读原始 frontmatter，绕过 transform → 该处同步 trim/去空/去重 |
| FF-28 | VERIFIED_STATIC | **REVISED（撤销「死分支」）** | `enable` 类型为 `boolean \| { desktop, mobile }`（`src/types/backgroundWallpaper.ts:46-52,55-61`），默认配置 `src/config/backgroundWallpaper.ts:141,150` 即使用对象形态 → 对象分支是活代码，原行「死代码」措辞撤销。真实缺陷仅越型 `null`（越型手改，非可配置值），同形另有 `setting-utils.ts:650-658`、`:708-716`。修复 = 模块级 `resolveDeviceEnable` 归一化（waves 缺省 `false`、gradient 缺省 `true`，保持原语义）+ 两处 `!== null` 守卫 |
| FF-32 | VERIFIED_STATIC | **CONFIRMED + 扩围** | 哨兵不止 `__archive__`（4 处），另有 `__categories__`（4 处），且 home pill 以空串 `data-category-name=""` 命中；修复 = 特殊 pill 改用独立属性 `data-special-pill="archive|categories"`，构造上不可与真实分类名碰撞（`data-category-name=""` 仍只命中 home pill）|

对 §六 汇总的修正：可改 29 → 28（FF-36 撤销），Bullet 措辞「子路径字体删源」删除，「className 子串误配」改为「mermaid className 双形态归一不一致」。Build&Assets 轨道成员变为 FF-17/21/35/37/46。

### §七 增量（第二批，2026-11-29）

| 项 | 原证据等级 | 定稿口径 | 修复/处置 |
|----|-----------|---------|----------|
| FF-8 | VERIFIED_STATIC | `search.astro` 事件派发目标错误且非 200 静默 return | 统一派发到 `document` 的 `pagefindready` / `pagefindloaderror`，非 200 走 catch（#742） |
| FF-15 | VERIFIED_STATIC | `.finally()` 派生 promise 未捕获 rejection | `promise.finally(...).catch(() => {})`，不重构 dedup/Abort API（#742） |
| FF-20 | RUNTIME | TOC 容器随 Swup 换页替换，重绑是必要行为 | 仅加约束注释并保留每次 init 重绑，避免误入一次性守卫（#742） |
| FF-44 | VERIFIED_STATIC | `pzInit` 重试重置后重复绑定 pointer/dblclick | per-init `AbortController` + `pzInit` 守卫（#742） |
| FF-9 | VERIFIED_RUNTIME | 桌面下拉菜单隐藏态仍可 Tab 进入，`aria-expanded` 不驱动可见性 | `.dropdown-menu` 基态 `invisible`，`:hover`/`:focus-within`/`:has([aria-expanded=true])` 揭示；不用重复 `inert`（#743） |
| FF-26 | VERIFIED_STATIC | `DropdownItem` 无 href 时仍渲染为链接语义 | `type={href ? undefined : "button"}`（#743） |
| FF-27 | VERIFIED_STATIC | `TabNav` active 按钮无状态语义 | 加 `aria-current="true"` + `type="button"`；消费者是过滤按钮+网格，不引入半套 tab role（#743） |
| FF-11 | VERIFIED_RUNTIME | NSFW 关键词大小写/空白不一致，三处调用点各做匹配 | 模块级小写 `Set` + `isNsfwName`，VNDB/MAL/Bangumi 三处 lockstep（#744） |
| FF-14 | VERIFIED_RUNTIME | `formatDateI18n` 对非法日期输出 `Invalid Date`，`zh-CN` 语言码未映射 | 非法日期返回 `""`，语言码 `-` → `_`（#744） |
| FF-29 | VERIFIED_RUNTIME | VNDB HTTP 200 错误体缺 `results`；Bilibili 后续页不查状态码/API code 导致静默零值 | 两处显式 reject；页面级 `fetchFailed` 渲染 7 语言错误提示，日志限 DEV（#744） |
| FF-18 | CONFIRMED_STATIC | 旧哨兵 `@@PRE_BLOCK_n@@` 可被正文同形文本触发，越界还原注入字面 `undefined` | 低碰撞哨兵 + `?? match` 回吐；RSS/Atom fixture 实证两处字面量保留、无 `undefined`（#745） |
| FF-34 | VERIFIED_STATIC | `new-post` 标题未引号且残留尾逗号，含 `:`/引号时 YAML 解析失败 | 引号 + 反斜杠/引号转义并删尾逗号；fixture 标题按原样解析（#745） |
| FF-38 | VERIFIED_STATIC | reading-time 注册早于 mermaid/plantuml 清源，图表代码计入字数 | 移到两插件之后；fixture 旧序 55 → 新序 42（#745） |
| FF-39 | VERIFIED_STATIC | 摘要吞入 wiki 卡片标签与图片 alt | 跳过 `data.hName` 段落与含 `image`/`imageReference` 段落（#745） |
| FF-40 | VERIFIED_STATIC | 任意 img 被 `<center><figure>` 包裹，劈开行内段落 | 仅块级 img 转 `figure`，inline 保留在 `<p>`，`<center>` 换 CSS（#745） |
| FF-41 | VERIFIED_RUNTIME | `btoa` 直编非 Latin-1 `mailto:` 抛 `InvalidCharacterError` | `Buffer.from(str,"utf8")` + 浏览器 `TextDecoder(atob bytes)`；fixture 邮箱往返成功（#745） |
| FF-42 | VERIFIED_RUNTIME | Mermaid fence 大小写敏感，与 PlantUML 不一致 | `lang?.toLowerCase() === "mermaid"`（#745） |
| FF-43 | REVISED | 原「字符串子串误转」否决；真实残余为数组/字符串 className 形态未归一 | 按 token 归一双形态匹配（#745） |

### §七 增量（第三批，2026-11-29）

| 项 | 原证据等级 | 定稿口径 | 修复/处置 |
|----|-----------|---------|----------|
| FF-17 | VERIFIED_STATIC | 樱花贴图在 worker 与主线程用绝对根路径，子路径部署 404 | 两处统一 `${import.meta.env.BASE_URL}assets/images/effects/sakura.png`；构建产物无未展开变量（#747） |
| FF-21 | VERIFIED_STATIC | `render(entry)` 调用两次，remark/rehype 管线重复执行 | 单次渲染结果同时供 `Content` 与 `remarkPluginFrontmatter`（#747） |
| FF-22 | VERIFIED_STATIC | Zen Maru Gothic 声明 `600` 字重但字体文件不支持 | 改为 `300/400/500/700`，浏览器不再合成缺失字重（#746） |
| FF-23 | VERIFIED_STATIC | 七套 locale 被 `translation.ts` 静态导入 | DEFERRED：按语言拆包需动态同步契约或构建期替换，超出本次低风险清理边界；未改行为（#746） |
| FF-24 | VERIFIED_STATIC | `public/pio` 体积偏大 | DEFERRED：属内容/产品取舍；现有 `scripts/prune-pio-assets.ts` 已在构建后清除未用模型，未在本次删除内容（#746） |
| FF-25 | VERIFIED_STATIC | UI 文案硬编码，未全量接入 i18n | 新增 10 个 key × 7 locale，并接入 Footer/Nav/NavMenuPanel/TabNav/SharePoster/WallpaperSection（#746） |
| FF-30 | VERIFIED_STATIC | 仅构建期使用的依赖列在 `dependencies` | `@astrojs/check`、`@types/hast`、`@types/mdast`、`tsx`、`typescript` 移至 `devDependencies`，同步 lockfile importer（#746） |
| FF-35 | VERIFIED_STATIC | LQIP 增量键只看路径，原图替换后保留旧 2×2 色块 | 每次全量重算 36 张；重跑值不变，只有 ordering 变化（#747） |
| FF-37 | CONFIRMED | 字体子集只扫 `dist/**/*.html`，运行时文案字符缺失 | `RUNTIME_TEXT_GLOBS` 追加 `src/content/**/*.{md,mdx,json}` 与 `src/i18n/languages/*.ts`，完整 build 通过（#747） |
| FF-45 | VERIFIED_STATIC | 435 行死脚本、不可达 head 注入、`data-encoded-email` 链接无光标/下划线提示 | 删除 `plantuml-render-script.js`，移除不可达注入，新增全局 CSS 规则（#746） |
| FF-46 | CONFIRMED_STATIC | `Math.random()` 导致 plantuml/GitHub card id 每次构建漂移 | 每棵树计数器 + SHA-256 派生 id；`dist` 实测 `plantuml-0…8` 与稳定 `GC862bb9-*`（#747） |

FF-36 已于第一批 REFUTED，不进入 #747 改动；§八 表头「四支」为 2026-11-29 前段快照，下述第三批为完整增补。

#### 产品契约调查（FF-19 / FF-31，仅调查，不改代码）

- FF-19：`src/utils/feed-utils.ts:133-137` 用 `sanitize-html` 默认允许标签集（仅追加 `img`）清洗正文；默认属性集不含 `class`/`style`，所以 Shiki 生成的 `<span class=… style=…>` 被剥成纯文本，代码文字保留但高亮降级。可选口径：A 接受 feed 内无高亮（现状）；B 仅对代码 span 白名单 `class`（不引入任意 `style`）；C feed 正文改为纯文本频道。需 Owner 选择，不擅自改输出契约。
- FF-31：about 卡片的 description/language/avatar/license 由 `scripts/generate-github-card-data.ts` 在构建期缓存；`src/components/features/GithubCardManager.astro:62-73` 在浏览器运行时按仓库请求一次 `api.github.com`（5s 超时、`no-referrer`、每会话去重 + 24h localStorage 缓存，失败回退静态值）。sponsor 头像来自 `src/config/sponsorConfig.ts:66` 的示例 `weavatar.com` 地址，属内容配置。booknav 的 favicon 由 `src/config/booknavConfig.ts:12-21` 默认启用，端点 `https://a.favicon.im/{domain}` 可替换或关闭，仅在条目未填 icon 时调用。需 Owner 决定这三类外部请求的接受度；未获决策前不改代码。

## 八、Finding ↔ 处置载体（2026-11-29）

四支上游 PR 均从基线 `5de25c40cf` 切出，互不依赖；SHA 记录的是提交时的分支 HEAD，验收证据对应这些 SHA 而非本文档分支。

| 载体 | 分支 @ HEAD | Finding | 状态 |
|------|-------------|---------|------|
| CuteLeaf/Firefly **#738** | `ff/privacy-seo` @ `00e5a557`（含前置 `e875b99c`） | FF-5 | OPEN；Sourcery 8 条意见：①③⑤⑥⑦ 已 resolved，②④⑧ 属维护者判断；仓库 workflow 待维护者批准 |
| CuteLeaf/Firefly **#739** | `ff/toolchain-merman` @ `8c1d5cd4` | FF-3 | OPEN；同上 |
| CuteLeaf/Firefly **#740** | `ff/toolchain-ci` @ `bbc88135` | FF-6、FF-12 | OPEN；同上 |
| CuteLeaf/Firefly **#741** | `ff/config-taxonomy` @ `fc366524`（前置 `0cae7190`） | FF-7、FF-13、FF-28、FF-32 | OPEN；Sourcery 3 条 inline 已在 `fc366524` 修复并 resolved；同上 |
| CuteLeaf/Firefly **#742** | `ff/client-lifecycle` @ `d742bf6189` | FF-8、FF-15、FF-20、FF-44 | OPEN；Sourcery review = pass；workflow 待维护者批准 |
| CuteLeaf/Firefly **#743** | `ff/accessibility` @ `a1d527d2be` | FF-9、FF-26、FF-27 | OPEN；同上 |
| CuteLeaf/Firefly **#744** | `ff/external-data` @ `7b7f9922cd` | FF-11、FF-14、FF-29 | OPEN；同上 |
| CuteLeaf/Firefly **#745** | `ff/markdown-feed` @ `f79c8b76fc` | FF-18、FF-34、FF-38、FF-39、FF-40、FF-41、FF-42、FF-43 | OPEN；同上 |
| 不公开（待披露） | 本地 `ff/security` @ `481a1d81` | FF-1、FF-2、FF-4、FF-10 | coordinated disclosure 进行中（Owner 邮件待发），机制细节不在公开文档记录 |

每支 PR 的验证口径一致：`corepack pnpm run check` = 0 errors / 0 warnings / 0 hints，`astro build` 成功，改动文件 `biome check` 无建议，并以临时 fixture 断言修复效果（fixture 验证后删除，不入库）。

上表「四支」为 2026-11-29 前段快照；同日后续新增 #742–#745 四支公开 PR，公开 PR 合计十一支，全部从基线 `5de25c40cf` 切出、互不依赖。验证口径同前；后续轨道继续按此表追加。

### §八 增量（第三批，2026-11-29）

截至本批，公开 PR 共十支（#738–#747），全部从基线 `5de25c40cf` 切出、互不依赖；安全轨道保持本地 `ff/security` @ `481a1d81`，不在公开载体记录机制细节。
修正：前段「公开 PR 合计十一支」为笔误；实际为十支（#738–#747），以本段口径为准。

| 载体 | 分支 @ HEAD | Finding | 状态 |
|------|-------------|---------|------|
| CuteLeaf/Firefly **#746** | `ff/documentation-lean` @ `1cf58649` | FF-22、FF-23、FF-24、FF-25、FF-30、FF-45 | OPEN；Sourcery review = approved；`pnpm run check` 0/0/0，`astro build --force` 40 pages |
| CuteLeaf/Firefly **#747** | `ff/build-assets` @ `7f1cea0c` | FF-17、FF-21、FF-35、FF-37、FF-46（FF-36 REFUTED 不改动） | OPEN；Sourcery review 检查时仍在运行；`biome check` 无诊断，`pnpm run check` 0/0/0，完整 `pnpm run build` 40 pages |

十支 PR 的 rollup 均只显示 `Sourcery review`（#747 检查时结论未出）；上游 workflow 需要维护者批准，`action_required` 不进入 rollup，因此不能把现有 rollup 解读为完整 CI 已通过。

Suntory Project #3 已按轨道建立 12 个脱敏 issue，并全部通过 GraphQL `addProjectV2ItemById` 挂接；公开正文只含 Finding ID 与阶段，不含安全细节：

| Suntory issue | Finding IDs | 对应公开 PR / 状态 |
|---------------|-------------|--------------------|
| #39 | FF-1、FF-2、FF-4、FF-10 | 不公开；本地协调披露，Owner 邮件待发 |
| #40 | FF-5、FF-16、FF-33 | #738 |
| #41 | FF-3 | #739 |
| #42 | FF-6、FF-12 | #740 |
| #43 | FF-7、FF-13、FF-28、FF-32 | #741 |
| #44 | FF-8、FF-15、FF-20、FF-44 | #742 |
| #45 | FF-9、FF-26、FF-27 | #743 |
| #46 | FF-11、FF-14、FF-29 | #744 |
| #47 | FF-18、FF-34、FF-38、FF-39、FF-40、FF-41、FF-42、FF-43 | #745 |
| #48 | FF-22、FF-23、FF-24、FF-25、FF-30、FF-45 | #746（FF-23/24 记录为 deferred） |
| #49 | FF-17、FF-21、FF-35、FF-37、FF-46；FF-36 REFUTED | #747 |
| #50 | FF-19、FF-31 | 无 PR；产品契约调查，待 Owner 决策 |

### §九 上游状态快照（2026-11-29，Observed）

口径：八类状态 = ① OPEN/state ② CI rollup ③ 维护者反馈 ④ 自动复审线程 ⑤ head SHA ⑥ mergeability ⑦ merge/close ⑧ 披露状态。数据取自 GitHub GraphQL/REST 查询；rollup 仅含 `Sourcery review = SUCCESS`，上游 workflow 需维护者批准，`action_required` 不进入 rollup，故不等价于完整 CI 通过。

| PR | ① state | ② CI rollup | ③ 维护者反馈 | ④ 线程 open/total | ⑤ head | ⑥ mergeability | ⑦ merge/close | ⑧ 披露 |
|----|---------|-------------|--------------|-------------------|--------|----------------|---------------|--------|
| #738 | OPEN, not draft | Sourcery SUCCESS | 无待处理（8 条 inline 已回复并 resolved） | 0/8 | `00e5a557` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #739 | OPEN, not draft | Sourcery SUCCESS | 无 | 0/0 | `8c1d5cd4` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #740 | OPEN, not draft | Sourcery SUCCESS | 无 | 2/2 | `bbc88135` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #741 | OPEN, not draft | Sourcery SUCCESS | 无待处理（3 条 inline 已修复并 resolved） | 0/3 | `fc366524` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #742 | OPEN, not draft | Sourcery SUCCESS | 无 | 4/4 | `d742bf61` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #743 | OPEN, not draft | Sourcery SUCCESS | 无 | 4/4 | `a1d527d2` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #744 | OPEN, not draft | Sourcery SUCCESS | 无 | 1/1 | `7b7f9922` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #745 | OPEN, not draft | Sourcery SUCCESS | 无 | 4/4 | `f79c8b76` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #746 | OPEN, not draft | Sourcery SUCCESS | 无 | 0/0 | `1cf58649` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #747 | OPEN, not draft | Sourcery SUCCESS | 无 | 5/5 | `7f1cea0c` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |

复核确认 `ff/build-assets` 远端 head 与 §八记录一致（`7f1cea0c`），无需追加 SHA 修正。公开 PR 均只使用 privacy hardening / defect fix 措辞，未出现 vulnerability 或安全机制细节；FF-1/2/4/10 保持本地协调披露，不进入本表。

### §八 增量（第四批，2026-11-29，Observed）

复审修复已 push；以下 HEAD 覆盖前述 §八/§九 快照。十支公开 PR 仍全部 OPEN、非 draft、MERGEABLE，均从基线 `5de25c40cf` 切出；rollup 仍仅显示 `Sourcery review = SUCCESS`，上游 workflow 需维护者批准，不等价于完整 CI 通过。

| PR | 新 HEAD | 本轮改动 |
|----|---------|----------|
| #740 | `a51ceaa894` | 补记 `pnpm test:unit` 文档 |
| #742 | `4fe3e3f2db` | 共用 Navbar Pagefind loader；补 `pagefindloaderror` 与生命周期监听清理 |
| #743 | `553e9e1f8d` | dropdown 状态与可见性对齐；TabNav 缩进质疑经精确提交核对无事实依据 |
| #744 | `16dffed707` | Bilibili 首页 API 错误改为失败；NSFW 名称判定共用小写 Set |
| #745 | `cdac1264b7` | feed 空白折叠保护 `<pre>/<code>`；行内图片不转 figure；base64 邮件脚本按 UTF-8 解码；阅读统计插件顺序修正 |
| #747 | `4b9a8d4ce4` | LQIP 以旧表为底并保留失败项；图片前后快照避免旧任务覆盖新渐变；GitHub card id 按树去重；PlantUML 跳过已存在 id |

未变更 HEAD：#738 `00e5a557`、#739 `8c1d5cd4`、#741 `fc366524`、#746 `1cf58649`。

### §九 增量（2026-11-29，Observed，复审线程收敛后）

| PR | ① state | ② CI rollup | ③ 维护者反馈 | ④ 线程 open/total | ⑤ head | ⑥ mergeability | ⑦ merge/close | ⑧ 披露 |
|----|---------|-------------|--------------|-------------------|--------|----------------|---------------|--------|
| #738 | OPEN, not draft | Sourcery SUCCESS | 无待处理 | 0/8 | `00e5a557` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #739 | OPEN, not draft | Sourcery SUCCESS | 无 | 0/0 | `8c1d5cd4` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #740 | OPEN, not draft | Sourcery SUCCESS | 无 | 1/2（VNDB timeout 属既有 external-data 行为，留 maintainer 决定） | `a51ceaa894` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #741 | OPEN, not draft | Sourcery SUCCESS | 无待处理 | 0/3 | `fc366524` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #742 | OPEN, not draft | Sourcery SUCCESS | 无 | 0/4 | `4fe3e3f2db` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #743 | OPEN, not draft | Sourcery SUCCESS | 无 | 0/4 | `553e9e1f8d` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #744 | OPEN, not draft | Sourcery SUCCESS | 无 | 0/1 | `16dffed707` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #745 | OPEN, not draft | Sourcery SUCCESS | 无 | 0/4 | `cdac1264b7` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #746 | OPEN, not draft | Sourcery SUCCESS | 无 | 0/0 | `1cf58649` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |
| #747 | OPEN, not draft | Sourcery SUCCESS | 无 | 1/5（运行时 Memos 字形需产品取舍，留 maintainer 决定） | `4b9a8d4ce4` | MERGEABLE | 未合并/未关闭 | 公开，非安全 |

Validation after the last edits: #742/#743/#745/#747 `corepack pnpm run check` = 0 errors / 0 warnings / 0 hints；`astro build --force` = 40 pages。#747 另跑 `scripts/generate-lqips.ts` 36/36，产物未漂移。剩余两个 open thread 均为已回复但需 maintainer 产品/范围决定，不作 resolve。

### §九 增量（2026-11-29，复审线程收敛后复检）

复审 resolve 后，Sourcery 将 4 支 PR 的 review decision 从 COMMENTED 更新为 APPROVED：#741（2026-11-29T04:00:46Z）、#746（04:55:25Z）、#743（05:36:19Z）、#744（05:37:45Z）。该 APPROVED 来自 `sourcery-ai` bot，不是维护者 review；十支 PR 的 `reviewDecision` 其余仍为空，全部未合并、未关闭、MERGEABLE。上游 workflow 的维护者批准门禁未解除，合并动作仍属 XiaYe。

