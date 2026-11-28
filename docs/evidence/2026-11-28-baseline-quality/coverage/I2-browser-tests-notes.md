# I2-browser-tests

Counts: manifest 79, rows 79.

范围：`tests/site/*.spec.ts`（74）+ `tests/fixtures/*`（5）。全部文本文件，无二进制、无排除行。未执行任何测试（只读静态审计），因此所有运行期结论均为静态推断并标注。

已知不重复项：`33 411` 环境失败（运行期观测，本组未复现）；本组不重复 Playwright 配置的"worker/超时"类已知问题。

## Findings (candidate)

### F1 视觉回归测试在 CI 中从不执行，且基线未入库 [必改]
- 位置：`scripts/ci/list-style-regression-specs.mjs:8`、`.github/workflows/ci.yml:332-333`、`.gitignore:71`、`tests/site/visual.spec.ts:12`、`tests/site/visual.spec.ts:103`
- 问题：`visual.spec.ts` 被 `EXCLUDED_STYLE_SPECS` 显式排除（`list-style-regression-specs.mjs:8`），而 style 分片是唯一批量执行 `tests/site/*.spec.ts` 的作业（`ci.yml:332-333` → `run-style-regressions.sh`）；comments 套件的 `disabled` 分支只点名 comments/waline/mdx/a11y/swup-navigation 五个 spec（`ci.yml:233`）。同时它唯一的基线断言 `toHaveScreenshot`（`visual.spec.ts:103`）指向的目录被 gitignore（`.gitignore:71`，`visual.spec.ts:12` 注释自述"本地生成、不入库"）。两件事叠加：CI 中它不运行，本地首次运行只会写基线并判通过。
- 触发/影响：任何修改 `src/styles/**` 或组件的 PR——像素级回归（间距、阴影、圆角、暗色对比）零拦截；该文件仍需随每次页面结构变化维护，纯负债。
- 修：二选一并写进注释——(a) 让它在 style 分片中运行并提交基线（此时必须固定浏览器版本，见下方 Feature notes 的"浏览器耦合"）；(b) 承认它是本地工具，从 `tests/site/` 移到 `tests/local/`，避免被 CI 选择器与"覆盖率"统计误算。
- 不修：视觉回归由人工 review 承担；`visual.spec.ts` 是永远不会失败的死测试。
- 证据：VERIFIED_STATIC；verification done：读 `visual.spec.ts` 全文（130 行内，含 :12/:103）、`list-style-regression-specs.mjs` 全文、`ci.yml:299-333`、`.gitignore:71`；未执行 `playwright test`。

### F2 前置条件自跳过：布局与音乐断言在条件不满足时静默消失 [该改]
- 位置：`tests/site/layout-stability.spec.ts:169,182,202,211,257,295`；`tests/site/music-widget.spec.ts:63,107,132`
- 问题：`test.skip(condition)` 以运行时的页面几何 / 本地音乐配置为条件。
- 触发/影响：
  - `layout-stability.spec.ts:169/:202` 在 `SHORT_PAGE` 高于视口时跳过，`:182/:211` 在 `LONG_PAGE` 不高于视口时跳过——即任何一次内容增删让"短页/长页"前提翻转，`scrollbar-gutter` 与跨页宽度一致性契约就整条不再执行，报告只显示 skipped。
  - `:257/:295` 在浏览器没有"经典滚动条"时跳过（overlay scrollbar / 无头环境常见）。这两条正是"锁滚动不改变布局宽度"与"兼容路径补内边距"的唯一护栏。
  - `music-widget.spec.ts:63` 与 `:107/:132` 互斥：站点关闭音乐时后两条永久 skip，开启时为 `mixed`/`local` 时 `:63`（零音乐 DOM/CSS/chunk/媒体请求）永久 skip。任何单一配置下三选一必失。
- 修：把前提变成硬断言（`expect(await fitsViewport(page)).toBe(true)`）并在失败信息里指明"内容长度已改变，请重选短/长页"；音乐三条改为按 provider 参数化（`test.describe` 各自 fixture）或拆成两份 CI 配置，缺配置即失败。
- 不修：skip 数量会持续增长，最贵的布局回归（顶部栏 15px 偏移、切页横移）只在开发者本地偶然被执行。
- 证据：VERIFIED_STATIC；verification done：读 `layout-stability.spec.ts:160-215,250-300`、`music-widget.spec.ts:50-140`；全仓 `test.skip` 37 处、`test.only`/`test.fixme` 0 处；未执行。

