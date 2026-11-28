# 项目规则

> Shirone 项目的硬性约定与工作流。新增代码前必读。
> 配套文档：`rules/pitfalls.md`（踩坑）、`rules/css-important.md`（CSS `!important` 使用规范）、`rules/component-api.md`（组件 API 规范）、`rules/a11y.md`（无障碍与键盘交互）、`rules/visual-regression.md`（视觉回归）、`rules/ai-skills.md`（AI skills 维护）、`docs/ai-skills-maintenance.md`（skills 操作手册）、`docs/m3e-standard.md`（组件标准）、`docs/atomic-structure.md`（分层规范）、`docs/markdown-extensions.md`（Markdown 插件、样式与缓存契约）、`docs/performance-guidelines.md`（性能架构指南）、`rules/performance-rules.md`（性能开发硬性规则）。

---

## 1. 项目定位

Shirone = 「偏二次元风的 M3E（Material 3 Expressive）主题」博客。

- **M3E 是工程骨架与交互语言**：HCT 动态配色、状态层、动效 token、无障碍。
- **二次元是皮肤与气质**：圆润形状、萌系字体、主题壁纸（后期接入）。
- 参考项目：Fuwari（继承基底），二次元视觉与配置化结构参照见 `research/blog-design-plan.md`。

长期设计方向见 `research/blog-design-plan.md`（本地调查文档，不入库）。

---

## 2. 目标

持续把博客 UI 收敛到自研 M3E 原子组件库：

- 组件按 M3 分类（action / selection / input / navigation / overlay / feedback / display / blog）；
- token 驱动、深浅色自适应；
- 无障碍（axe）+ 键盘交互达标；
- Playwright 锁定行为；
- 最终让博客全部页面由原子层驱动。

---

## 3. 分层结构

```
atoms/ → molecules/ → organisms/ → layouts/ → pages/
   ▲ 依赖方向：只允许向上引用
system/（全局基础设施，仅 layouts 引用）
content/（Markdown 正文，仅 pages 引用）
```

- 跨目录引用一律 `@components/<层>/<文件>`，禁止 `../../` 相对链。
- 禁止恢复 `control/`、`misc/`、`widget/` 历史遗留目录。
- 组件命名 PascalCase。
- 详见 `docs/atomic-structure.md`。

---

## 4. 原子组件约定

新原子必须满足以下约定。**落地驱动**：先确认有页面需要、现有原子组合不了，才新建（详见 `research/m3e-landing-design.md`）；无落地目标的组件进 wishlist，不写代码。

1. **数据驱动**：对外最小 props 集，展示数据由调用方传入；
2. **token 对齐**：颜色用 `--primary` / `--surface-container-*` / `--shape-corner-*`，字体用 `--m3e-type-*`，动效用 `--m3e-duration-*` + `--m3e-easing-*`；
3. **交互反馈**：hover/focus/pressed 叠色统一用 `.m3-state-layer`，不自造 `:hover { background: ... }`；
4. **演示页 + 测试**：补 `*Demo.svelte`（演示页不入库）+ `tests/atoms/*.spec.ts`，并加入 a11y 扫描清单（Tier C 组件不做测试）；※ 当前 atoms 级测试体系已移除（2026-08，测试页/spec 删除、组件保留），落地组件时按 `docs/m3e-standard.md` §9 约定重建；
5. **清单登记 + 文档标注**：在 `src/components/atoms/manifest.json` 登记 `{name,file,category,tier,source,landed,note}`，并在 `docs/m3e-standard.md` §4 清单标注「移植 / 原创」来源；
6. **官方对齐**：移植官方 M3/Compose/Material Web 时，行为/视觉对齐官方 token（参考 `research/material-web/tokens/versions/v0_192`）；
7. **形状契约**：按钮/卡片/输入框/浮层圆角遵循 `docs/m3e-standard.md` §3.2 形状契约表。

静态原子用 Astro，交互原子用 Svelte 5（runes 或 legacy `$:` 均可，同文件内不混用）。

---

## 5. 提交约定

