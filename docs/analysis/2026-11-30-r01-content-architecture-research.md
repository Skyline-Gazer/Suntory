# R1 Content Architecture — Research Report（#15 维度报告，2026-11-30）

- Status: RESEARCH COMPLETE — proposed contract fragment, NOT approved. STOP for Owner review.
- Owner: R1（Content Architecture）；控制规范：Issue #15 + `docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md`（blob `df9fcbbb` @ `a1732e98`）。
- 固定基线（Gate A 解除记录：#15 评论 2026-11-30T02:42:02Z；Owner 验收：#3 评论 7267208979）：
  - Research Base `a1732e98a7297c2903807ccafd874421dc34fd04`（本分支 `research/r01` 起点，已验证 `git log -1` 一致）
  - Matrix v2 冻结 `ed769139d4cd8145c45d95013df5711a51dae592`（`docs/evidence/2026-11-29-g3-cross-audit/`）
  - Product `9df2a1a2ebe895c277ea267434476acff7758fd6`；Firefly upstream `5de25c40cf3778451107dd2508e869536dac27ad`（实测于 `/tmp/r10-firefly`、`/tmp/prod`）；Firefly-Docs `f4559e6008040a86ca34981b2c1103dadffc9fb4`
  - 执行时复核（2026-11-30 实测）：npm `astro` dist-tag `latest` = **7.4.13**（与 brief 观察一致；`time.modified` 2026-11-19）。PoC 锁定 `astro@7.4.13`。
- 证据包：`docs/evidence/2026-11-30-r01-content-architecture/`（PoC 源、fixtures、26 份实测日志、Native Capability Matrix、Matrix v2 Mapping、Cross-research Register）。

## 0. 结论速览

1. **推荐架构**：内容归用户站点全部所有（`content/`、`public/`、`src/` 扩展），主题 `suntory-theme` 以单一 npm 包分发；消费模型 = Astro 原生 Content Layer（`glob()`/`file()` loader，base 指向用户目录）+ 原生 Integration API（`injectRoute`/`updateConfig`）注入主题路由与资源解析。**无 overlay 引擎、无虚拟文件系统、无自定义内容引擎、无 Hugo 兼容层**。
2. **Hugo 式能力映射**：leaf bundle（目录+相对图片）在 Astro 原生管线内**实测可用**（含 frontmatter `image()` 校验与正文相对图片优化，均在 `src/` 之外目录）；**任意附件不可用**（实测 404，契约需显式决策 D4）；branch bundle 语义由层级 id + 集合目录天然覆盖；`index.md` 目录 URL 语义 Astro 原生支持（`getContentEntryIdAndSlug` 剥离 `/index`，PoC `guide/` → `/posts/guide/`）。
3. **生命周期**：baseline 只有 `draft`（PROD 过滤）。新增 `scheduled/expired/unlisted/noindex` 全部可由**一个共享资格过滤器**驱动 4 个输出面（HTML/RSS/sitemap/llms），PoC 实测通过；加密（`password`）保留现有产品机制（静态加密非保密边界，safety.md 红线），派生面降级策略沿用并纳入矩阵。
4. **关键风险（实测坐实）**：Astro 7.4.13 对**重复 slug 仅 WARN 且跨构建胜出者漂移**（B/A 交替出现，两次构建 3 个产物哈希不同）；移除重复 fixture 后两次构建**全等哈希**（确定性恢复）。契约必须把重复身份定义为 fatal（D5）。
5. **增量接口**：`getStaticPaths` 返回 `cacheKey: entry.digest` 后，`experimental.incrementalBuild` 实测 205 restored / 5 rendered（编辑 1 篇仅重渲染该页；无 `cacheKey` 的端点每构建必重渲染——与官方文档限制一致）。内容契约与增量构建的接缝为零成本。
6. **升级/回滚**：0.1.0→0.2.0 仅新增主题侧路由，用户文件 **19/19 SHA256 不变**（只有 `package.json`/`package-lock.json` 因依赖声明更新，属用户所有）；回滚后构建干净、新路由消失。npm 与 pnpm 双包管理器均实测安装+构建通过。

## 1. R1.1 Content Organization

### 1.1 Firefly/Suntory 现状（实测锚点）

