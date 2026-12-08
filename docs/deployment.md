# 部署

静态输出目录 `dist/`，站点 URL 由 `siteConfig.site` 控制（影响 sitemap/RSS/OG）。`astro.config.mjs` 设置 `trailingSlash: "always"`。

## 构建管线（`pnpm build` 实际执行链）

```
scripts/generate-github-card-data.ts   # GitHub 卡片数据缓存
→ scripts/generate-lqips.ts            # LQIP 渐变占位 → src/constants/lqips.json
→ scripts/generate-vndb-covers.ts      # VNDB 封面下载（未配置时 no-op）
→ astro build --force
→ scripts/prune-pio-assets.ts          # 看板娘资产裁剪（按 pioConfig）
→ scripts/subset-fonts.ts              # 字体子集化（按 fontConfig）
→ scripts/minify-inline-scripts.ts     # 内联脚本压缩
→ scripts/run-pagefind.ts              # Pagefind 索引（dist/）
```

- `astro build` 会全量拷贝 `public/`，与功能开关无关；`prune-pio-assets.ts` 在此之后按 `pioConfig` 删除未用资产（Live2D 关 → 删 `dist/pio/models/live2d` 与孤儿 chunk；Spine 关 → 删 `dist/pio/models/spine` 与 `dist/pio/static`；全关 → 删整个 `dist/pio`）。仓库不再内置任何 `public/pio/` 资源（见 [`asset-provenance.md`](asset-provenance.md)），该步骤只清理用户自备资源。
- 第 1 步（GitHub 卡片数据）与第 3 步（VNDB 封面）会请求外部 API；离线构建时这两个脚本可能失败，但失败不阻断（脚本自带容错）。GitHub 卡片数据的产物用已提交的缓存（`src/constants/github-card-data.json`）；VNDB 封面不入库（`public/vndb-covers/` 为 gitignored 构建产物），离线构建没有已提交的封面缓存可用。

## 部署目标

### Vercel（默认）

`vercel.json`：`framework: astro`、`installCommand: pnpm install`、`buildCommand: pnpm build`；安全响应头（`X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy` 等）全局注入；`/_astro/*` 缓存 `public, max-age=31536000, immutable`。

### Cloudflare Workers

`wrangler.jsonc`：`nodejs_compat` 标志、`compatibility_date: 2025-01-01`、资产目录 `./dist`。启用条件：构建环境设置 `CF_WORKERS` 环境变量后，`astro.config.mjs` 切换为 Cloudflare 适配器（`prerenderEnvironment: node`）。本地预览：`npx wrangler dev`。

### GitHub Pages

`.github/workflows/deploy.yml`：push 到 `master` 或手动触发；**仓库守卫 `if: github.repository == 'CuteLeaf/Firefly'`**——只在上游仓库生效，本仓库 fork 不会部署（基线提交 `968208c` 加入的保护）。Node 24 + pnpm（`packageManager` 版本），`pnpm install --no-frozen-lockfile`。Actions 全部 SHA 锁定。

## 环境变量汇总

| 变量 | 作用域 | 说明 |
| --- | --- | --- |
| `CF_WORKERS` | 构建期 | 切换 Cloudflare Workers 适配器 |
| `PUBLIC_DISPLAY_SETTINGS` | 构建期 | 覆盖显示设置面板开关（JSON） |
| 平台部署密钥 | 平台侧 | 不进仓库；见 [`../rules/safety.md`](../rules/safety.md) |

## 子路径部署

默认在站点根目录构建。部署到子路径时，使用 `BASE_URL=/blog/ pnpm build` 并将输出挂载到 `/blog/`。RSS、Atom 和站点地图发现链接会包含 base path。

搜索爬虫读取主机根目录的 `/robots.txt`。`/blog/robots.txt` 无法替代该文件。若站点由其他应用管理根目录，请在根目录策略中添加子站点的 Sitemap 地址和需要的 `/blog/` 规则。保留 CSS、JS 等构建资源的爬取权限。
