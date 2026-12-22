---
name: deploy-check
description: 部署前核对构建链、目标平台配置与环境变量
---

# 部署核对

适用：改了构建链/部署配置后，或部署前例行核对。权威文档：`docs/deployment.md`、`docs/ci.md`。

## 步骤

1. 核对构建链八步（github-cards → lqips → vndb-covers → astro build → prune-pio → subset-fonts → minify-inline → pagefind），见 `docs/deployment.md`。
2. 平台配置：Vercel 看 `vercel.json`（headers、缓存）；Workers 看 `wrangler.jsonc` + `CF_WORKERS`；GitHub Pages 按标准 Astro 静态站点部署 `dist/`。
3. 环境变量核对 `docs/deployment.md` 汇总表（`CF_WORKERS`、`PUBLIC_DISPLAY_SETTINGS`）。
4. 裁剪核对：按 `pioConfig` 关闭态检查 `dist/pio` 是否被裁剪。
5. CI：`.github/workflows/ci.yml` 在 push 与 PR 到 `main`/`dev` 时自动运行；发行资格验证通过 `.github/workflows/release.yml` 手动触发（`docs/ci.md`）——本地矩阵仍是提交前门禁。

## 验证

```bash
pnpm check && pnpm type-check && pnpm build && pnpm preview
```

部署 smoke：部署后抽查首页、文章页、搜索页、RSS（`/rss.xml`）。