| 事实 | 锚点（`9df2a1a` 树） |
|---|---|
| 四集合 `posts/spec/dynamic/projects`，`glob()` loader，base 固定在 `src/content/<collection>`（**内容与主题同仓**） | `src/content.config.ts:63,95,100,109` |
| posts schema 23 字段含 `password/draft/lang/series/prev-*`；spec 空 schema（`z.object({})`） | `src/content.config.ts:33-99` |
| slug = 文件路径派生（`removeFileExtension(entry.id)`），`new-post.js` 支持 `index.md` 剥离与**中文→拼音转写** slug | `scripts/new-post.js:36-77`、`src/utils/url-utils.ts:8-10,36-40` |
| 草稿过滤 = `import.meta.env.PROD ? data.draft !== true : true`（5 处重复实现于 content-utils） | `src/utils/content-utils.ts:9,64,161,188,264`；OG 路由另行 `!post.data.draft`（`src/pages/og/[...slug].ts:21`） |
| 封面解析：`image: ./cover.avif` 相对文章目录，经 remark-wiki-link 内联解析（`statSync` 存在性检查，走 Astro 图片管线，width 480） | `src/plugins/remark-wiki-link.js:272-301` |
| 正文图片 = 集合内共享目录 `src/content/posts/images/`（非 bundle 私有；guide 例外为 `guide/cover.avif` bundle 式） | `src/content/posts/markdown-extended.md:50` 等、`src/content/posts/guide/` |
| i18n：`lang` 仅作元数据（`inLanguage`/html lang），**无 locale 目录、无翻译身份、无 locale 路由** | `src/pages/posts/[...slug].astro:195-212` |
| tag/category = `/archive/?tag=...` 查询 URL（percent-encoded） | `src/utils/url-utils.ts:41-56` |
| 无 scheduled/expired/unlisted/noindex 字段；无 missing-asset 的 frontmatter 校验（`image` 为裸 string） | content.config.ts 全文 |

结论：Firefly 的「bundle」是**局部巧合**（作者手写目录+`index.md`），不是契约；内容所有权与主题同仓，是 #5 内容分离要解决的核心对象。

### 1.2 Hugo 模型要点（`gohugo.io/content-management/organization/` 2026-11-30 实测抓取）

- **page bundle**：目录含 `index.md`（leaf，页面+资源）或 `_index.md`（branch，section 页面+子页）；bundle 内**任何**文件都是 page resource，可在模板内引用/处理；附件天然随页面发布（`/posts/post-1/file.pdf`）。
- **logical path**：页面身份 = 逻辑路径（去扩展名、去 index、小写、语言/角色/版本后缀剥离），URL 另由 `slug/url/permalinks` 派生；frontmatter `slug` 不改变逻辑路径。
- **多语言**：文件名语言后缀（`post-1.de.md`）与语言内容目录双轨；`translationKey` 关联不同逻辑路径的译文；资源可共享或按语言目录覆盖。
- **生命周期**：`draft` / `publishDate`（未来隐藏，`--buildFuture` 预览）/ `expiryDate`（过期隐藏，`--buildExpired`）/ `build` 选项（`render/list` never=headless）/ `sitemap` frontmatter 开关。
- 附件与 URL 语义：`url` 字段**不消毒**；资源文件名不消毒；页面 URL 段消毒（去非法字符、小写、percent-encode 非 ASCII）。

对 Suntory 的可移植启示：leaf bundle 的「目录=文章+其资源」心智值得保留；`index.md`→目录 URL、frontmatter `slug`、共享 `translationKey`、`expiresAt`/`publishDate` 语义都可低成本映射到 Astro 契约；**不**移植 `_index.md` 强制命名、logical path 全系统、headless bundle 语法糖（R5/R2 按需）。

### 1.3 Astro 原生能力（7.4.13 实测 + 源码/文档锚点）

