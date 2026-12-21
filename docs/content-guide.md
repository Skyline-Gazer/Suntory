# 内容创作指南

四类内容集合定义在 `src/content.config.ts`，文件放在 `src/content/<collection>/`。脚手架：`pnpm new-post <filename>`（时间戳 slug + pinyin 转写）、`pnpm new-dynamic`（别名 `pnpm new-d`）。

## posts — 博客文章

路径 `src/content/posts/`，支持 `.md` / `.mdx`。frontmatter（Zod schema 实测）：

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | string | ✅ | — | 标题 |
| `published` | date | ✅ | — | 发布时间 |
| `updated` | date | — | — | 更新时间 |
| `draft` | boolean | — | `false` | 开发时可预览，生产构建不输出文章或附件 |
| `description` | string | — | `""` | 摘要 / SEO 描述 |
| `image` | string | — | `""` | 封面图 |
| `tags` | string[] | — | `[]` | 标签 |
| `category` | string | — | `""` | 分类（可为空） |
| `lang` | string | — | `""` | 语言（空 = 站点默认） |
| `pinned` | boolean | — | `false` | 置顶 |
| `author` | string | — | `""` | 作者（空 = 站点作者） |
| `sourceLink` | string | — | `""` | 原文链接 |
| `licenseName` | string | — | `""` | 原文许可名 |
| `licenseUrl` | string | — | `""` | 本文许可（覆盖站点默认 `licenseConfig`） |
| `comment` | boolean | — | `true` | 是否开评论 |
| `unlisted` | boolean | — | `false` | 保留直链，生产环境不进入列表、订阅源或索引 |
| `noindex` | boolean | — | `false` | 保留页面和站内列表，从站点地图、订阅源、搜索和大模型文本导出中排除 |
| `series` | string | — | `""` | 系列名 |
| `seriesOrder` | number | — | — | 系列内序号 |
| `prevTitle` / `prevSlug` / `nextTitle` / `nextSlug` | string | — | `""` | 上一篇/下一篇，构建期自动填充，**内部使用勿手填** |

### 文章附件

以 `index.md` 或 `index.mdx` 为入口的文章会保留附件的子目录结构（集合只加载这两种文件名，大小写必须完全匹配）。目录中的 `index.markdown`、`Index.MD` 等变体不会成为文章，但仍会形成附件边界，边界内的文件不会从外层公开 bundle 发布。嵌套文章的附件只按其自己的路由发布。构建会把 bundle 内非 Markdown 文件复制到**与文章页面相同的路由目录**下：默认语言为 `posts/<slug>/…`，其他语言为 `<locale>/posts/<slug>/…`（locale 与路由段一致，小写 BCP-47）。因此 Markdown 中的相对路径（如 `photo.png`、`img/deep/photo.png`）无需从站点根写起，也无需 `<base>` 或额外改写。公开文章目录内嵌套受保护文章，或附件符号链接解析到受保护/边界目录时，构建会报 `ATTACHMENT_PROTECTED_SOURCE` 并列出相关路径。请将受保护文章移出公开文章目录，或移除指向受保护附件的链接。同一目录中不能同时存在多个已加载的 bundle 索引（`index.md` 与 `index.mdx` 并存且均为合法文章时会由 Astro 报错；若 slug 不同导致双索引被静默处理，附件发布阶段会以 `ATTACHMENT_DUAL_BUNDLE_INDEX` 失败关闭）。

## spec — 特殊页

路径 `src/content/spec/`，`.md` / `.mdx`，frontmatter 为空 schema（`z.object({})`）——不接受任何字段。用于关于页、留言板等由路由直接引用的页面。

## dynamic — 动态/说说

路径 `src/content/dynamic/`，仅 `.md`：

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `published` | date | ✅ | — | 时间（决定排序） |
| `pinned` | boolean | — | `false` | 置顶 |
| `location` | string | — | `""` | 地点 |

## projects — 项目卡片

路径 `src/content/projects/`，`.md` / `.mdx`：

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | string | ✅ | — | 项目名 |
| `published` | date | ✅ | — | 发布时间 |
| `draft` | boolean | — | `false` | 开发时可预览，生产构建不输出文章或附件 |
| `order` | number | — | — | 排序 |
| `description` | string | — | `""` | 项目描述 |
| `image` | string | — | `""` | 封面图 |
| `tags` | string[] | — | `[]` | 标签 |
| `link` | `{label, icon, value}[]` | — | `[]` | 链接列表 |
| `status` | string | — | — | 状态 |
| `lang` | string | — | — | 语言 |

`link.icon` 走 astro-icon 图标集（见 [`features.md`](features.md) 图标段）。

## 系列文章机制

多篇文章填同一个 `series` 名即成系列；文章页按 `seriesOrder` 排序列出系列目录。`prev/next` 四个字段是构建期由内容工具自动填充的派生字段（基于发布时间顺序），手填会被覆盖。

## 文章附件与旧字段迁移

使用主题包时，将文章放在 `content/posts/`。薄启动站点（`starter/`）在站点根目录运行 `npm run new-post -- <name>`，或 `pnpm new-post <name>` / `pnpm run new-post <name>`（pnpm 不要使用 npm 的 `--` 分隔符）生成脚手架（与主题仓库 `pnpm new-post` 等效，目标目录为 `content/posts/`）。只有 `index.md` 和 `index.mdx` 定义文章目录，Markdown 文件不作为附件复制。例如，`group/chapter/index.md` 中的 `[笔记](note.bin)` 对应 `/posts/group/chapter/note.bin`。指定 `slug` 后附件跟随文章路径，`lang` 不增加路径前缀。

任何顶层 `private` 字段都会阻止构建。若值为布尔值 `false`，请手动删除该字段。其他情况请手动改为 `draft: true`，避免意外发布。

文章加密、密码保护和解密功能已移除。出现 `password`、`passwordHint` 或 `encrypted` 时构建失败。请先将敏感内容保存在发布目录之外，再决定是否公开。构建不会自动迁移文章。
