# 05 — 执行、交接与异常恢复

## 1. 工作包交付循环

1. GC 读当前授权（含独立复核 Owner HOLD 权威记录）与 DoR；确认唯一写入所有权、实际 run/queue、依赖和精确基线。将动态分配与读回记录写入外部追加式派发回执（不修改已冻结 SPEC/ACCEPTANCE 文件）后，从唯一已核验的入口启动一次 C；确认实际 Run ID 或明确未启动。**若启动回执丢失或 Run ID 暂未可见，严禁盲目重试**：GC 须在观察窗口后重新读回 active/queued runs、timeline 与当前 assignment 收敛确认；仅在证实未启动且仍具单一协调人所有权时执行一次有界重试；若仍无法确认是否已启动，必须将受影响 WP 标为 `BLOCKED` / `NOT_VERIFIED` 以防重复执行。
2. C 接收唯一 contract pointer + WP-ID + 授权 + baseline/target + dependency receipts + working directory/ownership。自查合同、环境和写权限后编制内部 PLAN；普通 PLAN 不需要额外外部审批。
3. C 自主安排内部人员/模型、TDD、实现、回归、PR、CI、Bot remediation、QC；在原授权范围内连续修复，不等 GC 重新发包。内部写入冲突由 C 自行管理。使用现有候选 PR/branch，禁止为了清空 Review 历史换 PR。只有明确授权才切换。
4. C 提交 G1/G2 所需实际证据和候选 checkpoint，声明代码写入停止并保存可恢复 Session/worktree，转交独立 QA。若仍有真实 bot/CI 修复，原则上留在 in_progress；可并行的 QA 仅对固定快照，不表示已交付。
5. QA 以章 04 验收。REJECT 附 criterion-bound 缺陷清单，原 WP 原分包恢复上下文，C 自主迭代；不新增缺陷级 Multica Task，不要求业主逐项批准。若旧 Session 无法恢复，从 durable checkpoint 续作并报告，不声称无损复用。
6. QA ACCEPT 后 GC 验证全部准入及实际授权，完成适用 G4/G5、收敛、收尾。下一可用 WP 按依赖真实释放，无需等待全项目报告。

## 2. 工作包级交接协议

最小交接记录：WP-ID、contract SHA、authority ref、当前责任 Harness/Agent ID、Run/session id（实际可获得）、base/head/target、working directory 或受控 ref、所有权/停止状态、PR/CI/evidence、未完成要求及下一动作、风险/资源例外、时间戳。消息/状态更新与执行启动必须区分。GC/QA 不应依靠 “已派发” 自报；核验接收方实际 Run 及输出。一次交接使用唯一逻辑身份（WP-ID + contract revision + transition + candidate/attempt identity），实际去重仍依靠当前平台已验证的控制与串行所有权，不能仅凭键字符串宣称原子性。

## 3. 异常分类及处理

| 事件 | 自主处理 | 升级条件 |
| --- | --- | --- |
| 常规实现缺陷、CI、bot、内部 QC | C 自主修复并重验 | 重复无进展、超出冻结 scope 或真实外部不可用 |
| QA 拒收 | 原 C 对相同合同修复 | 发现真实合同矛盾或外部条件缺失 |
| Runtime 中断/模型额度 | 保存 remote checkpoint、保留证据，尝试已授权且实际可用路线；内部选择由 C 自定 | 承包者无法继续/预算权限需变更 |
| 共享文件/接口/资源冲突 | C 停止冲突写入，GC 协调 | 合同变更或改派需实际授权 |
| 状态流转/意外启动 | GC 读回真实 run/queue/ref，停冲突写入，修复缺失的合法转换 | 无可信去重/安全写路径 |
| 安全/数据或未授权操作 | 在已有权限内隔离、保存证据、报告 | 实质安全/不可逆风险立即升级 |
| Provider policy refusal | 停止被拒操作，记录真实原因 | 不通过换模型/提示规避拒绝；合规任务另行按授权评估 |

不默认设固定 Subagent 数量、固定内部修复次数或新的外层重试 Agent。重复问题应依据实际进展、失败指纹、预算及有效证据选择 bounded recovery：若同一根因反复且无新证据，保存 checkpoint，明确下一种可行修正或报告阻塞。GC 仅处理跨包/不可恢复/超授权问题；不重复资格评估或全量 Bootstrap。

## 4. 接管与恢复安全

- 停止/隔离旧 writer 是接管必要条件；核对 active/queued runs、实际进程/worktree/branch、remote head、未提交内容和锁。单次空 active_task 不能证明旧运行不再写入；有未知情况时只停受影响范围。严禁 force push、覆盖未保存成果或假定取消后一定无写入。
- 依据现行 AGENTS.md，跨 Harness 外部改派需 Owner 授权或另行显式批准的有界委托。作为 OD-V3-02 批准的设计选项（**仅批准设计，不激活任何实际 Roster、供应商切换、额外支出或改派权限**），未来若存在单独批准的 Owner Fallback Roster 与委托记录（逐角色明确 Harness、真实独立额度池、资质、写权限/范围、成本包络、触发条件、有效期/撤销条件），GC 可在同时满足以下条件时执行单次串行改派：(a) 存在已证实的外部供应商额度耗尽、故障或授权恢复条件；(b) 已完成远端 checkpoint 并保全既有候选、审查与有效测试；(c) 已核验旧 writer 静默或可强制隔离（单靠空 `active_task` 不足），且无冲突活跃 Run；(d) 目标 Harness 属于真正独立的可用额度池（禁止同耗尽池 fallback）且维持独立 QA 角色隔离；(e) 绑定同一 WP、同一冻结合同 SHA 与当前 checkpoint，并回读实际新 assignment/Run ID。若静默性、资质、额度、权限不明或无合格路线，必须阻塞受影响 WP 并升级 Owner，不影响其他独立包。C 内部自行切换允许的模型/Subagent 不属于外部承包者改派。
- QA 与 C 不共享候选写权限；QA 用不可变快照/只读访问与独立工具权限。真实可写 shell 或 MCP 若不能隔离，明确风险并采取受控外部 QA 路线。技能指令本身不是权限控制。
- 上游阻塞只暂停有真实硬依赖的工作，其他 WP 继续；可复验的独立证据保留。无需每次重新通知 Owner 才能继续已授权工作。

## 5. Standalone 模式

如果原生调度故障导致已授权工作无法继续，可在现有明确授权/接管规则下切换直接 Harness 执行；不得同时保留 Multica 与 standalone 两个活跃 writer。同一 WP/Issue/PR/合同/验收规范保持不变。直接执行仍必须由独立 QA 验收并完成真实收敛；切换执行方式不是绕过质量门。
