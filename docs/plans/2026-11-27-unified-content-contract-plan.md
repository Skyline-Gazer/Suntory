# Unified Theme & Content Implementation Plan Proposal

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按获批的 Unified Theme & Content SPEC 将同一站点内容交给链接和 npm 安装的 Firefly 主题，并验证可迁移、可升级、可回退。

**Architecture:** 暂定 Firefly + Astro 原生 Integration，沿用 Firefly 原路由和运行时。站点直接注册主题的共享 collections，显式传入配置及具名覆盖。保留独立的上游跟踪和同仓 tarball 验证。

**Tech Stack:** Astro 7、Svelte 5、Vite、Zod、npm pack、Pagefind、Playwright、Node。

**Spec:** [Unified Content Architecture SPEC](../specs/2026-11-27-unified-content-architecture-spec.md)（同一文档分支；实施时固定批准版本 SHA）

- **Status:** REVIEW（未记录 Owner 批准）
- **Created:** 2026-11-27
- **Updated:** 2026-11-29（Track B 提案）
- **Baseline:** Firefly `5de25c40cf3778451107dd2508e869536dac27ad`、Shirone `2a91f32510384f7c26dfa5984ab47721a836ecf2`。执行前固定获批文档与实际产品 SHA。
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)

## Track B · 当前实施提案

