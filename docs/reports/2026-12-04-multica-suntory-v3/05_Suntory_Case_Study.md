# 05 — Suntory Case Study：产品架构与 Evidence-driven Engineering

主台账 [#29](https://github.com/Skyline-Gazer/Suntory/issues/29)。产品工程经验与 Multica 编排故障分离；交叉事件按各自证据链接，不重复计数。

| ID | 经验和具体措施 | 尚须验收 |
|---|---|---|
| ST-CS-01 | 从 Firefly clean bootstrap；历史 Shirone 研究选择性复用，保留出处 | 实际发布许可及升级链 |
| ST-CS-02 | 124 feature/184 issue/557 PR/192 历史条目的不同输入；Matrix v2 稳定映射 | 不假定文档=实现；实现后回归 |
| ST-CS-03 | 82 Feature ID Trim 提案，KEEP/OPTIONAL/REMOVE 逐项 Owner 裁决；disabled cost | 实际删除、保留功能、资产与依赖 |
| ST-CS-04 | Astro native-first；Hugo 内容优先思路，不复制整个 Hugo 或强制 AI runtime | 原生能力与真实 candidate |
| ST-CS-05 | 站点内容/配置/资产所有权，Page Bundle + 单 Markdown，主题单包 | 消费者升级/回滚及 media path |
| ST-CS-06 | 多种身份分离，locale、taxonomy、Feed URN，禁止静默重定义 | rename/move、默认语言、碰撞、CJK |
| ST-CS-07 | YAML 用户配置，内部 schema，严格诊断，thin starter + optional CLI | removed/deprecated key、missing schema、双包管理器 |
| ST-CS-08 | llms/Markdown、SEO/GEO、feed/sitemap、surface eligibility、noindex 不是保密 | 全量公开面正负例、完整 locale、无 stale content |
| ST-CS-09 | cold/warm/INCR 独立，确定性断言，性能预算 Owner 决策 | 实际新 digest、300-post 等 scale、未验证阈值 |
| ST-CS-10 | real packed consumer、npm/pnpm、exports/whitelist、升级回滚 hash；共享工具资产 | 新候选完整干净消费 |
| ST-CS-11 | Swup+guards、Astro ClientRouter+adapter、pure MPA、MPA+View Transitions 实验 | 真实导航、focus/scroll/no-JS、a11y/性能，Owner 最终选型 |
| ST-CS-12 | private/draft/unlisted/noindex 分表面，legacy fail-closed、附件 containment、secret boundary | 真实发布包负控；scanner qualification 不是安全 PASS |
| ST-CS-13 | 冻结输入、独立审查、Evidence Mapping、NOT_VERIFIED、真实失败 | 不因新 artifact 继承旧 verdict |
| ST-CS-14 | 文档、license、provenance、CI、分发 | 最终发布资格与许可 |
| ST-CS-15 | 错误假设、过度流程、重工与成本；吸收 pstack attack premise | 用真实 accepted product increment 衡量 |

## 案例 A：SP-08 OUT-0488 假 PASS 风险

单纯以非零退出码判定 removed-key 迁移诊断通过，不足以证明实际给用户正确错误信息。Round 1 对照 SP-12 后暴露断言缺口；当前 THEB-39 要使用实际迁移场景及 evaluateOut0488 / 统一 assertion，必须命名被移除键，deprecated WARN 仍成功、missing schema exit 2 并提示 astro sync，升级回滚用户文件 hash 不变。此类经验直接形成 Reviewer benchmark 题源及 Acceptance Deck。来源 [冻结候选发现](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7308567790)、[#15](https://github.com/Skyline-Gazer/Suntory/issues/15)。

## 案例 B：候选谱系、Feed URN 与资格失效

Neon P1 独立规划审查发现既有计划把候选来源、产品 dev AUTH-08 安全修复和实验包结果混在一起。BLK-01=A 确定从 research/shared-poc-candidates@921d3ec1 建可弃置 poc.7；逐项 AUTH-08 applicability，不把 dev graft 或已过 Gate 等同于候选安全。BLK-02=A 统一 urn:post:<declaredId>:<locale>，包括默认 locale；BCP-47 小写、RFC 8141 无歧义编码、缺失 declaredId 与碰撞 fail-closed。不同表面必须使用同一身份合同。

C3 Router 是实验 overlay。如果 Owner 最终采纳引起新候选 digest，W6B 必须新 Q-PKG qualification、digest freeze 和全 binding gate 回归，SP-01..12、安全子门、G-P11-42、性能等不得继承 poc.7 PASS。来源：[P1 审查](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7332626759)、[P1-A](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7349263005)。

## 案例 C：W0 把实验工具转为工程资产

task-dispatch@cf174c97：AUTH-08 逐项矩阵、统一 Feed URN errata（33/33 selftest）、Q-SP dual digest 22/22 blobs 与24/24 refs、MIG-001..010 非覆盖迁移、E-R2-007 Gate Verdict 加 NOT_APPLICABLE（不降低 PASS 标准）。toolchain@b4051d41：18/18 自测、5/5 parity、13 branches/94 files/16,441 lines harness inventory、PID bounded cleanup、redaction。FAULT-POC 7 场景及跨 DeepSeek→Composer takeover 的 stale epoch/comment rejection。性能基线实测但 comparability 与阈值尚未验证。工具本身成为可复用资产；不需要每个 agent 再写临时 harness。来源：[W0 closeout](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7370084569)。

## 案例 D：LOCKFIX 反证

R6 44/44 + 5/5 + 34/34 仍技术 FAIL。最重要教训：不能把 helper/selftest 通过当作实际 CLI、真实并发锁与 promotion safety。验收测试与实现假设可能同源；应独立定义负例，在实际入口与组合结果执行，任何 safety invariant FAIL 不可由其他绿灯抵消。见 [06](06_LOCKFIX_Forensics.md) 与 [#29 R6](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7400374975)。

## 结论与后续

Suntory 的研究和安全修复形成可验证资产，但不能夸大为已经交付完整独立 theme。最终产品验收以 #7、#15 和 exact candidate digest 为准。V3 是交付方法改革，不能自行改产品规格。后续继续把真实代码、消费者包、独立结果和失败案例写入 #29；所有可确定性规则优先代码、类型、CI 与测试，而非重复增加流程文档。
