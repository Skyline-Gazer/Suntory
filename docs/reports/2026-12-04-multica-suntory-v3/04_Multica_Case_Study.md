# 04 — Multica Case Study：实证、故障分类与改进闭环

主台账 [#28](https://github.com/Skyline-Gazer/Suntory/issues/28)；编号沿用 MC，避免把多个症状重复计为独立平台 bug。原始报告可能有措辞、计数、归因偏差；本册综合实际读回和报告，不是上游缺陷裁决。OBSERVED 为直接观察；REPORTED 为 Agent/Owner 报告；DOCUMENTED 为官方声明；UNKNOWN 为未有因果证据。

## 启动与 Wave A

初始 Multica 0.13.0 (35b54a374)、OMP 19.4.0，Linux daemon 与多 Runtime，Mac 同名 Runtime 易误选，明确 host 与 ID。THEB-2 四次 Run 验证故意缺证据→独立复审→返工→再审；只读实验 PASS 不保证复杂依赖。THEB-3..24 的 22 项（含协调任务）由长 Bootstrap Prompt 创建；SP-01 Canary 先运行，最终 12 根任务释放，产生全局串行屏障。实际汇总 29 runs，6 done/7 blocked/5 todo/4 backlog（历史截面），并非 29 个已完成工程任务。

| ID | 观察、证据及局限 | V3 处置/验收 |
|---|---|---|
| MC-01 | 全局 Canary 完成才释放独立根任务；历史 51 分钟屏障（#28 7332625940） | 仅重大环境改动最小 Canary；独立 lane 不等待无关产品 Gate |
| MC-02 | readiness 和产品验收耦合，产品 FAIL 可阻塞无关任务 | 合同驱动准入、hard/soft 分离 |
| MC-03 | THEB-12 SP-07-INCR 的负责角色报告矛盾 | 原始 DAG/assignee/Run 实读，不能只读摘要 |
| MC-04 | Final 依赖所有 PASS 可能无法汇总失败；Wave A 已出现 blocked | terminal disposition 与 product verdict 分离，负面结果也能收口 |
| MC-05 | 一次性 Owner 评论唤醒可能被非裁决消耗/与默认触发重复 | Owner 裁决必须精确，检查 consumed、规则身份与 receipt |
| MC-06 | 长 Run 工具碎片，截图 33m13s 前253步；非完整统计 | 批量确定性工具、测有效执行与等待，不删必要测试 |
| MC-07 | poll/process 匹配疑点；pgrep self-match 未独立 RCA | PID/退出码/完成文件、原生事件、有界等待；分别归因 |
| MC-08 | 修正映射后重跑、checksum 临时目录污染风险 | scratch/evidence 隔离，局部重验+最终回归 |
| MC-09 | 长 Prompt 漂移风险；不是已证明 compaction 因果 | 固定 Git router / acceptance IDs / readback |
| MC-10 | 早期 usage 延后；runtime usage [] 与 issue usage 不一致 | 每 run/role 的计量覆盖率，缺失 UNKNOWN |
| MC-11 | 25 行合同 TSV 引用章节缺失报告 | reference integrity；歧义不默认 PASS |
| MC-12 | 角色 cap 3/2/1 不是全局并发；资源争用 | 真实队列/容量核验，review-first，保留 Steward |
| MC-13 | 模型、effort、Harness 混杂；Composer 默认 Auto 不证明实际 | run terminal usage、route、quota 与实际任务分开核验 |
| MC-14 | Bootstrap 报告 count 和远端验证口径不一致 | 实读 SHA、独立重算、明确计数范围 |
| MC-15 | 中文 UI 字段及版本差异 | 官方中文文档 + 本机 help + 实读，禁止臆造参数 |
| MC-16 | 多任务重复搭建实验 harness，临时复用 | 持久共享 verification tooling、隔离可复现 fixture |
| MC-17 | quota-aware recovery；信息边误映射；原生故障接管 | 独立资源池、checkpoint、实际 grant/fence、可恢复证据 |
| MC-18 | GitHub-governed execution、无 handler 时漏派审查 | 一条 dispatch route、确认证据而非 status |
| MC-19 | Planner/Harness 比较准备、N7 耗尽、跨 runtime | 不把 preparation/observational telemetry 当 benchmark；真实资格 |
| MC-20 | 角色资格 ledger、W0 与 LOCKFIX handoff stall | 先正确绑定 step、终态协调、独立 quality gate |
| MC-21 | external control plane / Sol fallback | 只读状态、真实 route；不可声称自动写入或自动配额切换 |
| MC-22 | Workflow Step Binding/Handoff Coalescing 上游 #12015 | 跟踪、版本隔离复现；本地因果未证明 |

MC-19/20/21 在历史评论被用于相邻主题，保留原始链接而不重编号。详细事件与所有评论索引见 [16](16_Evidence_Index.md)。

## Round 1 / 2 实际发现

- THEB-25 closeout @9897f5a4：14 root-cause groups（不是 14 product bug），257 binding NOT_VERIFIED，零产品 Gate PASS。发现 WP-08 manifest 缺失、WP-07 与 WP-10 aggregation 依赖冲突、SP-02/09/10 范围不一致、候选包不能继承 dev PASS。[记录](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7331247684)
- Neon 独立 P1：22m51s 真实运行，start latency 1s；usage 有记录但 runtime usage 返回空，不能以后一接口作为零成本证明。[记录](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7332625940)
- 12-03 W0 informational ERRATA→TOOLCHAIN/PERF 被错误映射 native blockers；THEB-33 02:00:12Z 解开，02:00:25Z blockers_done；约 25 分钟等待是设计映射错误。Composer qualification 改真实显式配置 Run，不以客户端默认选择推断。[记录](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7364994915)
- THEB-34 02:01:42Z 完成并进入 in_review，但 V2 所有 handler=none，无 reviewer；人工修正，注册 once status wakeup 与协调 wakeups，不能用 status flip 代替 run receipt。[记录](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7365474075)
- THEB-29 epoch 2/3：历史报告 delivery comment 04:53:55Z 早于 status 04:54:01Z，Reviewer 绑定旧 step，PASS 后不能推进。W0 使用明确 review verdict + 单一 promoter + 协调状态唤醒收口；报告称已验证，不是所有任务都已解决。[记录](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7370078232)
- THEB-38 12-03 Composer 11:17:32Z 后到人工 13:58:10Z 重启间隔 2h40m38s；缺失 handoff 已观察，wakeups 定义/消费史不可经当前 MCP 查，具体根因 UNKNOWN。[记录](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7380647898)
- R3 Sol 终态 15:18:37Z 后至 23:52Z 无活跃协调，8h33m29s 观察窗口；规则曾过滤 Neon、替代 Sol 后是否重绑不可证实。[记录](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7396123117)
- R4 provider server_error → Integrator 回调 → clean retry；Composer 同时自设 at-wakeup 导致相同 HEAD duplicate review，取消；R5 指定单一 dispatch owner，终态到 disposition 73s；R6 59s，未观察重复不证明原子去重。[R4](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7397387748) / [R5](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7397894003) / [R6](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7400373723)

## 平台缺陷与本地归因不能混淆

[上游 #12015](https://github.com/multica-ai/multica/issues/12015) 报告旧 step 队列 coalescing 导致 409；在 upstream bf664fbec 的 issue_trigger.go 和 issue_workflow_entry.go 部分源码相符，但 V2 无固定 handler 的实际本地路径不同，不能认定同一根因。[MC-22 证据](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7382724740)。另有 [#12002](https://github.com/multica-ai/multica/issues/12002) agy 日志可观察性问题；不是 agy exit 2 的已证实根因。两类修复独立 PR，且不得触及现有运行环境。真实调查详见 [06](06_LOCKFIX_Forensics.md)。

## What worked / What failed

有效：原生任务持久化，部分 Review→Rework，实际 Neon/Composer 执行与独立发现，GitHub 固定证据，真实跨 Runtime 接管负例，MCP 减少手工中转，bounded terminal coordination。失败/待验证：完整无人化交接、全局并发最优、路由/计费独立性、stale step 自动恢复、LOCKFIX 实际验收与 W1 启动。不能用成功 PoC 推广为工业可靠性结论。

V3 pilot 对这些问题采用具体可核验措施：[08](08_V3_Architecture.md)、[09](09_Quality_Architecture.md)、[13](13_Cutover_and_Implementation.md)。通用事件重放/可靠性工程 #41 延期；15 个离线决策表样例 15/15 仅说明示例逻辑，非实际事件、锁、延迟或去重测试。[来源](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7380923226)。
