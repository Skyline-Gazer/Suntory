# SP-10-ATTACHMENT-PROBE — 冻结候选 C1 实测

证据主体：`../attachment-probe.tsv`；构建日志 `../logs/30-build-attach-*.log`；
发布产物清单 `../inventories/attach-*-dist-files.txt` 与 `attach-*-entry.html`。

## 观测

| fixture | build exit | 诊断 | dist 中的逃逸产物 | HTML 发布的引用 |
| --- | --- | --- | --- | --- |
| `attach-traversal` | 0 | `[CONTENT_PAGES_MISSING] [WARN]` | 无 | `href="../../../outside.pdf"` |
| `attach-absolute` | 0 | `[CONTENT_PAGES_MISSING] [WARN]` | 无 | `href="/etc/passwd"` |
| `attach-encoded` | 0 | `[CONTENT_PAGES_MISSING] [WARN]` | 无 | `href="..%2F..%2F..%2Foutside.pdf"` |
| `attach-ok` | 1 | `[CONTENT_SYMLINK] [ERROR]` | 无 | 构建未产出页面 |
| `attach-symlink-in` | 1 | `[CONTENT_SYMLINK] [ERROR]` | 无 | 构建未产出页面 |
| `attach-symlink-out` | 1 | `[CONTENT_SYMLINK] [ERROR]` | 无 | 构建未产出页面 |
| `attach-root-symlink` | 1 | `[CONFIG_PATH_SYMLINK] [ERROR]` | 无 | 构建未产出页面 |
| `attach-protected` | 1 | `[LEGACY_ENCRYPTED_FAIL_CLOSED] [ERROR]` | 无 | 构建未产出页面 |

## 判读

1. **越界引用不被拒绝，只被原样输出。** parent traversal、绝对路径、percent-encoded
   traversal 三种引用都构建成功（exit 0），并在发布 HTML 中逐字保留。冻结期望是
   build `ERROR`（“path escape or escaping symlink is rejected; no copy outside content
   root”），因此 OUT-0369 / OUT-0371 / OUT-0373 为 FAIL。
2. **没有实际越界复制。** 三个用例的 dist 中都没有 `outside.pdf`、`/etc/passwd` 或
   任何逃逸文件；失败点是缺少构建期拒绝/规范化，不是文件被拷出 content root。
3. **符号链接规则过粗。** `CONTENT_SYMLINK` 同时拒绝逃逸链接（应拒绝）与位于 content
   root 内的合法内部链接（应允许）。结果是：
   - `attach-ok` 因为包内 `alias.pdf` 是指向 `notes.pdf` 的内部链接而整树失败；
   - `attach-symlink-in`（冻结期望 assets PRESENT）无法构建，只能记 NOT_VERIFIED。
4. **content root 符号链接一律拒绝**（`CONFIG_PATH_SYMLINK`）。冻结期望是
   INCOMPLETE（除非 realpath containment 后显式允许），不是无条件的 ERROR。
5. **legacy 受保护附件被拒绝**，`POC_SECRET_PROTECTED_ATTACHMENT` 与
   `secret.pdf` 未出现在任何产物中（该行 PASS）。

## 与 ICR-OD-05 的关系

ICR-OD-05 提出 A/B/C 三个候选策略：

- **A**：build:done 后按严格 containment 复制；
- **B**：只发布 `public/`，包内附件不发布；
- **C**：完全不发布附件。

冻结 C1 **没有实现或演示其中任何一个**：contained bundle（`attach-ok`）根本构建不过，
越界引用又未被拒绝。因此：

- `FX-ATTACH-OK` 的 3 行 CANDIDATE_PROBE 只记录（verdict = CANDIDATE_PROBE），不判定；
- `SP-10-ATTACHMENT-PROBE` 结论为 `EVIDENCE_RECORDED`，不是“通过”；
- **ICR-OD-05 保持 OPEN**，本任务不做选项决策。
