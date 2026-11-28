# E-plugins-config
Counts: manifest 110, rows 110.

Scope: `src/config/**` (37 files), `src/i18n/**` (14), `src/plugins/**` (59). All 110 manifest paths exist (checked with `while read; do [ -e ]`; no MISSING output). Baseline 923da07.

## Findings (candidate)

### F1 [该改] 比例冒号转义在缩进代码块与 autolink 中泄漏反斜杠
- 位置: `src/plugins/remark-escape-numeric-colons.mjs:13-14`（`CODE_SEGMENT_PATTERN` 只覆盖围栏代码与行内反引号代码）、`:30`（对其余全部文本做 `(?<=\d):(?=\d)` → `\:`）。
- 问题: 该插件是 parser 包装器，在 Markdown 解析前对源码做字符串替换。CommonMark 中「4 空格缩进的代码块」不处理反斜杠转义（反斜杠是字面量），「`<...>` autolink」也不做反斜杠转义解析，因此被注入的 `\` 会原样留在内容/URL 里。
- 触发/影响: 作者写缩进代码块 `    const t = "12:30";` → mdast `code.value` 变成 `const t = "12\:30";`，渲染出多余反斜杠；写 `<https://example.com/16:9>` → `link.url` 与链接文本都变成 `https://example.com/16\:9`（链接 404 且可见反斜杠）。围栏代码块不受影响。
- 修: 把替换从「解析前源码正则」改为「解析后按节点处理」（跳过 `code`/`inlineCode`/`link` 等节点），或至少在保护集合里加入缩进代码块（行首 4 空格/tab 的块）与 `<...>` autolink。
- 不修: 图片 alt、正文里的 `16:9` 纯文本依赖该转义来避免 `remark-directive` 把 `:9` 当 textDirective —— 修复需保留纯文本分支。
- 证据: `node --input-type=module -e`（`unified` + `remark-parse`，仓库已装）直接跑 `remarkEscapeNumericColons` 后遍历 mdast，实测：
  - `<https://example.com/16:9>` → `link.url="https://example.com/16\\:9"`，`text="https://example.com/16\\:9"`
  - `    const t = "12:30";` → `code.value="const t = \"12\\:30\";"`
  - 围栏 ```` ```js ... "16:9" ... ``` ```` → `code.value="const r = \"16:9\";"`（未受影响）
  - 还有一处同类实例：```` ````md ```` ```` 外层围栏内含内层 ```` ``` ```` 时实测未破坏，故不列入。
- 证据标签: VERIFIED_RUNTIME（模块被执行，输入→AST 输出已观察）
- verification done: 直接调用 `escapeNumericColons` 与经 `unified().use(remarkEscapeNumericColons)` 两条路径各跑一遍；`remark-rehype`/`rehype-stringify` 未安装，未做最终 HTML 渲染。

### F2 [该改] code-tree 容器硬编码中文标签，对应 i18n 键存在但无人使用
- 位置: `src/plugins/markdown/containers/rehype-code-tree.mjs:157`（`${title} 文件导航` / `"文件导航"`）、`:191`（`${title} 代码` / `"代码内容"`）、`:209`（缺省标题 `"Project"`）、`:217-220`（`"放大代码树"` 等 aria/标签）。
- 问题: 插件在 SSR 时把中文写进 `aria-label` 与可见文本，与站点 `siteConfig.lang` 无关。对应键 `codeTreeExpand`/`codeTreeCollapse` 已由 `src/i18n/i18nKey.ts:174-175` 定义、`src/i18n/languages/en.ts:184-185` 翻译（"Expand code tree"/"Collapse code tree"），但全仓 grep `codeTreeExpand|codeTreeCollapse|data-expand-label` 在插件与组件中无任何读取点 → 键是死的，标签恒为 zh-CN。
- 触发/影响: 非中文站点（`lang: "en"` 及另外 8 个 locale）渲染含 `@[code-tree]` 的文章时，屏幕阅读器读出中文「文件导航 / 代码内容 / 放大代码树」，与页面语言不符（WCAG 3.1.2 Language of Parts）；可见标题缺省时回退英文 `"Project"`，与 aria 语言混杂。
- 修: 让 `rehype-code-tree` 接收标签参数（从 `i18n()` 取值，`markdown-processor` 侧注入），删除插件内中文字面量；缺省标题用 `I18nKey` 或 frontmatter title。
- 不修: 仅影响 a11y 标签与展开提示，不影响代码树可用性；但站点卖点是 10 语言，中文硬编码对该卖点是反例。
- 证据: 静态读取；`grep -rn "codeTree" src/i18n` 命中键定义与翻译，`grep -rn "codeTreeExpand\|codeTreeCollapse\|data-expand-label\|codeTree.*Label" src --include=*.mjs --include=*.astro --include=*.ts` 在 `src/i18n/**` 之外无命中。
- 证据标签: VERIFIED_STATIC
- verification done: 双向 grep（键定义 / 键消费点）+ 逐行读取插件 157/191/209/217-220；未构建渲染。
- 与已知清单关系: 已知 #4 是 code-tree 插件的并发/竞态问题，本条是 i18n 硬编码，根因不同。

### F3 [该改] option-groups：标题以 `#` 结尾会让整组标签页降级为原文，标题内含 `#` 被静默截断
- 位置: `src/plugins/markdown/containers/rehype-option-groups.mjs:77-86`（`#([^#\n]+)$` 拆 value，`:85` 末尾 `#` 直接 `return null`）；降级出口 `:110`、`:124`、渲染 `:184-187`（`if (!items) return fallback`，fallback 是未改写的原始段落）。
- 问题: `@tab <标题>` 的 value 语法用「行尾 `#xxx`」拆分，既没有转义机制，也没有对标题字符集的限制。标题恰好以 `#` 结尾时 marker 被判为非法（`:85-86`），`parseItems` 返回 fallback，整组 `<tabs>` 退化为普通段落，读者会看到字面量 `@tab C#`；标题中任意位置的尾段 `#xxx` 会被当作 value 从可见标题里切掉。
- 触发/影响: 技术博客里极常见的标题：
  - `@tab C#`（或 `@tab F#`）→ 整组降级，页面出现 `@tab C#`、`@tab Go` 字面量文本，标签页控件消失；
  - `@tab Issue #5` → 可见标题变成 `Issue`（`#5` 被当作 value）；
  - `@tab api/v1#get` → 可见标题变成 `api/v1`。
- 修: 只有 `#` 后至少一个字符且前文非空时才当 value；行尾单个 `#` 视为标题正文；并给 value 分隔加转义（如 `\#`）或在文档中要求 value 必须写成 ` #value`（前置空格）以消歧。
- 不修: 需要在「标题含 `#`」与「value 语法」之间取舍；当前行为是静默降级，至少应保持标题完整。
- 证据: 直接调用 `OptionGroupsComponent`（该容器插件的实际渲染出口）实测：
  - `[ "@tab A", code, "@tab B", code ]` → 正常组件输出（对照组）
  - `[ "@tab C#", code, "@tab Go", code ]` → 返回 `fallback` 数组（原样段落，含 `@tab C#` 文本）
  - `[ "@tab F#", ... ]` → 同上
  - `[ "@tab Issue #5", ... ]` → 组件输出，标签标题 `["Issue","Go"]`
  - `[ "@tab api/v1#get", ... ]` → 标题 `["api/v1","Go"]`
- 证据标签: VERIFIED_RUNTIME（容器函数被执行，输入→hast 输出已观察）
- verification done: node 直接构造 hast 调用 `OptionGroupsComponent`，5 组输入逐一比对输出类型（数组=fallback / 元素=组件）与标题文本；未跑整站构建。

### F4 [该改] remarkFields 在围栏/缩进代码块内也改写 `::: field`，文档示例会被自己改写
- 位置: `src/plugins/markdown/remark-fields.mjs:1`（`FIELD_OPENER` 只匹配行首缩进 + `:::`，无围栏判断）、`:6-27`（`this.parser` 包装器逐行正则重写 `::: field` / `::: field-group`）；对照实现 `src/plugins/markdown/remark-collapse-panels.mjs:13-36`（`:8` 注释「Fenced examples remain literal so the syntax can document itself」）、`remark-option-groups.mjs:17-40`、`remark-admonitions.mjs:22-45`、`remark-includes.mjs:78-97` 均有 fence 追踪。
- 问题: 同一类 parser 级源码重写，其它 4 个插件都显式跳过围栏代码块（源码注释写明「Fenced examples remain literal so the syntax can document itself」`remark-collapse-panels.mjs:8`），fields 没有，于是代码块里的示例被当成真实指令改写。
- 触发/影响: 在文章里用围栏展示 fields 语法（```` ```md ```` 内写 `::: field title`）时，代码块内容被改成 `:::field{name="title"}`，读者看到的示例与真实语法不一致；缩进代码块同理（实测 `    ::: field indented` → `    :::field{name="indented"}`）。仓库自带 `src/content/posts/markdown-fields.md` 目前只用真实指令，故站内暂无可见症状，属于作者侧可复现缺陷。
- 修: 复用 collapse-panels/option-groups 的 fence 追踪（或抽成共享 `withFenceTracking(source, rewriteLine)`），fields 重写时跳过围栏与缩进代码行。
- 不修: 只影响「在代码块里写 fields 示例」的写法；代价是 3 处已存在几乎相同的 fence 追踪逻辑继续复制（见下）。
- 证据: node 对 `remarkFields` 做最小 unified 替身（`this.parser = s=>s`）后传入含围栏示例与缩进示例的文档，输出中围栏内为 `:::field{name="title"}`、缩进行为 `    :::field{name="indented"}`，围栏外的 `::: field Real` 正确改写。
- 证据标签: VERIFIED_RUNTIME（插件函数被执行，源码→源码已观察）
- verification done: node 直接调用 `remarkFields.call({parser: s=>s})` 并比对输出文本；未跑 Astro 构建。

## Feature / lean / standards notes

- 样式开关（feature flag）体系：`src/plugins/markdown/manifest.json` 含 23 个 syntax 条目、21 个 `stylesheetPacks`；脚本校验显示每个 pack 的 style 全部为 `src/styles/` 下的 `.css`，`include` 语法没有 pack（本身无样式）。`src/utils/markdown-assets.ts:40` 的 `import.meta.glob("../styles/**/*.css")` 与 pack 路径兼容，无 pack 引用 `.styl`。
- 元数据漂移（`syntaxes[].styles` vs pack `styles`）：3/23 条目不一致 —— `admonition` 的 `syntaxes[].styles` 列出 `src/styles/variables.styl`（`manifest.json:268`，Stylus 源，不是可加载样式），`collapse-panels`（`:589`）与 `file-tree`（`:840`）列出 `src/styles/markdown/disclosures.css`。实际加载器只读 pack，且 `disclosures.css` 已全局加载（`src/styles/markdown.css:3`，经 `src/styles/main.css:23`），`collapse-panels.css` 自身也重复定义了 3 条 `.m3-disclosure` 规则。`syntaxes[].styles` 在 `src/utils`、`src/integration`、`src/pages` 中无消费点 → 该字段目前只是文档性元数据，且已与运行期事实分叉。
- 探针覆盖完整：`src/plugins/remark-feature-probes.mjs` 的 `syntaxes.add(...)` 集合与 manifest 中全部 stable syntax id 对齐（逐项比对，无缺无多）；`include` 无样式需求故不设探针。
- 围栏状态跟踪逻辑被复制 4 份：`remark-collapse-panels.mjs:13-36`、`remark-option-groups.mjs:17-40`、`remark-admonitions.mjs:22-45`、`remark-includes.mjs:78-97`（后者是逐行变体）。fields 缺失即为 F4。
- `restoreDirectiveText` 在 `remark-acfun.mjs:5-16`、`remark-artplayer.mjs:5-16`、`remark-bilibili.mjs`、`remark-youtube.mjs` 中几乎逐字重复 4 份（`remark-audio-reader.mjs` 版本额外保留 label）。可下沉到 `core/` 共享。
- i18n 规模与一致性：`src/i18n/i18nKey.ts` 枚举 vs `src/i18n/languages/` 下 10 个 locale 的键集合与 `{N}` 占位符已被脚本校验为完全一致（无缺失/多余/占位符不一致）。注意 `src/i18n/i18nKey-runtime.mjs` 是 Proxy（任何属性访问都返回键名本身），所以运行期无法用 `Object.keys/values(Key)` 枚举键；键名的静态约束来自 `src/i18n/i18nKey-runtime.d.mts`。任何依赖「运行期遍历 Key」的校验都会静默通过。
- 别名表不可达：`src/i18n/translation.ts:23-46` 的 `map` 有 19 个条目，其中 `en_us/en_gb/en_au/ja_jp/ko_kr/th_th/vi_vn/tr_tr` 等连字符/地区别名，`siteConfig.lang` 被 `src/types/config.ts:93-103` 的联合类型限制为 10 个下划线形式，`i18n()` 调用方（如 `src/components/atoms/blog/PostCard.astro:63`）都不传 lang，走 `getTranslation(siteConfig.lang)` → 这些别名字面量无法从配置产生，是死分支（`lang: "zh-CN"` 这种连字符写法在类型层即被拒绝，故不构成「站点整体回落英文」的线上缺陷）。
- 配置层几乎全为纯数据导出；含逻辑的只有 `src/config/commentConfig.ts` 的 `resolveCommentOptions`（对 giscus/waline/twikoo 做逐字段校验，关键字段缺失时返回 `null` 静默关闭评论区，`src/config/commentConfig.ts:152` 明示意为设计行为）。`src/config/sitemapFilter.ts` 并非死代码：`isSitemapPageAllowed` 被 `src/integration/index.ts:693` 消费。
- llms 端点过滤正确：`src/pages/llms.txt.ts:20-37` 与 `src/pages/llms-full.txt.ts:20-37` 同时排除 `draft` 与 `encrypted`，未发现密码保护正文泄漏进 `/llms-full.txt`。
- 播放器组件（`src/plugins/rehype-component-bilibili.mjs` 等）采用 facade 模式：SSR 只出链接卡片 + `aria-label`，无 iframe，`target="_blank"` 配 `rel="noopener"`；`custom-copy-button.ts`/`language-badge.ts` 只注入样式，无副作用。

## Coverage exceptions
无。全部 110 条 manifest 路径均为文本文件（`.ts/.mjs/.js/.d.mts/.md/.html/.json`），无二进制；无 EXCLUDED_/NOT_REVIEWED 行。
方法差异：`src/plugins/markdown/manifest.json` 与 9 个非 en locale（es/id/ja/ko/th/tr/vi/zh_CN/zh_TW）标记为 `REVIEWED_GROUP` —— 前者按 JSON 结构程序化校验（23 syntaxes / 21 packs / forms），后者按组解析并脚本校验键与占位符一致性，均未逐行通读；其余 100 个文件逐行通读（`REVIEWED_FULL`）。