- Content Layer 自 `astro@5.0.0` 起为稳定默认；`glob()` loader 的 `base` 可指向**文件系统任意位置**（官方 loader reference），这是内容/主题分离的根基：用户仓库放内容，主题包只导出集合工厂。
- `generateId` 回调（`{entry, base, data}`）可完全自定义 id；默认实现 = frontmatter `slug` 优先，否则路径 slug 化并**剥离 `/index`**（`astro/dist/content/utils.js:210-220`，PoC 复刻验证）。
- 重复 slug：Astro 有专文错误（`duplicate-content-entry-slug-error`），但 **7.4.13 实现为 glob-loader WARN**（`astro/dist/content/loaders/glob.js:121-124`，PoC log 02 实测列出双方文件路径），不阻断构建，且胜出顺序不保证稳定（PoC 确定性实验）。
- 相对资源：正文与 `image()` schema 字段的相对路径按 entry `filePath` 解析，**在 `src/` 之外同样生效**（PoC log 02：`content/posts/guide/cover.png` → `/_astro/cover.*.webp`，宽高注入；缺失时 `[ImageNotFound]` 构建期 fatal，log 04/05）。
- 非图片附件：Astro 无 page-resource 概念，markdown 内 `./file.pdf` 链接原样输出、文件不发布（PoC 实测 404 缺口）。
- `file()` loader 原生支持 JSON/YAML/TOML 数据文件（PoC `content/data/links.json`）；社区/自定义 loader 走同一 Loader API。
- `entry.digest`（loader 生成）可直接作 incrementalBuild `cacheKey`（PoC 11a-c 实测）。
- i18n 路由是**页面树级**（`src/pages/[locale]/…`、`prefixDefaultLocale`、fallback redirect/rewrite），对 content collection 无 locale 语义——内容 locale 属布局约定 + 主题 util 职责（PoC locale-root `generateId` 方案）。
- `astro:content` 是虚拟模块：在**包内代码**里 `import { image } from "astro:content"` 不解析（PoC log 02 首次失败复现）。契约写法 = schema 以 context 函数返回（`schema: ({ image }) => z.object(...)`，`astro/dist/content/config.d.ts:43-45` `SchemaContext`），包内仅从 `astro/zod`、`astro/loaders` 取值。7.4.13 `astro/loaders` 实测仅导出 `file`/`glob`（无 `layeredLoader`）。

### 1.4 Canonical content layout（提案）

```text
my-site/                         # 用户站点仓库（GitHub 公开与否由用户决定）
├── astro.config.mjs             # 用户拥有：integrations: [suntoryTheme()]
├── package.json                 # 用户拥有：astro + suntory-theme（npm 版本约束即升级通道）
├── content/                     # ★ 用户拥有的内容根（候选名，D1）
│   ├── posts/                   #   posts 集合（glob base=./content/posts）
│   │   ├── hello.md             #   Flat Markdown（默认路径）
│   │   ├── guide/               #   leaf bundle：index.md + 相对图片/附件（D4）
│   │   │   ├── index.md
│   │   │   └── cover.png
│   │   └── ja/                  #   非默认 locale 根（D2）
│   │       └── hello.md
│   ├── pages/                   #   standalone 内容页（spec 语义，frontmatter 可选）
│   └── data/                    #   用户结构化数据（file() loader）
├── public/                      # 用户拥有：favicon、全局静态、（附件备选位）
├── src/
│   ├── content.config.ts        # 用户拥有：调用主题集合工厂接线 ./content/*
│   ├── pages/                   # 用户自有路由/页面（about.astro 等，与主题路由共存）
│   ├── components/              # 用户自有组件（新增用；覆盖语义不在本契约）
│   └── styles/custom.css        # 用户 CSS 入口（主题 styles 选项接线）
└── dist/ .astro/ node_modules/  # 生成物；主题永不写入用户内容/配置目录
```

目录评估（prompt R1.1 清单）：

| 候选 | 判定 | 依据 |
|---|---|---|
| `content/` | **必要**（内容根；名可为 `src/content/` 备选，D1） | glob base 任意位置实测成立；Astro 默认内容目录在 src 内但非强制 |
| `assets/` | **不设顶层目录**——主题侧图片管线吃内容目录内相对资源；站点静态进 `public/`；主题自有图归包内 | PoC 相对图片处理；Firefly `src/assets` 属主题源码，产品化后应归包 |
| `data/` | **可选**（`content/data/` 用户数据，file() 原生） | PoC links.json |
| `public/` | **必要**（Astro 原语义保留） | 官方 publicDir 行为 |
| `i18n/` | **不建用户空壳**；UI 字典属主题包，用户覆盖归 R3 配置契约 | Firefly i18n 实测；零空目录原则 |
| `archetypes/` | **不建目录**；脚手架由主题脚本 `new-post` 类能力承担（R9 研究范畴） | 避免 Hugo 形似而无其实 |
| `overrides/` | **拒绝**（overlay engine 属 brief 禁止项；无实证需求） | Frozen constraints |
| 配置入口 | 归 R3（本契约仅要求：主题不读写用户 `suntory.*` 配置文件内容所有权） | — |
| 生成/缓存 | `dist/`、`.astro/`、`node_modules/.astro/`（incremental cacheDir 默认）；全部 gitignore，主题不声明用户侧缓存目录 | incrementalBuild 文档实测 |