下方旧计划仅供查阅，固定版本见 [Shirone-only PLAN](https://github.com/markd3ng/Suntory/blob/3e286198d85480909b79e028b3d2767634263ccb/docs/plans/2026-11-27-unified-content-contract-plan.md)。路由、schema 和构建验收以新 SPEC 为准。项目板由 Track C 对齐。每个任务从获批产品基线分支执行，采用先失败的定向回归测试、最小实现、同一测试通过后独立提交。Gate 3/4 前仅有本提案。

### T1 · 冻结保留面与资源（依赖 Owner 授权）

- [ ] 固定保留路由、壳层、互动与静态媒体清单。使用 `src/pages/`、`src/layouts/`、`public/` 生成路由／资产基线，比对 Track A FF-6/FF-8/FF-13/FF-16。落实可发布的默认媒体和来源。
- [ ] 对批准的裁剪点写直达与 Swup 测试，验证保留页面及数据加载。按批准清单调整 `src/config/`、路由和其直接依赖，测量包体和运行时差异。

### T2 · 共享内容契约与迁移（依赖 T1 的保留集合）

**Review:** per-task — 数据迁移与持久 URL

- [ ] 在 `poc/site` 的正式测试接替夹具覆盖 explicit slug、重名、迁移后旧 URL、草稿输出、日期和中文路径。重名用例必须返回冲突双方，不能静默覆盖。输出 `/posts/manual-id/`，物理路径 URL 不输出。
- [ ] `src/firefly-collections.ts` 提供 `defineFireflyCollections(contentRoot?: string)`。独立站负责注册。实现清单式迁移干跑，输出旧 URL → 新 URL、重定向、冲突及漏映射字段。输入文件保持逐文件相同。将迁移应用与回退单独提交审阅。

### T3 · 稳定主题入口与所有权（依赖 T1/T2）

**Review:** per-task — 文件写入边界与并发

- [ ] 用安装包测试读取站点配置、布局透传 head、Footer 同名覆盖、public 碰撞、Markdown/MDX 图与 frontmatter 图。失败输入覆盖两个同目录构建、意外路径和站点重名路由。全量哈希验证站点与依赖字节、模式和文件名。
- [ ] 在 `theme.mjs`、`firefly.config.mjs` 和 `package.json#exports` 实装 `await firefly({ site, overrides })` 及显式入口，避免以 cwd 读取包资产。以受支持的 Vite/Integration 边界解决外部链接解析与依赖归属。限定 public 暂存于站点 cache，记录误配置诊断。

### T4 · 发行验证与回退（依赖 T3）

- [ ] 在同仓 CI 增加 tarball 消费测试。固定 lockfile 与 Node/Astro 版本，测试普通安装、链接、独立安装 dev/build、平台矩阵、同站点两版本切换和依赖清单。逐次检查 Astro 诊断、产物、头部/语言、搜索、草稿和哈希。覆盖选定发布流水线全部生成器。
- [ ] 审阅证据和包内资产许可。记录兼容范围、已批准覆盖 API、迁移方案、包体和升级回退手册；发行与部署按另行授权执行。

### 研究收敛（2026-11-29）

状态仍为 **REVIEW**；下列勾选只表示 PoC 已用运行期证据回答对应问题，不代表产品分支已实施。证据：[证据索引](../evidence/2026-11-28-firefly-theme/README.md)；决策：[ADR](../analysis/2026-11-29-firefly-theme-architecture-decision.md)。

- [x] T2 中的重名问题已定量：重复 `slug` 在 Firefly/Astro 默认下静默覆盖且无告警，因此“返回冲突双方”必须是集成层新增校验，不能靠既有 loader。explicit slug、物理路径 URL 不输出、草稿生产不可见、系列排序已在夹具上验证。
- [x] T3 中的读取站点配置、Layout 透传 head、Footer 同名覆盖、`public` 碰撞、Markdown/MDX 图与站点/依赖字节不变性已在 tarball 模式验证。frontmatter 封面与项目图需写死“站点 `public/` + 远程 URL”的契约：解析器 glob 根固定在主题包 `src/`，内容根相对图在消费方必然失败且只打印 `[schema-image]` 诊断。
- [ ] T3 剩余：两个同目录同时构建、意外路径输入、站点与主题重名路由的诊断测试。
- [x] T4 中的 tarball 消费、linked 独立安装、dev/build、同站点两版本切换与依赖清单已跑通；平台矩阵、Node/Astro 版本矩阵与真实发布流水线仍未覆盖。
- [ ] T1 保留面裁剪清单、T4 平台矩阵与包内资产许可审阅，均需 Owner 授权后再执行。

---

以下为历史 Shirone-only 执行提案，步骤和旧工具链不作为本轮实施授权。

## Global Constraints

- 本计划为 REVIEW，未授权实施；Task 2–6 的产品变更须待 SPEC §10 的 Gate 1–4 满足且 Owner 明确授权。研究阶段只允许与研究授权相符的调查和临时验证，不得提前提交产品变更。Task 1 的 Project 对齐可独立执行。
- 本计划只存放于 `audit-and-analysis`。实施从产品目标分支创建，使用独立文档 worktree 或等效方式写入工作文档；不要把整个文档分支合入产品分支。实施报告、研究 ADR、验证矩阵及原始证据按 `rules/project-rules.md` §13 保存。产品分支仅提交源码、测试及已落地的正式契约文档；既有 Stop Gates 不变。

- One Content Contract, Multiple Theme Delivery Modes：模式差异只允许存在于主题加载、构建集成与适配层（SPEC §2）。
- Non-Goals 全部有效：不重写 Content Collections、不开发 CMS/引擎、不大规模重构主题源码、不做 UI 改动、不 npm publish、不部署（SPEC §3/§10）。
- 提交信息用 conventional commits `type(scope): subject`（AGENTS.md）。
- `pnpm type-check` 通过，且只保留已知例外：`src/content.config.ts` 的 `collections` 条目上那 4 个 `TS9013`；`npx astro check` 报 0 errors（AGENTS.md）。
- 被 `node --test` 直接加载的 TS：不含 `enum`，相对 import 带 `.ts` 后缀，不用 `@/` 别名（docs/ci-and-node-tests.md）。
- 支持 Node 下限 26.13.0（`package.json#engines.node`）；任何测试任务开工前先 `pnpm install --frozen-lockfile`（当前工作区无 `node_modules`）。Windows 日常命令带 `.cmd` 后缀（AGENTS.md）。
- 验证结果诚实分级 VERIFIED / INFERRED / NOT VERIFIED；未运行的矩阵行必须写 `NOT VERIFIED`（SPEC §7/§11）。
- GitHub Project 只允许用现有 Project #3（`markd3ng` 用户级 Projects V2），禁止新建重复 Project（SPEC §8）。
- 事实基线（本计划写作时已核）：仓库 `git status` 干净；`markd3ng/Suntory` `hasIssuesEnabled=false`，当前 token `viewerPermission=ADMIN`；Project #3 存在，标题 `Suntory Development`；schema 重复三份实为 `src/content.config.ts` + `src/integration/collections.ts` + `src/integration/collections.manifest.json`，`tests/collections-manifest.test.mjs` 只守卫 key/pattern/schema 名，不守卫字段。

工作文档输出路径中的 `YYYY-MM-DD` 是命名模板，首次创建时使用北京时间当天日期；复用已存在的文档时保留原路径。执行前以独立文档 worktree 的实际路径设置 `DOC_WORKTREE`，确认 `git -C "$DOC_WORKTREE" branch --show-current` 为 `audit-and-analysis`。`DOC_DATE` 为本次首次创建文档的日期（例如 `TZ=Asia/Shanghai date +%F`）；不同日期创建的文档分别取值，已存在文档不得因重跑而更名。下面命令中的 `VERIFICATION_REPORT`、`DECISION_ANALYSIS`、`FINAL_REPORT` 设为对应文档在文档 worktree 中的实际相对路径（已有则复用），例如 `VERIFICATION_REPORT="docs/reports/${DOC_DATE}-unified-content-verification-report.md"`。执行前验证这些变量非空且目标文件存在。

## Review Focus

- **frontmatter 日期形态**：用户写 `published: 2026-01-01`（YAML 标量字符串），Astro loader 交给 schema 前会转成 `Date`；裸字符串直接过 `postSchema` 必须失败——两种模式必须表现一致，否则包模式用户拿到不同报错。→ Task 4。
- **未知字段静默剥离**：zod `z.object` 默认 strip，`typoField` 不会报错；契约要把「剥离而非拒绝」钉成 VERIFIED 并写进文档，防止用户拼错字段后无声失效。→ Task 4 测试、Task 6 文档。
- **CJK 文件名与 permalink**：`posts/relative-image/封面.png`、`permalink: /笔记/契约/` 在 sync 复制与 glob loader id 推导中不得出现大小写/分隔符/编码漂移（Windows CI 覆盖路径比较）。→ Task 3。
- **缺失挂载目录**：内容仓没有 `series/` 时，同步不得清空主题自带 `src/content/series/`（精准裁剪规则），构建只 warn 不 fail。→ Task 3。
- **MDX 无 frontmatter**：`spec`/`posts` 模式含 `.mdx`；空 schema 集合对缺 frontmatter 的文件必须两种模式接受一致。→ Task 4 fixture 含一篇无 frontmatter MDX。

---

### Task 1: GitHub 治理对齐（Gate 1）

**Files:** 无仓库文件改动，仅 GitHub 状态。

**Interfaces:**
- Produces: 6 个 Issue（R1–R6）关联 Project #3，编号在 Task 6 的最终报告里引用。

- [ ] **Step 1: 检查 Project #3 现有条目，确认无等价任务**

Run:
```bash
gh api graphql -f query='{ user(login:"markd3ng"){ projectsV2(first:10){ nodes{ id number title items(first:50){ nodes{ content{ ... on Issue { number title state } } } } } } }'
```
Expected: `number: 3`（"Suntory Development"）存在；其 items 中没有标题含 `R1`–`R6` 或上述研究任务等价物者。有等价任务则复用其编号，跳过创建。

- [ ] **Step 2: 启用 Issues（当前为关闭，token 有 ADMIN）**

```bash
gh repo edit markd3ng/Suntory --enable-issues
gh repo view markd3ng/Suntory --json hasIssuesEnabled   # 期望 true
```
若命令被拒（权限不足），记录 `BLOCKED: issues enable`；若能复用现有 Project draft items，按实际可用工作流登记并报告差异，否则 Gate 1 未通过，停止进入产品代码任务。不得为文档迁移或 Project 对齐自动批准实施。

- [ ] **Step 3: 创建 R1–R6 Issue 并关联 Project #3**

每个 Issue 正文必须含 7 个小节：`Scope` / `Current Evidence` / `Research Questions` / `Deliverables` / `Acceptance Criteria` / `Dependencies` / `Status`。标题固定为：`R1 Audit Existing Content Architecture`、`R2 Consolidate Content Schema Design`、`R3 Review Assets, Data & Configuration`、`R4 Research Cross-Mode Build Compatibility`、`R5 Evaluate Unified Content Architecture`、`R6 Produce SPEC, ADR & Research Report`（均 P0，正文首行 `**Priority:** P0`）。

```bash
PID=$(gh api graphql -f query='{ user(login:"markd3ng"){ projectV2(number:3){ id } } }' --jq '.data.user.projectV2.id')
gh issue create --repo markd3ng/Suntory --title "R1 Audit Existing Content Architecture" --body-file /tmp/r1.md
gh api graphql -f projectId="$PID" -f contentId="$(gh api repos/markd3ng/Suntory/issues/<N> --jq .node_id)" -f query='mutation($projectId:ID!,$contentId:ID!){ addProjectV2ItemById(input:{projectId:$projectId,contentId:$contentId}){ item { id } } }'
```
对 R2–R6 重复。Expected: 每个 Issue 出现在 Project #3，状态为默认 Todo。

- [ ] **Step 4: 按现状证据回填状态**

R1/R2 在本仓库已有大量实证（见基线事实），计划执行期间由 Task 2–5 收尾后改 `In Progress`→`Done`；本步只把 R1 置 `In Progress`：`gh issue edit <R1> --add-assignee @me` 或加评论记录进度即可，不新建重复任务。

### Task 2: 单一 Schema 源（消除重复定义）

**Review:** per-task — persisted-format（frontmatter schema 是用户内容长期依赖的落盘格式与包模式公共接口）。

**Files:**
- Create: `src/integration/content-schemas.ts`
- Modify: `src/integration/collections.ts`（约 1–142 行：schema 字面量改为 re-export）
- Modify: `src/content.config.ts`（全文件重写，约 96 行 → ~25 行）
- Test: `tests/collections-manifest.test.mjs`

**Interfaces:**
- Consumes: 无（首个代码任务）。
- Produces:
  - `src/integration/content-schemas.ts` 导出 `postSchema`、`momentSchema`、`specSchema`、`seriesSchema`——四个 `z.object(...)` 字面量、**无 `: z.ZodType` 标注**（保住精确类型流向 Astro typegen）、只 `import { z } from "astro/zod"`，不 import `astro:content` / `astro/loaders`（node --test 可加载）。
  - `src/integration/collections.ts` 保留 `createCollection(key: "posts" | "moments" | "spec" | "series", base: string): ReturnType<typeof defineCollection>` 并新增 `export { momentSchema, postSchema, seriesSchema, specSchema } from "./content-schemas.ts";`（`shirones/collections` 对外 API 不变）。
  - `src/content.config.ts` 仍导出 `collections`（`posts`/`spec`/`series`/`moments` 四键），四个 `defineCollection` 调用保持 `glob({ base: "./src/content/<key>", pattern: ... })` 字面量（pattern 与 manifest 一致：posts/spec `**/*.{md,mdx}`，moments/series `**/*.md`）。

- [ ] **Step 1: 先写失败守卫**（`tests/collections-manifest.test.mjs` 追加）

```js
it("content.config.ts carries no inline zod schema", () => {
  assert.doesNotMatch(contentConfig, /\bz\./, "schemas must come from content-schemas.ts");
});
it("manifest schemas live in content-schemas.ts and collections.ts re-exports them", () => {
  const schemasTs = readFileSync(join(root, "src/integration/content-schemas.ts"), "utf8");
  for (const { schema } of manifest) {
    assert.match(schemasTs, new RegExp(`export const ${schema}\\b`));
    assert.match(collectionsTs, new RegExp(`export \\{[^}]*\\b${schema}\\b[^}]*\\} from "\\./content-schemas\\.ts"`));
  }
});
it("createCollection patterns equal the manifest", () => {
  for (const { key, pattern } of manifest) {
    assert.ok(
      new RegExp(`\\b${key}: glob\\(\\{[^}]*pattern: "${pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(collectionsTs),
      `${key}: createCollection pattern drifted from manifest`,
    );
  }
});
```
同时把旧断言 `names a schema that collections.ts actually exports` 的匹配源改为 `content-schemas.ts`（字面量搬家后 `export const <x>Schema` 在新文件）。

Run: `node --test tests/collections-manifest.test.mjs` → Expected: FAIL（`content-schemas.ts` 不存在、`z.` 仍出现在 config）。

- [ ] **Step 2: 建 `content-schemas.ts`**

从 `collections.ts` **逐字搬运**四个 schema 字面量（字段顺序、默认值、`series` 的 trim transform、`license` union、`password` 的 String 转换、内部 prev/next 字段、全部注释），去掉 `: z.ZodType` 标注；文件头只留 `import { z } from "astro/zod";`。搬运即重复消除——两份定义（`content.config.ts` 内联版 vs `collections.ts` 版）在写作时已核对为字段级一致，diff 差异仅注释语言。

- [ ] **Step 3: `collections.ts` 改 re-export；`content.config.ts` 改引用**

`content.config.ts` 新内容（完整）：

```ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import {
	momentSchema,
	postSchema,
	seriesSchema,
	specSchema,
} from "./integration/content-schemas.ts";