- **提交信息风格**：`fix(scope):` / `feat(scope):` / `test(scope):` / `docs(scope):` / `refactor(scope):`，body 用**英语**，不带专项字母（如 E/F）。
- **绝不提交演示页**：`src/components/atoms/*Demo.svelte`、`src/pages/atoms-*-test.astro`、`BlogDemo/DisplayDemo` 仅本地验证用。
- **提交命令**：`git add -u`（只暂存已跟踪文件）+ 显式 `git add <新原子文件>`，绝不 `git add -A`（会把演示页/临时文件带进去）。
- **提交前确认**：提交前先向用户确认，不擅自提交。
- 提交信息用英语；含引号等特殊字符时写临时文件 `git commit -F`（见 `rules/pitfalls.md` §6.1）。

---

## 6. 代码风格与格式化

- **强制 Biome 格式化**：提交代码前**必须**运行 `pnpm format` 格式化所有代码文件，确保全仓代码缩进（tab）、引号（double）及导入顺序完全统一；CI 环境下执行 `pnpm exec biome ci ./src` 进行零写入校验。
- **禁止硬编码**：色值、圆角、阴影、动效时长一律走 token（唯一例外：图片上的覆盖层用固定黑/白）。
- **禁止散落的非令牌动效**：如 `transition: all 0.3s`、`animation: xxx 1s linear`。
- **限制 `!important`**：仅允许用于不可控第三方/生成样式、明确的组件覆盖 API 或用户偏好边界，并遵循 `rules/css-important.md` 的作用域、注释和测试要求。
- **禁止原子/分子引入业务副作用**：数据获取、localStorage、路由跳转属于有机体。

---

## 7. 零额外负担原则（Zero Burden / Zero Cost when Disabled）

任何可选特性、侧栏 widget、第三方服务（如评论、统计等）或可配置能力必须遵循「安全默认、关闭零开销」：

1. **零外部网络请求**：在未开启或文章禁用时，严禁产生外部网络请求（不预拉取、不加载任何第三方 script/link/font/iframe）；
2. **零 DOM 污染与布局偏移**：关闭时完全不输出占位 DOM、空卡片或额外 margin/padding，保持存量页面的 DOM 结构、性能与视觉快照基线 100% 不变；
3. **零 npm Bundle 膨胀**：可选的第三方依赖与 SDK 严禁打包进主 npm bundle，必须通过按需/运行时动态加载机制（如 script loader）引入；
4. **存量数据平滑兼容**：Markdown frontmatter 等内容 Schema 必须提供安全默认值（如 `comment: true` 默认继承全局），禁止强制要求批量改写存量文章数据。

> 落地做法与验证方法（含 Astro CSS 提升陷阱）见 `docs/on-demand-loading.md`。

---

## 8. 质量闸门

提交前必须全绿：

```bash
pnpm.cmd format              # 强制代码格式化
npx.cmd astro check          # 0 errors / 0 warnings
node scripts/check-manifest.mjs  # manifest 与文件系统一致
npx.cmd playwright test      # site 级全量测试
```

测试覆盖（`tests/`）：
- `tests/site/`：视觉回归（4 页面 × light/dark）、axe 双模式（真实页面）、TOC、文章页、SSR 图标渲染、reduced-motion；

---

## 9. 环境与命令

- 系统 PowerShell，禁脚本执行：一律用 `npx.cmd` / `npm.cmd` / `pnpm.cmd`。
- `pnpm.cmd dev` 起 Astro dev（端口 4321）。
- 测试用 `npx.cmd playwright test`（单 worker，`reuseExistingServer`）。
- 运行测试 / astro check 需要写 node_modules 缓存。

---

## 10. 视觉样式原则（后续接入时）

1. 装饰层与组件层物理隔离（`features/` 层，默认关闭、零开销）；
2. 装饰必须尊重 `prefers-reduced-motion`；
3. 装饰色值 token 化，跟随主题色相，不写死粉色；
4. 最小补丁 + 高性能，不引入重依赖。

详见 `research/blog-design-plan.md` §4 / §11。

---

## 11. 性能架构与设计准则

所有新增页面、组件和功能必须遵循 `docs/performance-guidelines.md` 与 `rules/performance-rules.md`：

