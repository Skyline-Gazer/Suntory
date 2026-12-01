# Shared PoC Q-SP — Offline Security Scanner Qualification Closeout (2026-12-01)

分支：`research/shared-poc-q-sp` · 独立 worktree：`~/workspace/Suntory-qsp` · 权威档案：`audit-and-analysis@2d3be761df75c10dbc72c2dbb0c8573941d47c70` · 产品基线：`main@9df2a1a2ebe895c277ea267434476acff7758fd6`

状态：**Q_SP_CLOSEOUT_REVIEW_READY**。本交付是离线扫描器资格认证（qualification）的独立复审修正，不是产品安全 PASS，不关闭任何 SEC 发现，不接受 SP-10/SP-12，不修改产品分支、冻结输入或候选制品。

## 1. 权威、范围与隔离

| 项 | 记录 |
| --- | --- |
| OD-E | [#15 comment 7298788701](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7298788701)，2026-12-01T02:35:54Z |
| 执行授权 | [#15 comment 7298974845](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7298974845)，2026-12-01T02:46:08Z |
| 复审 HEAD | `1b1af07cbce050930dce675c08755a35fe432d3c` |
| 证据提交 | `25ff4a8f2ece3ea3a99096152450923627bd76a8` |
| 冻结扫描器 | `research/r11@abe3409f docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs`，sha256 `77504fba…dd983` |
| 冻结测试 | gate `f0f0274e…f30`；self-test `13622bb7…501` |

执行仅限现有 Q-SP worktree 的 report/evidence 路径。未运行产品构建、未访问 C0/C1/C2/C3、未修改 `main`、`audit-and-analysis`、产品源码、Q-FIXTURE 或冻结 R11 证据。所有 synthetic fixture 在 `mktemp` 目录构建并清理。

## 2. D1–D8 修正结果

| ID | 修正 | 实现 | 实际结果 |
| --- | --- | --- | --- |
| D1 | 归档豁免 | `classifyArchive()` 在 `binary_assets` 与普通 binary 判断之前识别 gzip/zip/7z/rar/zstd/bzip2/xz/cab/lz4/tar/Brotli/扩展名；归档与解压失败永不转为 binary；`binary_assets` 中的归档扩展在 spec 校验期拒绝 | 11 个新场景全部符合预期；`assets/**` 内 ZIP、`bundle.*` 匹配 ZIP、corrupt zstd/Brotli、不可用 zstd、误导扩展、嵌套 gzip→ZIP 均为 INCOMPLETE/2 |
| D2 | 归档解析/载荷 | `parseTar` 校验 checksum、严格 octal size、payload/padding 截断、零填充、双零块终止、重复名、目录 payload/名称安全、orphan long-name、record/entry 上限；PAX、hardlink、symlink、sparse、unknown 显式 unsupported；GNU long name 支持。`scanArchive` 仅在存在非空 text payload 时计为 scanned；empty/directory-only/binary-only 分别为 empty/empty/binary | long-name leak FAIL/1；PAX/hardlink/symlink/sparse/unknown/bad-checksum/truncated/trailing/duplicate/size-limit/one-terminator/nonzero-padding/directory-payload/unsafe-directory/orphan-longname/empty-size 均 INCOMPLETE/2 |
| D3 | 必测面实际载荷 | `required_surfaces` 要求实际非空 text payload；状态 MISSING / EMPTY / UNSCANNED / PARTIAL / SCANNED；text+unverified binary = PARTIAL/non-PASS；binary-only = UNSCANNED；empty = EMPTY；fully scanned nonempty text = SCANNED；required_files 与 required_surfaces 使用同一 complete-scanned 集合，mixed/empty-member archive 不满足 mandatory coverage；非 required opaque asset 仍披露 NOT_VERIFIED | text+binary → PARTIAL/FAIL；binary-only → UNSCANNED；empty/empty-member → EMPTY；text-only → SCANNED/PASS；mixed required archive → FAIL/PARTIAL；non-required mixed archive → PASS with binary NOT_VERIFIED |
| D4 | 正向控制 / BASELINE | `must_appear` 与 `expected_failures` 默认 `match:"all"`；`match:"any"` 必须带 justification；baseline 无 expected 断言 → INCOMPLETE；每个声明面必须复现；额外泄漏 → FAIL | ALL 缺一面 FAIL/1；显式 ANY+justification PASS/0；baseline 无断言 2；额外泄漏 1；baseline 多面缺一 2 |
| D5 | spec / CLI 严格性 | 未知 spec 字段、未知 marker/field、矛盾规则、非法 glob/path、archive `binary_assets` 全部拒绝；CLI 拒绝未知/重复选项、缺值、额外位置参数、非法 mode；spec 读取/解析与 report 写入失败均输出机器可读 `incomplete_reasons` | API 场景 2；CLI 重复/额外/缺参 64；malformed spec `spec_parse_error`/2；unreadable `spec_unreadable`/2；report write failure `report_write_failed`/2 |
| D6 | 独立证据验证 | `verify-qualification.mjs` + `inventory.mjs` 对 pinned inventory 做 exact equality：26 个 non-report 文件 + 104 个 scenario reports = 130 entries，唯一安全非 symlink 相对路径，required evidence/test，104 scenarios/144 tests/27 obligations 身份与计数；拒绝 omitted/extra/unsafe；frozen Git objects、Owner authority、provenance、scenarios、tests、CLI；empty/omitted/extra checksum、missing scenario/test、malformed control mutation tests | `QSP_VERIFICATION=PASS`；checksums 130 entries、inventory/identity true、frozen/authority/provenance/scenarios/self-tests/CLI true；0 skipped |
| D7 | 当前 Owner 政策 fixtures | 当前 clean 移除 legacy protected route/title/URL/ciphertext；历史 R11 baseline 保留；新增 legacy title/URL/description/tags/cover/filename/asset 负向控制 | 10 个当前政策场景全部符合预期；clean 无 protected/ciphertext；legacy 内容或路径均 FAIL/1 |
| D8 | 覆盖记账 | top-level 与 archive-entry 互斥 disposition；archive-contained binaries 进入 `NOT_VERIFIED`；`accounting_ok` 不一致 → INCOMPLETE | clean 与 archive-binary 场景 `accounting_ok=true`；top sum == total_files；entry sum == archive_entries_total |

## 3. 实际负向回归结果（每个 bypass）

| 分类 | 场景 | 实际 |
| --- | --- | --- |
| D1 | `incomplete-zip-in-binary-dir` | INCOMPLETE/2，`unsupported_artifacts` |
| D1 | `incomplete-zip-explicit-binary-glob` | INCOMPLETE/2，归档分类优先 |
| D1 | `incomplete-zip-explicit-binary-name` | INCOMPLETE/2，`spec_invalid` |
| D1 | `incomplete-corrupt-zstd-binary-asset` | INCOMPLETE/2，unsupported |
| D1 | `incomplete-corrupt-brotli-binary-asset` | INCOMPLETE/2，unsupported |
| D1 | `incomplete-unavailable-zstd` | INCOMPLETE/2，decompressor unavailable |
| D1 | `incomplete-misleading-png-zip` | INCOMPLETE/2，magic 优先于 .png |
| D1 | `incomplete-misleading-zip-text` / `-tgz-text` | INCOMPLETE/2，扩展名分类 |
| D1 | `incomplete-nested-gzip-zip` | INCOMPLETE/2，nested archive |
| D1 | `incomplete-tar-entry-nested` | INCOMPLETE/2，tar 内嵌套归档 |
| D2 | `fail-tar-longname-leak` | FAIL/1，GNU long name 被扫描 |
| D2 | `incomplete-tar-pax` | INCOMPLETE/2，PAX unsupported |
| D2 | `incomplete-tar-symlink` / `-hardlink` | INCOMPLETE/2，link type unsupported |
| D2 | `incomplete-tar-sparse` / `-unknown-type` | INCOMPLETE/2，entry type unsupported |
| D2 | `incomplete-tar-bad-checksum` | INCOMPLETE/2，checksum |
| D2 | `incomplete-tar-truncated` | INCOMPLETE/2，truncation |
| D2 | `incomplete-tar-trailing-data` | INCOMPLETE/2，terminator 后非零 |
| D2 | `incomplete-tar-duplicate` | INCOMPLETE/2，duplicate |
| D2 | `incomplete-tar-size-limit` | INCOMPLETE/2，resource bound |
| D3 | `fail-required-surface-binary-only` | FAIL/1，UNSCANNED |
| D3 | `fail-required-surface-empty` | FAIL/1，EMPTY |
| D3 | `fail-required-surface-unsupported` | INCOMPLETE/2，UNSCANNED |
| D3 | `fail-required-surface-partial` | FAIL/1，PARTIAL + binary NOT_VERIFIED |
| D3 | `fail-required-archive-binary-only` | FAIL/1，UNSCANNED |
| D3 | `pass-required-archive-text` | PASS/0，SCANNED |
| D3 | `fail-required-empty-gzip` | FAIL/1，EMPTY/required-not-scanned |
| D3 | `incomplete-only-empty-gzip` | INCOMPLETE/2，vacuous |
| D3 | `fail-required-empty-tar` | FAIL/1，EMPTY/required-not-scanned |
| D3 | `incomplete-only-empty-tar` | INCOMPLETE/2，vacuous |
| D3 | `fail-required-directory-only-tar` | FAIL/1，EMPTY/directory-only |
| D3 | `fail-required-binary-archive` | FAIL/1，UNSCANNED |
| D3 | `fail-required-mixed-archive` | FAIL/1，PARTIAL + required-not-scanned |
| D3 | `pass-nonrequired-mixed-archive` | PASS/0，binary NOT_VERIFIED |
| D2 | `incomplete-tar-one-terminator` / `-nonzero-padding` | INCOMPLETE/2 |
| D2 | `incomplete-tar-directory-payload` / `-unsafe-directory` | INCOMPLETE/2 |
| D2 | `incomplete-tar-orphan-longname` / `-longname-before-directory` | INCOMPLETE/2 |
| D2 | `incomplete-tar-empty-size` | INCOMPLETE/2 |
| D4 | `fail-must-appear-all-one-missing` | FAIL/1，ALL 缺面 |
| D4 | `pass-must-appear-any-justified` | PASS/0，ANY + justification |
| D4 | `incomplete-baseline-no-expectations` | INCOMPLETE/2 |
| D4 | `fail-baseline-additional-leak` | FAIL/1，非 BASELINE |
| D4 | `incomplete-baseline-all-surfaces` | INCOMPLETE/2 |
| D5 | `incomplete-spec-unknown-field` | INCOMPLETE/2 |
| D5 | `incomplete-spec-contradiction` | INCOMPLETE/2 |
| D5 | `incomplete-spec-field-vocabulary` | INCOMPLETE/2 |
| D5 | CLI strictness test | 64/64/64；pre-scan reasons 2 |
| D7 | `pass-clean-current-policy` | PASS/0，无 protected/ciphertext |
| D7 | `fail-legacy-title/url/description/tags/cover` | FAIL/1，forbidden marker |
| D7 | `fail-legacy-filename/manifest/asset` | FAIL/1，forbidden path |
| D8 | `pass-clean-accounting` | PASS/0，互斥记账 |
| D8 | `pass-archive-binary-accounting` | PASS/0，archive binary NOT_VERIFIED |

全量 104 场景：**PASS 10、FAIL 43、INCOMPLETE 50、BASELINE 1**，全部符合预期；0 skipped。

## 4. Obligation → evidence 矩阵

`coverage-matrix.tsv` 与 `results/coverage.json` 为机器可读版本；27/27 PASS。QSP-OB-26 不再使用声明式 `covered_by`，其 PASS 来自 `verification/qualification-verification.json` 的实际验证。

| ID | 结果 | 证据 |
| --- | --- | --- |
| QSP-OB-01 | PASS | CLI 0/1/2/3/64；baseline/acceptance 场景 |
| QSP-OB-02 | PASS | HTML/JSON/feed/search/LLM/asset/cache/tarball 泄漏场景 |
| QSP-OB-03 | PASS | clean PASS；ALL/ANY 控制场景 |
| QSP-OB-04 | PASS | missing dist/file/surface、zero-byte、unscanned required |
| QSP-OB-05 | PASS | corrupt gzip、unreadable、corrupt zstd/Brotli |
| QSP-OB-06 | PASS | zip/rar/7z/bz2/xz/cab/lz4/unknown + nested 分类 |
| QSP-OB-07 | PASS | gzip/brotli/zstd 文本扫描；坏压缩 INCOMPLETE |
| QSP-OB-08 | PASS | top-level 与 archive binary `NOT_VERIFIED` |
| QSP-OB-09 | PASS | `fail-body-html` |
| QSP-OB-10 | PASS | `fail-body-json` |
| QSP-OB-11 | PASS | `fail-body-feed` |
| QSP-OB-12 | PASS | `fail-body-search-gzip` |
| QSP-OB-13 | PASS | `fail-body-llm` |
| QSP-OB-14 | PASS | text asset leak；binary asset 披露 |
| QSP-OB-15 | PASS | `fail-body-cache` |
| QSP-OB-16 | PASS | tarball leak/public/required-content/entry accounting |
| QSP-OB-17 | PASS | surface field allowlist；sitemap title violation |
| QSP-OB-18 | PASS | legacy body/password/album/title/URL/desc/tags/cover/filename/asset |
| QSP-OB-19 | PASS | 9 absence controls；removed path present FAIL |
| QSP-OB-20 | PASS | 所有 exit 2 均有 `incomplete_reasons`；accounting mismatch 也 INCOMPLETE |
| QSP-OB-21 | PASS | zero-byte、unscanned required、wrong-surface、vacuous、archive bypass |
| QSP-OB-22 | PASS | baseline 3；acceptance 1；missing expected 2；no expectations 2；extra leak 1 |
| QSP-OB-23 | PASS | required surface statuses MISSING/EMPTY/UNSCANNED/PARTIAL/SCANNED |
| QSP-OB-24 | PASS | spec/CLI strictness；pre-scan machine-readable reasons |
| QSP-OB-25 | PASS | root/nested symlink；tar symlink/hardlink unsupported |
| QSP-OB-26 | PASS | independent verifier：checksums、Git、authority、provenance、tests、CLI |
| QSP-OB-27 | PASS | per-surface positive controls；archive entry scanning |

## 5. 扫描器、测试与验证事实

- Scanner：`scanner/scan-leaks-qsp.mjs`，内部 `version: 7`，sha256 `8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984`；v5/v6 保留为 `scanner/scan-leaks-qsp-v5.mjs` / `scanner/scan-leaks-qsp-v6.mjs`。
- Fixture spec digest：`68eee1ecb9569a981e1283e19dab4d0f06b330072a25130226de4414b8aeb45a`。
- 自测：`node --test scanner/*.test.mjs` → **144/144 pass, 0 fail, 0 skipped**（104 场景 + 9 冻结 v3 + 18 冻结 P11 + 6 Q-SP 自测 + 7 inventory mutation）。
- CLI：runner 7/7；verifier 10/10；真实 `0/1/2/3`，usage `64`，symlink invocation `0`；严格解析测试覆盖重复/额外/缺参、malformed/unreadable spec、report write failure。
- 独立验证：`QSP_VERIFICATION=PASS`；`SHA256SUMS` 130 entries 全部 OK；inventory/identity、frozen Git objects、Owner authority、provenance、104 scenarios、144 tests、CLI 全部 true；0 skipped。
- 验证输出：`verification/qualification-verification.json`、`verification/self-tests.tap`、`verification/verification.log`；`verification/SHA256SUMS` 单独校验。

## 6. 残留适用性与限制

`residual-applicability.tsv` 共 88 行：**14 QUALIFIED、11 PARTIAL、50 NOT_SCANNER、2 NOT_CLAIMED、11 CLOSED (QSP-D1..D8 + D2b/D3b/D6b)**。QUALIFIED 仅表示扫描器检测能力已认证，不表示产品缺陷已修复。

明确 remaining NOT_VERIFIED / INCOMPLETE：

1. 普通二进制、OG PNG、字体、归档内二进制只计数并披露，视觉文本/图中 URL 未 OCR，`PASS` 不是整体 CLEAN。
2. ZIP/RAR/7z/bzip2/xz/cab/lz4 无离线文本验证器；嵌套归档不递归解包；一律 INCOMPLETE。
3. PAX extended headers、hardlink、symlink、sparse、unknown tar entry 类型显式 unsupported；GNU long name 已支持。
4. zstd/Brotli 解压依赖 Node 能力；不可用或超限为 INCOMPLETE。本次 Node v24.22.3 可用。
5. Marker/field allowlist 只能检测已声明的 marker/field 违规，不证明完整结构 schema 一致性；spec 漏写字段仍不可自检。
6. 只扫描调用者给定根；不执行产品构建、不证明 cache 被纳入、不执行 npm pack 白名单；tarball fixture 只证明扫描器可遍历归档。
7. 不检查 noindex/robots、XSS/sanitizer、加密/KDF/nonce、运行时解密态、SRI、超时、schema、CI 权限等非文本/非输出面缺陷。
8. 不可读场景依赖非 root；本次 UID 1000 实际执行。root 环境下该场景会使验证 INCOMPLETE。
9. 独立验证的 authority readback 依赖 `gh api`；frozen source 依赖 pinned Git objects。不可用时验证为 INCOMPLETE，不会 PASS。
10. 归档/解压资源上限为 128 MiB archive、64 MiB entry/inflated、10,000 entries；超限为 INCOMPLETE。

## 7. 变更路径与远端

Q-SP-only paths changed:

- `docs/analysis/2026-12-01-shared-poc-q-sp.md`
- `docs/evidence/2026-12-01-shared-poc-q-sp/README.md`
- `docs/evidence/2026-12-01-shared-poc-q-sp/SHA256SUMS`
- `docs/evidence/2026-12-01-shared-poc-q-sp/coverage-matrix.tsv`
- `docs/evidence/2026-12-01-shared-poc-q-sp/residual-applicability.tsv`
- `docs/evidence/2026-12-01-shared-poc-q-sp/provenance.json`
- `docs/evidence/2026-12-01-shared-poc-q-sp/source-manifest.tsv`
- `docs/evidence/2026-12-01-shared-poc-q-sp/REMOTE_SHA.txt`
- `docs/evidence/2026-12-01-shared-poc-q-sp/authority/*`
- `docs/evidence/2026-12-01-shared-poc-q-sp/fixtures/fixture-spec.json`
- `docs/evidence/2026-12-01-shared-poc-q-sp/logs/*`
- `docs/evidence/2026-12-01-shared-poc-q-sp/results/*`（含 104 个 `reports/*.json`）
- `docs/evidence/2026-12-01-shared-poc-q-sp/scanner/*`（v7、v6、v5、scenarios、obligations、runner、verifier、inventory、tests）
- `docs/evidence/2026-12-01-shared-poc-q-sp/verification/*`

Micro-correction evidence commit: `e93032f072f53420e3477d64413c8fad70665f0b` on `canonical/research/shared-poc-q-sp`; protected branches and product paths are unchanged. The final provenance-only branch readback is recorded in `REMOTE_SHA.txt`.

## 8. 不声称的事项

- 不认为产品发布树、C1 tarball、真实 dist 或 candidate artifact 已 PASS；未运行 Q-PKG/C0/C1/C2/C3 或产品构建。
- 不关闭 SEC-R11-01…16 或 RH-16/RH-31/RH-33；SEC-R11-16 仍 OPEN。
- 不接受 SP-10/SP-12、Gate B、SPEC、PLAN、release 或任何 OD；不批准 legacy migration/decrypt。
- 不声称 OCR、加密正确性、noindex、XSS、供应链、运行时或真实消费者行为已验证。

**STOP at Q_SP_CLOSEOUT_REVIEW_READY.**
