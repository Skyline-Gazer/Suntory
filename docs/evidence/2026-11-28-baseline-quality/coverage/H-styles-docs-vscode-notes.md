# H-styles-docs-vscode

Counts: manifest 99, rows 99.

## Findings (candidate)

### F1 [该改] `--m3e-space-7` 未定义，代码树操作按钮尺寸失效
- 位置：`src/styles/markdown/trees.css:225-226`；令牌真源 `src/styles/variables.styl:194-201`
- 问题：`.m3-code-tree__action-btn` 用 `width: var(--m3e-space-7)` / `height: var(--m3e-space-7)`，但间距标度只定义 1–6、8、10（`variables.styl:194-201`），全仓库无任何 `--m3e-space-7` 定义（`grep -rn -- "--m3e-space-7" --include=*.css/styl/ts/astro/svelte/json` 仅命中该文件）。
- 触发/影响：任何 `<div class="m3-code-tree">` 代码树渲染时，该 `var()` 无回退值 → 声明在计算值阶段变为 guaranteed-invalid → `width/height` 回退为 `auto`；按钮不再是固定方形，尺寸随内部 svg 撑开，点击区域小于同排 `.m3-code-tree__header-icon`（20px 基准），hover 圆角背景也随之变成非方形。
- 修：改为 `var(--m3e-space-6)`（24px，与相邻 header-icon 的 20px 成梯度），或在 `variables.styl` 补 `--m3e-space-7: 28px`。
- 不修：按钮仍可点，图标可显示，属尺寸/视觉与点击目标偏差，不阻断功能。
- 证据标签：VERIFIED_STATIC
- verification done：全仓 grep `--m3e-space-7` 仅 1 文件 2 处使用、0 处定义；对 `src/styles` 做过一次未定义 `var()` 全量差集扫描，`--m3e-space-7` 是唯一无回退且无定义的令牌（`--button-spacing`/`--m3e-state-*-alpha` 有回退值，`--page-width` 由 `src/layouts/MainGridLayout.astro` 运行时注入）。

### F2 [该改] 12 条无 `src` 的 `@font-face` 规则被整条丢弃，注释声称的 KaTeX `font-display: swap` 从未生效
- 位置：`src/styles/font-faces.css:25-37`
- 问题：注释写 “KaTeX font-display swap override for non-blocking formula text rendering”，但 12 条 `@font-face { font-family: 'KaTeX_*'; font-display: swap; }` 均无 `src` 描述符。CSS Fonts 规范要求 `@font-face` 必须含 `src`，无 `src` 的规则无效并被丢弃，因此这些规则既不定义字体也不改已有 face 的 `font-display`。
- 触发/影响：任何渲染公式的页面（`src/styles/markdown/math.css` 引入的 KaTeX 路径）：KaTeX 自身样式表仍以 `font-display: block` 加载 20 个字体面（`node_modules/katex/dist/katex.min.css` 中 `font-display:block` 出现 20 次），公式在字体就绪前按 KaTeX 设计隐藏，注释承诺的“非阻塞”并不存在；同时这 12 条是纯死代码。
- 修：删除 `font-faces.css:25-37` 整块；若确实要 swap，须在 KaTeX 样式表之后覆盖其 `@font-face src`（或构建期改写 `katex.min.css`），而不是重复声明无 `src` 规则。
- 不修：KaTeX 的 `block` 是上游为防错误字形闪烁的默认；当前行为“可用但阻塞”，仅死代码与注释误导。
- 证据标签：VERIFIED_STATIC
- verification done：读取 `font-faces.css` 全文（37 行），逐条确认无 `src`；统计 `node_modules/katex/dist/katex.min.css` 的 `font-display:block` 次数；确认 `font-faces.css` 由 `src/layouts/Layout.astro:37` 引入（非死文件）。

