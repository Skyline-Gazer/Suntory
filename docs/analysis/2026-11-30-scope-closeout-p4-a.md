# P4-A — Final Product Scope Reconciliation（2026-11-30）

- **Status: P4_A_REVIEW_READY**
- 分支：`research/scope-closeout-p4-a`（独立 worktree，自 `422cf31e7aa0b4d5dda851062f13c31a34928b59` 派生，docs-only）
- 独占报告：`docs/analysis/2026-11-30-scope-closeout-p4-a.md`
- 独占证据：`docs/evidence/2026-11-30-scope-closeout-p4-a/`
- 任务性质：仅做 P1/P2/P3 冻结交付的最终产品范围统一（reconciliation）；不改写冻结文件、不实施、不执行 TODO/PoC/SPEC、不改产品代码、不动 Issue/Project。

## 1. 固定输入（冻结绑定）

| 输入 | SHA / Comment | 角色 |
|---|---|---|
| P1（权威） | `a4d32fbb38ef3912e0ba699d801bb1c8aa32f225`（Freeze #3 7279694960） | Feature Scope / 20 Delta / Trim Impact 权威 |
| P2 | `b9f1d003f7cb9b44c2b26bace13abcc5592f423a`（Freeze #15 comment 7279776008） | 安全/架构/PoC 收口 + binding errata |
| P3 | `6185a544d21481a48a83f7d33ac9fec4012d0236`（Freeze #4 comment 7279996046） | 上游 Issue/PR 重映射 + binding errata |
| Owner Decision | #3 comment `7273847004` | 58/15/8/1 + TRIM-TODO-01..07 |
| Base | `422cf31e7aa0b4d5dda851062f13c31a34928b59` | Product Trim Proposal |

P2 optional-activation-register.tsv 冻结文件实测 SHA-256 = `232e816b…c5262ce`，与 P3 登记一致；P2 accepted SHA 由本轮绑定为 `b9f1d003`（P3 冻结时 `PENDING_P4_BINDING` 槽位闭合）。完整来源见 `source-manifest.tsv`（21 条）。

## 2. 统一统计（不变量成立）

| 分类 | 数量 | 说明 |
|---|---:|---|
| KEEP（产品功能） | 58 | 能力保留；不等于强制默认启用外部服务 |
| OPTIONAL | 15 | 默认关；激活模式/成本/门禁/两态验收逐项记录 |
| REMOVE | 8 | F-34, F-48, F-50, F-60, F-61, F-62, F-63, F-70 |
| DOC_ONLY | 1 | F-73 |
| DEFER / UNDECIDED | 0 | — |
| **合计** | **82** | 81 产品 + 1 DOC_ONLY |

## 3. 跨任务一致性核验（实测）

| 核验 | 结果 |
|---|---|
| P1 final-feature-decision-matrix 82/82 IDs 完整唯一 | PASS |
| P2 feature-scope-reconciliation 82/82 owner_decision 与 P1 一致（`KEEP_DOC_ONLY` 归一为 DOC_ONLY） | PASS（82/82 MATCH） |
| P3 upstream-scope-delta 20/20 Delta（ID + owner_scope）与 P1 一致 | PASS（20/20 MATCH） |
| P2 removal-feature-register = 8 REMOVE 集 | PASS |
| P2/P3 optional-activation-register = 15 OPTIONAL 集 | PASS |
| P3 ADOPTION_CANDIDATE 修正表达式交叉核验（E-P4A-08；最终 executable filter 归 P4-C） | 36 普通 + 2 split（#641、#32）= 38 |

## 4. 交付物

| 文件 | 行×列 | 内容 |
|---|---|---|
| `final-feature-scope.tsv` | 82×23 | P1 权威 20 列 + p2_consistency / p3_delta_consistency / p4_unified_note |
| `final-owner-delta.tsv` | 20×13 | 20 项 Delta（方向不变），downstream_scope 统一改写 |
| `integrated-trim-impact.tsv` | 82×26 | P1 trim impact 25 列 + p4_unified_note；F-55 激活形态统一 |
| `optional-activation-register.tsv` | 15×19 | 激活分类/模式、默认关、禁用行为、负向断言（NEG-OPT-F-xx）、独占增量成本、共享成本、共享资源保留（shared_resource_preserved）、成本核验状态（cost_verification=NOT_MEASURED）、启用门禁、两态证据、来源 |
| `removal-shared-dependency-register.tsv` | 8×14 | 独占删除边界、共享依赖保护、absence 断言、legacy fail-closed、SEC 义务 |
| `errata-disposition.tsv` | 10×7 | E-P4A-01..10 处置 |
| `source-manifest.tsv` | 21×5 | 来源与回读方法 |
| `verify.py` / `validation.json` | 44 项检查 | 全部 PASS，status=P4_A_REVIEW_READY |
| `SHA256SUMS` | 10 条 | 证据完整性 |
| `build_deliverables.py` | — | 可复现生成脚本（正确逻辑，无 P3 陈旧逻辑；最终可复现集成生成/变换由 P4-C 收口，见 E-P4A-07） |