const postsCollection = defineCollection({
	loader: glob({ base: "./src/content/posts", pattern: "**/*.{md,mdx}" }),
	schema: postSchema,
});
const specCollection = defineCollection({
	loader: glob({ base: "./src/content/spec", pattern: "**/*.{md,mdx}" }),
	schema: specSchema,
});
const seriesCollection = defineCollection({
	loader: glob({ base: "./src/content/series", pattern: "**/*.md" }),
	schema: seriesSchema,
});
const momentsCollection = defineCollection({
	loader: glob({ base: "./src/content/moments", pattern: "**/*.md" }),
	schema: momentSchema,
});

export const collections = {
	posts: postsCollection,
	spec: specCollection,
	series: seriesCollection,
	moments: momentsCollection,
} as const;
```

- [ ] **Step 4: 验证**

Run: `node --test tests/collections-manifest.test.mjs` → PASS。
Run: `pnpm type-check` → Expected: 仅 4 个已知 `TS9013`（`collections` 条目），无新增错误。若出现新错误，多半是 `z.ZodType` 擦除删除后某个消费方依赖了宽松类型——修消费方断言，不回退擦除。
Run: `npx astro check` → Expected: `0 errors`；这同时证明 schema 的精确字段类型经共享模块流向 typegen（`post.data.title` 等仍可用），这是本任务的核心正确性证据。

- [ ] **Step 5: Commit**

```bash
git add src/integration/content-schemas.ts src/integration/collections.ts src/content.config.ts tests/collections-manifest.test.mjs
git commit -m "refactor(content): single frontmatter schema source for both delivery modes"
```

### Task 3: 统一契约 Fixture + Local↔External 同步等价测试

**Files:**
- Create: `tests/fixtures/content-contract/`（目录树见下）
- Test: `tests/content/content-contract.test.mjs`

**Interfaces:**
- Consumes: `scripts/content/sync.mjs`（env `CONTENT_DIR`）、`src/content.config.ts` 的挂载目标路径语义（`content/→src/content/`、`assets/→src/assets/`、`data/→src/data/`、`public/→public/`、`config/→编译为 src/user/user-config.ts`，docs/content-separation/README.md 已核）。
- Produces: 共享 fixture 树 `tests/fixtures/content-contract/`——Task 4（schema 语义）与 Task 5（构建对照）都读同一棵树，路径按下表逐字使用。

Fixture 树（每文件即 SPEC §7 一类条目；frontmatter 值被 Task 4/5 断言引用，必须逐字一致）：

```text
tests/fixtures/content-contract/
├── content/
│   ├── posts/
│   │   ├── hello.md                # title: "Hello Contract", published: 2026-01-01,
│   │   │                           # category: "contract", tags: ["a","b"], lang: "zh-CN"
│   │   ├── relative-image.md       # 引用 ./relative-image/封面.png（正文 ![](./relative-image/封面.png)）
│   │   ├── relative-image/封面.png # 1×1 PNG 二进制
│   │   ├── from-mdx.mdx            # 普通 frontmatter（title+published）的 MDX
│   │   ├── no-frontmatter.mdx      # 直接以 # 开头，无任何 --- 块
│   │   ├── permalink-cjk.md        # permalink: /笔记/契约/
│   │   ├── draft-post.md           # draft: true
│   │   └── series-entry.md         # series: " contract-series ", seriesOrder: 2
│   ├── series/contract-series.md   # title: "Contract Series", status: completed,
│   │                               # defaultCategory: "contract"
│   ├── moments/
│   │   ├── 2026-01-02.md           # published: 2026-01-02, location: "H", mood: "m:t", tags: ["m"],
│   │   │                           # images: [{src: "./p.png", alt: ""}] + moments/2026-01-02/p.png
│   │   └── encrypted-moment.md     # encrypted: true, password: 123456（数字，验证 String transform）
│   └── spec/contract-page.md       # 空 schema 集合：只要 title/published 可有可无
├── assets/images/banner.png
├── public/images/logo.png
├── data/friends.ts                 # export const friendsData = [];
└── config/site.yaml                # title: Content Contract
```

- [ ] **Step 1: 写失败测试** `tests/content/content-contract.test.mjs`

复用 `content-sync.test.mjs` 头部的 `write()/initRepo()` 模式，构造临时代码仓 + 真实 fixture 内容仓（`cp -r tests/fixtures/content-contract <tmp>/content`），跑 `node scripts/content/sync.mjs`（env `CONTENT_DIR`、`SHIRONE_CONTENT_SYNC` 不设），断言：

```js
// a. 字节等价：fixture 的 content/assets/data/public 每个文件 sha256 == 物化目标文件
//    (content/posts/hello.md -> src/content/posts/hello.md,
//     assets/images/banner.png -> src/assets/images/banner.png,
//     public/images/logo.png -> public/images/logo.png,
//     data/friends.ts -> src/data/friends.ts, 含 封面.png 与 p.png)
// b. 内容仓只读：sync 前后对 fixture 全树取 sha256 清单，两次相同
// c. 幂等：第二次 sync 不改动代码仓文件 mtime 集合之外的内容（重跑 sha256 清单比对第一次）
// d. 精准裁剪：代码仓自带 src/content/series/demo.md，fixture 不含 series/ 的变体仓
//    执行 sync 后 demo.md 仍存在，而 fixture 提供的 series-entry.md 也在
//    （用第二对 fixture：删除 content/series 目录的副本）
// e. 配置编译：sync 后存在 src/user/user-config.ts 且包含 "Content Contract"
```

- [ ] **Step 2: 跑测试确认失败**

Run: `node --test tests/content/content-contract.test.mjs` → Expected: FAIL（断言 b 之外的部分先绿也无妨，核心是首次运行暴露 fixture/映射缺失）。若 fixture 树已全绿，人工抽查断言是否真的在跑 sync（防自欺）。

- [ ] **Step 3: 落地 fixture 树与实现缺口**

fixture 按上表创建。若断言 d 暴露真实缺陷（sync 误删主题内容），修 `scripts/content/sync.mjs`/`resolve-source.mjs` 的裁剪逻辑——这是本任务唯一允许动产品脚本的地方，改动须最小并加注释指向该测试。

- [ ] **Step 4: 验证并跑相邻套件**

Run: `node --test tests/content/content-contract.test.mjs` → PASS。
Run: `node --test tests/content/*.test.mjs` → 全部 PASS（确保没踩坏既有同步语义）。

- [ ] **Step 5: Commit**

```bash
git add tests/fixtures/content-contract tests/content/content-contract.test.mjs
git commit -m "test(content): add unified contract fixture with local/external parity checks"
```

### Task 4: Frontmatter Schema 语义契约测试

**Files:**
- Test: `tests/content/content-schema-contract.test.mjs`

**Interfaces:**
- Consumes: `src/integration/content-schemas.ts`（Task 2 产物，node 可加载）、`yaml` 包、Task 3 fixture 树；模拟 Astro 内容层：解析 frontmatter 后先把日期字段转为 `Date` 再交给 schema。
- Produces: 无新导出；矩阵行「Schema 一致」「读取同一份内容」的 Source Local/External 证据。

- [ ] **Step 1: 写测试**

```js
import { parse } from "yaml";
import {
	momentSchema,
	postSchema,
	seriesSchema,
	specSchema,
} from "../../src/integration/content-schemas.ts";

/** 读 md/mdx，切出 --- frontmatter 块，yaml.parse，按 Astro 语义转 Date 字段 */
function loadFrontmatter(absPath) { /* 无 frontmatter 的 MDX 返回 {} */ }

