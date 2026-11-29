---
name: search-tuning
description: 调整 Pagefind 搜索行为：排除项、索引范围、搜索页
---

# 搜索调优

适用：调整 Pagefind 索引范围/排除项、搜索页行为。权威文档：`docs/features.md` §搜索。

## 步骤

1. 排除项：编辑 `pagefind.yml`（exclude 列表）。
2. 搜索页：`src/pages/search.astro`（内联 Pagefind 加载器，Svelte UI）。
3. 构建索引：`scripts/run-pagefind.ts`（`pnpm build` 末步，对 `dist/` 建索引）。
4. 产物核对：`ls dist/pagefind/` 确认索引生成。

## 验证

```bash
pnpm build && pnpm preview   # 在搜索页实测关键词
```

注意：本基线无「关闭搜索」开关，Pagefind 始终参与构建；想省构建时间只能调整 `pagefind.yml` 排除范围。
