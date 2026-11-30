# R11 Evidence — Security, Privacy & Trust Boundaries

分支：`research/r11`。基线：产品 `9df2a1a`；Brief/Matrix v2 @ `a1732e98`；R11 独立研究 `4911f220`；P11 最终复审基于该提交追加。全部实验隔离于一次性沙箱，仅合成数据，无真实凭据；未修改产品代码、未发布/部署。

## P11 交付物（本轮新增）

| 文件 | 内容 |
| --- | --- |
| `frozen-input-register.md` | 12/12 冻结 SHA 核验、4 项前置、RH/E/B/G3 台账范围 |
| `cross-research-security-matrix.md` | R1–R10 逐项安全契约复审（ALIGNED / CONFLICT / GAP / NOT_VERIFIED） |
| `generate-surface-matrix.mjs` | 统一安全面矩阵单一数据源（51 行 × 18 列） |
| `security-surface-matrix.csv` / `.json` / `.md` | 机器可读 + 人类可读矩阵 |
| `findings-and-conflict-register.md` | SEC-R11-01…16 最终分类；C-01…C-08 冲突 |
| `owner-decision-register.md` | OD-01…OD-08（全部待 Owner 裁决） |
| `shared-poc-security-gates.md` | 39 条编号门禁（最大 G-P11-66），含加密与预发布打包门禁 |
| `residual-handoff-register.md` | RH-01…RH-33 处置、关闭条件、承接 Issue |
| `scan-gates.test.mjs` | 18 项门禁测试：空 dist、缺/零字节/二进制必测产物、非法 spec/mode、per-surface 控制、root/内部 symlink、路径逃逸、CLI 四码与 symlink 调用、baseline 预期缺失 |
| `scan-v2-*.json` / `scan-v2-results.log` | D2 后的固定构建扫描结果（baseline=3、acceptance=1；含 CLI 四码与非法参数矩阵） |

**D1–D3 closeout correction（2026-11-30）**：加密方向改为标准 AEAD + 随机 salt/nonce + 审查过的 KDF（撤销自造 HMAC IV 推荐与随机 IV 禁令）；scanner 升级为 v3 并补齐 10 类假 PASS 负向测试（27/27）；SEC 原始编号全量保留（34 项 + SEC-R11-16），门禁按实际 39 条报告。

## 早期证据（R11 独立研究 + D1–D8）

| 文件 | 内容 | 等级 |
| --- | --- | --- |
| `scan-leaks-v2.mjs` | 扫描器 v3（P11 D2）：spec/路径 fail-closed、per-surface 正向控制、symlink/零字节/必测扫描覆盖、baseline 预期缺失报告；退出码 0/1/2/3（非法参数 64） | tool |
| `scan-leaks-v2.test.mjs` | 自检 9 项（正/负/gzip/坏 gzip/不可读/二进制计数/baseline-vs-acceptance） | VERIFIED_RUNTIME（9/9） |
| `scan-spec.json` | 基线 spec：markers/forbidden/allowed_public/must_appear/expected_failures/`required_files` | config |
| `poc-A-runtime-capture.txt` / `poc-A-scan-leaks.mjs` | 原始全量扫描输出与旧扫描器（溯源；旧器静默跳过二进制，已由 v2 纠正） | VERIFIED_RUNTIME |
| `encrypted-blank-desc.md` / `encrypted-with-desc.md` | 合成 fixture 原文 | fixture |
| `poc-B-iv-reuse-output.txt` | 摘要输出（salt/iv 相同、XOR 恢复成功） | VERIFIED_RUNTIME |
| `poc-D4-resource-audit.txt` | 受保护相册/文章资源公开性审计 | VERIFIED_RUNTIME |
| `poc-D6-nonce-schemes-output.txt` | 三方案对照摘要输出 | VERIFIED_RUNTIME |
| `poc-D7-build.log` | 原始完整构建日志（8 步链、44 页、BUILD_EXIT=0） | VERIFIED_RUNTIME |
| `poc-D7-protocol.txt` / `poc-D7-provenance.txt` | 工具链锁定、fixture SHA-256、来源与渠道策略 | 文档 |

**受限证据渠道（不保留在公开 HEAD）**：未修复缺陷的详细复现 harness（`poc-B-iv-reuse.mjs`、`poc-C1-vndb-harness.mjs`、`poc-C2-new-post-script-copy.js`、`poc-D6-nonce-schemes.mjs`）仅存本地沙箱，需要时由 Owner 单独索取。初始提交 `9812915c` 的已发布历史仍含这些脚本；不重写历史，处置由 Owner 决定。

## 复现

```bash
# 矩阵（单一数据源）
node generate-surface-matrix.mjs

# scanner 自检 + 门禁（27/27）
node --test scan-leaks-v2.test.mjs scan-gates.test.mjs

# 固定构建扫描（dist 为隔离沙箱内产物）
node scan-leaks-v2.mjs <dist> --spec scan-spec.json --mode baseline --json out.json   # 期望 exit 3
node scan-leaks-v2.mjs <dist> --spec scan-spec.json --mode acceptance --json out.json # 期望 exit 1（SEC-R11-01 未修）
```

## 环境与来源

Linux x64；Node v24.22.3；pnpm 11.28.2 → `.npmrc` 切换 12.23.0；Astro 7.4.13 精确 pin；`pnpm-lock.yaml` SHA-256 `1af9b541bf153daeab0daa0f2478376292988be9da73119e1d0cbff7bc3e049f`。外部网络仅 npm registry 与 GitHub API/仓库元数据。证据完整性见 `SHA256SUMS`。
