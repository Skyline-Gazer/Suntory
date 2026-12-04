# 15 — 外部审核指南、权威来源及残余问题

## 证据等级

| Label | 含义 |
|---|---|
| APPROVED/FROZEN | Owner 认可设计或合同，不代表已实现 |
| OBSERVED | 真实 API/Git/CLI/运行记录（说明时间、范围） |
| REPORTED | Agent/Owner 历史报告；可追溯，但未重跑 |
| DOCUMENTED | 官方文档能力，安装版本仍需核对 |
| PARTIAL/UNKNOWN | 存在限制、缺失或未知因果，不得当 PASS |
| PROPOSED | 待裁决设计，未修改冻结基线 |
| HOLD | 未授权开始新的执行 |

本报告不是独立审计结论，目的是让审查者能复核和反驳。没有重新运行产品、复现所有历史失败、独立审查所有 upstream source 或验证实际 V3。报告将持久台账的历史原始记录通过 [16](16_Evidence_Index.md) 链接，而非复制私有日志、密钥、环境路径、全部聊天记录。引用以原始 SHA / 精确 comment / docs URL 为准；线上文档可变动。外部报告的源 revision/实验复现尚待独立审核。

## 权威索引

| Source | Authority |
|---|---|
| [#1](https://github.com/Skyline-Gazer/Suntory/issues/1), [#3](https://github.com/Skyline-Gazer/Suntory/issues/3), [#7](https://github.com/Skyline-Gazer/Suntory/issues/7) | 产品 roadmap、scope、最终真实消费者 acceptance |
| [#15](https://github.com/Skyline-Gazer/Suntory/issues/15), [P1 freeze](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7350373665), [L2](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7370783688) | frozen product contract/conditional release |
| [#28](https://github.com/Skyline-Gazer/Suntory/issues/28), [#29](https://github.com/Skyline-Gazer/Suntory/issues/29), [#31](https://github.com/Skyline-Gazer/Suntory/issues/31) | case studies / telemetry / benchmark（不是授权） |
| [#41](https://github.com/Skyline-Gazer/Suntory/issues/41) | 可复用可靠性独立延期，不成为产品依赖 |
| [#42](https://github.com/Skyline-Gazer/Suntory/issues/42), [Owner profile](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7382378465) | V3 设计与工程合作原则 |
| [OD-01](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7400714529), [OD-02/03/04](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403187011), [OD-05](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403225074) | role topology、quality/lane/skill、resource principles |
| [OD-06](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825), [V3 final](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720) | successor / HOLD，最新权威 |
| [PR #43](https://github.com/Skyline-Gazer/Suntory/pull/43), [R6 technical evidence](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7400374975) | current failed candidate, NOT acceptance |
| [PR review operations](17_PR_Review_Operations.md) | 新提案，未批准新角色或 automation |

## 审核挑战清单

| ID | 必须回答的问题 | 审核目标 |
|---|---|---|
| AR-01 | V3 是否真的减少人工中转而非另增 coordinator？ | 一条 native route、actual receipt、异常与普通路径区分 |
| AR-02 | Role/Agent/Model/Harness/Runtime/Quota 是否正确解耦？ | actual independent pool，capacity，N5，不假 fallback |
| AR-03 | 依赖取消、status 关闭是否可能触发未验收工程？ | native capability 与 safe backlog，硬准入 |
| AR-04 | 是否有独立的 canonical acceptance / immutable cases？ | Builder 不可降低期望；实际 user surface |
| AR-05 | 怎样证明确切解决 LF-01..05，而非 44/44 helper-only？ | 实际 CLI 和两 writer、真实 before/after，组合 |
| AR-06 | exhausted N7 successor 是否等价于绕过预算？ | 独立 namespace、旧 path revoke、actual authority、新预算仅一个 |
| AR-07 | owner_run 是否能在实际 native 调度前独立绑定？ | verified grant lifecycle；不可实现即 stop |
| AR-08 | Git 权限能否真正隔离旧 writer 与 single promoter？ | 不靠 prompts，实际 CAS 与权限/负控 |
| AR-09 | pstack 是否引入第二控制面？ | source license/dependency closure、role binding、no nested routing |
| AR-10 | UI/UX 专家是否适时介入？ | real browser、approved design、独立 a11y evidence |
| AR-11 | PR review feedback 是否丢失、重复或被自动 Resolve 掩盖？ | complete thread readback、exact head、独立证据、bounded event |
| AR-12 | 官方文档与已安装版本有何差异？ | real --help/config/actual run，禁假参数 |
| AR-13 | MCP 认证/权限/secret/分页是否有危险？ | GET-only、scope、redaction、JWT、真实兼容性边界 |
| AR-14 | 指标是否能证明改进而非自我安慰？ | cost unknown、controlled comparison、accepted increments |
| AR-15 | 方案是否阻塞产品或带来新 W0？ | scope MVP、真实 W1 release、延期事项不 gate |
| AR-16 | agy 是否被错误宣告已恢复？ | binary provenance、隔离 actual runtime test |

## 当前开放事项（不得隐瞒）

- V3 尚未实施，尚无 actual binding/delivery/handoff/effectiveness、独立可执行 deck、native grant/revocation 或 W1 结果。
- N7 独立 authority 与旧路径实际失效是最大技术前置；必须对真实平台/API/Git 权限核验，不能仅生成 metadata 文本。R6 FAIL 仍有效。
- agy 内部触发点未确定，patched binary identity 未核验；上游 #12002/#12015 不等于本地因果证明。
- pstack selected sources 已实读，完整传递依赖审计待完成；PyBot/Legion exact source pin 和源码复现待补。
- 模型当前资格、独立路由、实时 quota、N5 attribution；MCP read-only、full pagination/wakeup inventory 和 OAuth refresh/revocation 不完整。
- PR Review Steward 是刚提出的增补，native PR comment trigger 未验证，不擅自纳入已批准 OD。
- 本报告不等于所有历史仓库原始日志的完整镜像；逐条原始 comments 可通过 [16](16_Evidence_Index.md) 查阅。

## 官方/原始资料

[Multica 官方中文](https://multica.ai/docs/zh) · [GitHub 集成](https://multica.ai/docs/zh/github-integration) · [CLI](https://multica.ai/docs/zh/cli) · [Skills](https://multica.ai/docs/zh/skills) · [Squads](https://multica.ai/docs/zh/squads) · [Wakeups](https://multica.ai/docs/zh/issue-wakeups) · [Workflow](https://multica.ai/docs/zh/workflows) · [Providers](https://multica.ai/docs/zh/providers) · [Upstream repository](https://github.com/multica-ai/multica) · [#12002](https://github.com/multica-ai/multica/issues/12002) · [#12015](https://github.com/multica-ai/multica/issues/12015).

[PyBot field report](https://huggingfaceswarms-scaling-swarms.hf.space/) · [PyBot](https://github.com/huggingface/pybot) · [Legion](https://github.com/huggingface/legion) · [pstack pinned](https://github.com/cursor/plugins/tree/ee0b0d82edfc0b352f78943a4703b7866d0f98e6/pstack) · [Multica-MCP](https://github.com/Skyline-Gazer/Multica-MCP) · [Auth0 integration guide](https://github.com/Skyline-Gazer/Multica-MCP/blob/main/docs/chatgpt-integration.md) · [GitHub Actions event reference](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
