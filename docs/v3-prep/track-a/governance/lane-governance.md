# V3 Lane 治理守则（准备轨 A）

**状态**：`APPROVED DESIGN / HOLD / NOT DEPLOYED` — 本文件为可导入前的守则草案，不自动改变 Multica/GitHub 配置。

## Lane 划分

| Lane | 所有权 | Builder 关注点 | 独立验收 |
| --- | --- | --- | --- |
| **A** | checkpoint / lock / atomic state / coordinator mint | `posix-flock` 持久 inode、mandatory release token、0600 模式、commit vs durability vs release 语义、D1/D2 竞态 | 39+ selftest、3-contender、D1/D2/R1/R2 负例、GM CLI 与 helper 一致 |
| **B** | N7 authority / promotion / `verify-head-n7` | live `attempt_branch` + `canonical_target_branch`、fix pin、owner **run UUID**（非 issue UUID）、stale domain/lease 拒绝 | `promoterGate` / `verifyN7Promotion` 在**实际** remote ref 上负例 |

- **Architect** 先冻结共享权威元组（epoch、lease、run、branch、fix SHA）；两 Lane 可并行仅当路径所有权与接口已分离。
- **Workflow/skills PR** 与 **LOCKFIX 产品修复 PR** 不混；Integrator 单独 promotion 路径。

## Test-first 顺序（deck 先于实现）

1. **G0 Ready**：读 frozen checkpoint / authority comment；确认 attempt branch、lease、owner run、baseline SHA。
2. **Deck**：增补或跑通确定性夹具（`checkpoint-lock-d1.mjs`、`checkpoint-lock-d2.mjs`、`checkpoint-lock-3contender.mjs`、rename 边界注入）**再**改 `checkpoint.mjs`。
3. **G1 In Progress**（须在含 `poc/shared-poc/toolchain` 的 LOCKFIX attempt branch checkout 上）：`set -euo pipefail` 后 `node poc/shared-poc/toolchain/scripts/run-selftest.mjs && node poc/shared-poc/toolchain/scripts/run-parity.mjs && sha256sum -c poc/shared-poc/toolchain/evidence/SHA256SUMS`（**不**在 verify 前 `regen-sha256sums`）；selftest stdout 脱敏后才可归档；记录 **Multica run UUID** commit trailers。
4. **G2 In Review**：独立 exact-head review；bot triage（见下）；Executor **不得**自称 `REVIEW_PASS`。
5. **G3/G4**：单 authorized promoter + 经 Owner 的 acceptance；不得用 issue 关闭代替 gate PASS。

## 独立复审触发点

- 每次 LOCKFIX HEAD 变更 → 恰好 **one** Integrator-dispatched independent review（terminal wakeup 配对）。
- Sol scoped technical route ≠ N5 route qualification；`UNVERIFIED` 不得记为 PASS。
- 同前提 ≥2 次 FAIL → Architect 再派发，禁止换 reviewer 刷 PASS。

## Bot triage 触发点

| 来源 | 动作 |
| --- | --- |
| Sourcery review guide | 按 mechanism 映射到 LF-01..05 或显式 **out-of-scope** + 证据 |
| CodeRabbit skip / Devin badge | **非批准**；需在 exact HEAD 重新请求或人工 disposition |
| 敏感路径 stdout | hygiene-safe 拒绝（结构位置 only）；负例用合成 secret |

## 禁止项（全 Lane）

- 硬编码 gate 结论（如文案 `FIXED` / `REVIEW_PASS`）替代独立 verdict。
- 向错误 scratch 目录写入（须 `runtime_hygiene.scratch_relpath` 与 WP 一致）。
- 用 **issue UUID** 冒充 **owner run UUID** 填 N7 trailers。
- wholesale 复制上游 pstack；仅 Trim/Adapt 摘录并保留 MIT 归属。

## 证据最低集（N7 checkpoint / trailer）

Commit trailers 须与 checkpoint fencing 一致，且 `Run-ID` = 实际 Multica **run** UUID：

```
Suntory-WP-ID: B2-W0-LOCKFIX
Fence-Epoch: <strict positive int>
Lease-ID: <lease-lockfix-*>
Run-ID: <01a23xxx Multica run UUID — NOT multica_issue_uuid>
```

`cp-lockfix.json` 字段 `multica_issue_uuid` 仅作关联；**promotion 绑定 owner_run_id**。