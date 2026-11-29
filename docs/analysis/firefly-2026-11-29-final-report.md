# Firefly 基线与修复审计 — Final Report（2026-11-29）

- **Status:** AWAITING_OWNER_DISCLOSURE_AND_UPSTREAM_MERGE
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Audit carrier:** [Suntory issue #35](https://github.com/markd3ng/Suntory/issues/35)
- **Product baseline:** `CuteLeaf/Firefly` `master @ 5de25c40cf3778451107dd2508e869536dac27ad`
- **Findings register:** [`firefly-2026-11-28-findings-register.md`](firefly-2026-11-28-findings-register.md)
- **Recheck evidence:** [`firefly-2026-11-29-remediation-recheck.md`](firefly-2026-11-29-remediation-recheck.md)
- **Working language:** 中文；公开载体只使用 privacy hardening / defect fix 措辞。

## A. Purpose, inputs, and method

本报告关闭 Issue #35 的 46 项 Firefly 发现：每项都有 disposition，公开修复按关注点拆成十支 PR，安全修复保持本地协调披露，产品决策与延期项显式记录，未被采纳的线索保留否决理由。

输入：

| 输入 | 引用 |
| --- | --- |
| 基线审计与 46 项 finding | `docs/audits/firefly-2026-11-28-baseline-quality-audit.md`；findings register |
| 修复前复核 | `firefly-2026-11-29-remediation-recheck.md`：CONFIRMED 39 / REVISED 4 / REFUTED 1 / RUNTIME 4 |
| 公开修复 PR | `CuteLeaf/Firefly` #738–#747 |
| 本地安全修复 | `ff/security @ 481a1d81`，不公开机制细节 |
| Suntory 跟踪载体 | Issues #39–#50，Project #3 |

方法：

1. 以基线 SHA 逐条复验，原 register 行不改写，修正追加到 §七；载体映射追加到 §八；上游状态追加到 §九。
2. 一个关注点一支 PR；十支公开 PR 均从 `5de25c40cf` 切出，互不依赖；安全轨道不进入公开载体。
3. 每个 PR 在最终 head 上执行 `biome check`（只读）、`pnpm run check`、`astro build --force` 或完整 `pnpm run build`；非平凡逻辑用 `/tmp` 一次性 harness 验证后删除。
4. 自动复审意见先按精确提交核对再处理：有效且同范围的修复，无效或越界的以证据回复并保留给维护者。
5. 公开文档、Issue、Project 与 PR 正文只记录 Finding ID 和阶段；安全细节与披露窗口不在公开载体出现。

## B. Delivered fixes

| 载体 | Finding | Head（最终） | 修复要点 |
| --- | --- | --- | --- |
| [#738](https://github.com/CuteLeaf/Firefly/pull/738) | FF-5、FF-16、FF-33 | `00e5a557` | sitemap/llms 过滤受保护内容；canonical 归一 base；RSS 频道日期改 RFC-822 |
| [#739](https://github.com/CuteLeaf/Firefly/pull/739) | FF-3 | `8c1d5cd4` | `pnpm-workspace.yaml` 对 9 个 `@mermanjs/*` 精确版本加豁免，不放宽全局策略 |
| [#740](https://github.com/CuteLeaf/Firefly/pull/740) | FF-6、FF-12 | `a51ceaa894` | CI 接 `pnpm test:unit`；新增 `date-utils.test.ts`；文档同步命令 |
| [#741](https://github.com/CuteLeaf/Firefly/pull/741) | FF-7、FF-13、FF-28、FF-32 | `fc366524` | 删恒真配置分支；tag 单点 trim/dedup + `Object.create(null)`；设备开关归一化；特殊 pill 独立属性 |
| [#742](https://github.com/CuteLeaf/Firefly/pull/742) | FF-8、FF-15、FF-20、FF-44 | `4fe3e3f2db` | 共用 Navbar Pagefind loader；错误事件统一；`.finally` 派生 rejection 捕获；panzoom `AbortController` |
| [#743](https://github.com/CuteLeaf/Firefly/pull/743) | FF-9、FF-26、FF-27 | `553e9e1f8d` | 下拉状态与可见性对齐；focusout 关闭；button 语义与 `aria-current` |
| [#744](https://github.com/CuteLeaf/Firefly/pull/744) | FF-11、FF-14、FF-29 | `16dffed707` | 小写 NSFW Set；无效日期返回空串；首页 API 错误显式失败；Bilibili 页面级降级 |
| [#745](https://github.com/CuteLeaf/Firefly/pull/745) | FF-18、FF-34、FF-38–FF-43 | `cdac1264b7` | feed 空白折叠保护代码块；new-post YAML 引号；插件顺序；图片/邮件/Mermaid 变换 |
| [#746](https://github.com/CuteLeaf/Firefly/pull/746) | FF-22、FF-25、FF-30、FF-45 | `1cf58649` | 字体字重修正；10 keys × 7 locale；构建依赖下沉；删死脚本与不可达注入 |
| [#747](https://github.com/CuteLeaf/Firefly/pull/747) | FF-17、FF-21、FF-35、FF-37、FF-46 | `4b9a8d4ce4` | 子路径贴图；单次 render；LQIP 全量重算与陈旧写保护；字体字符集；确定性 id |
| 不公开 | FF-1、FF-2、FF-4、FF-10 | `ff/security @ 481a1d81` | 修复完成并本地验证；机制不在公开文档/PR/Issue 记录 |

产品决策/延期：FF-19（feed 代码高亮降级口径）、FF-31（运行时外部请求接受度）、FF-23（语言分包）、FF-24（`public/pio` 体积）未改产品契约。

## C. Verification evidence

| 范围 | 命令 / harness | 结果 |
| --- | --- | --- |
| 全部公开分支 | `corepack pnpm run check` | 0 errors / 0 warnings / 0 hints |
| #742 / #743 / #745 / #747 最终 head | `corepack pnpm exec astro build --force` | 40 pages built，Complete |
| #747 最终 head | `corepack pnpm run build` | 40 pages；Pagefind 18 pages / 5211 words |
| #747 最终 head | `tsx scripts/generate-lqips.ts` | 36/36 images；产物无漂移 |
| #747 最终 head | `/tmp/github-card-check.ts` | 3/3 PASS；稳定 `GC<hash>-<occurrence>` id |
| #745 最终 head | `/tmp/markdown-feed-check.ts` | 3/3 PASS；feed/figure/email 变换符合预期 |
| #744 最终 head | `/tmp/bilibili-check.ts` | PASS；首页 API 错误显式失败 |
| #740 最终 head | `pnpm test:unit` | 6 tests pass |
| 本地安全分支 | `/tmp/sec-check/entry.ts` | 8/8 PASS |
| 改动文件 | `corepack pnpm exec biome check <files>` | 无诊断；不使用 `--write` |

Review-thread 收敛：本轮对 9 个 open thread 逐条回复；7 个已 resolve，2 个保留 open 给维护者：

- #740 VNDB timeout/catch：有效但属既有 external-data 行为，超出 FF-6/12 范围，保留 open。
- #747 运行时 Memos 字形：静态 glob 无法覆盖 API 返回字符，需要产品取舍，保留 open。
- #742 并发 loader、#743 缩进质疑、#745 wiki 阅读量、#747 LQIP 失败保留/重复 id/PlantUML 冲突/并发写回均以精确提交证据回复并 resolve。

各 PR 最新 rollup 仅 `Sourcery review = SUCCESS`；上游 workflow 需维护者批准，`action_required` 不进入 rollup，因此不等价于完整 CI 通过。

## D. Disposition summary

修复前复核等级（CONFIRMED 39 / REVISED 4 / REFUTED 1 / RUNTIME 4）是证据强度，不等于最终 disposition。收敛后：

| Disposition | Count | 说明 |
| --- | ---: | --- |
| FIXED_PUBLIC | 37 | 十支公开 PR 覆盖 |
| FIXED_PRIVATE | 4 | FF-1/2/4/10，本地分支，等待协调披露 |
| DEFERRED_WITH_ISSUE | 4 | FF-19、FF-23、FF-24、FF-31 |
| REFUTED | 1 | FF-36 |
| Total | 46 | 与 register 全量对账 |

## E. Complete disposition register

| ID | Disposition | 载体 |
| --- | --- | --- |
| FF-1 | FIXED_PRIVATE | `ff/security` |
| FF-2 | FIXED_PRIVATE | `ff/security` |
| FF-3 | FIXED_PUBLIC | #739 |
| FF-4 | FIXED_PRIVATE | `ff/security` |
| FF-5 | FIXED_PUBLIC | #738 |
| FF-6 | FIXED_PUBLIC | #740 |
| FF-7 | FIXED_PUBLIC | #741 |
| FF-8 | FIXED_PUBLIC | #742 |
| FF-9 | FIXED_PUBLIC | #743 |
| FF-10 | FIXED_PRIVATE | `ff/security` |
| FF-11 | FIXED_PUBLIC | #744 |
| FF-12 | FIXED_PUBLIC | #740 |
| FF-13 | FIXED_PUBLIC | #741 |
| FF-14 | FIXED_PUBLIC | #744 |
| FF-15 | FIXED_PUBLIC | #742 |
| FF-16 | FIXED_PUBLIC | #738 |
| FF-17 | FIXED_PUBLIC | #747 |
| FF-18 | FIXED_PUBLIC | #745 |
| FF-19 | DEFERRED_WITH_ISSUE | #50，Product Decision |
| FF-20 | FIXED_PUBLIC | #742 |
| FF-21 | FIXED_PUBLIC | #747 |
| FF-22 | FIXED_PUBLIC | #746 |
| FF-23 | DEFERRED_WITH_ISSUE | #48 / #746 |
| FF-24 | DEFERRED_WITH_ISSUE | #48 / #746 |
| FF-25 | FIXED_PUBLIC | #746 |
| FF-26 | FIXED_PUBLIC | #743 |
| FF-27 | FIXED_PUBLIC | #743 |
| FF-28 | FIXED_PUBLIC | #741 |
| FF-29 | FIXED_PUBLIC | #744 |
| FF-30 | FIXED_PUBLIC | #746 |
| FF-31 | DEFERRED_WITH_ISSUE | #50，Product Decision |
| FF-32 | FIXED_PUBLIC | #741 |
| FF-33 | FIXED_PUBLIC | #738 |
| FF-34 | FIXED_PUBLIC | #745 |
| FF-35 | FIXED_PUBLIC | #747 |
| FF-36 | REFUTED | 不进入 PR |
| FF-37 | FIXED_PUBLIC | #747 |
| FF-38 | FIXED_PUBLIC | #745 |
| FF-39 | FIXED_PUBLIC | #745 |
| FF-40 | FIXED_PUBLIC | #745 |
| FF-41 | FIXED_PUBLIC | #745 |
| FF-42 | FIXED_PUBLIC | #745 |
| FF-43 | FIXED_PUBLIC | #745 |
| FF-44 | FIXED_PUBLIC | #742 |
| FF-45 | FIXED_PUBLIC | #746 |
| FF-46 | FIXED_PUBLIC | #747 |

## F. Invalidated, revised, and no-defect outcomes

- FF-36 REFUTED：子路径真实构建后 770/770 字体引用正确带 base，原推断为子串算术错误。
- FF-43 原「字符串子串误转」子主张否决；真实残余为数组/字符串 className 形态未归一，已按 token 修复。
- FF-7 路径与性质修正：缺陷在 `src/pages/[...page].astro`，是不存在的配置项与恒真分支，不是漏插值；修复未新增配置项。
- FF-14、FF-20、FF-28、FF-19、FF-31 均按复核证据限定范围，避免扩大改动。
- FF-3 根因锁定为 pnpm 版本可用期策略 × registry 镜像滞后的交互，非 pnpm 本体或锁文件缺陷。
- register §四保留 10 类否决线索；输出净化器伪影、demo 密码提示、静态部署无需 adapter 等未被提升为 finding。
- 全部安全发现保持本地；公开载体没有出现漏洞机制或披露窗口。

## G. Upstream tracking

| PR | 状态 | 最终 head | 未决线程 | 合并门禁 |
| --- | --- | --- | --- | --- |
| #738 | OPEN, not draft | `00e5a557` | 0/8 | 维护者批准 + workflow |
| #739 | OPEN, not draft | `8c1d5cd4` | 0/0 | 同上 |
| #740 | OPEN, not draft | `a51ceaa894` | 1/2 | 同上 |
| #741 | OPEN, not draft | `fc366524` | 0/3 | 同上 |
| #742 | OPEN, not draft | `4fe3e3f2db` | 0/4 | 同上 |
| #743 | OPEN, not draft | `553e9e1f8d` | 0/4 | 同上 |
| #744 | OPEN, not draft | `16dffed707` | 0/1 | 同上 |
| #745 | OPEN, not draft | `cdac1264b7` | 0/4 | 同上 |
| #746 | OPEN, not draft | `1cf58649` | 0/0 | 同上 |
| #747 | OPEN, not draft | `4b9a8d4ce4` | 1/5 | 同上 |

十支 PR 均 `MERGEABLE`、未合并、未关闭。Suntory issues #39–#50 已挂接 Project #3；阶段评论为脱敏文本；Project 状态 #39–#49 为 `In Progress`，#50 为 `Todo`。未执行合并，因为上游要求维护者批准 workflow，且 rollup 不是完整 CI 证明。

## H. Remaining uncertainty

- 披露：FF-1/2/4/10 等待 Owner 批准协调披露；披露窗口不在本报告中记录。
- 合并：十支 PR 等待上游维护者批准与 workflow；本轮不作 force-merge。
- 两个 open review thread 需要维护者决定范围/产品取舍，已回复未 resolve。
- FF-19/31 的产品契约决策、FF-23/24 的延期理由已记录，未擅自改变输出契约或内容资产。
- 动态验证由逐分支 harness 与构建承担；未在每支 PR 上重跑完整浏览器矩阵。输出净化器伪影不进入证据。