### F3 测试夹具直接写产品源码树，进程中断后残留并使后续运行硬失败 [可改]
- 位置：`tests/fixtures/pagination-pages.mjs:5-7`（`new URL("../../src/pages/pagination-regression/")`）、`:11`（`mkdir(directory)`，注释"已存在则失败"）、`:49`（写 7 个 `.astro`）、`:55`（`rm`）；`tests/fixtures/moments-encrypted.mjs:5`（`../../src/content/moments/zz-encrypted-probe.md`）、`:35`（`writeFile(..., {flag:"wx"})`）、`:47`（`rm`）
- 触发/影响：`pnpm exec playwright test tests/site/list-pagination.spec.ts` 运行中按 Ctrl-C、被 30s 超时后进程被杀（`playwright.config.ts:9`）或编辑器保存触发 dev server 重启——清理只挂在 `afterEach`/fixture teardown，进程消失即残留。下次运行 `:11` 的 `mkdir` 抛 `EEXIST`、`moments-encrypted.mjs:35` 的 `wx` 抛 `EEXIST`，两个 spec 全套失败；`src/pages/pagination-regression/*.astro` 还是会被 Astro 当作真实路由发布，误提交后进入产物。
- 修：在 `createPaginationPages` 挂 `process.once("exit"/"SIGINT", ...)` 注册同一 `rm`（最小改动，路径逻辑不变），失败时在错误信息里打印待删路径；`mkdir` 前用 `stat` 判断"是否本次创建"，仅删除自己创建的路径。
- 不修：每个被中断过的开发者都要手工定位残留路径；`src/` 里出现测试路由的风险长期存在。
- 证据：VERIFIED_STATIC；verification done：读 `pagination-pages.mjs:1-57`、`moments-encrypted.mjs` 写入/清理段落、`list-pagination.spec.ts:9` 的 import；未复现 `EEXIST`（未执行）。

### F4 加密文章的"会话存储不含明文密码"契约只写在注释里，断言仅查非 null [该改]
- 位置：`tests/site/post-encryption.spec.ts:178-182`
- 问题：`:178` 注释声明"会话存储安全契约……绝不存储密码明文字段"，`:181-182` 只断言 `sessionStorage.getItem("shirone:protected:v1:post%3Aencrypted-demo")` 不为 `null`。载荷结构改成 `{ password: "..." }` 同样通过。
- 触发/影响：任何把密码明文写进 `shirone:protected:v1:*` 的重构（或把整份表单 draft 序列化进 sessionStorage）→ 44+ 相关断言全绿，安全回归无感知。
- 修：`const payload = JSON.parse(sessionRaw)`，断言不含密码字段且 `expect(sessionRaw).not.toContain(PASSWORD)`（该 spec 已有密码常量）。
- 不修：注释里的安全承诺没有任何测试背书，后续维护者会以为已被保护。
- 证据：VERIFIED_STATIC；verification done：读 `post-encryption.spec.ts:160-185`；未执行。

### F5 a11y 扫描全局禁用 `page-has-heading-one`，标题层级实际无测试 [该改]
- 位置：`tests/site/a11y.spec.ts:39`（`const DISABLED_RULES = ["page-has-heading-one"]`）、`:112-114`（对 22 页面 × 2 主题共 44 次扫描统一 `disableRules`）
- 触发/影响：删掉 `PageHeader` 的 `<h1>`、或某页输出两个 `<h1>`（主题自定义 page-header 很常见）→ 44 条 a11y 测试仍然全绿；而 WCAG 2.1 AA 的 1.3.1/2.4.6 正依赖它。
- 修：移除该禁用并逐页修复；若个别页面（如 404）确实需要例外，把例外限制到具体页面名，并补一条 `expect(page.locator("h1")).toHaveCount(1)`。
- 不修：主题"语义结构"卖点缺一条可执行护栏。
- 证据：VERIFIED_STATIC；verification done：读 `a11y.spec.ts` 全文（含 :14-37 页面表、:39、:102-130 扫描循环）；未执行 axe。


