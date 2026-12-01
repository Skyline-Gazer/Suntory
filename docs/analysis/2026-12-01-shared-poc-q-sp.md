# Shared PoC Q-SP — Offline Security Scanner Qualification (2026-12-01)

分支：`research/shared-poc-q-sp` · 独立 worktree：`~/workspace/Suntory-qsp` · 基线（authority archive）：`audit-and-analysis@2d3be761df75c10dbc72c2dbb0c8573941d47c70` · 冻结产品基线：`main@9df2a1a2ebe895c277ea267434476acff7758fd6`

状态：**Q_SP_REVIEW_READY**。本交付是离线扫描器资格认证（qualification），不是产品安全 PASS，不关闭任何 SEC 发现，不接受 SP-10/SP-12，不修改产品分支或冻结输入。

## 1. 权威与范围

| 项 | 记录 |
| --- | --- |
| 研究档案 | `audit-and-analysis@2d3be761`；本分支直接基于该提交 |
| OD-E 批准 | [#15 comment 7298788701](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7298788701)，2026-12-01T02:35:54Z |
| 执行授权 | [#15 comment 7298974845](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7298974845)，2026-12-01T02:46:08Z |
| Q-SP 合同 | P4-B `shared-poc-register.tsv` / `integrated-security-gate.tsv`：offline scanner v3 qualification；无 Q-PKG/C0/C1/C2 血统；只作为 SP-10/SP-12 安全断言的先决条件 |
| 冻结扫描器 | `research/r11@abe3409f docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs`（sha256 `77504fba…dd983`；README 称 scanner v3） |
| 冻结测试 | `scan-gates.test.mjs` `f0f0274e…f30`；`scan-leaks-v2.test.mjs` `13622bb7…501` |
| 冻结残留台账 | `findings-and-conflict-register.md` `4d0ac41c…509`；`residual-handoff-register.md` `6fd930a5…0a`；`shared-poc-security-gates.md` `74191362…cff` |

执行边界：只读取 R11 冻结证据并生成独立合成 fixtures；未运行产品构建，未访问 C0/C1/C2/C3，未改动产品树、`main`、`audit-and-analysis` 或任何冻结输入。OD-E 与执行授权评论已按 GitHub API 原文保存在 `authority/`。

## 2. 扫描器与 provenance

`scanner/scan-leaks-qsp.mjs` 是冻结 v3 的最小增量版本（内部 `version: 4`；文件名沿用 v2 谱系以避免破坏下游路径）。保留 v3 的全部 fail-closed 合同，新增：

1. `marker_fields` + `forbidden_fields` + `field_allowlist`：按输出面声明允许的公开字段（title/description/tags/cover），正文、附件、legacy 字段与未知字段不可公开。
2. `required_surfaces`：整类输出面缺失即为 FAIL，不能“没有文件所以没有泄漏”。
3. `forbidden_paths`：removed/legacy 路径必须不存在；扫描报告记录 `absence_controls` 数量，显式 absence 而非省略。
4. `binary_assets`：仅对显式声明的普通二进制资产计数并标 `NOT_VERIFIED`；归档不得走该豁免。
5. 归档边界：gzip 文本/`tar.gz`/tar 解包扫描；tarball 条目逐条扫描并检查 `../`、绝对路径、反斜杠；嵌套归档、zip/7z/rar、损坏 zstd/brotli → INCOMPLETE。
6. `incomplete_reasons`：每个 exit 2 都给出机器可读原因（`root_unreadable`、`vacuous_text_coverage`、`corrupt_gzip`、`unreadable_files`、`unsupported_artifacts`、`archive_path_escape`、`baseline_expected_missing`、`spec_invalid`、`symlink_not_allowed`、`root_symlink`）。
7. tar header checksum 校验，避免任意文本被误判为归档而“扫过”。

provenance：`provenance.json`、`source-manifest.tsv`、扫描器头部注释均钉住冻结 v3 的 commit 与 sha256。`fixtures/fixture-spec.json` 由 `scanner/scenarios.mjs` 的单一数据源生成，digest `c080e22e…a91`。

## 3. 退出语义与判定优先级

| Exit | 状态 | 条件 |
| --- | --- | --- |
| 0 | PASS | 无 unexpected/violation/缺失/未扫描/缺面；无 incomplete 原因。PASS 仍可能包含二进制 `NOT_VERIFIED` 披露。 |
| 1 | FAIL | 未预期命中、字段越界、正向控制缺失、必测文件缺失、必测文件未扫描、必测面缺失、removed 路径存在。 |
| 2 | INCOMPLETE | spec/root 不可信、空扫描、symlink、读取/解压失败、unsupported archive、归档逃逸、baseline 预期缺失。INCOMPLETE 优先于 FAIL。 |
| 3 | BASELINE | baseline 模式下预期已知缺陷精确复现，且无其他失败/不完整原因。 |
| 64 | usage | 未知参数、缺值、非法 mode。 |

CLI 实测（`results/cli-exit-codes.json`、`logs/qualification.log`）：`0/1/2/3` 各一次，非法 mode 与未知参数均为 `64`，经 symlink 调用仍返回 `0`。

## 4. Fixtures 与结果

40 个合成场景全部在 `mktemp` 目录构建并清理；marker 均为 `QSP-*`，与 canonical Q-FIXTURE 不共享文件、名称或数据。场景表的单一数据源是 `scanner/scenarios.mjs`；测试与 evidence runner 共用该表。

| 结果 | 数量 | 代表场景 |
| --- | ---: | --- |
| PASS | 4 | `pass-clean-surface-allowlists`、`pass-removed-surface-absence`、`pass-binary-assets-disclosed`、`pass-tarball-public-only` |
| FAIL | 21 | 各输出面正文泄漏、字段越界、legacy 明文/密码标记、必测缺失、baseline 缺陷 |
| INCOMPLETE | 14 | 空/缺目录、全二进制、坏 gzip、不可读、symlink、zip、坏 zstd/brotli、tar 逃逸/嵌套、非法 spec、baseline 预期缺失 |
| BASELINE | 1 | `baseline-known-defect`（exit 3） |
| **合计** | **40** | **40/40 符合预期；0 skipped** |

自测：`node --test scanner/*.test.mjs` → **72/72 pass**（40 场景 + 9 冻结 v3 自测 + 18 冻结 P11 gate 测试 + 5 Q-SP 自测）。CLI：**7/7**。

干净树实测（`results/reports/pass-clean-surface-allowlists.json`）：15 个文本文件 + 1 个 gzip 文本被扫描，2 个 PNG 计数为 `NOT_VERIFIED`，`accounted_files == total_files == 18`，`absence_controls=6`，`hits=24`（均为允许的公开元数据），`violations=0`，`PASS`。

## 5. 输出面与已知泄漏用例

| 输出面 | 泄漏用例 | 实际 |
| --- | --- | --- |
| HTML/列表 | `fail-body-html`：BODY 在 `index.html` | FAIL/1，点名文件 |
| JSON/元数据 | `fail-body-json`：BODY 在 `data/allPostMeta.json` | FAIL/1 |
| RSS/Atom | `fail-body-feed`：BODY 在 `rss.xml` | FAIL/1 |
| Pagefind/search | `fail-body-search-gzip`：BODY 在 gzip 分片 | FAIL/1，`class=gzip`；`gzip_inflated_ok=2` |
| 压缩面 | `fail-body-brotli`、`fail-body-zstd`：BODY 在 `.br`/`.zst` | FAIL/1，`class=brotli/zstd` |
| LLM | `fail-body-llm`：BODY 在 `llms-full.txt` | FAIL/1 |
| 文本资产 | `fail-text-asset-leak`：ATTACH 在 `assets/manifest.json` | FAIL/1 |
| 二进制资产 | `pass-binary-assets-disclosed`：PNG 内含 BODY 字节 | PASS/0 + `NOT_VERIFIED` 计数 3；不是 CLEAN |
| Cache | `fail-body-cache`：BODY 在 `.cache/build/content.json` | FAIL/1 |
| Tarball | `fail-tarball-leak`：BODY 在 `package.tgz!protected/body.txt` | FAIL/1，点名归档条目 |
| Tarball 正向 | `pass-tarball-public-only`：仅 title/description | PASS/0，归档条目被扫描 |
| Legacy 明文 | `fail-legacy-plaintext`：`legacy/.../index.html` 含 `LEGACY_BODY` | FAIL/1 + `forbidden_present` |
| Legacy manifest | `fail-legacy-album-manifest`：`gallery/.../urls.txt` 含 `LEGACY_ALBUM` | FAIL/1 + `forbidden_present` |
| Legacy 密码 | `fail-legacy-password`：`legacy/frontmatter.json` 含 `LEGACY_PW` | FAIL/1 |

## 6. 缺失、损坏、不可读、不支持

| 场景 | 期望 | 实际原因/证据 |
| --- | --- | --- |
| dist 缺失 | 2 | `root_unreadable` |
| dist 为空 | 2 | `vacuous_text_coverage` |
| 全二进制树 | 2 | `vacuous_text_coverage` |
| 必测文件缺失 | 1 | `missing_required=["rss.xml"]` |
| 必测文件零字节 | 1 | `missing_required=["index.html (zero-byte)"]` |
| 必测文件为二进制 | 1 | `required_not_scanned=["index.html"]` |
| 必测面缺失 | 1 | `missing_surfaces=["data/allPostMeta.json"]` |
| gzip 损坏 | 2 | `corrupt_gzip` |
| 文件不可读 | 2 | `unreadable_files`（UID 1000，场景实际执行） |
| zip 无离线文本验证器 | 2 | `unsupported_artifacts: bundle.zip` |
| zstd/brotli 损坏 | 2 | `unsupported_artifacts`（Node v24.22.3） |
| tar 路径逃逸 | 2 | `archive_path_escape: bundle.tar.gz!../escape.txt` |
| tar 内嵌归档 | 2 | `unsupported_artifacts: bundle.tar.gz!inner.zip` |
| 非法 spec/mode | 2（CLI 64） | `spec_invalid` / usage |

## 7. 公开字段 allowlist 与 legacy/absence 政策

`BASE_SPEC.field_allowlist` 声明：home/posts 允许 title/description/tags/cover；RSS/Atom 与列表允许 title/description；`llms.txt` 仅 title，`llms-full` 允许 title/description；Pagefind 允许 title/description；`data/*.json` 允许 title/description；`sitemap-0.xml` 不允许任何文本字段；tarball 内条目允许 title/description。`fail-field-outside-allowlist` 将 TITLE 写入 sitemap → FAIL/1，原因 `field "title" outside declared surface allowlist`。

Legacy 政策按 OD-02/OD-05 与 P2-NEW-OD-01/02 只做 **fail-closed 输出检查**：legacy 明文、口令、相册 manifest 出现在公开树即 FAIL；`gallery/**`、`albums/**`、`memos/**`、`legacy/**`、`api/memos.json`、`llms-encrypted/**` 均作为 `forbidden_paths` 检查，`pass-removed-surface-absence` 记录 6 个 absence controls 且零 present。扫描器不执行迁移、不解密、不证明 legacy ciphertext 本身不可读；那属于产品实现/AUTH-07。

## 8. 假 PASS 与不完整检测

| 控制 | 证据 |
| --- | --- |
| INCOMPLETE 必须携带原因；测试断言每个 exit 2 的 `incomplete_reasons` 非空 | `qsp-qualification.test.mjs` 场景循环 |
| PASS 禁止带 unexpected/violation/missing/required-not-scanned/missing-surface/forbidden-present/incomplete reason | 同一测试的 PASS guard |
| 每个 required surface 有正向控制；只有无关面命中 → FAIL | `fail-must-appear-wrong-surface` |
| 必测文件未实际扫描（二进制）不得 PASS | `fail-required-binary` |
| 零字节必测文本不得 PASS | `fail-zero-byte-required` |
| 空树/全二进制不得 PASS | `incomplete-empty`、`incomplete-all-binary` |
| zip/嵌套归档不得静默跳过 | `incomplete-zip-unsupported`、`incomplete-tar-nested-archive` |
| 归档逃逸与 symlink 逃逸不得 PASS | `incomplete-tar-path-escape`、`incomplete-symlink`、`incomplete-root-symlink` |
| baseline 预期缺陷未复现不得 PASS | `incomplete-baseline-expected-missing` |
| 经 symlink 调用 CLI 仍执行 | CLI matrix `symlink-invocation` |

## 9. 残留覆盖与限制

`residual-applicability.tsv` 逐行覆盖 35 个 SEC 编号、33 个 RH 编号及 OD/ICR/SP/G-P11 政策行（77 行）：**14 QUALIFIED、11 PARTIAL、50 NOT_SCANNER、2 NOT_CLAIMED**。QUALIFIED 只表示扫描器对相应公开输出/工具缺陷的检测能力已认证；不表示产品缺陷已修复。

扫描器限制（均为 residual，不影响本次 qualification 的结论边界）：

1. 二进制资产（PNG/字体/OG 图）只计数与披露，视觉文本、图中 URL 仍 `NOT_VERIFIED`；PASS 不是整体 CLEAN。
2. zip/7z/rar 无离线文本验证器；嵌套归档不递归解包；一律 INCOMPLETE，可能降低真实 dist 的可扫描性但不产生假 PASS。
3. zstd/brotli 解压依赖 Node 能力；不可用时 INCOMPLETE。本次 Node v24.22.3 两者可用。
4. tar 读取支持 ustar/GNU/PAX 名称与常规文件；不处理稀疏文件、PAX 扩展属性或硬链接语义。
5. Marker 与字段策略由 spec 驱动；spec 漏写某个标记/字段本身不可由扫描器发现。正向控制、required surfaces 与独立 fixture spec 只能降低该风险。
6. 只扫描调用者给定的根；不执行产品构建，不证明 cache 被纳入扫描根，也不执行 npm pack 白名单。tarball 场景证明扫描器能遍历归档，不证明实际发布包内容。
7. 不检查 noindex/robots 语义、XSS/sanitizer、加密/KDF/nonce、运行时解密态、SRI、超时、schema、CI 权限等非文本/非输出面缺陷（见 residual 表 NOT_SCANNER）。
8. 不可读场景依赖非 root；root 运行时该场景会 skip，runner 会记录 skipped。本次以 UID 1000 实际执行。
9. `pass-binary-assets-disclosed` 的 PASS 只覆盖文本扫描；报告中的 `not_verified` 是使用方必须读取的字段。
10. 命名沿革：任务称 “scanner v2”，冻结文件名为 `scan-leaks-v2.mjs`，R11 README 称 v3；本交付内部为 v4，provenance 已显式钉住来源，避免版本误认。

## 10. 不声称的事项

- 不认为产品发布树、C1 tarball 或真实 dist 已 PASS；没有运行 Q-PKG、C0/C1/C2/C3 或产品构建。
- 不关闭 SEC-R11-01…16 或 RH-16/RH-31/RH-33；SEC-R11-16 仍 OPEN，Q-SP 只提供 qualification 证据。
- 不接受 SP-10/SP-12、Gate B、SPEC、PLAN、release 或任何 OD；OD-E 只接受扫描器资格方向与 legacy 政策，不等于实现验收。
- 不声称 binary、OG 图、加密正确性、noindex、XSS、供应链或运行时行为已验证。
- 不修改 `main`、`audit-and-analysis`、产品源码、Q-FIXTURE 或冻结输入。

## 11. 证据与复现

证据目录：`docs/evidence/2026-12-01-shared-poc-q-sp/`。

```bash
cd docs/evidence/2026-12-01-shared-poc-q-sp
node --test scanner/*.test.mjs          # 72/72 pass
node scanner/run-qualification.mjs      # QSP_QUALIFICATION=PASS
sha256sum -c SHA256SUMS                 # all OK
```

实际输出保存在 `logs/self-tests.log` 与 `logs/qualification.log`；机器可读结果在 `results/qualification.json`、`results/coverage.json`、`results/cli-exit-codes.json`；每个场景的完整报告在 `results/reports/`。`coverage-matrix.tsv` 为 27/27 PASS；`fixtures/fixture-spec.json` 为 fixture spec；`provenance.json` 与 `source-manifest.tsv` 钉住输入与产物 SHA。

Remote evidence SHA: `25ff4a8f2ece3ea3a99096152450923627bd76a8` (branch `research/shared-poc-q-sp`; recorded in `REMOTE_SHA.txt`).

**STOP at Q_SP_REVIEW_READY.**
