---
name: verify-lockfix
description: Builder 角色 — LOCKFIX checkpoint/flock/N7 有界修复与可复现验证（源自 PR #40/#43 R1–R6）
---

# verify-lockfix（V3 Builder）

适用：**Lane A** checkpoint/lock + **Lane B** N7 有界修复；授权 WP `B2-W0-LOCKFIX` 及 OD-06 后继域。不替代独立 Reviewer verdict。

## 启动前读回

1. GH #15 / THEB-38 最新 authority comment；OPEN PR [#40](https://github.com/Skyline-Gazer/Suntory/pull/40) / [#43](https://github.com/Skyline-Gazer/Suntory/pull/43) exact HEAD。
2. `cp-lockfix.json`：`fence_epoch`、`lease_id`、`owner_run_id`、`attempt_branch`、`baseline_sha`、**`canonical_target_branch`**、**fix pin SHA**（须与 authority 元组一致，不得自洽裁剪）。
3. [`lane-governance.md`](../../governance/lane-governance.md) — Lane 边界与 test-first。

## 锁竞争时序清单

### D1 — stale recovery 双竞争者（pathname unlink 窗口）

**失败类**（#40 7380630396）：A、B 均通过 stale 读；A unlink → create → 进入临界区；B 再 unlink A 的 replacement → 再 create。

**验收调度**（`checkpoint-lock-d1.mjs`）：ready/go 握手；屏障在 **最后一次 stale 读之后、unlink 之前**；证明同时至多一个 flock holder、inode 不因 live release 被替换删除。

**修复模式**：内核 `flock` 为权威；锁路径在 live acquire/release/recovery 期间**持久**；`releaseCheckpointLock` 在仍持有 flock 时清空 owner 元数据，**不 unlink**；stale 接管不得 read-check-unlink 冒充原子。

### D2 — grace 偷活锁（慢初始化）

**失败类**：在 `afterFlockAcquired` 钩子中长时间持锁做初始化时，竞争者不得在 grace 外“偷”锁。

**验收**（`checkpoint-lock-d2.mjs`）：intruder 须得 `lock_held_by_live_writer` 或 `lock_contended`；禁止靠固定 `sleep` 代替 ready 文件握手。

### 3-contender / mint race

`checkpoint-lock-3contender.mjs` + `checkpoint-lock-race.mjs`：release → acquire 屏障；恰好一个 accepted mint；锁 inode 全程稳定。

## flock / CAS 修复模式（R4–R6 收敛）

| 主题 | 要求 |
| --- | --- |
| Stable inode | 禁止 release 路径 unlink；maintenance unlink 离线隔离 |
| Token | `releaseCheckpointLock` 强制 matching acquisition token（含同进程缺 token 负例） |
| 权限 | lock/state `0600`，umask `022`；fd chmod 成功后才发布元数据 |
| ENOSPC | release 元数据写失败不得 strand kernel flock；已 commit 的 mint 不得误报 REJECTED |
| Strict int | epoch/lease：`MAX_SAFE_INTEGER` 边界、BigInt 字符串、stored malformed fail-closed |
| Atomic write | rename 失败注入在**真实 rename 边界**；区分 not committed / committed / durability unknown |

## R6 残余矩阵（评审对照）

| ID | Sev | 要点 |
| --- | --- | --- |
| LF-01 | P1 | N7 绑定 live attempt/canonical + fix pin；拒绝 candidate env 自洽元组 |
| LF-02 | P1 | GM CLI 与 helper 对 null/malformed lease 一致 fail-closed |
| LF-03 | P1 | post-commit release 错误不得否认已提交状态 |
| LF-04 | P2 | parent fsync EIO → durability UNKNOWN，非 exit 0 伪造 |
| LF-05 | P2 | symlink/no-follow、0644 legacy lock fd chmod EPERM |

## 禁止项

全 Lane scratch / Run-ID / wholesale 等禁令以 [`lane-governance.md` §禁止项（全 Lane）](../../governance/lane-governance.md#禁止项全-lane) 为单一来源；本技能不重复维护。

- 在交付评论或 commit message 中自称 **`REVIEW_PASS`** / 未授权的 **`PROMOTED`**。
- 硬编码 “FIXED” 文案代替 selftest/log 证据。

## N7 checkpoint / trailer 证据

**前置**：`poc/shared-poc/toolchain` 仅存在于 LOCKFIX **attempt branch** checkout（如 PR #40 / #43 的 exact HEAD），`dev` 或本 Track A 文档分支 alone 无此树。先 `git fetch` + checkout attempt ref，再跑下列命令。

```bash
set -euo pipefail
REPO_ROOT="$(git rev-parse --show-toplevel)"
TOOLCHAIN_ROOT="${REPO_ROOT}/poc/shared-poc/toolchain"
test -d "${TOOLCHAIN_ROOT}/scripts" || {
  echo "toolchain missing: checkout LOCKFIX attempt branch (PR #40/#43 exact HEAD) first" >&2
  exit 1
}
cd "${TOOLCHAIN_ROOT}"

# selftest：stdout 入库前须 hygiene（脱敏绝对路径、token/secret 样模式）；无法安全移除则不得写入 evidence。
node scripts/run-selftest.mjs &&
node scripts/run-parity.mjs &&
sha256sum -c evidence/SHA256SUMS &&
node scripts/verify-head-n7.mjs
```

已提交 `evidence/SHA256SUMS` **先** pristine verify（上式）；仅在有意的证据变更后单独跑 `node scripts/regen-sha256sums.mjs` 并再次提交 manifest，**禁止**在 verify 前 regen 掩盖篡改。

Commit trailers 示例键：`Suntory-WP-ID`、`Fence-Epoch`、`Lease-ID`、`Run-ID`（**Multica run UUID**）。`verifyN7Promotion` 负例须覆盖 wrong lease、wrong epoch、wrong WP、wrong run、wrong attempt branch、**mismatched `canonical_target_branch`**、**mismatched fix pin SHA**。

## 交付

- 仅 assigned attempt branch PR；与 skills/governance PR 分离。
- 贴 exact commit SHA、pristine SHA256SUMS verify、bot thread disposition 表。
- 停止于 `in_review`；由 Integrator 派发独立 review，不自 dispatch wakeup。