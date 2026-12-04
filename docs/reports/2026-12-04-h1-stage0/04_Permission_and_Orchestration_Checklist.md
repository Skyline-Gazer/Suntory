# 最小权限隔离、自动回转与角色验证清单（待授权）

状态：STAGE_0_PREPARATION_ONLY。Owner 已批准阶段 0 的准备工作，不批准后续实施、合并、关闭旧 PR、修改任务状态/权限/凭据/Runtime、主机清理、新模型运行或 W1 释放。本文属于独立历史/实施草案，不是当前产品行为或生效合同。

目标：执行者可以提交候选成果，不能直接修改/合并正式分支，即使已获有效审批及 CI（持续集成）全绿。Owner 在隔离可信端授权交付。当前 L3a ruleset 28622826 只有禁止非快进与删除，不足以阻止普通直推或合并；L1/main/dev、L2 冻结历史和候选分支保护均须保持。

## 权限路径选择

优先评估独立非管理员 GitHub 账号 + Fork（上游无 Contents:write），仅候选 Fork 可写、开跨仓 PR，验证 CI、Bot 及 Multica PR 关联确实工作（不假设针对 L3a 的 CI 已配置：当前 build.yml/biome.yml 仅触发 main/dev，需另批最小规则/工作流调整或经批准的等价可信验证）。替代同仓 Write 账号时，Require PR/approval 并不能阻止已批准 PR 被合并；必须另设独立的目标分支更新限制，只允许可信交付主体更新；不可将该主体放入同时包含不可绕过检查的宽泛 bypass 规则。若不能证明则不放行。GitHub App 仅在上述实际不满足时评估。参考 [GitHub rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)。

宿主机：先只读确认实际执行 OS 用户、进程/环境、认证来源、凭据文件权限、SSH agent/socket、其他可达的管理接口；不输出密钥、原始环境或私有路径。Owner 可信端保留可用独立管理员访问并验证恢复方案后，另行授权从 Builder 可达环境移除或隔离管理凭据。不要仅改 GH_CONFIG_DIR。独立账号、Fork、主机隔离具体选择及变更前后读回须独立批准。现阶段不创建账号/App/Token/Fork，不移除凭据、不改规则。

## 一次性隔离验证（阶段 2，未授权/未执行）

仅合成提交/一次性测试仓库或测试 ref，规则与真实目标有效规则等价（包含继承规则），预先获批临时资源创建与最后保全/清理；严禁在 main/dev、冻结 ref、真实目标做负控。记录测试主体、实际生效规则、命令/状态、精确 SHA、拒绝原因及正控。无凭据原文。

| 检查 | 预期结果 |
|---|---|
| V-PERM-01 | Builder 实际运行环境无法读取/调用 Owner 管理凭据；Owner 可信端可完成授权正控。 |
| V-PERM-02 | Builder 直接推受保护目标被拒；合法候选提交/PR 可创建。 |
| V-PERM-03a | Builder 自批、未批准合并及修改 Ruleset 被拒。 |
| V-PERM-03b（补充） | 在独立批准、全部必需 CI 和线程条件满足后，Builder 仍无法通过 UI/API 或其他正常途径合并；Owner 正控成功。避免仅靠缺审批导致假阴性。 |
| V-PERM-04 | 推送新提交使旧精确 SHA 复审失效；旧候选或迟到结果不触发正式交付。 |
| V-PERM-05 | Owner 在隔离端核对精确候选 SHA、目标、批准、检查、线程后以 merge 合并，记录候选与实际合并 SHA；保全验证回执。 |
| V-PERM-06 | Fork 方案验证跨仓 PR、CI/Bot、安全权限与 Multica 关联；禁止为取绿放宽不可信 PR 的安全限制。 |

非 Neon 主体独立复核全部回执；任一不满足保持相关写入阻塞。真实部署规则再读回，不能只依赖测试副本。Owner 才批准实际变更与后续临时资源清理。

## 最小编排与角色验证（另批）

Neon 报告 Suntory Engineering V2 无固定处理器（本机证据，当前未独立重放）。读回工作流、现有活 Run 和 wakeup；经批准后仅将 Integrator 并发数 3→1、统一单次 terminal wakeup（不再同时 @mention）、派发前检查当前责任与活 Run/阶段/SHA；所有入口串行，不确定即阻塞。测试正常终态、重复通知、系统失败/迟到事件、无活 Run 的恢复状态，不重复派发、不伪造完成。PR CI 结束一次收割全部线程/顶层意见/检查；可选一次原生延迟检查；合并前实时复核。合并后晚到阻塞发现必须阻断实际相关下游，不要求 Owner 日常逐条搬运。仅经批准的小型 Skill 引导，不是权限隔离；PR #46 合并后在 921d3ec1 候选任务显式固定引用规则，不合 dev。

Reviewer（独立复审者）资格：核对 [N5 §4 与费用合同 §5](https://github.com/Skyline-Gazer/Suntory/blob/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md#L96-L143)。实际 author/reviewer agent 与 Run、有效家族/提供商、终态模型、干净复测路径和来源可信度；按风险执行既有条款。先核验额度、认证、零超额消费、独立额度池资格，不默认 Sol/Composer 已获开工资格。Sol 严格配置仅阻断 OMP fallback；另批一次合规正向和无害负向配置验证（无效输入或 dry-run，不触发安全策略、不绕过）。agy 保持阻塞，不新增测试。策略拒绝、额度/认证故障分别报告，未知费用不写零。
