# A1-utils
Counts: manifest 93, rows 93.

## Findings (candidate)

### F1 [该改] llms.txt 的代码块保护正则不接受属性型 info string，围栏内容会被后续清洗误伤
- 位置: `src/utils/llms-utils.ts:5-6`（`CODE_BLOCK_RE`），使用于 `src/utils/llms-utils.ts:25-29`；后续剔除步骤在 `src/utils/llms-utils.ts:38`、`:41`、`:44-83`。
- 问题: `CODE_BLOCK_RE` 的 info string 捕获组是 `([\s\w-]*)`，只允许空白/字母数字/下划线/连字符，且后面必须紧跟 `\n`。` ```js title="a" ` 这类带属性的围栏整段不匹配，不会被替换成占位符。
- 触发/影响: 站点内容里存在带属性围栏时（如 ` ```js title="demo" `），围栏内的 `<llm-exclude>`、`<!-- -->`、`:::` 会被第 4/5/6 步当作正文处理：示例文本被删除或被改写成引用块，`/llms-full.txt` 与实际文章不一致。已用 node 复现同一正则：` ```js title="a" ` 围栏未进入保护分支。
- 修: 将 info string 捕获改为 `([^\n]*)`，或逐行解析围栏起止，不再用单条正则匹配整块。
- 不修: 仅影响 LLM 导出文本，不影响页面渲染；但示例被静默改写在排障时难以发现。
- 证据标签: VERIFIED_STATIC
- verification done: 读 `src/utils/llms-utils.ts` 全文；用 node 执行同一正则对含 ` ```js title="a" ` 的样例，确认未匹配保护分支。

### F2 [可改] 代码块还原使用字符串替换，代码中的 `$&`/`$$` 会被 `String.replace` 解释
- 位置: `src/utils/llms-utils.ts:86-88`（`content.replace(key, code.trim())`）。
- 问题: 第二参数是字符串时，`$&`、`` $` ``、`$'`、`$$` 是替换模式，不是字面量。代码块中含 sed/正则示例（如 `s/a/$&/`）时，还原结果被替换成占位符 key 或丢失 `$`。
- 触发/影响: 任一带 `$&`、`$$` 的代码样例进入 `/llms-full.txt`：`s/a/$&/` 会变成 `s/a/__LLMS_CODE_BLOCK_0__/`。已用 node 复现该替换语义。
- 修: `content.replace(key, () => code.trim())`。
- 不修: 只影响含替换模式的代码示例，发生概率低但输出错误且无提示。
- 证据标签: VERIFIED_STATIC
- verification done: 读 `src/utils/llms-utils.ts`；node 复现 `"A __KEY__ B".replace("__KEY__", 'sed -e "s/a/$&/"')` 得到 `sed -e "s/a/__KEY__/"`。

### F3 [该改] Atom feed 用裸 markdown-it 渲染正文，`:::` 指令容器原样输出为段落文本
- 位置: `src/utils/feed.ts:10`（`const parser = new MarkdownIt();`），渲染在 `src/utils/feed.ts:76-82`。站点渲染管线使用 `src/utils/markdown-processor.mjs:30` 的 `remarkAdmonitions`，feed 未使用。
- 问题: `getFeedPosts` 对 `.md` 只做 `MarkdownIt().render`，没有注册 `remarkAdmonitions`/容器插件，`:::note` 不会被转成 HTML 提示块。
- 触发/影响: 任何使用该写法的文章（如 `src/content/posts/markdown-extended.md:41`、`src/content/posts/guide/index.md:17`、`src/content/posts/admonitions.md:23`）在 RSS/Atom 阅读器里显示为 `<p>:::note\n正文\n:::</p>`，正文夹杂指令标记。已用同版本 markdown-it 复现该输出。
- 修: 在 feed 渲染时复用 `markdown-processor` 的 remark/rehype 链（或渲染后复用同一 HTML），而不是新建裸 `MarkdownIt`。
- 不修: 不影响网页阅读，但订阅用户看到的排版与站点不一致。
- 证据标签: VERIFIED_STATIC
- verification done: 读 `src/utils/feed.ts`、`src/utils/markdown-processor.mjs:30`；grep 得到上述内容中的 `:::note`/`:::tip` 行；node + markdown-it 复现渲染结果。