**单一布局跨 dev/preview/build/deploy**：同一 `content/` 根 + 同一 schema 在 `astro dev`（7.x 守护进程实测）与 `astro build` 下行为一致，唯一差异是 PROD 门控（草稿/定时/过期可见性），实测见 §9。

## 2. R1.2 Site / Theme Ownership

| 类别 | 所有者 | 规则 |
|---|---|---|
| 主题路由/布局/组件/样式/MD 管线/默认配置/图标/加密实现 | **suntory-theme 包**（node_modules） | 升级=改版本号；用户不编辑；PoC 注入路由实测 |
| 内容（`content/**`）、`public/**`、用户页面/组件/样式、`src/content.config.ts`、`astro.config.mjs`、`package.json`、内容侧数据 | **用户站点** | 主题**永不写入**（无 init 复制内容、无升级覆盖）；PoC 升级前后 SHA256 实测 |
| 生成物 `dist/`、`.astro/`、`node_modules/.astro/`、Pagefind/OG 缓存 | 构建产物 | 每次可重建；不入 Git；清理见 R6 |
| 集合 schema（字段名/默认） | **契约共有**：主题导出工厂默认 schema，用户在 content.config 组合/扩展 | context-form schema 实测可被包内工厂返回 |

默认值/覆盖优先级（与 R3 接口）：`主题默认配置 → 用户配置文件值 → 环境变量（仅 secret 类）`。本契约只锁定「用户内容永不被主题覆盖、主题运行时资产永不落盘到用户目录」两条不变量（PoC 升级实验佐证）。

安装/升级/回滚/迁移保护：
- 安装：`npm install suntory-theme@x`（或 init 类脚手架由 R9 评估；本 PoC 证明**不需要**任何 init 即可消费——手写 3 个用户文件即成站）。
- 升级/回滚：包版本即主题状态；用户内容零触碰（实测）。迁移仅发生在 schema/字段语义变更时，由主题 `validate`/诊断承担（R3/R4 接口），不做静默改写。
- 独立消费（无 monorepo/workspace link）：PoC 消费者为干净目录、真实 tarball、npm+pnpm 双通过；主题包 `files` 白名单 + `exports` 子路径（`.`/`./collections`/`./styles/*`）即公开 API 面。

对比方案（详见 Native Capability Matrix 与 PoC）：
- **shirones 模式**（参考实现，yCENzh/shirones@4291a59）：`init` CLI 把主题模板**复制进用户仓** + config/component shadowing。可消费但代价大：双份代码、漂移检测 CLI、升级=模板替换+备份目录——与「主题升级不得覆盖用户文件」「不引入 overlay」方向冲突，且强制 pnpm 流程。
- **astro-theme-provider（Astrolicious）**：虚拟模块 `theme:components` 全面 override 体系。成熟但属「任意模板 Overlay Engine + 自定义 VFS 邻近物」，brief 禁止项；拒绝（R1.6）。
- **纯模板仓（starter）**：无升级通道；拒绝作为单一分发机制，仅作 R9 初始化备选。

## 3. R1.3 Content Contract & Lifecycle

### 3.1 身份与 slug

- **身份 = 集合 entry id**（glob loader 派生：路径→slug，`index` 剥离，locale 根保留）。URL `/posts/<id>/`、feed GUID、llms 链接、增量 cacheKey 全部由 id 单源派生（PoC 实测全链）。
- 风险实测：frontmatter `slug` 参与 id 生成（Astro 默认行为，PoC 复刻）——`slug` 改写即改身份（GitHub astro#16695 的 id 不变性反模式同源）。契约建议：`slug` 仅作发布 URL 别名，**改 slug 视同移动路径**（重定向/索引由 R5/R8 处理）；稳定跨语言身份用显式 `translationKey`（R2 接口）。
- 中文文件名：baseline 走 `pinyin-pro` 转写 slug（new-post.js）；本契约不强制 ASCII，`generateId` 是单点（R5 决定 slug 策略）。
- 重复/冲突：PoC 实测 Astro WARN + 非确定胜出 → **契约要求主题在 sync/validate 阶段 fatal 检测**（同一 id 双路径即构建失败，输出双文件清单）。

