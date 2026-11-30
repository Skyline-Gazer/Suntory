> **RECONSTRUCTED（2026-11-30）**：首次 heredoc 写入因 /tmp 配额事故丢失；依据会话内 scout 原文转录重写。来源/核验方法见 `closeout/evidence-closeout.md`「RECONSTRUCTED 标记」；不冒充原始构建日志。
# Hugo 官方文档证据（R5）— 采集 2026-11-30（scout 直读 gohugo.io；运行时验证见 evidence-poc-hugo.md）

> 版本观察：最新稳定 **Hugo v0.170.1**（2026-11-17 发布）。文档页面引用特性至 v0.167.0；permalinks array 形式 v0.161.0；canonical output format v0.154.4。
> 等级标注：docs 派生 = VERIFIED_STATIC（含 [INFERENCE]/[UNCERTAIN] 标记处）；运行时确认见 evidence-poc-hugo.md。注：本文件曾因磁盘异常丢失，2026-11-30 由会话内原文重写，内容与 scout 采集一致。

## 1. Taxonomy/term 生成模型

- **F1** 自动两级页面：taxonomy 页（术语列表，`/categories/`）+ term 页（`/categories/development/`）。— gohugo.io/content-management/taxonomies/#default-destinations："When taxonomies are used Hugo will automatically create both a page listing all the taxonomy's terms and individual pages with lists of content associated with each term."
- **F2** term 页无内容文件支撑（"pages that are not backed by a file"），page kind = `term`。— organization/ + glossary#term-page
- **F3** 模板分工：taxonomy.html 渲染术语列表（`.Data.Terms`）；term.html 渲染术语成员列表（`.Data.Term`）。— templates/types/#taxonomy、#term
- **F4** 逻辑路径："converting it to lower case and replacing each space with a hyphen. `Tag A`, `tag a`, and `tag-a` are the same term"，发布 `/tags/tag-a/`；URL 首段 = 复数名；taxonomies 配置无 `:slug` 语法（仅映射 单数key→复数segment）。— taxonomies#term-names
- **F5** 归一化同路径 = 同一术语；标题选取可能随构建变化（"the choice may change from one build to the next"）。
- **F6** 不同术语可碰撞同 URL："`a,b` and `a:b` are different terms, but Hugo publishes both term pages to `/tags/ab/`, and one overwrites the other. Use the `--printPathWarnings` flag"——默认静默。
- **F7** 术语字符限制：字母/数字/空格 + `_ - # + . @ ~`；空格≡连字符（`web dev`≡`web-dev`）。
- **F8/F9** 术语元数据 = `content/tags/<term>/_index.md`（branch bundle；accents 保留；`content/tags/blue.md` 按普通页渲染）。
- **F10** 排序：front matter `[taxonomy]_weight`；术语列表 `.Data.Terms.Alphabetical/.ByCount`。
- **F11** term 成员列表默认排序：weight asc → date desc → linkTitle/title asc → path asc（glossary#default-sort-order）。
- **F12 [INFERENCE→PoC 已证]** term 输出 `public/tags/<term>/index.html` + 默认 `index.xml`（RSS）。

## 2. Permalinks / slug / aliases