1. **SSR-First 内容直出**：页面主体必须在服务端生成完整静态 HTML，严禁在页面级容器滥用 `client:only`；
2. **图片与布局防抖**：所有图片容器必须预设稳定宽高比或尺寸，接入 Tonal Bloom 色调辉光占位，消除 CLS 布局偏移；
3. **动效自律与平衡**：全站过渡必须走 M3E 动效令牌，兼顾切页平滑滚动与高帧率，严格支持 `prefers-reduced-motion` 降级；
4. **零额外负担与纯净构建**：可选功能关闭时 0 DOM / 0 请求 / 0 bundle 增加，构建期零外部网络强依赖；
5. **量化验证**：改动后执行 `pnpm.cmd run perf:measure`，确保 LCP < 500ms、CLS < 0.05。

---

## 12. npm 包模式（shirones integration）同步义务

Shirone 以两种形态运行：**源码模式**（本仓库 checkout，`astro.config.mjs` 只有 `integrations: [shirones()]` 一行，integration 的 in-repo 检测把 config/data/content 指回 `src/` 自身）与 **npm 包模式**（发布为 `shirones`，同一个 integration 在用户项目里重建配置并注入路由）。两种形态共用唯一的配置驱动 `src/integration/index.ts`——**改主题源码时务必检查该文件与 `src/config/integrationsConfig.ts` 是否也要跟上**。

**必读**：`docs/npm-package-mode.md`、`docs/packaging-contract.md`。

同步检查清单（改动哪项就查哪项）：

1. **新增接线一律进 `src/integration/index.ts`，新增选项值进 `src/config/integrationsConfig.ts`**（`astro.config.mjs` 不再承载任何配置）：
   - 新增 `vite.resolve.alias` → 同步进 `createAliases()`；
   - 新增 integrations → 同步进 `createBundledIntegrations()`；
   - 新增 vite 插件 → 同步进 `updateConfig` 的 `vite.plugins` 数组（按 `paths.isThemeRepo` 判断是否两种模式都需要）；
   - svelte `compilerOptions`（cssHash / warningFilter 等）→ 同步；
   - `markdown.processor` 来自 `src/utils/markdown-processor.mjs`，两种模式共用，改插件顺序/集合会自动生效。
2. **路径别名单一来源**：`@/`、`@components/` 等别名只写在 `src/integration/aliases.ts#THEME_ALIASES`，`createAliases`、Vite overlay、Node-side esbuild 镜像和 dev 预打包排除都从它派生；新增/改名只改这一处。
3. **禁用 `process.cwd()` 读主题自有文件**：包模式下 cwd 是用户项目根，读不到 `src/`。主题自有文件用 bundler 内联（`import.meta.glob(..., { query: "?raw" })`、`?url`）或基于 `import.meta.url`/`findPackageRoot()` 定位；只有「读取用户项目内容」的代码才允许 `process.cwd()`。
4. **新增组件/config/layout 要遵守 overlay 规则**（`src/integration/vite/overlay.ts`）：`src/components/**`、`src/layouts/**`、`src/config/*`、`src/data/*` 允许用户同路径覆写；`index.*` barrel 不可覆写。
5. **新增 Markdown 语法要登记 manifest**：`src/plugins/markdown/manifest.json` 的 `syntaxes` 与 `stylesheetPacks` 都要加；packs 引用的样式必须是 `src/styles/**/*.css`（`markdown-assets.ts` 只 glob `*.css`，`.styl` 会让构建抛错）。
6. **示例文章里的仓库路径**：`@[code-tree](/src/config)`、`@include: src/content/...` 等源码态路径，在包模式要由 `shirones` 仓库的 `prepare-templates.mjs` rewrite 成 `shirones/...`；新增此类示例时在 `shirones` 仓库同步加 rewrite。
7. **新增依赖**：主题运行时依赖必须进 `package.json` dependencies（发布会内联进 tarball），不能只装 devDependencies。
8. **新增 `src/` 顶层目录自动进包**：`shirones` 仓库的 `scripts/config.mjs#PACKAGE_SRC_EXCLUDES` 现在是排除集（排除 `content`、`integration`），其余顶层目录一律自动复制，新增目录无需改动（先例：上游 `7ca4118` 引入 `src/user/user-config.ts`，当年还是白名单 `PACKAGE_SRC_DIRS` 漏加，导致包模式 `astro:config:setup` 解析失败；改为排除集后该问题不再可能）。仅当新增目录属于 `content/`（用户内容，走模板）或 `integration/`（主题接线，shirones 会重建）时才需额外处理。