### 3.2 生命周期字段（候选，待 Owner 批准；baseline `draft` 保留）

`draft(bool) / published(date, 兼定时门) / updated(date) / expiresAt(date) / unlisted(bool) / noindex(bool) / password(string, 保留现机制)`；时区：frontmatter 裸日期按**站点时区**解释为本地日终（与 Hugo 语义差：Hugo 按 site timezone 的 instant；PoC 按 UTC 日界——契约统一定义留 D3 细化，跨 R2 locale-aware date）。构建触发语义：SSG 下 scheduled/expired 仅在下一次构建生效；**「到期隐藏」不等于准点下线**（R6/R8/R9 接口，CI cron 或平台触发属部署决策，本契约不承诺分钟级）。

### 3.3 Eligibility matrix（PoC log 02/11 + 设计）

| 状态 | HTML | RSS/Atom | Sitemap | Search | LLM export |
|---|---|---|---|---|---|
| draft | 仅 dev | — | — | — | — |
| scheduled（published 未到） | 仅 dev | — | — | — | — |
| expired | 404 | — | — | — | — |
| 正常公开 | 200 | 收录 | 收录 | 索引 | 收录 |
| unlisted | 200（不发现） | — | — | — | — |
| noindex | 200 + `robots:noindex` | 收录(PoC 现值;倾向排除,R7/R8 定) | — | 不索引 | 倾向排除（D7） |
| password | 200+客户端解密 | 标题/日期、摘要空 | 产品现值=sitemap 移除（保留） | 不保证 | 摘要空/不收录（R7 hard gate） |

不变量（实测/产品红线）：`noindex/unlisted/robots.txt ≠ 保密`；派生面受保护页只出提示语或空摘要（safety.md 现有政策，纳入契约）；加密体永不进 feed/llms/缓存。

### 3.4 异常诊断（全部实测）

缺资源 → `[ImageNotFound]` 构建 fatal（含路径+文档链）；schema 类型错 → `[InvalidContentEntryDataError]`（集合→entry 路径级）；重复 id → 现为 WARN+漂移（需 fatal 化）；空 `spec` schema = baseline 缺陷登记（空对象=任何字段都合法且被丢弃？实测 `z.object({})` 拒绝未知键静默剥离——由 R4 schema 暴露）。

## 4. R1.4 Markdown Portability

- 基线管线（astro.config.mjs:357-380 实测 + Firefly 插件清单）：CommonMark + GFM 面（remark-gfm 隐含于 MDX/remark 链）+ 15 个本地 remark/rehype（wiki-link、image-grid、directive/admonition、tabs/steps/cards（remark-directive 系）、mermaid/plantuml、math+katex、reading-time、excerpt、code-group、package-managers、email-protection、external-links、figure、slug、sectionize）。
- 移植性分级：**portable**（标准 GFM：标题/列表/表格/代码围栏/相对图片/链接）；**theme-coupled**（admonitions/directive/tabs/cards/image-grid/wiki-link/mermaid/plantuml 的围栏语法）——HTML 面由主题渲染，Feed/llms-full 面按 R7 降级为纯文本+代码块围栏（llms 镜像保留 frontmatter 公开子集）；**never-export**（email-protection 输出、组件类短码在 llms 镜像的替换语义归 R7）。
- 跨文章链接：baseline 无 relref 等价物；wiki-link 是专有近似（`[[page]]`）。契约：**推荐标准相对链接**（`./guide/` 或 `/posts/guide/`），主题 validate 检查悬链（R6 check:links 既有能力沿用）；不引入 `{{< ref >}}`。
- 正文相对图片：实测跨布局均可（flat 共享目录 + bundle 目录），输出走优化管线——作者内容在「图片可移植」维度与主题解耦成立；附件路径解耦不成立（D4）。

## 5. R1.5 Assets & External Data

