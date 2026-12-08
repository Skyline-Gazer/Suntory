# 质量门禁

改动只有在验证通过后才算完成。验证命令必须在提交前实际运行并在 PR 中给出结果（证据：命令 + 退出状态/关键输出）。

## 验证矩阵（按改动类型）

| 改动类型 | 必跑 |
| --- | --- |
| 任何 `src/` 代码 | `pnpm check` + `pnpm type-check` + `pnpm exec biome ci ./src` |
| 内容 / frontmatter / Markdown 语法 | 上述 + `pnpm build` |
| 代码块分组 / Markdown 管线 / 代码高亮 | 上述 + `pnpm test:code-groups` |
| 生成常量（lqips / github-cards / icons） | 对应生成命令 + `pnpm build` |
| 配置开关（含关闭态行为） | `pnpm build` + 用 `pnpm preview` 核对关闭态（无残留请求/布局） |
| 构建链 / 部署 / 裁剪脚本 | `pnpm build` 全链 + 检查 `dist/` 裁剪结果 |
| UI / 交互 | `pnpm dev` 或 `pnpm preview` 截图，直接加载与实际站内导航两条路径都要验证（按当前路由架构及原始行为契约） |
| 滚动联动代码 | 移动端视口实测（见 [`../docs/conventions.md`](../docs/conventions.md) 滚动性能约束） |
| 文档变更 | 路径/命令核对（文档里引用的文件必须存在、命令必须在 `package.json` 中）+ `pnpm check:links` |

规则细节：

- `pnpm lint` / `pnpm format` 会写文件，禁止当只读评审检查；只读检查用 `pnpm exec biome ci ./src ./scripts`。
- PR 一律 Conventional Commits，一个关注点一个 PR；UI 改动附截图（含关闭/打开对照）。
- 验证发现失败：先修根因（共享代码处），不绕过调用方；与本改动无关的既有失败——如实报告，不顺手修。
- 声明「已验证」必须附真实输出；未经运行的检查不得写成已通过。
- CI 已生效：`build.yml` / `biome.yml` 在 push 与 PR 到 `main` 时自动运行（issue #7 收口），本地矩阵仍是提交前门禁。

- CodeRabbit、Sourcery、Devin 提供参考意见。提供方缺席、跳过或未批准不单独阻止验收。实质性发现必须有证据支持的处置，并继续满足独立复核、必需 CI 和分支保护；dev 的未结讨论本身不阻塞验收，main 保留讨论结案要求。


## WP 专属质量门与保真验收（强制）

遵循 [AGENTS.md](../AGENTS.md) 的 Mandatory WP-to-quality-gate traceability and product fidelity。以下是既有 DoD / 独立复核的执行要求，不新增独立审批门或 GitHub required check。

每个 WP 在现有任务记录中维护双向追踪：原始需求/行为及固定版本 → Owner 裁决（如有）→ WP → 可观察验收条件 → 质量门 → 具体测试/检查及预期结果 → 精确版本的实际证据。每个适用条件必须有验证，每个门必须能追溯到 WP/条件；共用 CI 可复用，但不得以通用 GREEN 替代专项验收。独立复核须检查覆盖完整性、负向控制、变更前后行为及实际合并树。未验证、跳过和无证据不得记为 PASS。

UI/交互：在原始固定产品基线与候选版本上，对实际受影响的桌面/移动端路由、状态、导航及动画进行对照；按需提供截图、关键帧/录屏、行为断言，验证 fallback、reduced motion 及跨页状态。仅静态截图不足以证明动态行为。实现替换不构成产品变更授权；删除、弱化或 N/A 原断言须逐项证明 Owner 授权或等效替代覆盖。未授权实质回归阻塞受影响验收；非阻塞发现按既有阶段政策处置。

## Pre-Alpha 阶段质量与证据（OD-ALPHA-01..07）

遵循 [Owner 批准的阶段政策](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7501815503) 和 [AGENTS.md](../AGENTS.md)。Pre-Alpha 优先完成当前 SPEC；功能完成后集中收敛仍存非阻塞缺陷，Beta 稳定兼容性、性能、无障碍及安全，正式发布满足适用门禁。不新增审批阶段或独立门禁。

- 保留 TDD。常规行为改动：真实本地 RED→GREEN、精确版本及证据、最终权威云端 GREEN 和独立复核即可；不要求每次常规修复单独运行云端 RED。高风险行为及必要的专项/验收测试保留风险或合同要求的更强云端证据（包括适用的 RED→GREEN）。不得弱化断言或制造历史证据。
- 仅对已实施的 WP-01..04：若独立复核确认当前实际行为、诚实测试与负向控制、最终精确树 CI，则原始历史 RED 日志不可取得不再单独阻塞验收。如实记录不可取得；高风险覆盖或实际行为缺口需定向可复现验证。WP-01 仍须实际渲染文章 JSON-LD 证据。不得豁免实际安全或验收缺陷。复用未受影响证据，不重复整套 QA。
- 按当前 SPEC 与风险记录 FIXED / DEFERRED（关联真实 Issue）/ PLANNED_REMOVAL（关联既有 WP 并确认当前无实质风险）/ INVALID（理由）/ BLOCKING。安全隐私、数据损坏/丢失、必需 CI/构建失败、实质回归、当前验收条件未满足、接口/依赖破坏阻塞受影响交付；未经授权或不安全的分发阻塞相应分发。非关键优化及边缘问题可集中到既有 Issue 或 Alpha Stabilization；机器人级别仅供参考，不得隐藏阻塞。
- dev/main 保留 PR、既有必需 CI 及分支保护；dev 采用宽松基线检查，main 保留严格当前基线和讨论结案（以实际有效规则为准）。实际合并树仍须验证，不得合并已知不兼容的树。依赖、独立验收和发布授权不变。
