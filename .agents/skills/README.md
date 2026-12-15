# Agent Skills

`.agents/skills/<name>/SKILL.md` 是任务型操作手册：一个技能对应一类高频任务，给出步骤与验证命令。它们**只引用权威文档，不复制其内容**——文档变更时技能跟着改链接，规则以 `docs/` 与 `rules/` 为准。

## 技能清单

| 技能 | 用途 |
| --- | --- |
| [`feature-config`](feature-config/SKILL.md) | 新增或调整功能开关（`src/config/` 全流程） |
| [`content-authoring`](content-authoring/SKILL.md) | 写文章 / 动态 / 项目卡片，含旧字段迁移与系列 |
| [`search-tuning`](search-tuning/SKILL.md) | 调整 Pagefind 搜索行为与索引排除 |
| [`comment-setup`](comment-setup/SKILL.md) | 选择并接入评论系统 |
| [`deploy-check`](deploy-check/SKILL.md) | 部署前核对构建链与目标平台配置 |
| [`docs-sync`](docs-sync/SKILL.md) | 行为变更后同步 `docs/` 文档（维护规则执行手册） |

## 编写约定

- SKILL.md 带 YAML frontmatter（`name`、`description`），正文不超过 60 行，中文。
- 步骤引用真实文件路径与真实命令；命令必须在 `package.json` 中存在。
- 与 `rules/quality.md` / `rules/safety.md` 冲突时以后者为准。
