# Contributing

感谢关注 Suntory。本仓库是基于 Firefly 的博客产品基线；贡献前请先读 [`AGENTS.md`](AGENTS.md) 与 [`docs/README.md`](docs/README.md) 了解文档体系。

## 开始之前

计划做较大的改动（新功能、设计调整）时，请先开 Issue 讨论方向，再动手实现。每个 PR 只做一件事，不要混入无关改动。

## 环境准备

```bash
git clone <你的 fork 或本仓库>
cd Suntory
pnpm install        # 使用 pnpm（packageManager 锁定）；依赖必须走 npm 官方源
pnpm dev            # localhost:4321
```

要求：pnpm 12.23.0（`packageManager` 锁定）、Node.js 24.x（最低 24.0.0）。

## 验证清单

按改动类型运行（完整矩阵见 [`rules/quality.md`](rules/quality.md)）：

| 改动 | 必跑 |
| --- | --- |
| 任何 `src/` 代码 | `pnpm check` + `pnpm type-check` + `pnpm exec biome ci ./src` |
| 内容 / frontmatter / Markdown 语法 | 上述 + `pnpm build` |
| 代码块分组 / Markdown 管线 | 上述 + `pnpm test:code-groups` |
| 生成常量（lqips / github-cards） | 重新生成命令 + 构建验证 |

`pnpm lint` / `pnpm format` 会写文件，不要当只读检查用；评审用 `pnpm exec biome ci ./src`。

## 提交规范

- Commit 信息使用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：`feat:` / `fix:` / `docs:` / `chore:` / `refactor:` / `test:`。
- PR 描述包含：改动摘要、关联 Issue、实际运行的验证命令及结果；UI 改动附截图（`pnpm dev` 或 `pnpm preview` 验证）。
- 改动改变了已文档化的行为时，在同一 PR 内更新对应的 `docs/` 文件（维护规则见 [`docs/README.md`](docs/README.md)）。
- 红线与破坏性操作边界见 [`rules/safety.md`](rules/safety.md)。