### F6 期望值硬编码内容数量，编辑内容即红 [该改]
- 位置：`tests/site/taxonomy.spec.ts:88`（`toHaveCount(27)`）、`:91`（Blogging 计数文案 `"4"`）；`tests/site/skills.spec.ts:4-5`（`SKILL_COUNT = 21`、`FRONTEND_COUNT = 8`）、`:20`（文案 `"21 skills"`）、`:31`；`tests/site/timeline.spec.ts:4-5`（`TOTAL_COUNT = 5`、`MILESTONE_COUNT = 1`）；`tests/site/image-grid.spec.ts:25,296`（`toHaveCount(19)`）
- 触发/影响：新增一个标签（`src/content` 里加一个 tag）→ `taxonomy.spec.ts:88` 失败；加一条时间线里程碑 → `timeline.spec.ts:10` 失败；新增一篇含 `::image-grid` 的文章 → `image-grid.spec.ts:296` 失败。失败信息指向 UI 断言而非"内容变了"，维护者通常直接改数字，测试逐渐失去锁值意义。
- 修：从内容源推导（Node 侧 `getCollection` / `readdir` 计数后 `expect(count).toBe(await expectedFromContent())`），或改为自洽断言（索引页 chip 数 === 所有标签去重数；`skills` 页卡片数 === 配置数组长度）。
- 不修：每次内容改动都要同步改测试常量，属于可预期的长期摩擦。
- 证据：VERIFIED_STATIC；verification done：`grep -n` 定位以上行号并读上下文；未执行。

### F7 `http://localhost:4321` 字面量散布在断言与权限授予中 [该改]
- 位置：`tests/site/feed.spec.ts:78,81,97`；`tests/site/post.spec.ts:125,135`；`tests/site/article-share.spec.ts:277,325`；`tests/site/context-menu.spec.ts:77,156`
- 问题：断言文本/剪贴板内容、以及 `context.grantPermissions(..., { origin: "http://localhost:4321" })` 都写死 origin；仓库内已有正确写法——`tests/site/post-encryption.spec.ts:64` 的 `grantPermissions` 不带 origin。
- 触发/影响：改端口（`playwright.config.ts:25-31` 的 `webServer`/`baseURL`）、用 `astro preview` 的另一端口、或在 `reuseExistingServer` 命中的既有 server 上跑 → 权限授予落在错误 origin 上（clipboard 调用被拒 → 断言读到空串）或期望文本与真实 URL 不符；需要同时改 config 与 9 处字面量。
- 修：统一取 `new URL(page.url()).origin` 或 `test.info().project.use.baseURL`；`grantPermissions` 沿用 `post-encryption.spec.ts:64` 的无 origin 写法。
- 不修：端口灵活性丧失，且"权限 origin 写错"表现为难懂的剪贴板空值失败。
- 证据：VERIFIED_STATIC；verification done：`grep -n` 得到上述全部行号；未执行。

### F8 Swup 导航后复制链接：点击后同步读剪贴板，且用子串断言 [该改]
- 位置：`tests/site/article-share.spec.ts:329-336`
- 问题：`:329` 用 `page.evaluate(() => window.swup?.navigate("/posts/guide/"))` 触发导航（`navigate` 返回 Promise，`evaluate` 不等页面切换，靠 `:330` 的 URL 断言兜住），`:333` 点击复制后**立刻**在 `:334` 读剪贴板，没有任何 success 状态或 `expect.poll`；`navigator.clipboard.writeText` 是异步的，读到的是上一次复制的内容或空串。`:335` 只断言 `toContain("/posts/")`，同一文件前面的用例（`:297`）已复制过 `/posts/...`，因此该行几乎恒真，真正的失败被推迟到 `:336` 的等式比对，报错信息具有误导性。对照：`post-encryption.spec.ts:172` 用 `toHaveClass(/success/)` 等待复制完成，说明仓库内已有正确模式。
- 触发/影响：慢 runner 上 `writeText` 未 settle → 读到空串，`:336` 失败（约 1/N 概率的 flaky）；或读到前一个用例的 URL → `:335` 通过、`:336` 失败。Swup 场景下"复制的是当前文章 URL"这一回归因此不可靠。
- 修：`await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(new URL(page.url()).href)`，删掉 `:335` 的子串断言。
- 不修：该功能在 Swup 导航后的正确性只能靠运气发现，且偶发失败会被当成环境噪音。
- 证据：VERIFIED_STATIC；verification done：读 `article-share.spec.ts:320-337`、`post-encryption.spec.ts:160-185`；未执行。

