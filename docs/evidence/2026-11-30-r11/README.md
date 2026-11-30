# R11 Evidence — Security, Privacy & Trust Boundaries（2026-11-30）

研究主体：`docs/analysis/2026-11-30-r11-research.md`（branch `research/r11`）。基线：产品 `Skyline-Gazer/Suntory@9df2a1a`（G1 冻结 main）；Brief @ `a1732e98`；Astro dist-tag 复核 2026-11-30（latest=7.4.13）。全部实验隔离于一次性沙箱（`~/workspace/r11-poc/*`，已留存 harness 于本目录），合成数据，无真实凭据，未修改产品代码。

## 文件清单

| 文件 | 内容 | 等级 |
| --- | --- | --- |
| `poc-A-scan-leaks.mjs` | dist 全量标记扫描器（文本 + pagefind gzip 解包） | harness |
| `poc-A-runtime-capture.txt` | PoC-A 构建产物扫描输出、泄漏上下文、逐表面核验、feed/album 补充、JSON-LD 静态锚点 | VERIFIED_RUNTIME |
| `poc-A-fixture-encrypted-blank-desc.md` / `poc-A-fixture-encrypted-with-desc.md`（正文见下两文件名） | 对抗 fixture 副本（合成口令/标记；对应 `encrypted-blank-desc.md`、`encrypted-with-desc.md`） | fixture |
| `encrypted-blank-desc.md` / `encrypted-with-desc.md` | 实际加入 PoC 树的 fixture 原文 | fixture |
| `poc-B-iv-reuse.mjs` / `poc-B-iv-reuse-output.txt` | GCM 确定性 salt/IV 跨版本复用演示（真实 `crypto-utils.ts`） | VERIFIED_RUNTIME |
| `poc-C1-vndb-harness.mjs` | VNDB 封面路径穿越 harness（mock fetch + 真 sharp + 真脚本）；结果：封面写至 `public/vndb-covers/` 外 | VERIFIED_RUNTIME |
| `poc-C2-new-post-script-copy.js` | `new-post.js` 原样副本；沙箱实跑 argv `../R11-PWN-Post` → 文件落 `src/content/` 外 | VERIFIED_RUNTIME |

## 复现要点

1. PoC-A：复制产品树 → 加入两篇 fixture → `pnpm install --frozen-lockfile`（pnpm 12.23.0）→ `pnpm build`（8 步，exit 0，astro 42 页、pagefind 20 页）→ `node poc-A-scan-leaks.mjs dist`。捕获文本含全部断言值。
2. PoC-B：`node poc-B-iv-reuse.mjs`（Node 24 原生 TS 剥离；仅依赖 node:crypto）。
3. PoC-C1：沙箱 = 产品 `src/scripts/tsconfig.json/package.json` 副本 + `siteConfig.ts` 仅开 `pages.vndb=true`、`downloadCovers=true` + `npm i sharp` + `../prod/node_modules/.bin/tsx wrapper.mjs`（mock fetch 返回 `id:"../../R11-PWN"` 与 1×1 PNG）。
4. PoC-C2：`new-post.js` 副本 + `npm i pinyin-pro` + `package.json type:module` + `node scripts/new-post.js "../R11-PWN-Post"`。

## 环境记录

- Linux x64 7.0.0-44-generic；Node v24.22.3；pnpm 11.28.2（.npmrc `manage-package-manager-versions` 自动切换至 packageManager 声明的 12.23.0）；8 CPU / 31 GB。
- Astro 7.4.13（dist-tag `latest`，`npm view astro dist-tags`，2026-11-30）。
- 未部署、未联网到被研究系统的生产面；外部网络仅 npm registry / GitHub API 只读（issue/仓库元数据）。