### F3 [可改] `--fancybox-bg` 在 Fancybox v6 中不存在，灯箱背景覆盖静默失效
- 位置：`src/styles/fancybox-custom.css:7`；依赖版本 `node_modules/@fancyapps/ui/package.json` = 6.1.15
- 问题：文件头注释明确针对 v6，但变量名仍是 v3 时代的 `--fancybox-bg`。v6 的容器背景钩子为 `--fancybox-backdrop-bg`（`.fancybox__backdrop{background:var(--fancybox-backdrop-bg)}`），默认 `rgba(24, 24, 27, .95)`；`--fancybox-bg` 在 `fancybox.css`/`carousel.css` 中零出现。
- 触发/影响：任意图片灯箱打开时，作者意图的 `rgba(0,0,0,.88)` 背景不会生效，实际为库默认 `rgba(24,24,27,.95)`；同文件其余 `--f-button-*`/`--f-caption-color` 均真实存在，唯此一条是空写，属配置漂移。
- 修：改为 `--fancybox-backdrop-bg: rgba(0, 0, 0, 0.88);`（或接受库默认直接删除该行）。
- 不修：仅背景色差（#18181b .95 vs #000 .88），不影响交互与可读性。
- 证据标签：VERIFIED_STATIC
- verification done：对 `fancybox-custom.css` 中全部 `--f-*` 变量逐一核对 `node_modules/@fancyapps/ui/dist/fancybox/fancybox.css` 与 `carousel.css` 的出现次数，仅 `--fancybox-bg` 为 0；读取 `.fancybox__backdrop` 规则原文确认正确钩子；确认该 CSS 由 `src/utils/fancybox-handler.ts:14` 静态引入（非死文件）。

### F4 [该改] `.vscode` 注册了 32 个 YAML schema 与 front-matter 设置，但 `extensions.json` 不推荐任何提供这些能力的扩展
- 位置：`.vscode/settings.json:22`（`yaml.schemas`，32 条映射）与 `.vscode/settings.json:21`（`frontMatter.dashboard.openOnStart`）；`.vscode/extensions.json:2`
- 问题：`extensions.json` 只推荐 `biomejs.biome` 与 `astro-build.astro-vscode`。`yaml.schemas` 是 `redhat.vscode-yaml` 的设置项（VS Code 内置 YAML 仅语法高亮，不做 schema 校验/补全），`frontMatter.*` 属于 Front Matter CMS 扩展；两者都未推荐。
- 触发/影响：新克隆仓库在干净 VS Code 中打开 `config/*.yaml`（包模式/内容仓产物）：32 个 schema 全部不生效，无补全、无 `additionalProperties:false` 报错；`frontMatter.dashboard.openOnStart` 属未知设置被忽略。仓库为此维护的 32 份生成 schema 对默认工作流零收益。
- 修：`.vscode/extensions.json` 的 `recommendations` 增加 `redhat.vscode-yaml`（如确需 front-matter 面板再补 `eliostruyf.vscode-front-matter`），或删除未配套的 `frontMatter.dashboard.openOnStart`。
- 不修：不影响构建与运行时，只影响贡献者编辑体验与 schema 投入产出。
- 证据标签：VERIFIED_STATIC
- verification done：读取 `settings.json`/`extensions.json` 全文；脚本核对 `.vscode/schemas` 文件数 32 与 `yaml.schemas` 键数 32 完全一一对应（无孤儿、无缺失）；`grep -rn "redhat.vscode-yaml\|front-matter\|frontMatter" docs README.md CONTRIBUTING.md package.json` 无命中（文档也未提示需装扩展）。

### F5 [该改] `docs/markdown-extensions.md` §3 的样式入口描述与实际加载链路相反，违背同仓按需加载文档
- 位置：`docs/markdown-extensions.md:55`、`:58`；实际代码 `src/styles/markdown.css:3`、`src/utils/markdown-assets.ts:19`
- 问题：文档称“`markdown.css` 再导入 `src/styles/markdown/*.css`”“新的独立小组件……由 `markdown.css` 显式导入”。实际 `markdown.css` 全文只有 1 条 `@import`（`markdown/disclosures.css`）；其余 20 个 `markdown/*.css` 由 `src/plugins/markdown/manifest.json` 的 `stylesheetPacks` 按语法按需注入（`markdown-assets.ts:19-21`），`mermaid.css` 亦在 manifest 中。
- 触发/影响：贡献者按 §3 新增 `src/styles/markdown/foo.css` 并写进 `markdown.css`：样式会进入全局常驻包，失去 manifest 的按需分发（仅含对应语法的文章才加载对应 CSS），与 `docs/markdown-on-demand-loading.md` 声明的单一索引（manifest）直接冲突；同时 §3 所述“`markdown.css` 导入 21 个文件”对 20/21 个文件为假。
- 修：改写 §3 为“`markdown.css` 仅承载全局 Markdown 基础样式与 `disclosures.css`；独立语法样式放入 `src/styles/markdown/` 并在 `src/plugins/markdown/manifest.json` 的对应 pack `styles` 中登记”。
- 不修：文档读者按错误路径操作只会让包变大，不产生构建失败，属性能与规范腐化。
- 证据标签：VERIFIED_STATIC
- verification done：`grep -c "@import" src/styles/markdown.css` = 1；`jq -r '.stylesheetPacks[].styles[]' src/plugins/markdown/manifest.json` 得到 21 条（含 `src/styles/mermaid.css`）；与磁盘 `src/styles/markdown/*.css`（21 个）做集合差：仅 `disclosures.css` 不在 manifest、仅 `mermaid.css` 在 manifest 外路径。