> 参考先例：上游 `feb8803` 给 `astro.config.mjs` 加了 `@shirone/iconify-offline*` 两个 alias 并改写 `Icon.svelte` 的 import，导致包模式一度解析失败；修复是镜像 alias 到 `createAliases()`（`createRequire` 定位包内 dist）。

---

## 13. 研发工作文档与证据管理（Engineering Working Documents & Evidence）

### 13.1 目的与分支边界

适用于所有开发者与 AI Agent。GitHub Project #3 管理工作追踪；`audit-and-analysis` 保存研发过程文档及证据；产品分支保存实际产品实现及正式契约。

- 所有审计、调研、分析、SPEC、PLAN、实施/验证/验收报告及其长期证据，必须存放在唯一长期文档分支 [audit-and-analysis](https://github.com/markd3ng/Suntory/tree/audit-and-analysis)。
- 产品分支保留源码、配置、测试及正式 Fixture、构建脚本、项目规范，以及与当前产品实际实现一致的技术文档和用户文档。
- 禁止在产品分支提交过程性研发文档，禁止从文档分支创建产品实施分支、将该分支整体合入产品分支，或将其用于 npm 发布及网站部署。
- 文档分支可为独立的纯文档历史；不得将产品源码同步进该分支。审计、分析和实施的事实基线是实际产品 commit，而非文档分支 HEAD。
- 使用独立 worktree 或等效方式并行操作产品与文档分支，避免在不干净的工作区切换分支。规范的权威版本始终是产品分支的本文件与 AGENTS.md。

### 13.2 目录结构

研发文档统一存放在文档分支：

| 目录 | 职责 |
| --- | --- |
| `docs/audits/` | 代码、架构、性能、安全、依赖及工程规范审计 |
| `docs/analysis/` | 调研、上游研究、方案比较、可行性分析及研究决策记录 |
| `docs/specs/` | 产品及技术需求、约束、非目标与验收标准 |
| `docs/plans/` | 实施计划、任务依赖及测试策略 |
| `docs/reports/` | 实施结果、验证矩阵、验收及最终报告 |
| `docs/evidence/` | 支撑上述文档的共享证据 |

按实际需求创建目录与主题子目录；不提交空目录占位文件，不强制每项任务生成整套文档。

### 13.3 命名

工作文档格式：`YYYY-MM-DD-<topic>-<document-type>.md`。

- 日期为首次创建日期，采用北京时间（Asia/Shanghai）；topic 为英文小写 kebab-case。
- document-type 为 audit、analysis、research、spec、plan、report；research 归入 analysis/。
- 同一主题使用一致的 topic，更新文档保留文件名，通过 Git 追踪历史。
- 不使用 latest、final-v2、new、updated 等模糊版本后缀；任务编号通过元数据关联，无需强制写进文件名。

### 13.4 文档元数据与生命周期

每份正式研发工作文档应注明标题、Status、Created、Updated、Baseline（实际研究/验证的完整源码 commit SHA）、Project/Task（如适用）、Related（关联文档及证据，如适用）。

Status 采用 DRAFT、REVIEW、APPROVED、COMPLETED、SUPERSEDED。不得将文档状态等同于任务状态或验证通过；没有批准证据不得标 APPROVED。缺失或未知信息如实注明，不虚构历史元数据。

### 13.5 SPEC 与 PLAN

SPEC 定义目标、需求、约束、非目标与验收标准；PLAN 以 SPEC 为输入，描述实施、测试及依赖，不得擅自扩大范围或改变已批准的决策。

实施前从实际产品目标分支创建实施分支，并在任务、PR 或报告中引用已批准 SPEC/PLAN 的固定文档 commit SHA。实质性 SPEC 变化需要记录原因并重新取得必要批准。简单 Bugfix 或机械性变更无需强制生成完整 SPEC/PLAN。既有任务的 Stop Gate 不因文档迁移而改变。

### 13.6 GitHub Project 关联

复用 [Suntory Development — Project #3](https://github.com/users/markd3ng/projects/3)，现有任务优先关联对应审计、分析、SPEC、PLAN、报告和证据链接。不得重复创建 Project、重复维护任务状态，或机械地为每份文档创建 Issue。

### 13.7 分支维护与正式文档

文档提交采用现有 Conventional Commits 规范，不夹带产品源码、测试或正式项目规范修改，不 force-push 或重写普通文档历史。修改已有文档时更新关联引用，保留原始事实与历史记录。

研发工作文档始终留在文档分支。工作完成且产品行为实际落地后，如有需要，将当前行为、使用方法及长期技术契约整理至产品正式文档；不把完整过程性 SPEC、PLAN 或审计报告复制回产品分支。

### 13.8 Evidence 目录与命名

证据按研发主题共享，避免按引用文档重复存储：

```text
docs/evidence/YYYY-MM-DD-<topic>/
  README.md
  commands/
  logs/
  metrics/
  screenshots/
  reproductions/
  fixtures/
  references/
  artifacts/
```

子目录按需创建。README.md 为轻量索引，记录实际验证对象、源码 SHA、环境、证据清单、复现方法及限制。多个运行应分别记录实际日期/标识、源码 SHA 和环境，不得覆盖历史结果。

具体发现的证据使用稳定 Finding ID 前缀，例如 `finding-026-heap-growth.csv`、`finding-027-toc-history-duplicate.png`；通用证据可用 `baseline-astro-check.log` 等。修复前后使用 before/after 等明确标识，分别关联源码 SHA。文件名英文小写 kebab-case，扩展名与实际格式一致。

commands 存实际验证命令或探针，logs 存真实输出，metrics 存可解析数据，screenshots 存必要图像，reproductions/fixtures 存调查样本，references 存版本化外部来源，artifacts 存必要小型产物。正式回归测试及其 Fixture 留在产品分支。

### 13.9 Evidence Integrity & Provenance

验证结果应区分：

- VERIFIED_RUNTIME：实际执行并取得运行时证据。
- VERIFIED_STATIC：通过实际源码、配置或依赖实现确认。
- INFERRED：有依据但尚未确认。
- NOT_VERIFIED：未验证或无法验证。
- INVALIDATED：已被证据推翻。

每份证据须可追溯至实际验证对象、完整源码 commit SHA、执行环境、方法、命令和退出状态（如适用）。未提供原始输出或环境时明确说明，不能补造证据。失败与成功记录分开保存；不得把截图当作完整功能测试、把静态推断当作运行时实测或把旧版本证据当作当前验证。

同分支文档使用相对路径；跨分支、Project 或外部引用优先采用固定 commit SHA 的永久链接。第三方行为优先引用对应版本源码及官方文档。重要结论必须能从保留的证据或复现方法得到支撑。

### 13.10 Evidence Storage & Retention

Git 仅保存有长期价值、体积合理的证据。单文件超过 5 MiB 默认采用外部 Artifact，单主题超过 20 MiB 应评估冗余材料；这两项为管理阈值，不是 GitHub 技术限制。不得为精简而丢失必要证据。

大型 Playwright Trace、Heap Snapshot、完整 Lighthouse HTML、测试视频、npm tarball 等优先保存在 GitHub Actions Artifacts 或合适外部存储。记录来源、链接、对应源码 SHA、校验值（如适用）、保留期限/访问限制、关键结果摘要和复现方法。有期限的外部 Artifact 不得成为重要验收结论的唯一证据。

禁止提交凭据、敏感数据、依赖目录、完整构建目录及无长期价值的临时日志；日志/截图提交前脱敏。不默认引入 Git LFS、证据数据库、专用 CLI 或额外管理系统。

### 13.11 精简原则

不额外引入治理框架、文档生成器、自动状态管理或重复规范。优先更新已有文档，按实际复杂度选择交付物。研发文档和 Evidence 不得进入 npm 包或部署产物。
