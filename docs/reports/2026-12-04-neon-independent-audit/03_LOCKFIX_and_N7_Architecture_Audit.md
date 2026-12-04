# 03 — LOCKFIX and N7 Architecture Audit：源码级根因、必要性与替代架构

本分册完成 **Audit C** 并承接 **Audit D** 的核心技术裁决。所有技术结论均基于对 `PR #43`（`e7a92142`）、`chore/r2-poc-toolchain`（`b4051d41`）、`evidence/r2-q-gm-poc`（`b6c99cd6`）及冻结规划合同（`84e06ad5`）的**逐行源码实读（`VERIFIED_SOURCE`）**，而非复述 R6 报告。

---

## 一、LOCKFIX 的原始起源与真实需求溯源

1. **冻结规划合同（`84e06ad5` §6.2）原本要什么？**
   在 `05-governance-and-recovery-contracts.md:144-186`，N7 合同针对的是“Multica 取消任务并非同步确认，失联旧执行者可能复活推送或发评论”的分布式并发风险。它规定的 **4 项安全不变量**是：
   - **I1（执行隔离）**：每次尝试独占独立分支 `attempt/<wp>/e<epoch>-<run>`，绝不共享可变分支；
   - **I2（单调代次与租约）**：协调者在派发前将 `(active_fence_epoch, active_lease_id, active_owner_run_id)` 写入**协调者权威存储**（原合同设计为 Multica `issue metadata`），且代次严格限制在 `1–3`；
   - **I3（唯一晋升者 CAS）**：只有指定 Promoter 核验 trailers、checkpoint、真实远端 refs 与预期旧 SHA 后，才以 `--force-with-lease` 晋升规范分支；
   - **I4（迟到事件与卫生隔离）**：过期 epoch 评论标 `STALE_COMMENT_FENCED`，敏感凭据/本机绝对路径不得入库，旧分支只读保留。
   **关键事实**：原始 N7 合同**从未要求**构建本地共享可变 JSON 状态文件、用户态锁或 `koffi` C-FFI `flock(2)`！

2. **LOCKFIX（`THEB-38`）究竟是怎么诞生的？**
   - 在 W0 `B2-W0-GM-POC`（`PR #39`）中，执行者编写了一个本地演示脚本 `evidence/r2-q-gm-poc/governance/checkpoint.mjs`，把协调者状态与事件日志放进同一个本地可变文件 `CKPT_STATE`（如 `checkpoint-state.json`）。
   - `PR #39` 上 Devin 与 Sourcery 审查机器人对该本地文件标出并发抢锁/目录锁竞态（`acquireLock` 目录创建到写 PID 的窗口、过期锁抢占丢失事件等）。
   - `2026-12-03` Owner 在 `#15/7370783688` 批准 W0 与条件 L2 时，将 “PR #39 triage 暴露的 checkpoint 并发锁修复” 写入了 L2 硬前置；随后 `THEB-38` 把 `THEB-39..43`（全部 5 个 W1 产品包）直接 `blocked_by: THEB-38`。

---

## 二、逐行源码审计：真实消费者与五个残余缺陷的底层证实

### 2.1 真实调用方与 W1 依赖定性（回答 Audit C 问题 4–6）

经扫描 `research/shared-poc-candidates@921d3ec1`、`chore/r2-poc-toolchain@b4051d41` 及 `02-corrected-execution-dag.json`：

- `poc/shared-poc/theme/**`（`suntory-theme` 全部产品代码）：**0 处导入或调用** `checkpoint.mjs`、`posix-flock.mjs`、`promoter.mjs` 或 `verify-head-n7.mjs`。
- `poc/shared-poc/toolchain/lib/checkpoint.mjs` 的真实消费者仅有两个：
  1. 自身验证工具链自测脚本 `poc/shared-poc/toolchain/scripts/run-selftest.mjs` 与 `checkpoint-lock-*.mjs`；
  2. W0 治理演示脚本 `evidence/r2-q-gm-poc/governance/checkpoint.mjs`（lines 9–15 导入 `acquireCheckpointLock`/`atomicWriteText`/`releaseCheckpointLock`）。
- **依赖定性结论**：W1（`THEB-39..43`）对 LOCKFIX **既不是产品代码依赖，也不是接口依赖，100% 是可替换的治理控制面依赖**。只要以安全等价机制满足 N7 的 I1–I4 不变量，该依赖可安全替换并解除。

### 2.2 `PR #43`（`e7a92142`）源码级缺陷核验（全部 `ROOT_CAUSE_CONFIRMED`）