### F9 固定 sleep 后接裸读断言，绕过 web-first 重试 [该改]
- 位置：`tests/site/calendar.spec.ts:109-110,113-114,124-125,141-142,170-171,178-179`；`tests/site/layout-stability.spec.ts:269,278`
- 问题：`await page.waitForTimeout(300)` 之后用 `(await title(page).textContent())` 这类原生读取再 `expect`，断言不重试：慢时读到过渡前的旧值即失败，快时纯增延迟。`tests/site` 共 45 处 `waitForTimeout`。
- 触发/影响：CI 上 calendar 的月份切换（`:109` 点"下月"后读标题）在负载高时读到旧月份 → 红；`layout-stability.spec.ts:269/:278` 的 200ms 是无用的——紧随其后的 `:270`/`:279` 已是自动重试的 `toHaveCSS`，应当删除以避免串行累加（`workers:1`）。
- 修：`await expect(page.locator(selector)).toHaveText(expected)`（自动重试）替换"sleep + 裸读"；直接删掉 `layout-stability.spec.ts:269,278`。
- 不修：45 处固定等待是可预期的抖动与串行时长来源。
- 证据：VERIFIED_STATIC；verification done：`grep -n -A2 waitForTimeout tests/site/calendar.spec.ts`（读 :55,:79,:109-114,:124-125,:141-142,:170-179）、读 `layout-stability.spec.ts:253-282`、`grep -rho` 统计 45 处；未执行。

### F10 只改 `tests/fixtures/pagination-pages.mjs` 时 style 分片被整体跳过 [该改]
- 位置：`scripts/ci/classify-browser-suites.sh:35-37`（`tests/fixtures/*` 只置 `comments=true`）、`:40-42`（`tests/site/*` 才 `select_both_suites`）、`.github/workflows/ci.yml:302`（`style-tests` 以 `styles == 'true'` 为门）、`tests/site/list-pagination.spec.ts:9`（消费该 fixture）
- 问题：夹具 `pagination-pages.mjs` 只被 `list-pagination.spec.ts` 使用，而后者由 style 分片执行（`list-style-regression-specs.mjs:14-24` 只排除 comments/waline/visual）。因此"改夹具、不改 spec"的 PR 只触发 comments 套件，`list-pagination.spec.ts` 完全不在 CI 中运行。
- 触发/影响：把 `pagination-pages.mjs` 的路由集合从 7 条改成 6 条（或改 `pageSize` 语义）→ `list-pagination.spec.ts` 的分页断言可能失效，但 CI 全绿，因为 style 分片被跳过。
- 修：在 `classify-browser-suites.sh` 的 `tests/fixtures/*` 分支同时置 `styles=true`（夹具数量少、代价可控），或按夹具-消费者映射显式列出。
- 不修：夹具与 spec 的契约漂移只能在本地被发现。
- 证据：VERIFIED_STATIC；verification done：读 `classify-browser-suites.sh` 全文、`ci.yml:299-310`、`list-style-regression-specs.mjs` 全文、`list-pagination.spec.ts:9`；未运行 CI。

## Feature / lean / standards notes

