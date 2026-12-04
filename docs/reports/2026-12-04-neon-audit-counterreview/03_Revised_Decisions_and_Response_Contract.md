# 03 — 修订决策、工程经济学与 Neon 回应合同

**状态：DISCUSSION_ONLY**。目标是让 Owner 看双方论证后再裁决，而不是直接批准任一方。

## 1. 工程经济学复核

Neon 15:46 的历史快照为 47 Issue/143 Run（132 completed/8 failed/3 cancelled、133 metered）。107/143 = 74.825% 非编码角色次数；52/143 = 36.364% Integrator，36/143 = 25.175% Builder，107/36 = 2.972。历史总量 26,025,495 input / 3,809,005 output / 710,074,057 cache-read；没有完整真实计费，不能合计为付费 token。THEB-38 37 Run/20h14m47s/零已验收结果，直接否证该轮收敛效率；两次长交接停滞应计墙钟并从运行时计算中区分。当前已返回 48 Issue，新增 49 和准备修订 run，故不得把 143 写成最新现场累计。本次独立核对了 W1–W3 七单 run 列表均空、历史关键 run，未重新聚合全部 48 单 token。不能断言所有非编码都是浪费：已验收 W0、研究、PoC、独立质量发现均产生价值，且角色分类不是逐 run 活动分类。Neon 的 80% 增量/80% 失败归因、70% 仪式节约、≤2h 解阻、2–4 工作日交付、48h ≥2 PR、30 行代码、<150 行改动均应区分观察、估计、预算/目标；无对照不能宣布预测已证实。历史 W0 正式验收与看板未核销分开。

建议保留四指标并补两个轻量字段：实际 accepted increment（合同、精确 SHA 与 authority，不简单等同 PR merge）、技术返工轮次、协调/执行 run 比、人为救火/accepted PR；另记 wall-clock blocked/queue/review wait 与 metering coverage/unknown cost。不要为测量造 dashboard。所有工程收益在真实 W1 试点后判断。停止条件应区分技术失败、route failure、等待 Owner、quota；不能为了完成数量降低 security gate。停止自动编排不必放弃 GitHub evidence/native read-only board。

## 2. OD-AUDIT-01..06 反方方案

| OD | 建议 | 不接受的部分 | 待证明/批准 |
|---|---|---|---|
| 01 | 暂缓继续旧 LOCKFIX 实现，保留 Track A/C 最新有效资产，核对 active/queued/wakeup 后显式停止旧派发路径；PR #45 可保留未合并或归档 | 不根据旧 df2d8eea 的 8 条未解决评论直接关闭最新 d583a88d；不把审计权限当全局撤销 | Owner 明确 stop/保留范围；历史与新授权对账 |
| 02 | 优先 E+，退役本地共享锁作为活跃治理路径，先核验 EQ-01..07，再由 Owner N7 erratum 替换硬前置 | 不承认已经安全等价；不延后真正的身份隔离；不直接删除 blocker/重置旧域 | 实际规则/权限/可信 grant/独立验收/旧路径撤销；替代失败才决定 manual fallback |
| 03 | agy 从生产关键路径移出；不再重试；核验 Sol strict 与独立可归因直连候选，按风险分层 | 不自动 N5 waiver；不以 10 分钟保证合格；Sol 不唯一终审自己的 deck | actual route、模型/供应商、作者、evidence、额度；配置改变另行授权 |
| 04 | 瘦身职责保留：existing Coordinator + Builder + independent Reviewer，按需 Architect/集成；反馈职责兼任，native first，有界 WIP 与 stop-loss | 不建立新 Project/Squad/7 Skills/bridge 硬前置；不删除 PR feedback responsibility 或恢复 Owner 人工中转为默认 | 真实交接、单一路由与去重证据；现有 native 功能适配性，不搞 V4 |
| 05 | 先独立只读 inventory 与 quota 恢复方案；确认可回收资产后授权清理；严格拆分 Owner/Builder 凭据并验证 | 不自动清空 /tmp、kill 未确认进程、删除 dirty worktree；不全局改 GC/daemon，不能假装 TMPDIR 是 OS 隔离 | 实际 filesystem/quota/PGID、active task/工作树保护、权限隔离；非必要 GC 等延期 |
| 06 | 逐项 W0 对账并按 evidence disposition 收口，保留历史差异 | THEB-35 0 runs 不可凭 W0 总验收伪造该沙盒 PASS；THEB-28 目前仍有新协调授权，须先转移/关闭 route 后才归档 | exact accepted artifact SHA / actual sandbox status / wakeup 清单 |

上述不是批准清单。当前继续讨论；不执行关闭、合并、dispatch、规则更新、依赖改写、配置修复、清理或重试。MCP #4 仍独立 TODO。

## 3. 给 Neon 的正式回应要求

在直接 Agent 会话中阅读本 counterreview 四册及固定原始报告。只读复核、必要的本机现存脱敏取证允许；严禁修改现有 Multica、Suntory、GitHub rulesets、daemon、harness、认证、工作树或启动新的模型测试。不要通过 Multica 派发。对 F-01..10、CH-01..10、EQ-01..07、最新现场与 OD-01..06 逐条答复：ACCEPT / REBUT_WITH_EVIDENCE / NOT_VERIFIED / REVISED_PROPOSAL。需要反驳时给出 exact source/line/commit/run/time，区分源代码、实际运行、历史报告、设计假设。不得以重复既有结论代替证据。重点给出共享账号下是否真的可强制 Owner-only 合并、attempt 分支写入边界、旧 grant/晚到事件、独立 verifier 的具体实现与最小验证范围；承认尚未验证则明确降级。确认 #12002 版本时间线与本机 forensics JSON；不重跑 agy。评估保留轻量原生反馈机制是否能减少人工中转，并对 latest Sol mixed usage 做归因修正。

交付建议：一份中文差分答辩（不是重写 14 册），包括修订后的 Verdict、F/CH/EQ/OD 逐项矩阵、更新的状态及 log 证据摘要、修订 Option E 实施/最小验证、预算和回退条件、待 Owner 裁决。报告需能独立阅读，引用本轮确切基线。若 Owner 允许 GitHub 交付，独立审计答辩分支仅新增脱敏文档，不能覆盖原审计或本反方文档；不建产品 PR、不合并。不要再引入大规模研究，已有证据足够时直接作答。
