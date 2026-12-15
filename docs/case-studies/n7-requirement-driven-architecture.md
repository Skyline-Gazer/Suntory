# 工程架构案例：先验证需求，再设计恢复机制

日期：2026-12-04。类型：Suntory 产品工程与 Multica 多智能体协作的历史案例。本目录独立于当前产品行为文档；只记录当时的证据、设计教训与未验证假设。本案例不是规则来源。新增的六项工程纪律只在根目录 [AGENTS.md](../AGENTS.md) 维护；其补充而不替代现有授权及 [质量门禁](../rules/quality.md)、[安全红线](../rules/safety.md)。本案例不授予任何执行权限。

## 1. 从任务接管问题到全局阻塞

Suntory 采用多个执行者并行开发，希望通过独立复审及自动交接减少维护者的人工中转。原规划 N7 是项目内部治理条款号，意为“恢复所有权、隔离尝试分支和拒绝过期写入者”：若中断的执行者状态不明而另一人接手，二者可能同时写入成果或报告完成。原合同采用独立尝试分支、执行代次（epoch，每次接管的递增编号）、租约（lease，限时有效的执行授权）、恢复记录、唯一正式交付主体及过期结果拒绝。参见[冻结规划第 6 节](https://github.com/Skyline-Gazer/Suntory/blob/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md#L144-L186)。

LOCKFIX 是 Multica 任务 THEB-38 的简称，指共享本地恢复记录的并发写入修复专项，不是 N7 本身或产品运行时功能。[Neon 独立审计历史快照](https://github.com/Skyline-Gazer/Suntory/tree/c040c084a49347e4a020b8f1f976f5b076f72a21/docs/reports/2026-12-04-neon-independent-audit) 记录 143 次智能体运行（Run）中 107 次属于非编码角色（74.8%，仅次数占比，不等于费用或算力占比）。LOCKFIX 多轮修订未正式验收；对候选主题固定基线 39 个主题文件的静态检查未发现旧锁直接引用。W1–W3（冻结规划中的第一批产品修复、集成打包和安装包资格验证阶段）在答辩快照中仍无产品任务运行。这表明恢复治理成为产品放行障碍，不证明所有研究无价值或单智能体必然更快。

## 2. 共同失误：把未经确认的可用性要求当成前提

ChatGPT 与 Neon 反复研究如何安全自动接管中断任务。ChatGPT 要求证明替代设计与原安全目标等价；Neon 随后提出受保护的权威账本、独立身份和授权绑定。参见[反方复审](https://github.com/Skyline-Gazer/Suntory/tree/88cf3ade70184108ee05dadcb3862c02b1121f94/docs/reports/2026-12-04-neon-audit-counterreview)和[第二轮答辩](https://github.com/Skyline-Gazer/Suntory/blob/9433e49a6b39814d749ad7f43eff41c88d8f301a/docs/reports/2026-12-04-neon-independent-audit-rebuttal-r2/00_Rebuttal_Round2.md)。双方未先确认维护者是否需要每个任务持续运行，因而可能把复杂度从文件锁转移到另一套治理系统。

讨论还使用未及时解释的 N7、epoch、lease、CAS（compare-and-swap，比较预期旧值后原子更新）和 Promoter（具有正式代码交付权限的主体）。维护者须先询问这些名称的含义才能审查需求。这是架构沟通与需求分析的失误，而非维护者必须掌握内部代号。

## 3. 维护者改变需求

维护者提出不存在完美的工程循环，大型项目需要冗余接受局部失败：额度不足则阻塞、报告并等待裁决；普通异常尝试修复；独立任务继续；不默认自动更换执行者，也不新增专门仲裁智能体。原始观点见[固定讨论记录](https://github.com/Skyline-Gazer/Suntory/blob/c558ad64c4fb44f76965485150f7b14f2360bee7/docs/reports/2026-12-04-neon-audit-counterreview/04_Owner_Discussion_and_Design_Premise.md)。改变的是可用性目标，不是质量目标。

旧方案面对不确定的旧执行者，需要解决自动接管的多写者问题；允许该任务暂停后，部分并发场景不再由默认路径产生。这是通过需求裁剪减少复杂度，而非降低安全要求。双方随后形成[轻量自动编排加维护者授权交付的共识](https://github.com/Skyline-Gazer/Suntory/blob/57267545ccde2abac77c8e78e00016101c59115b/docs/reports/2026-12-04-neon-owner-premise-reconciliation/00_Design_Premise_Reconciliation.md)。该方案尚未实测，不是现行治理合同。

## 4. 仍需处理的技术边界

Split-brain（脑裂）在这里是相互冲突的任务权威视图的类比，并非声称 Multica 是实现共识协议的分布式存储系统。Witness（见证者）可以协助仲裁，但裁决不能阻止仍有权限的旧进程写入；重新指派时的实际停止或写入隔离仍须证明。文件不重叠也不等于语义独立，共用额度、磁盘、运行环境或接口仍可能产生共同故障。实际保留与裁剪的候选机制见上述共识报告；现行要求以正式批准的治理合同、AGENTS.md 及既有质量/安全规则为准。

## 5. 质量问题与架构经验

历史 LOCKFIX 曾出现 44/44 自测通过后仍发现实质缺陷，说明测试数量并不等于需求覆盖或独立验收。多智能体的上下文差异会放大未经澄清的需求。维护者因此选择测试驱动开发（Test-driven Development，TDD）作为共同方法，使需求能够通过测试表达并供独立复审。具体强制规则只维护于 [AGENTS.md](../AGENTS.md)，不在本案例复制。测试不能证明需求本身完整。

本案例可复用的架构教训是：先验证问题前提和需求，再选择设计，最后验证实现；先问哪些失败可以接受、哪些必须隔离、哪些真实依赖不能删除。不要把设计者推断升级成需求，也不要为避免所有理论中断而引入无必要的机制。面向故障设计，而非追求永不中断的工程循环。

## 6. 证据边界与后续观察

新方案尚待实施与验证。后续观察实际工作包是否在局部故障下继续交付、是否降低人工中转和返工、是否具备可信独立验收；不预先宣称节约比例或吞吐提升。维护者拥有全局止损决定权。本案例不改变任何已冻结条款，不授权停派、关闭或合并拉取请求（Pull Request，PR）、修改权限或配置、清理主机或启动任务。
