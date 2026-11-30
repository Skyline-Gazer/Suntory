# Hugo PoC 运行时证据（R5）— 2026-11-30

> 环境：Hugo v0.170.1（官方 release 二进制，linux/amd64，`hugo version` 实测）@ `/tmp/r05/poc/hugo-poc`（完整站点夹具随证据归档于本目录 `poc/hugo-poc/`，`public/` 为构建产物摘录）。
> 等级：VERIFIED_RUNTIME（命令 + 输出文件实读）。所有结论可复现：`hugo --printPathWarnings`。

## 夹具设计

- 三语言 `en`（默认）/`zh`/`ja`；`[languages.xx.taxonomies] tag="tags", category="categories"`（每语言同名）。
- 翻译身份：文件名后缀（`ai-basics.{en,zh,ja}.md`）→ 同逻辑路径即互译。
- 跨语言术语：全语言用同一术语 `ai`；term 元数据页 `content/tags/ai/_index{,.zh,.ja}.md`：en 无 slug；zh `slug: rengong-zhineng, title: 人工智能`；ja `slug: jinkou-chinou, title: 人工知能`（官方配方 urls/taxonomies 文档直译）。
- CJK 无显式 slug 术语：`机器学习`（zh 4 篇文章，含 `_index.zh.md` 带别名）。
- 碰撞夹具：`a,b` 与 `a:b` 两个不同术语（Hugo 去 `,:` 后同 slug `ab`）。
- 别名夹具：`_index.zh.md` `aliases: ["/tags/jiqi-xuexi/", "/ml/old-home/"]`。
- 分页：`pagerSize=2` 强制 term 页分页。
- 模板：`layouts/_default/{baseof,single,list}.html` + `layouts/tags/{taxonomy,term}.html`；baseof 内嵌 `{{ with .OutputFormats.Canonical }}<link rel="canonical" ...>{{ end }}`。

## 运行时结论（12 条）

1. **自动生成两级静态页**：`/tags/`（taxonomy）+ `/tags/<term>/`（term）均为构建期物理 HTML；`ls public` 实证（`public/tags/ai/index.html`、`public/zh/tags/机器学习/index.html` 等）。
2. **独立可索引路由**：term 页有独立 URL、独立 `<title>`、自 canonical —— 对比基线 query URL（`/archive/?tag=`）的本质差异。
3. **CJK 标签默认路径**：无显式 slug 时 term URL 路径保留原始字符（磁盘目录 `public/zh/tags/机器学习/`），**HTML 链接与 canonical 输出 UTF-8 百分号编码**：`href="https://example.com/zh/tags/%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0/"`（taxonomy 页 `<a>`、canonical link、分页链接三处实证）。
4. **显式 slug 解耦显示名与 URL**：zh `slug: rengong-zhineng` → URL `/zh/tags/rengong-zhineng/`，页面标题仍为「人工智能」；ja 同理。显示名本地化与稳定 slug 分离可行（官方推荐路径）。
5. **跨语言术语身份**：同一术语 `ai` 三语言 → `.Translations`/`.AllTranslations` 返回完整兄弟语言 term 页列表（`[zh]/zh/tags/rengong-zhineng/`、`[ja]/ja/tags/jinkou-chinou/`），三语言互认同一概念。**Hugo 不自动输出 hreflang**——需要主题从 `.AllTranslations` 渲染（本 PoC 以文本打印验证数据层接线）。
6. **碰撞行为实证**：`a,b` 与 `a:b` → 两术语同 URL `/tags/ab/`，后写覆盖前写；taxonomy 列表页同时列出两个标签名指向同一 URL；仅 `--printPathWarnings` 给 `WARN Duplicate target paths: /tags/ab/index.html (2)`。
7. **碰撞标题跨构建不稳定（实测）**：相同输入连续两次构建，`/tags/ab/` 的 `<title>` 一次 `A:b`、一次 `A,b` —— 文档"the choice may change from one build to the next"的运行时复现。**非确定性 term 身份**。
8. **别名（term 页 front matter `aliases`）运行时可行**：物理生成 `public/zh/tags/jiqi-xuexi/index.html` 与 `public/zh/ml/old-home/index.html`，内容为 `<meta http-equiv="refresh" content="0; url=https://example.com/zh/tags/%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0/">` + canonical link（F27 [UNCERTAIN→已证实]）。
9. **分页**：zh 机器学习 4 篇 + pagerSize 2 → `public/zh/tags/机器学习/index.html`（页 1）+ `page/2/index.html`；分页导航链接百分号编码；`page/1/` 为 alias（meta-refresh 到 term 根）。
10. **模板回退陷阱**：`_default/taxonomy.html` 与 `_default/term.html` 并存时，**term 页被 taxonomy.html 渲染**（`.Data.Terms` 为空 → 成员列表空 `<ul>`）；仅保留 `term.html` 时正常。改用 per-taxonomy 目录 `layouts/tags/{taxonomy,term}.html` 后全部正确。← Hugo 模板查找的实际行为与直觉相反，Suntory 若走类 Hugo 模型必须用 per-taxonomy 布局或单模板双分支。
11. **语言判定按文件名后缀而非 front matter `lang`**：`lang: zh` front matter 不改变内容语言（Hugo 官方无此 front matter 字段）；夹具初版 `ml-zh.md` 被当 en，改名 `ml.zh.md` 后正确。← R1/R2 契约输入。
12. **`translationKey` 对 term 页**：本 PoC 未测试（夹具用同术语策略）；文档未记载 term 页 translationKey 语义（F31 保持 [UNCERTAIN]）。

## 与官方文档断言的差异/补充

- 文档 F47（Hugo 不注入 rel=canonical）与实测一致：canonical link 出现是因为 baseof 模板显式调用 `OutputFormats.Canonical`。
- 文档 F12（term 输出 `index.html` + `index.xml`）实测一致：每 term 目录有 `index.html` + `index.xml`（默认 RSS）——**RSS per-term 是默认行为**，Suntory 契约需显式决定是否保留。
- `--printPathWarnings` 只警告不失败；失败需叠加 `--panicOnWarning`（文档 F26，未实测 panic 路径）。

## Closeout 补充（D5）：碰撞标题 5 轮原始输出

`closeout/hugo-collision-5rounds.txt`：Hugo v0.170.1，同一夹具连续 5 次 `--cleanDestinationDir` 构建，round1 `<title>A,b</title>`、round2–5 `<title>A:b</title>`；**观测=5 次、切换=1 次**。结论边界：该夹具/版本存在跨构建不稳定；不外推到所有版本/每次构建。

## 复现命令

```
cd poc/hugo-poc && hugo --printPathWarnings   # 或绝对路径 hugo 二进制
grep -o 'href="https://example.com/zh/tags/[^"]*"' public/zh/tags/index.html
cat public/zh/tags/jiqi-xuexi/index.html       # alias meta-refresh
grep -o "<title>[^<]*</title>" public/tags/ab/index.html  # 连续两次构建观察标题漂移
```