### F6 [该改] 文档把 `markdown-extend.styl` 当作在用样式，实际全仓无导入者（160 行旧副本）
- 位置：`docs/markdown-extensions.md:57`；文件 `src/styles/markdown-extend.styl:1-160`；真实导入 `src/components/content/Markdown.astro:12`
- 问题：文档称“`Markdown.astro` 以全局 Stylus 样式导入 `src/styles/markdown-extend.styl`”。实际 `Markdown.astro:12` 导入的是 `../../styles/markdown/generic.styl`；对 `src astro.config.* tests scripts package.json` 全量 grep `markdown-extend` 无任何导入/引用。该文件首条规则 `a.card-github`（`markdown-extend.styl:1`）与现役 `src/styles/markdown/github-card.css:1` 同名同责，是旧 Stylus 实现的遗留副本。
- 触发/影响：读者按文档修改 `markdown-extend.styl` 中 `.card-github` 样式（如改 hover 阴影），线上无任何变化，因为生效的是 `github-card.css`；同时仓库长期保留 160 行与现役 CSS 冲突的双份实现，后续调整极易改错文件。
- 修：删除 `src/styles/markdown-extend.styl`，并把 `docs/markdown-extensions.md:57` 改为指向 `src/styles/markdown/generic.styl`（若确有扩展样式需求，再在 manifest pack 中登记）。
- 不修：两侧样式目前不完全等价但仅影响 GitHub 卡片外观的细微差异；文档误导会持续制造“改了不生效”的排查成本。
- 证据标签：VERIFIED_STATIC
- verification done：全仓 grep `markdown-extend` 仅命中文件自身；读取 `markdown-extend.styl` 前 25 行确认与 `github-card.css:1` 同选择器；读取 `Markdown.astro:1-20` 确认实际导入清单。

### F7 [可改] 原子组件数量在三份文档中出现 60/63/64 三个数字，真源均为 65
- 位置：`docs/m3e-standard.md:34`（60 个）、`docs/atomic-structure.md:40`（64 个）、`docs/atomic-structure.md:121`（63 个）；真源 `src/components/atoms/manifest.json`（65 项）
- 问题：三处计数互不相同，且都与 `atoms/manifest.json` 的长度 65 不一致；`atomic-structure.md:40` 自己还写明“清单单一真源见 `atoms/manifest.json`”。
- 触发/影响：以文档数字做覆盖率/迁移评估（如“还有几个原子未 M3E 化”）会得到互相矛盾的基数；新增或删除原子时无人知道该改哪一处。
- 修：三处统一改为 65，或全部删去具体数字、只保留“见 `src/components/atoms/manifest.json`”。
- 不修：纯文档漂移，不影响运行。
- 证据标签：VERIFIED_STATIC
- verification done：`jq 'length' src/components/atoms/manifest.json` = 65；逐行读取三处文档原文。

### F8 [可改] FAB 文档把 `--m3e-duration-medium` 标成 350ms，令牌实际 250ms
- 位置：`docs/fab-system.md:89`；令牌 `src/styles/variables.styl:226`；同仓正确值 `docs/m3e-standard.md:98`
- 问题：`fab-system.md:89` 写“持续时间 `--m3e-duration-medium`（350ms）”。`variables.styl:225-227` 定义 short/medium/long = 150/250/400ms，`m3e-standard.md:98` 也写 250ms；仓库无 350ms 令牌。
- 触发/影响：按 FAB 文档调参（如把动画改成 350ms 以“与文档一致”）会得到与全站其余 `--m3e-duration-medium` 消费点（如 `src/components/molecules/FloatingTOCPanel.astro:104`）不同的节奏；文档与令牌表自相矛盾也被读者当成令牌过期。
- 修：`fab-system.md:89` 改为“250ms”。
- 不修：仅文档错误，运行时仍用 250ms。
- 证据标签：VERIFIED_STATIC
- verification done：读取 `variables.styl:225-231` 原文；读取 `fab-system.md:89` 与 `m3e-standard.md:98` 原文；`grep -rn "350ms" src` 无命中。