| 缺陷 | 源码位置与实读证据 | 根因分类与机制分析 |
| :--- | :--- | :--- |
| **LF-01（P1）：候选自授权 + 假 CAS** | `verify-head-n7.mjs:12-49`：`const activeEpoch = Number(process.env.SUNTORY_FENCE_EPOCH ?? checkpoint.fencing?.fence_epoch)`；`activeLease`、`activeRunId` 同样回退读取**候选自身的 `checkpoint.json`**！且调用 `verifyN7Promotion(...)` 时**未传入 `canonical`**，导致 `promoter.mjs:52` 中 `canonical?.expectedOldSha == null` 恒为 `true`（Check #7 形同虚设）！同时 `cp-lockfix.json:16` 绑定的是 R5 旧 run `01a23e93-...-fd8322371d2c` 而非 R6 run。 | **`ROOT_CAUSE_CONFIRMED`**（架构级权威缺口）：把验证入口建在候选自身仓库且无外部权威读回，导致候选可用自身 JSON 给自己签发 `PROMOTED`。 |
| **LF-02（P1）：JSON `null` 绕过 + 两入口分叉** | `checkpoint.mjs:450`：`JSON.parse("null")` 返回 `null`，后续 `if (st && ...)` 全部跳过，把已有畸形文件当作“首次创建”覆盖！`evidence/r2-q-gm-poc/governance/checkpoint.mjs:121-124` 犯完全相同错误；且其 `mint` 分支（lines 167–178）**未校验已有状态中 `st.active_lease_id` 是否为空/缺失**（与 `checkpoint.mjs:456` 行为分叉）。 | **`ROOT_CAUSE_CONFIRMED`**（实现缺陷 + 双入口漂移）：两处各自维护状态机解析逻辑，且 JavaScript 假值判断 `if (!st)` 混淆了 `ENOENT` 与 `JSON null`。 |
| **LF-03（P1）：已提交写入误报 `REJECTED`** | `checkpoint.mjs:483-518`：`atomicWriteText` 已完成 `renameSync` 将新 epoch 持久化到磁盘且 `mintResult.decision === "ACCEPTED"`；但 line 510 若 `releaseCheckpointLock` 返回 `!released`，lines 511–517 直接覆写返回 `{ ...mintResult, decision: "REJECTED", reason: "lock_release_failed" }`！调用方误以为未提交而重试，引发双写/状态撕裂。 | **`ROOT_CAUSE_CONFIRMED`**（领域建模缺陷）：把“状态提交结果”与“锁释放结果”揉进同一个二元 `decision` 字段。 |
| **LF-04（P2）：吞掉父目录 `fsync` 持久性不确定性** | `evidence/.../checkpoint.mjs:119,132,194,235`：`atomicWrite(STATE, ...)` 直接丢弃 `atomicWriteText` 返回的 `{ committed: true, durability: "unknown" }` 并 `process.exit(0)`。 | **`ROOT_CAUSE_CONFIRMED`**（契约传播断裂）。 |
| **LF-05（P2）：`lstat`→`open` TOCTOU 竞态 & 吞掉 `fchmod` 错误** | `checkpoint.mjs:232,242-247`：`assertCheckpointRealPaths` 先 `lstatSync` 再 `openSync`（无 `O_NOFOLLOW` 原子防符号链接）；且 `fs.fchmodSync(fd, 0o600)` 失败被 `catch {}` 静默吞掉后继续写入锁元数据。 | **`ROOT_CAUSE_CONFIRMED`**（POSIX 原语误用）。 |
| **新增源码级发现（PR #43 未解决 Bot 缺陷）** | ① `posix-flock.mjs:11-12` 硬编码 `libc.so.6`（Alpine/musl 与 Windows 崩溃）；② `toolchain/package.json:8` 引入 `koffi: ^3.4.0`，但根目录 `pnpm install` 不包含嵌套子包，干净检出直接 `ERR_MODULE_NOT_FOUND`；③ `checkpoint.mjs:197-202` 用 `while (Date.now() < end)` 同步死循环空烧 CPU；④ `checkpoint.mjs:356` 写入无 `pid`/`token` 的 released 记录，导致 `readLockRecord` 把正常释放后的锁文件判为 `corrupt`；⑤ `checkpoint.mjs:482` 构造新状态时静默丢弃 `superseded_epochs` 与 `max_recovery_attempts`！ | **`ROOT_CAUSE_CONFIRMED`**（选型反模式）：在 Node.js 里用 C-FFI 重造跨平台分布式文件锁本身就是无底洞。 |

---

## 三、R1–R6 持续返工与历史 `REVIEW_PASS` 失效的根因分析（Audit C 问题 7–10）

1. **R1–R6 为何陷入“修一个冒三个”的负收敛循环？**
   - **选型根因（`ROOT_CAUSE_CONFIRMED`）**：从目录锁（R1/R2 暴露 D1 `unlink` 窗口与 D2 `grace` 偷活锁）切换到 `koffi` + `flock(2)`（R3 暴露 release unlink 窗口、整数溢出），再切换到持久 inode + 原子写 + `fsync`（R4/R5/R6 暴露 `ENOSPC`、`EIO` 提交/释放语义混淆、`JSON null`、symlink TOCTOU、自授权 CLI）。**每修一层 POSIX 文件系统边缘情况，就暴露下一层更深的系统编程陷阱**，而这套系统编程能力与 Suntory 博客主题业务毫无关系。
   - **测试同源根因（`ROOT_CAUSE_CONFIRMED`）**：`run-selftest.mjs`（44/44 绿）由实现者同轮编写，主要测内存 helper 与正常路径；直到独立 Reviewer（Sol）跳出 `selftest` 直接审查真实 CLI 入口（`verify-head-n7.mjs` 与 `evidence/.../checkpoint.mjs`）和故障注入边界，才连续击穿 44/44 绿灯的假象。