## 5. 统一裁决（逐项）

1. **F-55 激活模式（E-P4A-03）**：P1 记录全站配置默认关，P2/P3 记录内容驱动（"explicit enable; content-driven"）。统一为 **OPEN 未批准配置形态**（两个候选并存记录，不裁决任一）；保持默认关、启用/禁用两态验收（禁用无 /vndb/ 路由/构建抓取/外部请求/封面产物）、启用前 SEC-R11-02 路径穿越修复门禁。激活登记归属 **P2-NEW-OD-04**（逐功能激活登记），不关联 ICR-OD-17（Identity and Storage Model）；P2-NEW-OD-04 维持 UNAPPROVED。
2. **F-44/F-57/F-71（E-P4A-06）**：SEC-R11-11 旧措辞 "Analytics/comments remain OPTIONAL" 不覆盖 Owner Decision。F-44/F-57 KEEP，评论提供方默认 none/关闭（零请求/零 DOM/零全局脚本；默认 none 不是 OPTIONAL 分类）；F-71 OPTIONAL 默认关，关闭零脚本/零请求，SEC-R11-07 SRI/pin 义务保留。SEC-R11-06 仅映射 F-48/F-70；F-44 的历史 SEC-06 缩写关联不是已确认缺陷（E-P4A-02）。
3. **F-40**：OPTIONAL 保持；仅本地渲染，外部渲染服务 FORBIDDEN；TRIM-TODO-01 研究后本地成本过高可延期交付，分类不变。
4. **F-82**：KEEP；allPostMeta 能力与文档义务保留；ICR-OD-07（索引合并/接口/兼容性）未批准，不预设删除能力。
5. **F-29**：KEEP；页面过渡与容器生命周期能力保留；Swup/ClientRouter 实现等待 ICR-OD-10（未批准）。
6. **P1 的 P3 职责表述（E-P4A-01）**：P1 报告/TODO register/Delta 中把 P3 当作 UI/UX/视觉/absence 验收阶段的表述，统一改写为"归下游实现验收"；P3 职责限定为上游 Issue/PR 范围重映射。冻结 P1 原文不改写。
7. **TRIM-TODO-01..07**：全部保持 OPEN（研究候选，不执行；P1 register 中的 "P2（架构/SPEC 前）/P3（视觉/UI）" 阶段标注按 E-P4A-01 理解为研究归属阶段建议，不是 P3 的验收职责）。

## 6. P2 binding errata 承接（E-P4A-04/05/06）

- **Q-PKG/AUTH-04**：集成口径 = 非升级门禁使用 C1-only readiness，SP-08 使用 C2；授权（AUTH-*）与实际制品可用性分离。dependency graph/mapping 的执行前调和归执行计划（本轮不执行 PoC，无授权）。
- **E44/E45（SP-02/SP-10 → ICR-OD-05-EVIDENCE）**：记录为已执行候选探针，非最终 PASS；执行/证据节点与已接受门禁节点分离，避免与 OD-05 循环终验；归执行计划。
- **112 residuals / 16 E1/E2**：全量承接，处置 ≠ 关闭；无任何 SEC 关闭；OD-01/ICR-OD-11 与 Q-SP 仍是安全断言阻塞项；AUTH-01..06/08 NOT_AUTHORIZED、AUTH-07 DEFERRED；legacy 基础 fail-closed 策略未批准（P2-NEW-OD-01/02 候选）。

## 7. REMOVE 独占删除与共享依赖保护（8/8 核验）

