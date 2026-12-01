# Owner Decision Readiness Report — ICR-OD-05 / ICR-OD-08 / ICR-OD-10

## ICR-OD-05 Attachment Containment — 就绪

- Brief 已发布（THEB-21 run completed 2026-12-01T11:52Z；checkpoint #15/7310258563）；状态 todo = 无 Owner 裁决。
- 证据充分性：**充分**。双 gate 实证（SP-02-EVID `d62fbe56…`、SP-10-EVID `617e11b9…` 均独立复审接受）覆盖：C1 无任何附件发布路径（outside_artifact_copied=0）、越界/绝对/百分号编码引用被原样渲染不拒绝（OUT-0369/0371/0373）、合法 contained bundle 符号链接被整体拒绝（OUT-0368）、legacy gallery 整树硬拒无 per-entry 隔离（OUT-0361）。选项 A/B/C 的证据侧差异已可判定。
- 结论：**Owner 可直接裁决**，无需补充实验。

## ICR-OD-08 Incremental Build — 未就绪

- Brief 未产生（THEB-22：0 runs / 0 comments，blocked_by THEB-12）。
- 断链：SP-07-INCR 从未运行（被 SP-07-BASE FAIL 级联饿死）；SP-07-BASE 自身被 RC-01（taxonomy 回落缺失）阻塞。
- 唯一已有的增量相关证据：SP-07-BASE 的 OUT-0425/0426 保持 CANDIDATE（ICR-OD-08 未决，语义正确保留）。
- 结论：**证据不足，不得要求 Owner 现在裁决**。最小补充路径（已纳入 Remediation Plan 触发链）：新候选修复 RC-01 → 重跑 SP-07-BASE 至 GATE_ACCEPTANCE → 自动释放 SP-07-INCR（E060 依赖，禁止绕过 SP-07-BASE Gate）→ THEB-22 Brief → 再请 Owner 裁决。
- 红线重申：ICR-OD-08 裁决不得改变"BASE 从不依赖 ICR-OD-08"（E060）与"增量候选不得预判为产品政策"的冻结约束。

## ICR-OD-10 Router Architecture — 部分就绪（Path A 可裁决，Path B 不可）

- Brief 已发布（THEB-23 run completed 11:23Z；checkpoint #15/7309543261）；状态 todo = 无 Owner 裁决。
- 关键事实核验：**C3 未运行四种 Router 实现**。C3 对 4 组元数据变体各跑了一次同一候选 C1（native MPA）；FX-ROUTER-A/B/C/D 四 fixture 逐字节相同（仅 title 标签与 fixture.json 的 `router_variant` 元数据不同，且该字段为 harness metadata、无任何冻结组件消费）；冻结语料无 A/B/C/D→(a)–(d) 机制绑定（记 NOT_DEFINED）；C1 tarball 39 文件内无 Swup/ClientRouter/View Transitions；四变体派生输出逐字节相同（tree `516008c8…`，Executor 与 Reviewer 独立复核一致）。C3 交付为 EVIDENCE_ACCEPTANCE（诚实记录定义缺口），**不构成四方案比较证据**。
- 就绪判定：
  - Path A（defer → 方案 (a)）：**可裁决**。SP-09-EVID 证明 C1 为纯 MPA 且 (a) 类方案的最小实验面已执行，缺陷清单明确（A-03..B-04）。
  - Path B（四方案比较后选择）：**不可裁决**。需先由 Owner 冻结 A/B/C/D→机制绑定，再授权四个候选 router 实现（超出 C3 与 AUTH-06 授权范围），完成真实比较后回到本 Brief。
- 不强制 Owner 在 Path B 证据不足下选择；Brief 的 Path A/B 结构已给出合规出口。
