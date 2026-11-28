# Track B · Firefly 主题包集成研究

对应 #36、R1–R6（#2–#7）。状态为 REVIEW，供 Owner 审阅。

## R1 · 基线与所有权

| 项目 | 固定版本 | 用途 |
| --- | --- | --- |
| Firefly | `5de25c40cf3778451107dd2508e869536dac27ad` | Track A #35 同一产品基线 |
| Shirone | `2a91f32510384f7c26dfa5984ab47721a836ecf2` | Integration 与内容契约参考 |
| Shirone-Content | `5460070fec4acd2c7b0de80b966941d55a88d0b8` | 独立作者目录布局 |
| 外部 shirones 发布器 | `4a7fffb37c8acf384754c383d6e5ddee2dd7594c` | 打包及覆盖验证流程参考 |
| Suntory | `923da07e4b897c3b0040c3647809bf9b6f302f09` | 历史源模式审计，只读对照 |

**VERIFIED（静态）** Firefly 的 `src/content.config.ts` 声明 `posts`、`spec`、`dynamic`、`projects` 四个原生 `glob()` collection。`dynamic` 只读取 Markdown，其余读取 Markdown/MDX。`src/utils/content-utils.ts` 计算生产草稿过滤、文章排序、系列关系，`src/utils/url-utils.ts` 定义文章 URL。首页、详情、RSS、Atom、文章元数据均依赖同一 `posts` collection。用户应拥有文章、规格页、数据、配置和媒体。主题应拥有路由、渲染器、默认配置、样式及壳层交互。

**VERIFIED（静态）** Firefly 相对正文图通过 Astro 内容编译。封面和 SEO 图走 `ImageWrapper.astro` 与 `schema-image.ts` 的独立路径。`Footer.astro` 从站点 cwd 查找 `src/config/FooterConfig.html`，相册依赖站点 `public/gallery`，Wiki link 与多个 CLI 后处理另有根目录假设。正文图通过时，仍需逐项核对其余路径。

**VERIFIED（静态）** Shirone 分别在 `src/content.config.ts` 与 `src/integration/collections.ts` 声明 schema。`collections.manifest.json` 是四项名称、匹配规则及 schema 映射，现有一致性测试不覆盖字段等价。`src/integration/routes.ts` 注入路由。`vite/overlay.ts` 与 `fallback-resolver.ts` 提供用户优先解析。`resolve/paths.ts` 与 `load-config.ts` 划分站点、主题和配置入口。`scripts/content/resolve-source.mjs` 和 `sync.mjs` 负责来源解析及物化。Shirone-Content 的 schemaVersion 1 manifest 与 `assets/`、`config/`、`content/`、`data/`、`public/` 分开，集合含 `moments`、`posts`、`series`、`spec`。

**VERIFIED（静态）** 发布器 `scripts/build-package.mjs` 打包 integration/collections，并外部化 Astro 内容运行时及 Zod。`prepare-templates.mjs` 复制与改写配置、内容、公共资源，并生成用户 collection 注册。`override-test.mjs` 安装真实 tarball，再做基线及覆盖构建。可复用的是可复现的 tarball 消费与覆盖测试，以及站点根和包根分离。JIT 主题源码仍须让 Astro 编译，完整移植现有发布器会同时引入模板物化与额外版本协调。

