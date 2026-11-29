---
name: content-authoring
description: 撰写文章/动态/项目卡片：frontmatter、系列、加密文章、脚手架命令
---

# 内容创作

适用：新增 posts / dynamic / projects 内容，改 frontmatter。权威文档：`docs/content-guide.md`、`docs/markdown-pipeline.md`。

## 步骤

1. `pnpm new-post <slug>`（posts，时间戳 slug）或 `pnpm new-dynamic`（alias `new-d`）；projects/spec 手动建文件。
2. 按 `docs/content-guide.md` 的字段表填 frontmatter；`published` 必填（date），`spec` 不接受任何 frontmatter 字段。
3. 系列：同 `series` 名 + `seriesOrder`；`prev/next` 四字段勿手填（构建期自动填充）。
4. 加密文章：`password` + 可选 `passwordHint`；理解其非安全边界（`rules/safety.md`）。
5. 自定义语法（callout、code-group、mermaid、wiki 链接等）查 `docs/markdown-pipeline.md` 语法速查表；容器前后留空行。

## 验证

```bash
pnpm check && pnpm build   # frontmatter 校验在构建期进行
pnpm preview               # 目测渲染
```

frontmatter 类型错误会直接导致 `pnpm build` 失败——以构建输出为准。