| 项 | 决策 | 依据 |
|---|---|---|
| 图片/响应式 | Adopt `astro:assets` + 内容相对路径 + `image()` schema（frontmatter 封面校验+优化） | PoC 02/04/05；baseline 已有 `image:` 裸 string 无校验 → 改进点 |
| 字体/CJK | 保留 baseline `fontsubsets` 链（build 八步之一）；字体子集属主题资产，用户仅配置 | 产品基线；PoC 未触碰（标注） |
| 图标 | baseline `icons-data.json` 构建生成（astro-icon 路径），归主题资产 | features 域 F-78 |
| OG 图 | `/og/[...slug]` 属主题构建期产物；locale 与受保护遮蔽沿 F-36 政策 | 路由级证据 |
| 附件 | **缺口**（PoC 实测）；候选：① bundle 非图片文件经 integration `astro:build:done` copy（约 20 行，主题拥有，URL=`/posts/<id>/<file>`）② 强制 `public/` ③ fatal 拒绝相对附件 | D4，倾向 ① |
| 外部 API 数据 | 模式=构建期 loader（`file()` 快照提交进仓，离线可重建；在线 fetch loader 带 timeout/重试上限/失败保留上次快照/安全项 fail-closed）；PoC 仅验证本地 file() 路径，网络策略未实测（标注） | R6/R11 接口；baseline GitHub/VNDB 先例 |
| 缓存失效 | `entry.digest` → incremental cacheKey（实测）；外部快照独立 cacheDir 命名空间（R6） | — |
| 用户资源 vs 主题资源优先级 | 用户路径优先（Vite 项目根解析 + `public/` 语义）；主题资产仅经包 exports | PoC 结构即证 |

## 6. R1.6 Extension & Migration

扩展面（全原生，PoC 实测）：用户 `src/pages`（自有路由）、用户 `src/content.config.ts`（自有/组合集合）、用户 `content/data`（file()）、用户 CSS（integration `styles` 选项 → vite alias，实测构建通过）、Integration API 注入主题路由（injectRoute）。
明确不做：任意模板 overlay（禁）、plugin framework（Astro Integration 已是插件系统）、ORM、自定义路由/内容引擎、VFS、Hugo 兼容层。

迁移：
- **Firefly→新布局**：路径即 id，`src/content/posts/*` 平移到 `content/posts/*` 为**纯 mv**；`new-post` slug 语义保留；wiki-link 等扩展不改写正文（主题继续支持）→ 近零成本。
- **Hugo→**：leaf bundle 目录结构可原样搬（`index.md` 语义对齐）；`_index.md` section 元数据→ 主题路由配置或 page 集合（无自动兼容层，文档指路即可）；资源引用 `{{< figure >}}`/ref-links 属破坏性差异，由 R9 出迁移指南，不做 compat layer。
- 版本/回滚：契约版本随包 semver；schema 变更 = minor 内加可选字段 + validate 诊断；删除字段属 major（R3/R4 接口）。

## 7. Native-first 复核与对照（Astro 7.4.13）

见 `docs/evidence/2026-11-30-r01-content-architecture/native-capability-matrix.{md,csv}`：18 行 requirement，逐行含 baseline 锚点、native API、稳定级、证据、adopt/adapt/retain/reject、剩余缺口。核心：Content Layer（stable）、astro:assets（stable）、i18n routing（stable，页面级）、Integration API（stable）、incrementalBuild（**experimental**，opt-in 默认关，PoC 验证接缝）、live content collections（experimental，未纳入）、astro:content 虚拟模块边界（包内 context-form schema 为强制写法）。

## 8. 交付物索引

- 本报告：`docs/analysis/2026-11-30-r01-content-architecture-research.md`
- SPEC fragment：`docs/specs/2026-11-30-r01-content-contract-spec-fragment.md`
- PoC + fixtures + 命令：`docs/evidence/2026-11-30-r01-content-architecture/poc/`（README 含复现表）
- 日志：`docs/evidence/2026-11-30-r01-content-architecture/logs/`（01-12 + 哈希/diff/scale/incremental）
- Native Capability Matrix：`…/native-capability-matrix.md`（+csv）
- Matrix v2 Mapping：`…/matrix-v2-mapping.md`
- Cross-research Register：`…/cross-research-register.md`

## 9. PoC 实测结果表

