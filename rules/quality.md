# 质量门禁

改动只有在验证通过后才算完成。验证命令必须在提交前实际运行并在 PR 中给出结果（证据：命令 + 退出状态/关键输出）。

## 验证矩阵（按改动类型）

| 改动类型 | 必跑 |
| --- | --- |
| 任何 `src/` 代码 | `pnpm check` + `pnpm type-check` + `pnpm exec biome ci ./src` |
| 内容 / frontmatter / Markdown 语法 | 上述 + `pnpm build` |
| 代码块分组 / Markdown 管线 / 代码高亮 | 上述 + `pnpm test:code-groups` |
| 生成常量（lqips / github-cards / icons） | 对应生成命令 + `pnpm build` |
| 配置开关（含关闭态行为） | `pnpm build` + 用 `pnpm preview` 核对关闭态（无残留请求/布局） |
| 构建链 / 部署 / 裁剪脚本 | `pnpm build` 全链 + 检查 `dist/` 裁剪结果 |
| UI / 交互 | `pnpm dev` 或 `pnpm preview` 截图，直接加载与客户端导航（Swup）两条路径都要验证 |
| 滚动联动代码 | 移动端视口实测（见 [`../docs/conventions.md`](../docs/conventions.md) 滚动性能约束） |
| 文档变更 | 路径/命令核对（文档里引用的文件必须存在、命令必须在 `package.json` 中）+ `pnpm check:links` |

规则细节：

- `pnpm lint` / `pnpm format` 会写文件，禁止当只读评审检查；只读检查用 `pnpm exec biome ci ./src ./scripts`。
- PR 一律 Conventional Commits，一个关注点一个 PR；UI 改动附截图（含关闭/打开对照）。
- 验证发现失败：先修根因（共享代码处），不绕过调用方；与本改动无关的既有失败——如实报告，不顺手修。
- 声明「已验证」必须附真实输出；未经运行的检查不得写成已通过。
- CI 已生效：`build.yml` / `biome.yml` 在 push 与 PR 到 `main` 时自动运行（issue #7 收口），本地矩阵仍是提交前门禁。

- CodeRabbit、Sourcery、Devin 提供参考意见。提供方缺席、跳过或未批准不单独阻止验收。实质性发现必须有证据支持的处置，并继续满足独立复核、必需 CI、讨论结案和分支保护。
