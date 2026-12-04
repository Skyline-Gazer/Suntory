# 02 — 最新 Multica 现场、agy 取证与 N5 资格反方复审

**证据口径**：MCP 直接读取 issue/runs/usage/comments/active task；GitHub PR、Ruleset、Issue 评论直接读取。DevBox 本地 forensics JSON、daemon 原始日志、环境与进程数据不可从当前只读 MCP 直接取得；Integrator 的脱敏报告是报告证据而非本机复现。所有时间 UTC，括号为 UTC+8。不要公开原始日志、prompt、凭据、完整本机路径或签名附件 URL。

## 1. 权威时序与最新现场

- [#15/7403354825](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825)：初始 HOLD，授权一项 bounded successor 设计。
- [#15/7404302785](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7404302785)：07:08 恢复有界 successor，准备与执行需满足门禁，W1 不释放。
- [#15/7405200461](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7405200461)：追加两条准备纠偏与一次隔离 agy 验真；禁止自动合并、新消费、重试与产品写入。审计的 AUDIT_ONLY 不撤销该授权。
- 实际看板返回 48 项（旧审计 47 项），THEB-46/47 in_review，48 todo，49 blocked。46/47/48/49/28 active-task 返回空；这不是所有规则或队列全量盘点。THEB-39..45 各自的 run 列表均为 0，W1–W3 未启动。
- [PR #45](https://github.com/Skyline-Gazer/Suntory/pull/45)：最新 HEAD d583a88d2aff7a3bbc664f4d16d26753d2a97236，base dev，open/unmerged。8/8 线程 Sourcery 自动 Resolve，最新 review APPROVED；quality、Astro Check/Build 22/24、Sourcery check SUCCESS，CodeRabbit SKIPPED。旧 HEAD df2d8eea 的 8 未处理发现仍是历史真实事故，不能因修正抹除；新状态也不能照抄旧审计。PR 不应被称为已合并或产品晋升。
- THEB-46 Composer 修订 Run 01a2401c-e349，08:12:45–08:14:19，终态 completed；Integrator 01a2401e-4080，08:14:14–08:17:48，报告独立 exact-head ACCEPT；01a2401e-86b8 由一次性 wakeup 触发，08:17:49–08:18:42，重复确认无新动作。独立 Reviewer 的实际单独 route receipt 尚未从这些 Run 证实；Integrator 自身用 free-glm 并声称独立 review，需区分真正独立 agent、内部工具调用和自审，尤其 Track A 为 Tier-2 的情况下不可只靠一句 ACCEPT。
- THEB-47 Sol 修订 Run 01a2401c-e782，08:12:46–08:27:46，completed；报告独立 full clone 44/44 selftest、5/5 parity、34/34 checksum，CLI 4/4 before，CLI-4 candidate 自报 authority 可达 PROMOTED，仍是旧基线缺陷。新 B0/B3 registry、B5/B6 真实 run/lease、双入口拆分、full clone 要求与作者非唯一终审是有价值证据。没有 AFTER，不能签发 E 等价或 THEB-48 验收。Integrator 01a2402a-23aa 与终态 wakeup 01a2402a-e1a3 均 completed，已登记 deck v2，终审席位空缺。Sol 为 deck 作者，不宜担任自己设计范围唯一终审。
- THEB-48 仍无 Run，不存在已开展 Lane A/B 产品写入的证据。冻结条件仍要求准备验收与实际 authority；讨论期间建议不新启旧 LOCKFIX，保留准备成果供 E 复用，但未得到新的暂停/关闭授权，不操作。
- MC-21 [#28/7405686428](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7405686428) 证实 PR 评论到 Builder 无原生反馈；最新终态 wakeup 确实完成了交接，也产生了重复确认 run。说明 native 回转并非全部失效，需要消除重复协调而非全盘删除。

## 2. agy：首次取证能说明什么，不能说明什么

THEB-49 Run `01a2401c-4b8e-7911-989f-174751f619e8`：08:12:06 开始，08:12:15 completed_at，failed，agent_error.process_failure，agy exit status 2，usage 返回 1 terminal / 1 unreported / 0 metered；不是已证明零成本。Integrator 评论 01a2401e-04e1 与 #28/7405686428 报告：daemon b4ea21496，agy 1.5.23，单次子进程 230ms，13 args，无 signal，stdout/stderr/provider_log 均 0 字节，本地脱敏 schema v1 关联记录存在。不将 9 秒任务墙钟与 230ms 子进程耗时混为一谈。

**事实与反证：**
- 旧 THEB-38 六个 agy failed Run 已直接读回，其中 01a23acb-5d01 的 07:25:36–07:29:18 具有实际模型 usage（91,546 input / 8,043 output / 305,261 cache-read）；另外五个无 usage。加上 THEB-49 为此范围内七个失败 Run，Integrator 的“第 4 次 opaque”可能是另一个 attempt/签名口径，不能直接合并统计。历史 run 与进程 spawn 非一一对应，存在 resume/fresh 自动重试的历史记录。
- [上游 #12002 诊断回帖 7381121876](https://github.com/multica-ai/multica/issues/12002#issuecomment-7381121876) 明确最初三次失败在 1.5.22，升级 1.5.23 大约 08:17Z，且更早 11 个 1.5.22 run 曾成功。1.5.23 故障发生在升级后，但不证明升级触发了故障起始。新版本仍失败是延续性证据。不得建议未经核验重装/降级作为根因修复。
- 三路输出 0 bytes 且快速退出说明本次可观测性仍不足。没有 provider log 不等于未发生网络/认证/配额交互；没有 stderr 不等于排除环境、配置、参数或权限问题。可能在早期初始化，也可能日志未 flush/未打开/采集路径错误。现有数据无法证明唯一故障机制。Integrator 报告中“排除网络/认证/配额”“三者之一”应撤回为假设。不同失败 Run 不应被强行同一 RCA。
- 取证补丁效果可分两层：记录保留与 run/attempt 关联（Integrator 报告已捕获）；有意义的错误正文及根因（仍缺失）。原始 #12002 诊断盲点不能等同 agy 进程故障的原因。直接 Neon 独立会话成功不证明 daemon 调用恢复。

**裁决：AGY_RUNTIME_BLOCKED / FORENSICS_CAPTURED_REPORTED / ROOT_CAUSE_UNDETERMINED。** 建议暂停 Multica 内 agy 的生产和重复资格验证，保留该 runtime/配置与现场证据不动；Neon 直接 agent 仍可做规划和只读复审（独立性另行评估）。在有新的可证伪假设、独立隔离环境、明确 Owner 一次性授权前，不再触发实际模型 run，不重启 daemon，不改当前二进制。上游 #12002/#12015 与已有独立 ReverseThings 调查继续作为非关键路径（不发新 PR/issue，无新 spend）。

**给 Neon 的本机只读取证要求（此次可做，不触发 agy 新 Run）：** 定位 THEB-49 已保留的单个 sanitized forensics JSON；读 schema、run/attempt correlation、记录生成时间、binary identity/hash（如果已有）、argc/参数名及安全值、exit/status/duration、三流 capture 字节计数、truncate/collector error/retention 状态。只记录非敏感摘要及文件 digest；不传原始 args、环境值、prompt、token、日志正文。关联已存在 daemon log 中同一 run 的启动/结束、preflight、cwd/TMPDIR 存在性与权限、配置文件存在性/权限、PATH/HOME 一致性布尔量、磁盘/配额、OS/arch、binary provenance（不读取/输出密钥，不扩大范围）。与上游 1.5.22/1.5.23 时间线核对。若原始证据不足，标 NOT_VERIFIED；不要为了生成更漂亮日志再调用失败的生产路线。若需未来实验，单独建议最小 one-variable 对照（直接 print/daemon argv、工作目录、配置/环境、参数/日志路径），必须隔离且另行批准。

## 3. N5：新的混路直接反证

已直接读回历史 `01a23c32-c412-7803-9357-7c10e29e715e` 和 `01a23c75-73f4-7bd5-b95f-653ef7a9d12a` 两个 Run，usage 同时为 omp/codex/gpt-6.2-sol 与 omp/group/free-glm。最新 THEB-47 `01a2401c-e782-730a-8fa2-46017eaf0870` 同样报告这两条模型记录。证明混路现象继续存在，不证明具体 fallback 机制或顺序。Neon 本机报告 Sol custom_args=[] 与其他角色 strict 不同，是高可信配置缺口；当前连接不能直接读 agents.json。必须核对实际应用的 strict 文件、有效 route、启动参数、fallback 禁用是否生效；即使只有一个 usage model label，也不自动证明 upstream attribution。

冻结 DAG 的 Tier-1 包 THEB-40/41/42 仍要求独立作者、实际模型/供应商与独立 clean evidence（Tier-1 gateway alias 需 W0 disclosure）；Tier-2 THEB-39/43/44/45 fail closed。不要用 Reviewer 名字、provider alias 或同一 harness 代替归因。不要自动扩大历史 waiver。Sol 是新 deck 作者，直接 Codex 若仍为同 effective family，也不能自动作为该 deck 独立终审；对 Composer/DeepSeek authored 产品代码可另行核验独立性。Neon 是 Option E 提案作者，不应单独验证自己设计的替代门禁；可作为对其他作者工作的一条独立路线，但必须证实实际能力、模型身份、证据独立性及额度。N5 资格是 role × scope × actual run，不是全局模型标签。

建议先核验已有直连 Codex/其他合格路线的 auth、实际模型、provider、quota/overage、clean scratch 和独立 scope；单次小样本只读资格（待授权），时限为上限非成功保证。如果无合格 reviewer，暂不开始需 Tier-2 的不可接受工作；可在满足共同 N7 等价与 Tier-1 独立资格后先推进独立常规包，保留安全包阻塞。禁止无授权新消费、自动豁免或更换配置。

## 4. Workspace 纠偏与环境优先级

Neon 报告的 ~8.6GB 历史、~9.2GB 逃逸、8.2GB 托管占用、5 个疑似孤儿进程、旧 Shirone dirty worktree 是现场问题而非本轮远端独立验证事实。先核对 df/quota 与目录所在 filesystem、inode、活动进程 cwd/PGID、关联任务、是否有 unpushed commits/dirty/untracked、是否保存 forensic evidence；只在 Owner 授权后归档/清理已证明可回收资产，禁止对旧工作树强制 reset/clean 或广泛 kill。活进程不叫僵尸（需要状态证明），结束进程不必然释放磁盘配额；确认删除后 EDQUOT 真正消失。TMPDIR 相对目录与 PGID finally 是工程约定，不是 OS sandbox；必要最小路径/权限边界需独立验证。GC TTL/模式调整会影响同 daemon 其他项目，需核验准确版本的参数/语义、保护 in-progress/未恢复 evidence，另行授权；不能以全局配置重启为默认 Phase 0。最新 THEB-47 已报告用独立 full clone 成功复跑，说明 EDQUOT 可能可通过合格 scratch 绕开，不能绝对宣称所有开发已被磁盘硬阻塞。

## 5. 必须由 Neon 回答的差分

1. 确认 agy 升级前故障证据，修订 04/05/11 中时间线及排除性陈述；本机取证 JSON 给出最小脱敏证据摘要。
2. 说明当前 Sol 混路第三次证据的含义；从日志证明 fallback 与 missing strict 的因果，或降级为 hypothesis。
3. 核实 Track A 的独立复审 route receipt 与最新 8/8 threads/CI；不要以历史错误替代当前事实。
4. 明确哪些 terminal wakeups 有效、哪次只是重复协调；能否用现有 native 机制减少同一终态重复触发而保持自动回转？
5. 在不重新消耗 agy、不修改现有配置下，提供有证据的 N5 资格候选和未验证条件。 
