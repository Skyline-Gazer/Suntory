# R11 Evidence — Security, Privacy & Trust Boundaries（Closeout Correction 2026-11-30）

研究主体：`docs/analysis/2026-11-30-r11-research.md`（branch `research/r11`，HEAD 9812915c + closeout）。基线：产品 `Skyline-Gazer/Suntory@9df2a1a`；Brief/Owner Acceptance @ `a1732e98` 与 #3 评论 `7267208979`；Astro `latest=7.4.13`。全部实验隔离于一次性沙箱（`~/workspace/r11-poc/*`），仅合成数据，无真实凭据，未修改产品代码。证据文件 SHA-256 清单见 `SHA256SUMS`（21 项）。

## 公开证据清单（脱敏，可发布）

| 文件 | 内容 | 等级 |
| --- | --- | --- |
| `scan-leaks-v2.mjs` | 扫描器 v2：机器可读 JSON、spec 白名单/禁止项、退出码 0/1/2/3、覆盖分类（文本/gzip 解包/二进制计数/失败） | tool |
| `scan-leaks-v2.test.mjs` | 扫描器自检 9 项（正/负/gzip/坏 gzip/不可读/二进制计数/baseline-vs-acceptance） | VERIFIED_RUNTIME（9/9 PASS） |
| `scan-spec.json` | 当前基线 spec：`forbidden`（受保护正文/口令/附件/脚本）、`allowed_public.surfaces`（公开元数据）、`must_appear`、`expected_failures`（SEC-R11-01） | config |
| `scan-v2-baseline.json` / `scan-v2-acceptance.json` | 固定构建的扫描结果：baseline exit=3 BASELINE；acceptance exit=1 FAIL（SEC-R11-01 未修） | VERIFIED_RUNTIME |
| `scan-v2-results.log` | 两种模式的退出码记录 | VERIFIED_RUNTIME |
| `encrypted-blank-desc.md` / `encrypted-with-desc.md` | 合成 fixture 原文（无真实站点数据） | fixture |
| `poc-D4-resource-audit.txt` | 受保护相册/文章资源公开性审计（urls.txt 明文、封面 src、_astro 资产、附件 0 文件） | VERIFIED_RUNTIME |
| `poc-D6-nonce-schemes-output.txt` | 三方案对照摘要输出（当前/内容绑定/随机） | VERIFIED_RUNTIME |
| `poc-D7-build.log` | 原始完整构建日志（8 步链、44 页、BUILD_EXIT=0） | VERIFIED_RUNTIME |
| `poc-D7-protocol.txt` / `poc-D7-provenance.txt` | 锁定工具链、fixture SHA-256、证据来源与公开/受限渠道策略 | 文档 |
**受限证据渠道（不保留在本次 closeout 后的公开 HEAD 树中）**：未修复缺陷的详细复现 harness（`poc-B-iv-reuse.mjs`、`poc-C1-vndb-harness.mjs`、`poc-C2-new-post-script-copy.js`、`poc-D6-nonce-schemes.mjs`）仅存本地研究沙箱 `~/workspace/r11-poc/`，需要时由 Owner 单独索取；公开分支仅保留合成 fixture、机器可读结果与摘要输出，不扩大披露范围。注：初始提交 `9812915c` 的已发布历史中仍含这些脚本；不重写已发布历史，是否清理历史由 Owner 决定。

## 复现要点（脱敏）

1. PoC-A/D4：产品树副本 + 合成 fixture（含无描述加密文、含脚本加密文、唯一加密资产、公开对照文）→ `pnpm install --frozen-lockfile` → `pnpm build`（全 8 步，原始日志 `poc-D7-build.log`）→ `node scan-leaks-v2.mjs dist --spec scan-spec.json --mode baseline|acceptance --json out.json`。
2. 扫描器自检：`node --test scan-leaks-v2.test.mjs`（9/9）。
3. 详细攻击/穿越脚本：仅受限渠道；结果摘要见 `poc-B-iv-reuse-output.txt`、`poc-D6-nonce-schemes-output.txt`、`poc-A-runtime-capture.txt`。

## 环境与来源

Linux x64；Node v24.22.3；pnpm 11.28.2 → `.npmrc` 自动切换至 12.23.0；Astro 7.4.13 精确 pin；`pnpm-lock.yaml` SHA-256 `1af9b541bf153daeab0daa0f2478376292988be9da73119e1d0cbff7bc3e049f`。未部署、未发布；外部网络仅 npm registry 与 GitHub issue/仓库元数据。