// posts：hello.md 全部通过 postSchema.parse，默认值断言
//   pinned===false, draft===false, comment===true, description==="", lang==="zh-CN",
//   tags 顺序 ["a","b"], category==="contract"
// series-entry.md：series.trim() 后 === "contract-series"，seriesOrder === 2
// draft-post.md：draft === true
// permalink-cjk.md：permalink === "/笔记/契约/"
// moments：2026-01-02.md 通过 momentSchema；encrypted-moment.md 的
//   password === "123456"（数字 → String transform）
// series/contract-series.md 通过 seriesSchema（status==="completed"）
// spec/contract-page.md 与 from-mdx.mdx、no-frontmatter.mdx 通过 specSchema({})
// Review-Focus 钉桩：
//   a) postSchema.safeParse({...hello, published: "2026-01-01"(字符串)}) → ok === false
//   b) safeParse({ ...helloRaw, published: new Date(...), typoField: 1 }) → ok === true
//      且结果对象不含 typoField（strip 语义，钉为契约）
```

- [ ] **Step 2: 跑测试**

Run: `node --test tests/content/content-schema-contract.test.mjs` → PASS；若 fixture 与 schema 的真实默认值有出入，以 schema 为准修测试，并在 Task 6 文档里记录该默认值。

- [ ] **Step 3: Commit**

```bash
git add tests/content/content-schema-contract.test.mjs
git commit -m "test(content): pin frontmatter schema semantics against contract fixture"
```

### Task 5: 三模式构建对照 + 验证矩阵登记

**Files:**
- Create: `docs/reports/YYYY-MM-DD-unified-content-verification-report.md`

**Interfaces:**
- Consumes: Task 2 单一 schema（typegen 正确性的构建级证据）、Task 3 fixture 树（唯一输入内容）。
- Produces: §7 矩阵全 7 行 × 3 列的 VERIFIED / INFERRED / NOT VERIFIED 结果表，含每格命令。

- [ ] **Step 1: Source Local 基线构建（当前内容 + 直接放置 fixture）**

```bash
pnpm install --frozen-lockfile && pnpm build
find dist -name '*.html' | sort > /tmp/build-repo.txt
```
Expected: 构建成功；仓库自身 `src/content` 即契约结构，证明「主题仓库自身就是 Source Local 用户」。

- [ ] **Step 2: 两份 scratch worktree 做 A/B 对照（都不动主工作区）**

```bash
git worktree add /tmp/contract-local --detach
git worktree add /tmp/contract-external --detach
```
local 侧：`cp -r tests/fixtures/content-contract/content/* /tmp/contract-local/src/content/`（连同 assets/public/data/config 按挂载映射拷入），`pnpm install --frozen-lockfile && astro build`（注意 `dev`/`build` 脚本自带 `content:sync`，这里用 `npx astro build` 跳过同步以模拟「内容已在本地」）。
external 侧：在 `/tmp/contract-external` 写 `.env`（`CONTENT_DIR=` 指向主仓 `tests/fixtures/content-contract` 的绝对路径），`pnpm install --frozen-lockfile && pnpm build`（脚本自动先 sync）。
各自 `find dist -name '*.html' | sort`，然后：

```bash
diff /tmp/contract-local-dist.txt /tmp/contract-external-dist.txt
```
Expected: diff 为空；且两侧 dist 同时包含 `笔记/契约/index.html`、`posts/hello/index.html`，**不含** `posts/draft-post`（draft 排除一致）。同时 `grep -R "Content Contract" dist/index.html` 命中（site.yaml 覆盖在 external 侧生效，local 侧把同一 title 写入 /tmp/contract-local 的对应覆盖即可——若 local 侧无法用 site.yaml，则改用 `src/user/user-config.ts` 直写，并在矩阵中注明差异属配置层）。

- [ ] **Step 2b: 内容文件零修改证明**

external 构建结束后：`git -C <fixture仓> status --porcelain`（fixture 若在主仓内则为 `git status --porcelain tests/fixtures/content-contract`）→ Expected: 空，即构建全程未回写内容文件（矩阵行「内容文件无修改」VERIFIED）。

- [ ] **Step 3: 主题升级不覆盖内容（external 侧模拟）**

在 `/tmp/contract-external` 提交一次伪主题升级（改任意 `src/components` 文件并 commit），再 `pnpm content:sync` → Expected: fixture 内容在 `src/content/` 中原样保留、`git status` 仅显示被改主题文件；矩阵行 VERIFIED。

- [ ] **Step 4: npm Package 列——交给 CI，不许口头打勾**

推送分支并开 PR targeting `main`（或 `work`，按仓库 CI 触发规则），等待 `shirones-pipeline-tests` job（跑 `scripts/ci/test-shirones-pipeline.mjs`，含 tarball 安装与 Astro 生产/dev 冒烟）。把 run 链接与结果写入矩阵；**在 job 绿之前该列全部 7 行只能标 `NOT VERIFIED (pending shirones-pipeline-tests run <link>)`**。本任务不本地模拟包模式安装（依赖外部 pipeline 仓）。

- [ ] **Step 5: 写验证报告、清理、提交（报告提交至 audit-and-analysis）**

按 SPEC §7 表头复刻矩阵，每格填状态+命令/链接；列出未运行项。原始证据写入 `docs/evidence/YYYY-MM-DD-unified-content/`，以实际主题首次创建日期为准，报告关联 README 索引及实际产品 SHA；失败记录不得覆盖。清理：`git worktree remove /tmp/contract-local --force && git worktree remove /tmp/contract-external --force && git worktree prune`；确认主工作区 `git status` 干净。

```bash
git -C "$DOC_WORKTREE" add "$VERIFICATION_REPORT"
git -C "$DOC_WORKTREE" commit -m "docs(content): record cross-mode content contract verification matrix"
```

### Task 6: ADR、内容契约文档与 AS-IS/Gap 报告（含最终报告）

**Files:**
- Create: `docs/reports/YYYY-MM-DD-unified-content-report.md`（AS-IS 报告 + Gap/Risk Register + Final Report 汇总）
- Create: `docs/analysis/YYYY-MM-DD-unified-content-decision-analysis.md`
- Create: `docs/content-architecture/content-contract.md`
- Modify: `docs/packaging-contract.md`（第 239 行「Three things」段落）
- Modify: `docs/content-separation/README.md`（顶部加一行指向正式 contract 文档；ADR 使用固定 SHA 跨分支链接）

**Interfaces:**
- Consumes: Task 1 Issue 编号、Task 5 矩阵结果、`scripts/content/resolve-source.mjs` 的 `DEFAULT_MOUNTS`/`SUPPORTED_SCHEMA_VERSION`/`PROTECTED_PATHS` 常量。
- Produces: SPEC §9 交付物 A–F。

- [ ] **Step 1: ADR-001（研究决策记录存文档分支；未批准不得标 accepted）**

结构：Status（批准后才标 accepted） / Context / Decision / Rejected Alternatives。Decision = Option C（保留现有物化架构），证据：§6 提议目录与已实装内容仓结构逐字吻合（docs/content-separation/README.md）；Rejected：Option A——用户内容被迫住进主题仓库或 `node_modules` 可见路径，违反「内容目录不依赖包内部路径」（SPEC §6 硬性条件）；Option B——不物化的直接外部读取会砍掉图片 WebP/AVIF 转码与字体子集扫描（README「物化机制」三条理由即证据）。不推荐原因各一行，引用 Task 3–5 矩阵行号。

- [ ] **Step 2: content-contract.md（最终契约）**

内容：标准内容仓目录树（含 `shirone.content.json` 清单字段表）；挂载表**从 `resolve-source.mjs:DEFAULT_MOUNTS` 逐字提取**（含 config/ 编译为 `src/user/user-config.ts`、不字节拷贝的特例）；构建期生成物保护清单（`PROTECTED_PATHS`）；Schema 契约——单一来源 `content-schemas.ts`、各集合默认值表（从 Task 4 断言抄录）、未知字段 strip 语义（Review Focus 已钉）；slug/permalink 规则指向 `src/utils/permalink-utils.ts` 与既有测试；版本兼容策略：`schemaVersion` 当前 1，仅布局级破坏才 +1，sync 在 `resolveSchemaVersion` 处硬校验（`resolve-source.mjs`），主题升级永不改写内容仓文件（Task 5 Step 3 证据）。

- [ ] **Step 3: AS-IS + Gap/Risk + Final Report（文档分支）**

AS-IS：三模式真实内容流图（仓库内 `src/content` / 内容仓物化 / 包模式用户工程，均已在 §4 调研核实）；入口清单（`content.config.ts`、`collections.manifest.json`、pipeline 生成用户 config 的机制）。Gap/Risk Register 至少含：Issues 曾被关闭（已由 Task 1 修复/阻塞记录）、`z.ZodType` 类型擦除曾使包模式 schema 与源模式字段漂移仅靠纪律（已消除——单一源）、manifest pattern 三处重复（已加守卫——Task 2）、strip 语义对用户的静默风险（已文档化）。Final Report：Project #3 与 R1–R6 Issue 链接、矩阵结论摘要、NOT VERIFIED 清单、待用户批准事项（Gate 3 契约确认 / Gate 4 后续实施授权）。每条标注 VERIFIED / INFERRED / NOT VERIFIED。

- [ ] **Step 4: 同步既有文档**

`docs/packaging-contract.md:239` 段落改为：新增集合需要「在 `content-schemas.ts` 导出 schema 字面量（`collections.ts` re-export 供包模式）、在 `src/content.config.ts` 用共享 schema 声明 `defineCollection`、在 manifest 加一行」；确认 `tests/collections-manifest.test.mjs` 是新约定的守卫。`docs/content-separation/README.md` 头部文档链接行追加正式 `content-architecture/content-contract.md`，如需引用 ADR 使用固定 SHA 跨分支链接。

- [ ] **Step 5: 验证 + 提交**

Run: `node --test tests/collections-manifest.test.mjs tests/content/content-contract.test.mjs tests/content/content-schema-contract.test.mjs` → PASS；`pnpm check:manifest` → exit 0。

```bash
git add docs/content-architecture/content-contract.md docs/packaging-contract.md docs/content-separation/README.md
git commit -m "docs(content): document unified content contract"
git -C "$DOC_WORKTREE" add "$DECISION_ANALYSIS" "$FINAL_REPORT"
git -C "$DOC_WORKTREE" commit -m "docs(content): record ADR and research report"
```

---

## Plan Self-Review Notes（执行前已核）

- SPEC 覆盖：§4→Task 2/3/4/6-README；§5→ADR；§6→Task 6 contract + Task 3 fixture；§7→Task 3/4/5 矩阵；§8→Task 1；§9 A–F→Task 6 + Task 5；§10 门禁在 Global Constraints 与 Task 1/5/6 内体现；§11 分级标注内嵌 Task 5/6。
- 类型一致性：`content-schemas.ts` 命名在 Task 2 定义、Task 4 import 路径同文一致；fixture 路径 `/笔记/契约/`、`contract-series`、`Hello Contract` 在 Task 3/4/5 三处逐字相同。
- Review marks：仅 Task 2 标 per-task（persisted format）；Task 5 的构建全在 scratch worktree，主工作区只读。
