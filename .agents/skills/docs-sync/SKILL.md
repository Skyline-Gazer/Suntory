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
- 全文搜索确认无死链：`grep -rnEo "\]\([^)#h][^)]*\)" --include="*.md"`——匹配所有相对/根相对链接目标（排除页内锚点 `#` 与 `http(s)` 绝对链接），人工核对新增链接。
