---
name: docs-sync
description: 行为变更后同步 docs/ 文档（维护规则执行手册）
---

# 文档同步

适用：PR 改动了已文档化行为，需同步更新 `docs/`。权威规则：`docs/README.md` §维护规则。

## 步骤

1. 判断改动触达的主题文件：架构 → `architecture.md`；内容 → `content-guide.md`；配置 → `configuration.md`；Markdown → `markdown-pipeline.md`；功能 → `features.md`；构建/部署 → `deployment.md`；CI → `ci.md`；风格 → `conventions.md`。
2. **同一 PR 内**更新对应文档与根入口（`AGENTS.md` / `CLAUDE.md` / `README.md` 若受影响）。
3. 保持「一个主题一个文件」：新主题新建文件并加入 `docs/README.md` 索引表。
4. 不复制权威文档内容到 skills/README；引用链接即可。
5. 删除/替换文档时同步索引表，不留死链。

## 验证

- 新文档中的路径必须真实存在、命令必须在 `package.json` 的 scripts 中；
- 运行 `pnpm check:links`：解析仓库内所有 Markdown 的相对/根相对链接、嵌套与 URL 编码路径、页内锚点，报告缺失目标（外部 URL 不联网校验，正文 `src/content/` 指向站点路由故不参与）；该检查器的回归用例为 `pnpm test:links`。不要用 grep 近似匹配，也不要让检查器自动改写文档。
