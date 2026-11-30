# R6 Evidence Bundle — 2026-11-30

研究基线：产品 `9df2a1a`、上游 Firefly `5de25c40`、分支起点 `a1732e98`。
完整叙述见 `docs/analysis/2026-11-30-r06-research.md`。

## 静态证据（VERIFIED_STATIC）

- `astro-7.4.13-capability.md` — npm dist-tag、Astro 7.4.13 源码级语义、experimental flags、changelog。
- `force-and-pipeline.md` — Firefly PR #679 根因、`--force` 精确语义、基线八步链、CI/部署现状、渲染扇出。
- `shirone-191.md` — Shirone #191 与维护者实验、上游未实现状态、Matrix v2 F-ID 映射。
- `platform-matrix.md` — GH Pages / Cloudflare / Netlify / Vercel / EdgeOne 三层能力矩阵（含 DOCUMENTED 分级与增量必要条件链）。
- `baseline-correction.md` — 基线纠正事件与受影响结论处置。

## 运行时证据（VERIFIED_RUNTIME）

- `benchmarks.md` / `invalidation-matrix.md` / `determinism.md` — 结论与计数口径（determinism §0 为文件计数权威口径：37 共同漂移 + 8+8 Pagefind 名换新）。
- `cache-lifecycle.md` — 全量/清缓存/恢复五状态分级（D3）；`--force` 非 Cache Reset。
- `verification-layers.md` — L1 语义等值 / L2 字节确定性 / L3 部署产物等值三层验证与 R11 安全移交（D4）。
- `timeline.log` — 60+ 次构建的完整时间线（含失败与重试）。
- `load.log` — 构建前后 load/CPU 进程采样（并行负载度量）。
- `logs/` — 全部构建 stdout/stderr；`manifests/` — 每次构建的 `dist/` 路径+sha256+size 清单；`checks/` — 语义探针 JSON（文章数/feed/sitemap/llms/stats 数字）。
- `outputs/` — token 级 diff（`diff-list.txt`、`token-diffs.txt`、`stale-token-proof.txt`）、path→sha256 权威复算对（`refA-refB-pair.json`、`full-full2-pair.json`、`incr-full-pair.json`）与关键 HTML 副本。
- `scripts/` — 可复现工具（`manifest.mjs`、`checks.mjs`、`analyze.mjs`、`run.sh`、`sequence*.sh`）与 `experiment-patches.diff`（env 门控实验补丁，未提交产品基线）。

## 证据标注约定

VERIFIED_STATIC=官方文档/源码/仓内静态核对；VERIFIED_RUNTIME=隔离实验直接观察；INFERRED=明确推理；NOT_VERIFIED=未能证实；DOCUMENTED=平台/上游官方文档明确陈述而未运行验证（platform-matrix D2 引入）。所有运行时数字含并行负载噪声，结论优先取同场相对差与 token 级证据。