- **F15** `slug` 只覆盖末段。— urls#slug
- **F16**（v0.167.0+）term/taxonomy 的 `slug` 级联子页与资源；permalink 模式优先于继承 slug。
- **F17** `url` 覆盖整路径、不 sanitize、优先于 slug、不影响子页。
- **F18–F20** permalinks 支持页面 kind `home/page/section/taxonomy/term`（map 形式按 kind；array 形式 v0.161.0 `target.kind: '{taxonomy,term}'` glob）；tokens 有 `:slug`（term 解析为 slug/title），**无 `:term` token**。[UNCERTAIN] map 形式下具体 taxonomy 键名无官方示例。
- **F21** 自动路径 sanitize：空白→连字符；仅保留字母/数字/组合记号/连字符/百分号编码字符 + `. _ ~ + # @`；默认 lowercase。例：`Ça va.md`→`/posts/%C3%A7a-va/`；`C#.md`→`/posts/c%23/`。— organization#url-paths
- **F22** `urlize`：空白→连字符、去标点、lowercase、**非 ASCII 百分号编码**。`Les Misérables`→`les-mis%C3%A9rables`。— functions/urls/urlize/
- **F23 [INFERENCE→PoC 已证]** CJK 属 Unicode 字母保留在路径；`Permalink`/`RelPermalink` "percent-encode the `#` character and non-ASCII characters"。`hasCJKLanguage` 只影响字数/摘要。
- **F24–F26** `aliases`：页面 front matter；物理生成 alias 位置 `index.html`（embedded template：`<title>{{.Permalink}}</title>` + canonical link + `<meta http-equiv="refresh" content="0; url={{.Permalink}}">`）；碰撞默认静默，`--printPathWarnings` 警告，`--panicOnWarning` 失败。— urls#aliases
- **F27 [UNCERTAIN→PoC 已证可行]** term 页 aliases 无官方显式示例。
- **F28** `canonifyURLs` 是 legacy 设置（拼 baseURL），**不是** rel=canonical。

## 3. 多语言 taxonomy

- **F29** 翻译身份 = `translationKey`，否则逻辑路径（不含语言段）。— multilingual/
- **F30 官方跨语言术语配方**："assign the same term in every language, then create a term page for each language to translate its title and localize its URL with the slug field"；例：同术语 `music`，葡语 term 页 `slug: música, title: Música` → `/pt/tags/música/` 且与英语互为翻译。— taxonomies#term-names
- **F31 [UNCERTAIN]** term 页 `translationKey` 未被文档显式记载。
- **F32** 每语言 permalinks：`[languages.de.permalinks]`；URL 本地化用 `slug`/`url`。— multilingual#localizing-permalinks
- **F33 [UNCERTAIN]** `taxonomies` 是 per-language 键（languages#localized-settings），改名语义无官方示例。
- **F34** `defaultContentLanguageInSubdir`（默认 false）；`disableDefaultLanguageRedirect`。
- **F35** 语言标签陷阱："Hugo does not recognize some common language tags, such as `zh-CN` and `zh-TW`. Use … `zh-Hans-CN` or `zh-Hant-TW`"；`locale` 填充 alias 模板 lang/RSS language/OG locale。— languages#language-settings
- **F36** 每语言 pagination（pagerSize/path）。— configuration/pagination/

## 4. 分页

- **F40–F42** `home/section/taxonomy/term` 可分页；`pagerSize` 默认 10、`path` 默认 `page`；输出 `public/tags/ai/page/2/index.html`；`/page/1/` 为 alias（`disableAliases` 可去）[INFERENCE]；首次 `.Paginate` 调用被缓存。— templates/pagination/ + configuration/pagination/

## 5. Canonical

- **F44–F46** HTML 输出格式默认 `rel: canonical, permalinkable, isHTML`；`OutputFormats.Canonical`（v0.154.4+）+ 官方 snippet `{{ with .OutputFormats.Canonical }}<link rel={{.Rel}} type={{.MediaType.Type}} href={{.Permalink}}>{{ end }}`。— methods/page/outputformats/
- **F47 [INFERENCE→PoC 一致]** Hugo 无内建 head 注入 rel=canonical；主题模板自行实现。

## 6. 碰撞/路径汇总表

| 情形 | 行为 | 来源 |
|---|---|---|
| `Tag A`/`tag a`/`tag-a` | 同一术语 → `/tags/tag-a/` | taxonomies#term-names |
| 同术语不同大小写/空格跨页 | 一个 term 页；标题构建间可能变 | 同上 |
| `a,b` vs `a:b` | 不同术语但同 URL `/tags/ab/`，后写覆盖；`--printPathWarnings` 才警告 | 同上 |
| alias 碰撞/alias=现有 URL | 同路径互覆；默认静默；`--panicOnWarning` 失败 | urls#aliases |
| CJK 术语 | 路径保留字母；permalink 百分号编码非 ASCII | organization#url-paths [PoC 已证] |
| 两个术语同 slug | 无文档化 slug 碰撞规则（隐含 path warnings） | [UNCERTAIN] |