**VERIFIED（文档）** Astro 提供 `injectRoute`、`glob()` 和相对正文图处理。Hugo 以站点文件优先于主题文件，用户自定义 mount 时应显式保留所需默认 mount。本 PoC 研究显式覆盖与原生加载，保留 `public/` 的单一合并点。 [Astro Integration](https://docs.astro.build/en/reference/integrations-reference/) · [Content Loader](https://docs.astro.build/en/reference/content-loader-reference/) · [Images](https://docs.astro.build/en/guides/images/) · [Hugo Modules](https://gohugo.io/configuration/module/) · [Hugo 目录](https://gohugo.io/getting-started/directory-structure/)


## R2 · 内容契约

**VERIFIED_RUNTIME** 独立站点以 `defineFireflyCollections("./content")` 复用主题同一套 zod schema，站点拥有 `content/` 目录和全部 Markdown/MDX。工厂只产出 `posts`、`spec`、`dynamic`、`projects` 四个 `glob()` collection，`dynamic` 只读 Markdown，其余读 Markdown/MDX；`loader` 的 `base` 由调用方传入的相对路径决定，主题不读写站点内容。

字段面（`src/firefly-collections.ts`，`posts`）：`title`、`published`、`updated`、`tags[]`、`category`、`lang`、`pinned`、`author`、`sourceLink`、`licenseName`、`licenseUrl`、`comment`、`password`、`passwordHint`、`series`、`seriesOrder`、`image`，以及主题内部写入的 `prevTitle`/`prevSlug`/`nextTitle`/`nextSlug`。默认值由 schema 提供，作者只需写关心的字段。

| 实验 | 结果 | 标签 |
| --- | --- | --- |
| `field/Aurora.md` 改名为 `field/Nova.md` | `/posts/field/nova/` 200，`/posts/field/aurora/` 404；`/api/allPostMeta.json` 中 `id` 随文件名变为 `field/nova` | VERIFIED_RUNTIME |
| 显式 `slug: manual-id` 的 `field/Prism.mdx` 改名不动 URL | `/posts/manual-id/` 200，`/posts/field/prism/` 404；`id` 恒为 `manual-id` | VERIFIED_RUNTIME |
| 两个文件声明同一 `slug: manual-id`（`conflict.md` 与 `Prism.mdx`） | 列表与路由只剩一条（`Conflicting article`），旧条目从 `/api/allPostMeta.json` 消失，`/posts/manual-id/` 返回胜者；开发日志无任何重复或冲突告警 | VERIFIED_RUNTIME |
| `draft: true` | 开发 200（可见），生产构建 404，RSS 中不出现 | VERIFIED_RUNTIME |

**契约结论**

1. 文章 URL 的唯一键是 collection entry `id`：显式 `slug` 覆盖 `id`，否则 `id` 为相对文件路径去扩展名。站点只要保持文件名或 `slug` 稳定，URL 就稳定；改名即换 URL，需要重定向能力（当前主题不提供）。
2. **重复 `slug` 是静默数据丢失，不是可接受行为。** 两个文件同 `slug` 时仅一条活着，另一条的正文、封面和列表位置全部消失，且没有任何诊断输出。Astro 的 `prerenderConflictBehavior` 默认 `warn`，本次未触发（两个文件在磁盘与内容层都合法，冲突发生在路由/元数据聚合层）——原因为 **INFERRED**，因此不能依赖 Astro 兜底。
3. 产品契约必须自带 fail-fast 校验：构建前扫描 collection，`id` 冲突直接报错并列出两个文件路径。这是 Track B 落地时唯一必须新增的站点侧校验。
4. `lang` 决定 Pagefind 语言分片（`zh-CN` 与 `zh-cn` 大小写需按小写比对）与详情页 `<html lang>`；`series`/`seriesOrder` 由 `content-utils` 聚合成系列导航，两侧站点与主题无需额外配置。

## R3 · 媒体、资产与 SEO

**VERIFIED_RUNTIME** 正文图：内容根内的 Markdown 相对路径（`![...](./prism.png)`）在开发期走 Astro 图像服务 `/@fs/...`，生产构建产出 `/_astro/*.webp`（fixture 640×384）；MDX 相对图与 `<Image width={320}>` 同时可用，宽度按 AST 透传（320）。

**VERIFIED_RUNTIME** 公共资源：主题 `public/` 与站点 `public/` 合并到站点 Astro 缓存，站点文件最后写入。站点 `public/anime-list.json` 覆盖主题同名文件，`/anime-list.json` 返回站点内容（`{"items":[],"trackBAsset":true}`）。

**VERIFIED_RUNTIME** OG：`/og/<id>.png` 由主题内置 `takumi-js` 原生渲染，返回 200 与有效 PNG 头，宽高 > 1。该路径需要两处跨包解析修正：字体目录经 `createRequire().resolve()` 注入，渲染器经 `import.meta.resolve()` 绝对 URL 动态导入，否则 pnpm 隔离下 `@takumi-rs/core-*` 定位失败。

**VERIFIED_RUNTIME / 产品缺口** 文章封面（frontmatter `image`）：`processCoverImageSync()` 原样返回字符串，渲染由 `coverImageConfig.enableInPost`（默认 `true`）控制，但 `schema-image.ts` 的本地图片集合是 `import.meta.glob("../**/*")`，只覆盖**主题** `src/` 资源。packed 站点探测（`matrix-8/cover-probe`，`cover.png` 就在 `content/posts/field/` 内）：`image: ./cover.png` 不产出任何封面 `<img>`，构建输出 `[schema-image] 图片资源未找到: content/posts/field/cover.png` 与 `[ERROR] Image file not found: src/content/posts/field/cover.png`，构建照常完成；`image: /cover-public.png` 正常产出 `<img src="/cover-public.png" data-cover-img data-remote="true">`；两页 `og:image` 都是生成的 `/og/<id>.png`。封面契约因此必须明确为：站点把封面放进站点 `public/` 并以 `/` 前缀引用，或使用远程 URL；内容根相对封面静默失效，且只留 WARN/ERROR 日志。

## R4 · 两种消费模式

同一份 fixture（`poc/site/`，两模式逐字节复制）走两条独立链路：`linked` = `npm install --no-save <PoC 目录>`（`node_modules/firefly` 为符号链接）；`packed` = `npm install --no-save <tarball>`（实目录）。两条链路各自安装、构建、预览、开发，不接受「链接通过即打包通过」。权威运行 `matrix-8`：14 个阶段全部 `exit=0`，墙钟 437.60 s，产物 `6.17.0-track-b.0` 16,870,579 B / 467 条目 / 解包 19,901,897 B；升级产物为同机重打包的 `b.1`。

| 阶段（秒） | linked | packed |
| --- | --- | --- |
| 安装 | 16.58 | 34.43 |
| 冷构建 | 31.88 | 31.32 |
| 热构建 | 18.63 | 18.34 |
| 预览 + 浏览器断言 | 28.08 | 28.09 |
| dev 就绪 / dev 断言 | 15.03 / 12.30 | 14.89 / 12.02 |
| 升级 `b.1` 安装 / 构建 | — | 4.85 / 23.10 |
| 回滚 `b.0` 安装 / 构建 | — | 7.47 / 18.89 |

| 形态（同夹具实测） | linked | packed |
| --- | --- | --- |
| 主题入口 | 符号链接 → PoC 工作树 | `node_modules/firefly` 实目录 |
| `node_modules` | 417 MB / 696 包 / 509 顶层条目 | 1.2 GB / 1031 包 / 786 顶层条目 |
| `dist` | 361 文件 / 31,557,459 B / 27 HTML | 346 文件 / 30,366,028 B / 27 HTML |
| Pagefind | `Indexed 5 pages`、`Indexed 2 languages` | 同 |
| 主题包声明 | `dependencies` 75 / `peerDependencies` 0 / `devDependencies` 8 | 同 |

**VERIFIED_RUNTIME / 限制** 链接模式的硬性约束：站点目录必须与主题目录共享同一非根祖先。Astro 7.4.13 的 `normalizeFilename()`/`commonAncestorPath()` 在跨根（如站点位于 `/tmp`）时抛 `No cached compile metadata found`。这是上游行为；集成必须把它写成文档化兼容限制并做显式检查，而不是等用户撞上。

**VERIFIED_RUNTIME** 打包模式不需要共享祖先：站点从 `node_modules/firefly` 解析主题，主题目录在安装、冷构建、热构建、预览、dev、升级、回滚上零改动（每阶段后重取站点与主题清单并 `cmp`；另对两种模式的安装前站点清单、`packed` 安装前与升级/回滚安装前清单做跨模式 `cmp`，全部相等）。

**VERIFIED_RUNTIME** 两种模式的页面等价性：27 个 HTML 逐个数相同，Pagefind 输出相同，浏览器断言（Swup 导航与 head 替换、搜索入口、`zh-cn`/`en` 索引、Markdown/MDX、覆盖槽、直连 SEO、系列排序、RSS、草稿 404）两模式全绿；`rss.xml` 的 `templateThemeVersion` 在 `b.0`、`b.1`、回滚后分别等于当前安装版本。

**VERIFIED_RUNTIME / 依赖形态缺陷** 主题把 75 个运行时依赖（含 `wrangler`、`workerd`、`cloudflare`、`@takumi-rs/*`、各 `@iconify-json/*`）放在 `dependencies`，`peerDependencies` 为空。结果：打包模式让消费方安装整套部署工具链（1.2 GB/1031 包，约为 linked 的 3 倍）；链接模式反向借用主题自带的 devDependencies（`npm ls` 里出现指向主题工作树 `node_modules` 的 `extraneous`），得到一份对消费方不可见、也不受其锁文件约束的依赖树。两种模式都不是「只装主题运行时」的干净结果，正式集成必须把「运行时依赖 / 可选部署依赖 / peer」分层，不能照搬上游 `package.json`。

**VERIFIED_RUNTIME / 产物污染** 链接模式比打包模式多出 15 个 `_astro/*.avif`（约 1.14 MB），全部是上游 `src/content` 里的演示文章配图：主题内部 `import.meta.glob` 在链接模式下命中自己的工作树并把它们打进消费方产物，打包模式因 `src/content` 不进包而不出现。另有 16 组同名模块的哈希文件名在两模式间不同（模块解析路径差异，属正常）。正式集成必须让演示内容不进入消费方构建。

证据：[`docs/evidence/2026-11-28-firefly-theme/README.md`](../evidence/2026-11-28-firefly-theme/README.md) §3–§6 与 `matrix-8/`。

## R5 · 方案比较与建议

| | A · 直接 fork 成 Suntory 主题 | B · Firefly 作为 Astro 主题依赖（推荐） | C · 抽取组件重写 | 
| --- | --- | --- | --- |
| 上手成本 | 低（复制即用） | 中（一次性集成层） | 最高（重写渲染器与交互） |
| 上游可追踪 | 无（永久分叉） | 有（SHA 固定的依赖） | 部分（组件级） |
| 站点所有权 | 弱（站点即主题） | 强（站点拥有内容/配置/public） | 强 |
| 破坏性变更半径 | 全站 | 集成层 + 版本升级 | 组件使用者 |
| 验证成本 | 无复用 | 一次集成，之后按 SHA 回归 | 每组件回归 |
| 现状证据 | Track A 已证伪为长期形态 | 本轮 PoC 全绿 | 未做 PoC |

**建议 B**：保留 Firefly 原始路由、组件树、视觉与交互，作为只读依赖；主题侧只新增三件事——`injectRoute` 集成、统一 schema 工厂、两个显式覆盖槽（`MainGridLayout`、`Footer`）。站点侧拥有 `content/`、`public/`、`site.json`、`astro.config.mjs`。Shirone 只借鉴三项已验证机制：包根/站点根分离、显式覆盖优先级、tarball 覆盖回归测试；不移植其内容物化与双 schema 体系。

**成本要分开报**：Trim Down（删配置、删未用页面、收窄功能）是产品决策范围，本轮不做；正式 Integration（集成层 + 校验 + 升级流程 + 回归测试）是 Track B 批准后的实施范围。两者不能混成一个人天。

**Owner 需决策**：① 是否接受“主题零改动、站点持有一切内容与配置”的所有权模型；② 是否接受链接模式的共享祖先限制（否则只能走打包模式）；③ 重复 slug fail-fast 是否按构建失败处理；④ 封面必须放站点 `public/` 的资产约定是否可写入作者文档；⑤ 上游资产与媒体授权未核实前，PoC 只发布补丁与复现说明，不发布分支树。

## R6 · 风险与证据

| 风险 | 影响 | 处置 |
| --- | --- | --- |
| 重复 `slug` 静默覆盖 | 文章无提示消失 | 站点侧构建前 `id` 唯一性校验（P0） |
| 链接模式跨根失败 | 作者在 `/tmp` 或分离磁盘下无法启动 | 显式检查 + 文档化，推荐打包模式 |
| 封面只在主题 `src/`/public/远程有效 | 内容根相对封面静默不显示 | 契约写明，长期可加站点资产解析 |
| 上游资产授权未核实 | 不能公开发布分支/媒体 | 只发布二进制安全补丁 + 复现说明 |
| 上游 SHA 漂移 | 升级需重跑矩阵 | 以依赖版本锁 + 矩阵脚本回归 |
| `astro build` 与 Firefly 完整发布流水线差异（FF-6） | 生产构建项未覆盖 | 本轮只证 `build`+`preview`+`dev`，流水线差异记入限制 |

证据索引见 `docs/evidence/2026-11-28-firefly-theme/README.md`；架构决策记录见 `docs/analysis/2026-11-29-firefly-theme-architecture-decision.md`。
## 同步输入

- **VERIFIED（记录）** #35 的 FF-3 与本轮冻结安装的缺失版本警告吻合。本轮官方 registry 也遇到元数据校验阻塞，记录三项精确豁免。FF-6 提醒 `astro build` 与 Firefly 完整发布流水线的差异。FF-8、FF-13、FF-16 分别是搜索、标签空白、子路径行为的后续回归输入。 [Track A findings](firefly-2026-11-28-findings-register.md)
- **VERIFIED（记录）** #15 保持独立 upstream 观察与选择性采纳。Firefly 分支镜像暂缓发布，含授权范围尚未核实的媒体及部署工作流。复现应从公开的固定 Firefly SHA 取得上游资产并在本地应用 PoC 差异。 [Upstream Tracking §8](2026-11-28-upstream-tracking-analysis.md#8-track-c--dual-source-execution-record-2026-11-28)
