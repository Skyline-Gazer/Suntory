# 14 — Measurement、模型资格与 Benchmark

[#31](https://github.com/Skyline-Gazer/Suntory/issues/31) 为滚动证据台账，完整可复用 Benchmark Suite 已明确延期。生产 case 数据不是 controlled comparison。计量范围、缺失、provider attribution、quota 与实际 accepted output 必须分开；不能把 token/cache 相加后当成等价付费 tokens，不能将 unpriced 0 视为免费。

## 已记录运行数据

| 观察 | 口径 | Input | Output | Cache read | 解释 |
|---|---|---:|---:|---:|---:|---|
| Wave A THEB-3..24 | 22 issues / 29 runs | 6,972,192 | 1,668,255 | 315,350,400 | 历史 case-study CLI 聚合，零产品 Gate PASS |
| 全 pre-B2 THEB-2..25 | 35 runs | 7,566,011 | 1,731,406 | 326,712,576 | 含 smoke/closeout，不与上一行相加 |
| Neon THEB-26 Run1 | 22m51s，启动延迟1s | 482,260 | 126,195 | 5,441,511 | 实际 Antigravity usage；runtime usage 返回空 |
| Composer qualification THEB-34 | 1 terminal metered | 192,274 | 7,286 | 865,920 | composer-2.5 实际 route，不证明成本 |
| 跨 Runtime Composer 接管 | ~88s | 29,922 | 8,414 | 514,880 | W0 单 run 证据 |
| LOCKFIX R4 累计 | 25 terminal / 19 metered | 2,778,417 | 194,281 | 29,359,085 | 历史累计 |
| LOCKFIX R5 累计 | 29 terminal / 23 metered | 3,253,144 | 227,972 | 36,576,749 | 历史累计 |
| LOCKFIX R6 累计 | 37 terminal / 30 metered / 7 unreported | 3,964,139 | 274,371 | 46,934,317 | 12-04 06:27 UTC live readback；cost UNKNOWN |

来源：[Wave A/Neon](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7332625940)、[Composer qualification](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7365474075)、[W0](https://github.com/Skyline-Gazer/Suntory/issues/31#issuecomment-7370092053)、[R4](https://github.com/Skyline-Gazer/Suntory/issues/31#issuecomment-7397388504)、[R6](https://github.com/Skyline-Gazer/Suntory/issues/31#issuecomment-7400374363)。R5 累计为历史观察；当前重新读回 R6 聚合一致。R6 telemetry coverage = 30/37 ≈81.1%；R5→R6 累计增量约 710,995 input、46,399 output、10,357,568 cache-read，并非独立单模型账单。Neon exit 2 无 model usage 不能算推理质量失败。真实 cost per accepted LOCKFIX 未定义，因为仍没有 accepted result。订阅与增量付费须用 provider 真实记录确认。

W0 历史报告首次验收 2/6 packages，最终 6/6 在受控或显式例外授权下接受，约 50 agent runs，最多观察 3 并发执行 lane、4 human interventions；“zero false accepts”是当时报告范围，R6 后不能外推。五个工作包+一个资格记录的六行口径，不是六个产品包。必须复核真实产出而非照抄成功率。

## 度量规范（V3 实施后）

| Metric | 定义 |
|---|---|
| Accepted Product Increment | 真实合同验收、exact SHA/digest 和授权，非 issue done |
| Lead time | eligible→accepted；未通过作为 censored/incomplete |
| Queue time / blocked time | eligible 且等待资源 vs real hard dependency/approval/external fault |
| Handoff latency | terminal run→actual next run/terminal disposition；分类型 |
| Rework | 同一 scope 修复轮次、技术原因与重复 fingerprint |
| Human intervention | 手动转发/纠正/恢复，与 Owner 必要产品裁决分别统计 |
| Duplicate dispatch | 同 WP/fence/phase/head/authorized attempt 的额外 runs |
| Valid findings | 独立有效并可复现/证明，误报和重复单独统计 |
| Coverage | contract cases、actual entrypoints、negative controls、missing data |
| Cost | actual priced API/overage + 单独订阅/资源口径；缺失 UNKNOWN |
| Cost per accepted task | 实际可核验成本 / 有效验收任务；分风险和规模 |
| Skill effect | bound/delivered/applied/effective 的证据；不能以绑定数计质量 |
| PR feedback | 新发现→triage→修复验证延迟、valid/duplicate/stale/unresolved；见 [17](17_PR_Review_Operations.md) |

比较 V2/V3 时控制 scope、fixture、contract、risk、model/harness/version/effort、runtime 资源与配额。不同阶段只做 case comparison，不声称因果节省比例。不要为了漂亮指标新增流程、删 hard checks 或拆碎任务。

## 延期 Benchmark Suite

从 #28/#29/LOCKFIX 提取 BM-01 精确诊断（OUT-0488）、BM-02 identity/routing/index、BM-03 security/package、BM-04 planner DAG/lineage、BM-05 reviewer 隐含边界、BM-06 假 PASS/漏报、BM-07 integration reconciliation、BM-08 contract conflict、BM-09 cross-model handoff、BM-10 interrupted recovery/fence。后续使用隔离 fixture、固定 prompts/contracts、独立答案键、真实可重复工具，按 role 资格与 fallback（非排行榜）评估。答案不能提前泄漏给盲测 Agent。P1-B preparation conditional 不应重跑；full suite 单独 Owner release。