| # | 验证项 | 结果 | 关键证据 |
|---|---|---|---|
| 1 | 真实 tarball 独立消费 | ✅ npm 11 安装 `suntory-theme-0.1.0.tgz`（189 包），无 workspace link | log 01 |
| 2 | 内容/主题目录分离 | ✅ 内容全在用户 `content/`，主题在 node_modules | log 02,03,08 |
| 3 | Flat Markdown | ✅ `/posts/hello-world/` | log 02 |
| 4 | Leaf bundle + `index.md`→目录 URL | ✅ `/posts/guide/`；正文/封面相对图均优化（webp） | log 02 |
| 5 | 相对附件 | ❌ **缺口**：`./attachment.pdf` 不发布（404），契约留 D4 | dist 检查 |
| 6 | Standalone pages | ✅ 用户 `about.astro` 与注入路由共存 | log 02 |
| 7 | 多语言 locale 根 | ✅ `/posts/ja/hello-world/`，id 保留 locale 前缀防跨语碰撞；发现并修复共享 slugger 串号 bug（`-1` 后缀漂移） | log 02/03 |
| 8 | 生命周期×4 出口资格 | ✅ draft/scheduled/expired 全隐、prod 4 出口一致；unlisted/noindex/encrypted 按矩阵 | log 02,03 |
| 9 | 缺图/坏 schema/重复 id 诊断 | ✅ 前两者 fatal；重复 = WARN+非确定（风险） | log 04,05,06,10 |
| 10 | 用户 CSS/数据/页面扩展 | ✅ alias 注 CSS（rolldown alias 必须 string 实测）；file() JSON 集合 | log 02 |
| 11 | Clean build | ✅ 全新目录 8 页 2.26s；207 页 7.57s（200 篇基准） | log 02,10 |
| 12 | 升级/回滚用户文件 | ✅ 19/19 SHA256 不变；回滚干净 | log 07 |
| 13 | npm/pnpm 兼容 | ✅ pnpm 10.34 装+构建 8 页一致 | log 08 |
| 14 | 确定性 | ⚠️ 重复 fixture 下不稳定；消除后两次构建全等 | det-a/b |
| 15 | 增量接缝 | ✅ cacheKey=digest：编辑 1 篇 → 205 restored / 1 post + 4 endpoint 重渲染 | log 11a-c |
| 16 | astro check | ✅ 0 errors（需 `@astrojs/check`+`typescript` 手装） | log 12 |

## 10. 风险 / 限制 / 未验证

**风险**：R-1 重复 slug 非确定性（已实测，fatal 化缓解）；R-2 `injectRoute` 字段命名在 7.4.13 的类型/文档/实现三处不一致（`component` vs `entrypoint`；文档站 reference 与 dist 行为以 `entrypoint` 为准——PoC 两次踩坑记录），升级时脆弱；R-3 虚拟模块边界（包内禁 `astro:content` import）属隐性契约，需在 #5 实现规约固化；R-4 Astro 7 dev 守护进程化影响 `astro dev` 类脚本与 R9/R10 体验假设；R-5 `lang` 派生无 native 落点（7.4.13 无 layeredLoader），契约选「query 期按 id 前缀派生 + frontmatter 覆盖」，属主题胶水（最小、可测）。
**限制**：PoC 是机制桩（无 Swup/OG/Pagefind/评论/真实主题 UI）；200 篇规模非压力测试；未做真机浏览器验证；增量仅在桩路由上验证（主题级模块图更宽）。
**未验证（标注推断）**：MDX 与自定义 generateId 组合；附件 copy 方案 ① 的性能；外部 API loader 的 timeout/rate-limit 行为；`image()` 对 avif 的实际收益；astro-theme-provider 兼容性（已按 brief 拒绝，未深测）。

## 11. Owner 决策点

- **D1** 内容根命名与位置：`content/`（推荐，ownership 语义最强）vs `src/content/`（Astro 惯习）。
- **D2** 多语言布局：locale 根（PoC 已证）vs 文件名后缀；`translationKey` 是否默认为路径。
- **D3** scheduled/expired 的时区精确定义与发布节奏（cron 归部署，非本契约承诺）。
- **D4** 附件策略：bundle copy 步骤（倾向）vs `public/` 约定 vs 拒绝相对附件。
- **D5** 重复 id fatal 化（建议进 #5 门禁与 CI）。
- **D6** `slug` 与身份耦合的纪律（改 slug=改路径）。
- **D7** noindex 页在 RSS/llms 的收录极性（PoC 现值：RSS/llms 收录、sitemap 排除）。
- **D8**（范围确认类，非设计）：`i18n/`、`archetypes/`、`overrides/` 维持「不建」结论。
