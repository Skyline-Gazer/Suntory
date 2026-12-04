# 09 — Quality Architecture

OD-02 C 风险分级混合模式已批准：[裁决](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403187011)。目标是产品质量而非 agent 自评。四层：Contract（需求/不变量）、Candidate（实际前后比较）、Integration（组合真实结果）、Product Evaluation（长期真实消费者评价，非每 PR 新硬门禁）。G0–G4 复用冻结合同，见 [08](08_V3_Architecture.md)。

## 三资产
Contract = 什么正确；Acceptance Deck = 验什么和预期；Verification Skill = 如何真实执行与取证。版本化 deck 字段：case_id、contract/source、risk、baseline SHA/digest、fixture digest、real entrypoint、preconditions/action、expected observable outcome、positive/negative control、side effects、candidate SHA、verifier、result/log/hash、verdict/uncertainty。先证明 base 的目标 FAIL，再证明 candidate PASS；其他必需性质保持。安全不能净分抵消，禁止自行降预期、删负控、仅用退出码或 mock 替代真实入口。

| 风险 | 策略 |
|---|---|
| 普通 feature | 已有共享 deck + Builder tests + independent targeted review |
| Bugfix | 先复现，cheap failing regression before fix |
| security/fencing/data integrity | independent test-first，真实入口负控 |
| 共享合同 | Architect 不变量 + Reviewer 独立预期 |
| 重复失败 | Attack the Premise + independent test-first |
| 集成 | 真实组合产物与 digest-bound regressions |
| docs | 最小必要验证 |

Builder 可增加回归，不能单方改独立预期或删除有效测试；Reviewer 判定遵守冻结合同。独立审查不得自签自己设计/实现冲突范围；N5 资格以实际 route 与现有授权为准。可执行规则由 Git pin/CI/权限落实，Skill 不是安全边界。独立 holdout 可用才声明，公开测试不是 hidden。长期产品 eval 与 agent benchmark 分离。

## LOCKFIX 首批 Acceptance Deck（设计，不是测试执行结果）

目标失败 baseline e7a92142，历史 accepted toolchain b4051d41 用于回归。独立负责者先生成 executable cases 与 exact expected outcome，针对实际两个 writer、actual CLI promotion 与 combined result。参见 [06](06_LOCKFIX_Forensics.md)。

| ID | 验收 |
|---|---|
| LK-A01 | 两入口 existing null/malformed/missing lease fail-closed，原 bytes/absence 不变 |
| LK-A02 | 真正文件不存在才允许合法 grant 初始化；positive/negative |
| LK-A03 | post-native-close EIO：commit/release 分开，disk actual bytes，后续 acquire/retry |
| LK-A04 | parent fsync EIO：durability UNKNOWN receipt，非 durable claim |
| LK-A05 | fchmod failure / nofollow race：无越界、无 metadata publish |
| LK-A06 | 既有 temp chmod/write/fsync/rename、clean temp、0600、ENOSPC、LOCK_UN、并发回归 |
| LK-B01 | independent coordinator authority，exact trailer/checkpoint/run/lease/fence |
| LK-B02 | wrong/nonexistent ref、wrong pin、stale HEAD：真实 CLI reject，目标 ref 不变 |
| LK-B03 | old owner/lease/domain/run 不得 promotion 或覆盖 current authority |
| LK-B04 | valid exact grant/reviewed pin/live refs + designated promoter CAS positive sandbox |
| LK-B05 | review 后 target move/竞态：拒绝盲覆盖，stale evidence 失效 |
| LK-I01 | 两 lane 组合 clean external run，44/44、5/5、34/34 等适用既有回归保留 |

验证脚本本身单独固定，预期需独立核验；若无法真实复现，报告 NOT_VERIFIED，不把失败的环境当产品 FAIL 或 PASS。每次有效 defect 形成回归或可信静态/形式证明。Integrate 前及真正 promotion 后按合同验证；不能沿用旧 digest PASS。

## UI/UX specialist

当前 LOCKFIX 无 UI，W1 Pagefind 多为 index hook；不增加常驻第六角色。重要界面/交互、响应式、导航、TOC、主题、a11y、最终 consumer acceptance 激活专业 Reviewer。小改动可由合格 general reviewer targeted 验证；重视觉变更独立视觉 reviewer 可与代码/安全审查并行。

verify-suntory-web 复用真实 consumer harness，包含 Launch/Doctor/Drive/Evidence/Cleanup；desktop/mobile、light/dark、locales/CJK，真实 navigation/search/article/TOC、empty/error、keyboard/focus/contrast/overflow、console 与冻结性能预算。使用 [Playwright screenshot](https://playwright.dev/docs/test-snapshots) / [axe](https://playwright.dev/docs/accessibility-testing) 等实际适用工具；自动检查不能证明完整 [WCAG](https://www.w3.org/WAI/WCAG22/Understanding/conformance)。有意视觉变更对照已批准设计，不能机械以旧截图为目标或自动更新；审查员实际启动与操作，不只读源码。

## Review Bot

已批准 Reviewer 负责有效 bot triage；另见 [17](17_PR_Review_Operations.md) 专业 PR Review Steward / event-driven 方案（待裁决）。Thread resolved、bot green、CI pass 都不是单独技术验收证明。

来源 [OD-02](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7400880929)、[PyBot report](https://huggingfaceswarms-scaling-swarms.hf.space/)、[pstack verification](https://github.com/cursor/plugins/tree/ee0b0d82edfc0b352f78943a4703b7866d0f98e6/pstack/skills/create-verification-skill)。
