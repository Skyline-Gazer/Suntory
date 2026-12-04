# 03 — 工程时间线与 Workflow 演进

本册是按事件顺序的案例复盘。日期为记录日期，UTC 时间明确标记；历史 snapshot 不作为当前授权。

| 时间 | 事件与证据 | 实际结果 / 限制 |
|---|---|---|
| 11-29 | Firefly clean bootstrap、Project #19、跨审计 | 产品方向冻结；审计材料不等于现存缺陷 |
| 11-30 | Matrix v2 Owner acceptance，R1–R11、P1–P4 cross review | 研究范围收口，非实现 |
| 12-01 | 研究 archive 2d3be761；Q-Fixture/Q-SP/Q-PKG 独立收口 | 冻结数据与候选实验，不等于产品 Gate |
| 12-01 | PR #27 AUTH-08 独立复审、dev-only merge | dev f3f1c085；main 未提升；遗留包/安全义务仍在 |
| 12-01 | Multica 0.13.0 Bootstrap，THEB-2 四 Run | 只读故意缺证据实验，回转后 PASS，报告与部分实读 |
| 12-01 | THEB-3..24 Shared PoC Wave A | 22 项含协调容器；全局 Canary、并发阻塞、有效负面证据 |
| 12-02 | THEB-25 Round 1 closeout @9897f5a4 | 9 analysis files；14 根因组、257 NOT_VERIFIED 行、零产品 Gate PASS；规划纠错 |
| 12-02 | THEB-26 Neon P1 独立规划审查 @57ad83fd | 实际 Run 有量，独立审查纠正 lineage、URN、DAG、digest 等问题 |
| 12-02 | P1-A closeout、P1_FINAL_PASS @84e06ad5 | N1–N7 修正、规划冻结；P1-B benchmark 准备与主线解耦 |
| 12-03 | Multica 0.14.0 + V2 handlers=none，Frozen Contract Pack | 调整动态路线冲突，依赖/事件触发实际出现偏差 |
| 12-03 | W0 ERRATA/GM/FAULT/TOOLCHAIN/PERF + Composer qualification | 复审与修正；实际跨 runtime 接管、fence 负例、工具资产 |
| 12-03 | Owner W0 acceptance + conditional L2 | LOCKFIX 是硬前置；W1 未释放 |
| 12-03–04 | THEB-38 LOCKFIX R1–R6 | 运行启动故障、handoff stall、重复 dispatch、独立技术失败；PR #40/#43 未合并 |
| 12-04 | V3 学习与 OD-01..06，HOLD | 全部架构裁决批准；未创建或运行 V3 |

主要权威链接：[研究 archive](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7297554573)、[preflight](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7302956846)、[bootstrap](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7305086090)、[Round 1](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7314688741)、[Neon](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7332625189)、[P1_FINAL_PASS](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7349528693)、[W0/L2](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7370783688)、[V3 FINAL](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)。

## V1 / 初始 Wave A

早期角色 Executor、Reviewer、Integrator。角色 concurrency 报告为 3/2/1，非全局 Runtime 并发证明；初始 OMP 后调整为 Claude Code/DeepSeek 与 OMP/GLM。Workflow 状态驱动：in_progress 指派 Executor，in_review 指派 Reviewer，FAIL 回到 in_progress，PASS 到 done，blocked 不再派发；PR 自动完成关闭。长 Bootstrap Prompt 列出 21 执行/验收任务以及一个协调容器，报告计数口径不一致；必须通过 list 实读。全局 Canary SP-01 完成才释放根任务，导致其他无关工程等待。Round 1 有真实失败/blocked Gate，必须允许 Final nonpass consolidation。

## V2 / Round 2

吸收经验：Git Frozen Contract Pack（固定 SHA、router、按 WP 的要求/验收 ID、证据映射）；Parallel First；实际 Runtime 测量；多模型路线；候选精确 digest；N7 attempt fencing 与恢复预算。固定 handler 与动态模型路线冲突后，V2 handlers=none，显式 wakeup/@mention/协调容器驱动，避免错误固定指派。但 handoff liveness 转移给 Agent 和一次性规则：前置误映射、run 无独立 review、旧 step binding、协调资源被占等问题仍存在。不能把 workaround 当长期系统设计。

## W0 交付（历史验收报告）

| 条目 | Accepted / promoted |
|---|---|
| THEB-29 ERRATA | cf174c97 → task-dispatch；Tier 2 epoch3 |
| THEB-30 GM-POC | e6188087 → PR #39 / b6c99cd6；原域耗尽后曾明确单独授权 targeted epoch4；这是历史例外，不是 V3 许可 |
| THEB-31 FAULT-POC | 原 7 scenario d6e06019；补充 7faf71e7；跨 Runtime 接管负例 |
| THEB-32 TOOLCHAIN | b4051d41；18/18 selftest、5/5 parity（当时） |
| THEB-33 PERF-BASE | bf08b285；attempt branch，L3 gated，不是性能阈值通过 |
| THEB-34 COMPOSER-QUAL | run evidence，非产品 package |

W0 Final 报告措辞为五包 accepted/promoted，PERF-BASE 和 COMPOSER-QUAL 有不同的提升语义（性能 attempt、qualification record），不能概括为全部合入产品；首次接受率另用六行口径。后续 Owner 批准 W0 和条件 L2。详见 [#28 W0 closeout](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7370078232)、[#29 W0](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7370084569)、[#31](https://github.com/Skyline-Gazer/Suntory/issues/31#issuecomment-7370092053)。

## V3 起因与边界

V2 的局部修补确实改善某些交接和事件恢复，但 R6 仍未解关键路径，说明要同时改变质量体系、交付所有权、异常处理与角色工程方法。不是将所有故障都归因于 Multica，也不是对过去验收全盘否定。V3 仅获得 scoped LOCKFIX MVP 授权，随后明确 HOLD。原 V2 证据冻结，不重新执行 W0、benchmark 或 agy 调查；V3 的有效性必须经真实工程验证，见 [13](13_Cutover_and_Implementation.md)。