- 执行模型事实：`playwright.config.ts:9,12-13` 为 `timeout 30_000` / `expect 5_000`；`:15-17` 为 `fullyParallel:false`、`workers:1`、`retries:0`。68 个 spec 串行，单条 30s 挂起会阻塞整个分片；`retries:0` 意味着 F9 这类时序问题直接呈现为红，而不是被重试掩盖。style 分片为 4 路并行、每路 30 分钟（`ci.yml:303-308`）。
- 浏览器耦合：`playwright.config.ts:21` 固定 `channel:"chrome"`，CI 不执行 `playwright install`（`ci.yml:329-330` 只装 pnpm 依赖），因此跑在 runner 镜像自带的 Chrome 版本上。这正是 F1 中"不要提交截图基线"的另一个理由：基线会随 Chrome 版本漂移。
- dev-server 耦合：`playwright.config.ts:25-31` 用 `pnpm astro dev --port 4321 --host`，5 个 spec 通过 `page.evaluate(import("/src/..."))` 直接导入源码模块（`motion.spec.ts`、`anime-source.spec.ts`、`calendar.spec.ts`、`icons.spec.ts`、`list-pagination.spec.ts:504` 的 `component-probes.ts`）。这些断言无法在生产构建上运行；若未来改为对 `astro preview` 跑，它们会整批失败。
- 门控分流：`scripts/ci/classify-browser-suites.sh:40` 中 `src/*`、`scripts/*`、`tests/site/*`、`package.json` … 触发两个套件，`docs/*`/`*.md`/`*.test.mjs` 是唯一快速路径（`:44`），未知路径 fail-closed（`:47-49`）——方向正确；缺口只有 F10 的夹具分支。`detect-browser-suites.sh:21-31` 用 guard 输出优先于分类器输出，逻辑正确。
- a11y 覆盖形态：`a11y.spec.ts` 扫 22 个真实路由 × 2 主题 = 44 次 axe（`:14-37`、`:102-130`），但只在冷启动 `goto` 后扫描；Swup 换了 DOM 之后没有任何 a11y 复检，焦点管理/`aria-live` 公告不在断言内。axe 也未用 `.withTags([...])` 限定 WCAG 标签，实际规则集随 `@axe-core/playwright` 版本变化（与 `:5` 注释"WCAG 2.1 AA"的说法不一致）。
- 存储相关覆盖：`localStorage`/`sessionStorage` 只在少数 spec 中被断言（如 `post-encryption.spec.ts:180-182` 的 `shirone:protected:v1:*`、主题/布局偏好在 `theme-scheme.spec.ts`、`visual.spec.ts` 的 `layout=grid` 注入）；没有集中式"存储键契约"测试，键名改动只会以零散断言失败的形式出现。
- 规模与重复：`waline.spec.ts`（1677 行/30 个 `test`）、`comments.spec.ts`（1115 行/36）、`banner.spec.ts`（830 行/27）、`music-core.spec.ts`（861 行/26）体积主要来自内联的第三方 SDK stub 与像素契约常量；`feature-page.ts` 承担公共 shell 同步（`registerPersistentShellSync`），但各 spec 仍各自复制 `waitForFunction(() => Boolean(window.swup?.navigate))`（如 `layout-stability.spec.ts:161`、`article-share.spec.ts:328`）——可收敛为一个 helper。
- 跳过清单健康度：8 个文件共 37 处 `test.skip`，0 处 `test.only`/`test.fixme`（唯一"永不运行"的是 F1 的 `visual.spec.ts`）。
- 文档漂移：`playwright.config.ts:3-6` 的头注释仍称套件针对 "atoms-*-test 组件库验证页"，实际 `tests/site/*` 全部打真实站点路由；`tests/AGENTS.md:3` 推荐 Windows 写法（`npx.cmd`），而 CI 实际使用 `pnpm exec playwright test`（`ci.yml:269`）。
- 缺失测试的风险分支（事实陈述，非缺陷）：没有针对 `astro build` 产物的 spec（全部对 dev server）；没有 base path / 子路径部署的 spec；`swup-navigation.spec.ts` 在 comments 矩阵中以 `no-toc` 模式单独重跑（`ci.yml:265-269`），但其余 spec 从不验证 Swup 之后的重初始化（滚动锁、TOC、音乐播放器状态）。

## Coverage exceptions

无 `EXCLUDED_*` / `NOT_REVIEWED` 行，79 行全部实际打开阅读。以下 16 行为 `REVIEWED_GROUP`（大文件按声明清单/关键段落读，非全文逐行），其读取范围已写在 CSV 的 Method 列：

- `tests/fixtures/music-client.browser.ts`、`tests/fixtures/music-client.ts`（harness 入口与调用点）
- `tests/site/banner.spec.ts`（27 个声明标题 + 跳过门 + 轮播/时序主体）
- `tests/site/code-tree.spec.ts`（前 160 行，含全部 geometry 契约）
- `tests/site/comments.spec.ts`（36 个声明 + 全部跳过门 + 配置/单测块）
- `tests/site/last-updated-notice.spec.ts`（单元级用例与 import）
- `tests/site/list-pagination.spec.ts`（hooks、夹具生命周期、分页断言）
- `tests/site/markdown-runtime.spec.ts`、`tests/site/mdx.spec.ts`、`tests/site/mermaid.spec.ts`、`tests/site/moments.spec.ts`、`tests/site/motion.spec.ts`、`tests/site/music-core.spec.ts`、`tests/site/music-widget.spec.ts`、`tests/site/projects.spec.ts`、`tests/site/waline.spec.ts`（声明清单 + 跳过门 + 关键断言块）

因此这些文件内部的个别断言细节未被逐行核对；本组所有 finding 的行号均已直接读过原文，未依赖上述概括。