| Feature | 独占删除边界 | 关键共享保护 |
|---|---|---|
| F-34 文章加密 | password/encrypted schema、解密运行时、密文缓存、加密演示 | draft/private/noindex/invalid/unknown 语义与全部公开导出谓词保留；**legacy fail-closed 强制**（合成 fixtures 入最小 PoC；G-P11-66b 必须执行；66a DEFERRED）；不自动公开/解密/降级 |
| F-48 动态/Memos | /dynamic/**、Dynamic*、dynamicConfig、Memos fetch/innerHTML、marked 适配器（SD-01 RETIRE） | sanitize-html 仅 feed 保留（SD-02）；F-82 与其他合法 JSON 接口保留 |
| F-50 相册/加密相册 | /gallery/**、AlbumCard/PhotoCard、galleryConfig、manifest、public/gallery/**（含 encrypted-test） | sharp/astro:assets（SD-03）、Fancybox 文章灯箱（SD-05/F-65）、OG 输入保留；加密相册资产 quarantine/排除（P2-NEW-OD-02 候选） |
| F-60 樱花 | 仅樱花独占：SakuraEffect.astro、sakura.worker.ts、types/sakura-worker.ts、effectsConfig SakuraConfig 字段、sakuraSwitchable/sakuraEnabled、sakura.png | F-25 backgroundWallpaper、F-66 transition.css/onload animation、全局 prefers-reduced-motion、siteConfig.allowMotion 保留 |
| F-61 Live2D | l2d-widget（SD-04 RETIRE）、Live2DWidget、pioConfig live2d、/pio/live2d 资产 | Layout/首屏/导航保留；无 CDN/模型请求；G-P11-40/45 许可记录 |
| F-62 Spine | Spine 运行时、SpineModel、spineModelConfig、/pio/spine 资产 | 同上；无模型请求 |
| F-63 音乐 | MusicManager/MusicPlayer/FloatingLyrics、musicConfig、public/assets/music、Meting | Layout 保留；SEC-R11-07 SRI/pin 归 F-71 不关闭；无随机 DOM id 进确定性产物 |
| F-70 动态 JSON API | /api/dynamic.json 端点及缓存残留 | F-82 与其他合法 JSON 接口保留 |

全部 8 项状态 = REMOVAL_PENDING（未执行）；absence 为下游负向回归，不构成安全验收；不得以"计划删除"关闭任何 SEC。

## 8. Errata disposition（E-P4A-01..10，详见 errata-disposition.tsv）

| ID | 摘要 | 状态 |
|---|---|---|
| E-P4A-01 | P1 将 P3 当作 UI/UX 验收阶段 | RESOLVED_IN_P4A |
| E-P4A-02 | F-44 SEC-06 历史关联 ≠ SEC-R11-06 | RESOLVED_IN_P4A |
| E-P4A-03 | F-55 激活模式跨任务差异 | RESOLVED_IN_P4A（形状决策 OPEN） |
| E-P4A-04 | Q-PKG 通用 gate_prerequisite 仍列 AUTH-04 | RECORDED_RULE（执行计划调和 OPEN） |
| E-P4A-05 | E44/E45 探针 ≠ 最终 PASS | RECORDED_RULE（执行计划调和 OPEN） |
| E-P4A-06 | SEC-R11-11 旧 OPTIONAL 措辞 | RESOLVED_IN_P4A |
| E-P4A-07 | P3 generator 陈旧逻辑（P4-E-P3-01） | PENDING_P4_C（P4-A 集成层已按正确逻辑生成；最终可复现集成生成归 P4-C） |
| E-P4A-08 | P3 ADOPTION_CANDIDATE 可执行过滤器（P4-E-P3-02） | CROSS_CHECK_ONLY（本轮仅筛选计数交叉核验 36+2=38；最终 executable filter 归 P4-C） |
| E-P4A-09 | P3 direct-defect 过度声明（P4-E-P3-03） | OPEN_TARGETED_REVISION |
| E-P4A-10 | 112 residuals 处置 ≠ 关闭 | RECORDED（持续约束） |
最终 micro-correction（A-F1/A-F2/A-F3，2026-11-30 复审）：F-55 激活登记改挂 P2-NEW-OD-04（不关联 ICR-OD-17）；恢复 P3 的 shared_resource_preserved 覆盖全部 15 项 OPTIONAL，区分共享资源/成本与独占增量成本，未实测成本标注 cost_verification=NOT_MEASURED；P2/P3 Freeze 的 Issue 引用修正为 #15/#4；E-P4A-07 → PENDING_P4_C，E-P4A-08 → CROSS_CHECK_ONLY（最终 executable filter 由 P4-C 收口）。

## 9. 已执行验证

- `build_deliverables.py` → `verify.py` 44/44 PASS（validation.json `status=P4_A_REVIEW_READY`，无自引用 SHA，历史回读与当前交付分离）。
- `git diff --name-only 422cf31e..HEAD`：仅本报告与 `docs/evidence/2026-11-30-scope-closeout-p4-a/`。
- 远端 SHA 回读：见交付回复。

## 10. 未验证项

- 本任务为 docs-only 静态统一；无运行时/浏览器/行为验证；OPTIONAL 两态、REMOVE absence、Shared PoC、SPEC/Gate B 均未执行。
- 全部 SEC（35 条）与 RH 保持 OPEN；任何 OD/ICR-OD（含 ICR-OD-07/10/17、P2-NEW-OD-01..04）未批准。
- P4-E-P3-03 的逐记录降级与统计重算归定向证据修订轮（本轮未重算 70 条暂计数）。
- AUTH-01..06/08 未授权；无 PoC/C0/C1/C2/C3/SP-07-INCR/发布验证。

## 11. STOP

**P4_A_REVIEW_READY。STOP。** 不 merge、不实施、不执行 TODO/PoC/SPEC、不改 Issue/Project。等待 Owner/下游评审。