### F4 [该改] `.mdx` feed 清洗会在代码围栏内删除 `import`/`export` 行，代码示例变为空块
- 位置: `src/utils/feed.ts:38-52`（`sanitizeMdxForFeed` 的正则），调用点 `src/utils/feed.ts:73-78`。
- 问题: `sanitizeMdxForFeed` 在原始 Markdown 上按行删除 `^import … "…"` 与 `^export …;`，不区分是否位于代码围栏内；`isMdx` 为真时整篇都经过它。
- 触发/影响: 在 `.mdx` 文章里写含 `import { x } from "./x";` / `export const y = 1;` 的代码示例，feed 输出中的该围栏被清空。已用 node 复现：`<pre><code class="language-ts">\n\n</code></pre>`。
- 修: 先在围栏层面切分（或复用 `llms-utils` 的占位符保护）再对围栏外文本做 MDX 清洗。
- 不修: 当前仓库 `.mdx` 内容未出现围栏内 import/export（`src/content/posts/mdx-showcase.mdx:11-20` 是真实顶部导入，应当删除）；一旦作者写此类示例即触发。
- 证据标签: VERIFIED_STATIC
- verification done: 读 `src/utils/feed.ts`；node 复现清洗+markdown-it 渲染；grep `src/content/posts` 确认现存 `.mdx` 无围栏内 import 示例。

### F5 [该改] 非法 `hue` 存储值在启动时被规范化成字符串 `"NaN"` 并持久化
- 位置: `src/utils/setting-utils.ts:117-120`（`getHue` 无 NaN 校验）、`:122-129`（`setHue` 写回 localStorage 与 `--hue`）；启动调用 `src/layouts/Layout.astro:188-189`、`:311`、`:313-315`。
- 问题: 启动脚本把 `localStorage.hue` 原样写进 `--hue`，随后 `init()` 执行 `setHue(getHue())`；`Number.parseInt("abc", 10)` 得到 `NaN`，`setHue` 又把它写回 `localStorage.setItem("hue", String(NaN))`。
- 触发/影响: `localStorage.setItem("hue","abc")` 后刷新：`--hue: NaN` 使所有基于 `oklch(… var(--hue))` 的兜底色失效，且坏值被改写成 `"NaN"`，后续刷新继续 NaN，用户只能手动清存储恢复。
- 修: `getHue` 中 `const n = Number.parseInt(stored, 10); return Number.isFinite(n) ? n : getDefaultHue();`，并在 `Layout.astro` 启动脚本里对 `localStorage.hue` 做同样校验。
- 不修: 只有存储被外部写入非法值时可触发，但一旦写入就粘性存在，属于数据自愈缺失。
- 证据标签: VERIFIED_STATIC
- verification done: 读 `src/utils/setting-utils.ts:108-130`、`src/layouts/Layout.astro:180-195,300-317`；对照 `theme-utils.ts:126-129` 的 `Number.parseInt` 消费点。

## Feature / lean / standards notes
- 已知 15（日期校验）在本组无变化：`src/utils/content-date.ts:76-78` 仍用 `getUTC*` 生成日历日期，`src/utils/content-date.ts:127-142` 仍以站点时区格式化 instant 后与之比较。未重复开单。
- 已知 49/50（postIdMap/RSS）相关热点仍在原位：`src/utils/content-utils.ts:45` 校验、`:76` `initPostIdMap(sorted)`；本组 F3/F4 针对 feed 正文渲染，不涉及 post id/URL，故不重复。
- 已知 22（字体缓存 key）在 `src/utils/font-options.ts` 内未出现缓存实现；本组无法复现该断言。
- `theme-utils.ts:101-111` 把默认配色序列化为静态 `--mc-*` 十六进制 CSS，`mermaid.ts:59-75` 读取这些计算值，`mermaid.ts:77-96` 只解析 hex/rgb，因此 `oklch()` 兜底值不会进入 mermaid 解析（静态 CSS 已提供 hex）；未发现由此产生的配色缺陷。
- 模块级可变状态：`mc-utils.ts:60` 的 `roleMap` 在每次解析时覆盖写（`mc-utils.ts:115` 起），`theme-utils.ts:113` 的 `appliedSchemeKey` 作为跨调用 memo；两者都是单文档内的共享状态，切换主题时依赖调用顺序，属维护性风险而非可复现缺陷。
- `share-poster.ts:73-86` 的 `sanitizeFilename` 用 `Array.from` 按码点过滤并有 fallback，未发现截断/非法字符缺陷。
- 测试覆盖：`tests/` 内有 `permalink-utils.test.mjs`、`pagination.test.mjs`、`series-utils.test.mjs`、`nav-utils.test.mjs`、`url-utils.test.mjs`、`feature-data.test.mjs` 等；未检索到 `feed`/`llms-utils`/`setting-utils`（`getHue`、`cleanMarkdownForLLM`、`sanitizeMdxForFeed`）的对应测试，上述 F1-F5 均无回归保护。

## Coverage exceptions
无（93 个 manifest 路径均为文本源码并已读取，全部 REVIEWED_FULL；无生成物/第三方/二进制文件）。