2. **为何 R2（`67a34d44`）与 R3（`cc0afa41`）的 `REVIEW_PASS` 没能阻止后续缺陷？**
   - R2 `REVIEW_PASS` 仅核验了 R1 提出的 4 项修复，未覆盖新建锁文件的竞态窗口（随后被 Integrator 静态复核拦下）；
   - R3 `REVIEW_PASS` 明确附带披露（unlink inode 窗口、超出 epoch 域），属于**带保留条件的局部代码复核**，而非对整个 N7 权威边界与 POSIX 故障域的穷尽证明。
3. **更早可在哪个工程边界发现问题？**
   - **最佳拦截点 = `2026-12-03` L2 授权立项前（Attack the Premise）**：只要在将 PR #39 的 bot 发现升级为 `THEB-38` 之前追问一句——“**W1 产品开发是否需要共享可变本地 JSON 锁？冻结 N7 合同不是已经用独立分支 + 单一晋升者解决隔离了吗？**”——就可以在 **0 次 Run** 时直接消灭整个 LOCKFIX 阻塞！
4. **是否应该继续维护现有 `checkpoint.mjs` + `koffi` 实现？**
   - **明确结论：不应该（`REMOVE_WITH_VERIFIED_EQUIVALENCE`）。** 继续在 `THEB-48`（Lane A/B）上投入工程量去把 `koffi` POSIX 锁打磨到数据库级崩溃一致性，是在为已被错误引入的 PoC 债务支付永久维护税。

---

## 四、如何安全替代而非直接删除硬前置？

废弃 `checkpoint.mjs` 本地锁**不等于**删除 N7 安全合同。完整替代架构对比见 [08_Alternative_Architectures.md](08_Alternative_Architectures.md)，其核心等价映射如下：

| 原冻结 N7 安全不变量 | 原 LOCKFIX 实现（拟废弃） | 推荐等价替代（Option C+B 混合：Single-Writer 治理 + Git-first） | 强制执行位置 |
| :--- | :--- | :--- | :--- |
| **I1：无并发写冲突** | 多进程抢本地 `.lock` 文件 + `koffi flock` | **取消共享可变状态文件**：同一 WP 在同一时刻仅授权 1 个活跃执行者与 1 个独立分支 `attempt/<wp>/e<n>-<run>`；不同 W1 模块天然文件不相交 | 分支隔离 + 协调者单次派发约束 |
| **I2：单调代次与租约** | 写入本地 `CKPT_STATE` JSON | 每次尝试的不可变元信息直接随 Git Commit Trailers + PR 描述固化；当前有效 attempt 由 **GitHub Issue/PR 权威记录（或 Multica metadata）** 唯一指定，不读本地可变锁文件 | Git 不可变对象 + GitHub 权威评论/PR |
| **I3：唯一晋升者 CAS** | 候选仓库内的 `verify-head-n7.mjs`（可自授权） | **收紧 GitHub `BLK-07 L3a` Ruleset**：对 `r2/*`、`chore/r2-*` 等规范分支开启 **Require Pull Request + 必需 CI + 禁止直推**（或仅允许非 Agent 独立凭据晋升）；晋升即受保护分支 PR Merge / CAS | **GitHub 服务端 Ruleset**（非 Prompt、非本机脚本） |
| **I4：迟到写入/评论拦截与卫生** | `evidence/.../checkpoint.mjs` 正则扫描 | PR CI 运行统一 `hygiene` 静态扫描（覆盖全 diff 而非单个 JSON）；规范分支合并前核对最新 HEAD SHA 与全量未解决 Review Thread；过期 attempt 分支由 `L3b` 禁止删除，只读归档 | GitHub Actions CI + PR Merge Gate |

> **关键前置动作**：退役现有实现前，必须发布一份 1 页 **N7 Equivalence & Revocation Erratum**（记录于 GH `#15`），显式声明：① 废弃 `evidence/r2-q-gm-poc/governance/checkpoint.mjs` 与 `poc/shared-poc/toolchain/lib/checkpoint.mjs` 的写锁职责并从工具链移除 `koffi` 依赖；② 升级 `BLK-07 L3a` Ruleset 堵住规范分支直推口子；③ 凭 Owner 批准将 `THEB-39..43` 对 `THEB-38`/`THEB-48` 的硬前置替换为该勘误验收记录。
