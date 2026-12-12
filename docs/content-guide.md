# 内容创作指南

四类内容集合定义在 `src/content.config.ts`，文件放在 `src/content/<collection>/`。脚手架：`pnpm new-post <filename>`（时间戳 slug + pinyin 转写）、`pnpm new-dynamic`（别名 `pnpm new-d`）。

## posts — 博客文章

路径 `src/content/posts/`，支持 `.md` / `.mdx`。frontmatter（Zod schema 实测）：

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | string | ✅ | — | 标题 |
| `published` | date | ✅ | — | 发布时间 |
| `updated` | date | — | — | 更新时间 |
| `draft` | boolean | — | `false` | 草稿 |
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
| `password` | string | — | `""` | 加密口令（非空则全文加密，见下文） |
| `passwordHint` | string | — | `""` | 口令提示 |
| `series` | string | — | `""` | 系列名 |
| `seriesOrder` | number | — | — | 系列内序号 |
| `prevTitle` / `prevSlug` / `nextTitle` / `nextSlug` | string | — | `""` | 上一篇/下一篇，构建期自动填充，**内部使用勿手填** |

### 文章附件

以 `index.md`、`index.mdx` 或 `index.markdown` 为入口的文章会保留附件的子目录结构。嵌套文章的附件只按其自己的路由发布。公开文章目录内嵌套受保护文章，或附件符号链接解析到受保护文章目录时，构建会报 `ATTACHMENT_PROTECTED_SOURCE` 并列出相关路径。请将受保护文章移出公开文章目录，或移除指向受保护附件的链接。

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
| `draft` | boolean | — | `false` | 草稿 |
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

## 加密文章

frontmatter 填 `password` 即触发全文加密。机制（`src/utils/crypto-utils.ts`）：

- AES-256-GCM；密钥派生 PBKDF2（100,000 次迭代，SHA-256）；盐与 IV 由 slug + password 派生；
- 密文为 base64 帧格式，构建期在 `EncryptedContent.astro` / `EncryptedPost.astro` 生成，客户端解密后派发 `password:decrypted` 事件；FloatingTOC、FancyboxManager、GithubCardManager、SidebarTOC 等监听该事件重新初始化。

**作者流程**：给文章 frontmatter 填 `password: "口令"` 与可选 `passwordHint: "提示"`，正文正常书写即可。口令明文保存在 frontmatter 里——仓库若公开，读者可从 git 历史看到口令；这是「防君子」机制，**不是安全边界**（见 [`../rules/safety.md`](../rules/safety.md)）。

**可见性边界**：`password` 只加密正文渲染（Markdown 正文及其内嵌资源）。frontmatter 的 `title`、`description`、标签、封面属于公开元数据——首页与列表卡片照常展示 `description`，不要把秘密写进摘要。为避免在站外渠道暗示可读内容，派生出口对受保护页统一降级：RSS/Atom 只保留标题与日期（摘要置空）、`llms.txt` 与 `/api/allPostMeta.json` 摘要置空、OG 图 / JSON-LD / `meta description` / 分享海报改用「此内容已被密码保护」提示语、sitemap 移除文章页与受保护相册页。
