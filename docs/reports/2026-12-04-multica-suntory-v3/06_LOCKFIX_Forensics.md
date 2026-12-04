# 06 — LOCKFIX 关键路径：运行故障、技术复审与 N7

## 范围与现状

THEB-38 是 conditional L2 的硬前置，修复 checkpoint 并发锁、真实 writer 与 N7 promotion。历史 R4 PR [#40](https://github.com/Skyline-Gazer/Suntory/pull/40)、R5/R6 [#43](https://github.com/Skyline-Gazer/Suntory/pull/43) 都保留；截至最后读回 #43 HEAD e7a9214283765071cc8de18b829abb8fed3678b2，base b4051d41c3127701be5951ced9cf8dfd6b215897，open/unmerged。THEB-38 blocked，active task 空；空不证明旧规则取消、授权撤销或孤立 writer 不存在。W1 未释放。

## R1–R6 轨迹（不是每轮的完整原始日志）

| 阶段 | 实际证据/结论 |
|---|---|
| 早期 R1/R2 | agy 多次 exit 2、日志不可得；本地 remediation 后 reviewer 未启动；运行问题不等于实现质量 |
| R3 | Sol substitute 真实独立 review；mixed route/上游归因仍不完整；终态协调 gap，见 #28 7396123117 与 #31 7396123943 |
| R4 | provider error→有界 clean retry；技术 CHANGES_REQUIRED；另一角色 at-wakeup 导致重复同 HEAD review，取消；#40 HEAD 63eae7b9 |
| R5 | 单一 Integrator dispatch，#43 HEAD 1095dcbda8ed830a75efba24f1122649161fd0d9；Sol FAIL，73s 终态协调；用户报告 agy patch 已应用，二进制未验证 |
| R6 | 经明确授权做机制修复并测试 patch；Composer fix 1f1aded398acdfc12ea11c0750f289d1c8818937；Neon 真运行 FAIL，唯一 Sol fallback 完成，3 P1 + 2 P2；blocked |

早期逐轮完整 findings 未从原始日志重新执行；本册以实际持久的 R6 残余及原始引用为准，避免把不同阶段的旧 findings 当作当前。授权：[R3](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7382574835)、[R5](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7397381738)、[R6](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7397936694)；[#43 R6 brief](https://github.com/Skyline-Gazer/Suntory/pull/43#issuecomment-7397935916)。

## R6 细粒度时间线（UTC）

| 时间 | 动作 |
|---|---|
| 03:21:57 | 唯一 Composer 派发 |
| 03:26:07 | run 01a23f12-abab-7be9-a99e-5af8964a6c48 completed |
| 03:27:45–03:27:55 | Neon run 01a23f17-f72c-7cd2-9741-3af2d26cf42b，agy exit 2，agent_error.process_failure；无 model usage / verdict |
| 03:29:08 | Integrator 派发唯一授权 Sol fallback |
| 03:33:52 | 独立 verdict receipt 01a23f1d-94a8-71b7-a83e-ae436756705d |
| 03:34:29 | Sol run 01a23f19-3e35-758d-acca-958b77104d86 completed |
| 03:35:28 | Integrator 终态 01a23f1f-0b3b-766a-9605-e4a9d7fde52a，blocked（59s） |

前置本地版本报告 agy 1.5.23，patch hash/provenance unavailable；不能确认执行了正确 patched binary。实际 runtime recovery FAIL，不证明 patch 机制无效。独立 clean nonshallow Linux checkout 34/34 hash、44/44 selftest、5/5 parity；Integrator 此轮 clean clone 曾 /tmp quota 阻断，不能用其自测代替独立结果。Sol 的 N5 scoped technical review 有授权，但上游 route attribution UNVERIFIED。独立结论：**技术 FAIL**。

## 残余缺陷与可执行验收设计

| ID | 严重性 | 机制与 R6 反例 | V3 预期 |
|---|---|---|---|
| LF-01 | P1 | checkpoint 仍绑定已完成 R5 owner，R6 commit trailers 不同 Run；同 epoch3/lease/attempt ref；verify-head-n7 由 candidate 或 env 提供 authority，非真实 canonical ref、错误 fix pin、旧候选均可走到 PROMOTED | 独立 coordinator active grant，exact run/lease/epoch/ref/pin；live refs；旧域撤销、单 promoter；实际 CLI 拒绝并保持目标 ref |
| LF-02 | P1 | GM CLI / helper 接受已有 JSON null；缺失 active lease 时 helper 拒绝，GM CLI 允许轮换 | 只在真正文件不存在时初始创建；已有 malformed/null/lease 缺失 fail-closed；两入口一致 |
| LF-03 | P1 | native close 已完成后注入 EIO，write.committed=true、新 epoch 落盘，却给出 REJECTED/lock_release_failed；后续 writer 可获锁 | 区分 commit、durability、release，错误不得把已提交误报未提交；真实 errno 与重试语义 |
| LF-04 | P2 | GM CLI 丢弃 atomicWriteText parent fsync EIO 的持久化不确定性，exit 0 无 durability receipt | 正确区分逻辑 commit 与 durability UNKNOWN；不能将 exit code 当强持久化证明 |
| LF-05 | P2 | existing 0644 lock 的 fd chmod EPERM 后仍发布元数据；lstat 后 open 的 symlink race | 描述符 mode 成功后才发布，原子 no-follow/等价边界；负例无越界副作用 |

应保持此前已证明的 temp chmod/write/fsync/rename 故障不改原字节或保持不存在、clean temp/retry、lock mode 0600、release metadata ENOSPC、LOCK_UN errno、确定性 readiness 等回归，不能由自测绿抵消 LF-01..05。历史审查还涉及敏感扫描、重复事件、字段保留、stdout flush、root-only install、musl 支持与 fs portability；它们须逐项 triage，非全部本轮 P1。原始权威 [#29 R6](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7400374975)、[#28 R6](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7400373723)、[#31 R6](https://github.com/Skyline-Gazer/Suntory/issues/31#issuecomment-7400374363)、[PR #43](https://github.com/Skyline-Gazer/Suntory/pull/43)。该仓库公开，报告只说明机制和预期，实际私有环境及原始日志应保留脱敏受控证据。

## agy / Multica RCA 与隔离要求

历史 agy 1.5.21 可真实启动 Neon；1.5.23 多次失败。CLI baseline/permissions/format 曾 PASS，timeout probe exit 2（help），不能说明 Multica 实际启动正常；stderr 0 bytes，临时 log 删除，#12002 可观察性；--settings/flags/model parsing/version rollback 被调查报告排除，但内部触发点仍 **ROOT_CAUSE_UNDETERMINED**。另有 #12015 step binding 独立问题。不能混合 PR、不能将两问题强行归因。

隔离调查协议（已讨论，不在本报告执行）：独立 VM/等价隔离、独立 HOME/XDG/daemon/backend/frontend/db/profile/workspace/test repo/test credentials、禁止生产 socket/home/worktree mount 和现有 daemon 重启；先确认对应 commit 的 CONTRIBUTING / Makefile / --help；矩阵 original vs patched × direct CLI / equivalent invocation / isolated actual Multica task；固定二进制 SHA256、版本、argv/cwd/env 脱敏、stderr、exit、actual run/model receipt，真实 fresh/resume/artifact/cancel/handoff 按能力测试。任何隔离条件不具备输出 ISOLATION_BLOCKED；无 actual run 不算 runtime recovery PASS。独立社区研究按已授权仓库分支提交，先验证 repo/access，禁止影响 Suntory 或自动向上游提 PR。

## 为什么不能 R7

[冻结 §6.2](https://github.com/Skyline-Gazer/Suntory/blob/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md#L150-L178) 限 epoch1–3，每次接管独立 attempt branch、unique lease、owner run、先写 coordinator metadata；旧 attempt 只读、exhaustion terminal-blocked。R6 已实际违反 authority binding。OD-06 C 仅批准一个独立后继域，须可证明旧 path 失效，不得重置旧计数或自动扩代。[正式 HOLD](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825)。实施详见 [13](13_Cutover_and_Implementation.md)。