## Feature / lean / standards notes

- 样式文件导入关系（实测）：`src/layouts/Layout.astro:37` 引 `font-faces.css`；`src/styles/main.css:21-30` 以 `@import` 引入 `transition/scrollbar/markdown/markdown-typography/toc/image-bloom`；`src/components/content/Markdown.astro:12` 引 `markdown/generic.styl`；`pagination.styl` 由 `PagePagination.astro:141` 与 `ListPagination.svelte:138` 各自导入（同一文件两处 `@import`，属有意共享）；`fancybox-custom.css` 由 `src/utils/fancybox-handler.ts:14` 引入。`markdown-extend.styl` 无导入者（F6）。
- `!important` 现状：`src/styles` 内共 122 处（`grep -rc "!important" src/styles` 求和），除 `font-faces.css:23`（代码字体角色强制）与 `main.css:178-195`/`image-bloom.css:44-50`/`textures.css:23-29,127,132`（reduced-motion 与关闭态）外，其余集中在 `markdown/mermaid/expressive-code` 系，且每组前均有 `/* !important boundary: <owner> */` 注释（如 `markdown/trees.css:476,481,490`、`markdown/image-grids.css:9,38,57`、`markdown/expressive-code.css:40,238`、`mermaid.css:74`）。所有权是显式记录的，不构成规范违背；未发现无注释的越层 `!important`。
- 生成物一致性：`.vscode/schemas` 32 个文件与 `.vscode/settings.json:22` 的 32 条 `yaml.schemas` 一一对应，无孤儿/缺失；生成器 `scripts/content/generate-config-schemas.mjs:12-13` 注释声称“在 schema 中提供 fileMatch”，但 `generateSchemaForDomain` 返回体不含 `fileMatch` 字段（映射写在 settings 里），属注释与实现不符的小漂移，不影响 schema 生效。
- 生成器副作用风险：`generate-config-schemas.mjs` 末尾以 `JSON.stringify(settings, null, 2)` 整体重写 `.vscode/settings.json`。当前 settings 无注释故无损，但任何后续加入 JSONC 注释都会被该命令静默剥离。
- 文档 token 漂移（未列为 finding，影响面小于 F1）：`docs/m3e-standard.md:70` 列出 `--btn-card-bg-hover/-active`，全仓无此令牌（`grep -rn -- "--btn-card" src` 零命中）；同行的 `--btn-plain-bg-*` 真实存在于 `variables.styl:34-35`。
- 按需加载唯一例外：`src/styles/markdown/disclosures.css` 未进 manifest，而由 `markdown.css:3` 全局导入——唯一一个“常驻”的语法样式，若追求严格按需可移入 manifest pack。
- 文档引用的测试文件均存在：`tests/site/fab-navigation.spec.ts`、`tests/site/a11y.spec.ts`、`tests/site/toc.spec.ts`（对应 `docs/fab-system.md:141,149,150`）。
- `src/utils/fab-responsive.ts:10-37` 的分支与 `docs/fab-system.md:74-78` 的四个示例逐一吻合（含 `["tablet","desktop"] → "hidden md:flex"`）。
- `docs/context-menu-system.md:9-15` 的动作表与 `src/types/contextMenuConfig.ts` 的 `"copySelection" | "backToTop" | "sharePageLink"` 完全一致，`src/config/contextMenuConfig.ts` 默认顺序亦一致。

## Coverage exceptions

无 EXCLUDED/NOT_REVIEWED 行。12 篇 docs（`ai-skills-maintenance`、`asset-pipeline`、`ci-and-node-tests`、`common-components`、`content-separation/README`、`content-separation/cli-workflows`、`content-separation/dual-repo-ci`、`lighthouse`、`npm-package-mode`、`performance-guidelines`、`remote-data-system`、`sidebar-widgets`）仅做标题级通读 + 全 docs 路径存在性扫描（159 条路径引用、11 条 missing 均为散文示例如 `scripts/config.mjs`、`src/data/my-special-data.ts`），未逐行核对其正文断言，故按 `REVIEWED_GROUP` 记录；这不是缺陷证据，仅说明核验深度。
