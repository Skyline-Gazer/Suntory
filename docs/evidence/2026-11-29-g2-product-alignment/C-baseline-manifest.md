# G2 Baseline Manifest — Suntory @ `9df2a1a`

采集时刻：`2026-11-29T12:58:47Z`（`date -u +%Y-%m-%dT%H:%M:%SZ`）。
本文只陈述命令输出与提交对象内容；每个默认值都给出可点击的 `SHA:path:line` 或等价命令。

等级约定：`VERIFIED_RUNTIME`（本次实际执行命令 + 固定 SHA + 输出）、`VERIFIED_STATIC`（`SHA:path:line/symbol/diff` 静态事实）、`INFERRED`（由已证事实推导）、`NOT_VERIFIED`（未执行/不可达）。

---

## 1. 固定输入

| 事实 | 证据 | 等级 |
|---|---|---|
| 产品仓库 HEAD = `9df2a1a2ebe895c277ea267434476acff7758fd6`，分支 `main`，`main...origin/main` 无分歧 | `git -C /tmp/qv-suntory rev-parse HEAD; git status -sb` | `VERIFIED_RUNTIME` |
| 工作树干净（`git status --porcelain` 输出 0 行）；`pnpm-lock.yaml` 抽验：`git show HEAD:pnpm-lock.yaml | sha256sum` = 工作树 sha256 = `1af9b541…3e049f`（即未被改动） | `git status --porcelain \| wc -l`；`git show HEAD:pnpm-lock.yaml \| sha256sum`；`sha256sum pnpm-lock.yaml` | `VERIFIED_RUNTIME` |
| 仓库 `Skyline-Gazer/Suntory`：`default_branch=main`、`visibility=public`、`fork=false`、`archived=false`、`homepage=https://suntory-two.vercel.app/`、`pushed_at=2026-11-29T12:50:23Z`、`size=63349`（KB） | `gh api repos/Skyline-Gazer/Suntory --jq '{...}'` | `VERIFIED_RUNTIME` |
| 远程分支只有 `main`、`audit-and-analysis`；本地另有 4 个**未并入** `main` 的特性分支（`git branch --no-merged main`：`chore/asset-provenance`、`docs/agent-doc-system`、`fix/ci-main-triggers`、`fix/encrypted-metadata`），其内容已以 squash 形式落地为 PR **#14 / #13 / #12 / #11**（与 `git log --oneline` 的提交标题一一对应） | `gh api repos/Skyline-Gazer/Suntory/branches --jq '.[].name'`；`git branch --merged main`；`git branch --no-merged main`；`gh pr list --state merged --json number,title`；`git log -6 --format='%h %s'` | `VERIFIED_RUNTIME` |
| 上游参考 `CuteLeaf/Firefly` @ `5de25c40cf3778451107dd2508e869536dac27ad`，`default_branch=master`、`stars=2511`、`pushed_at=2026-11-28T05:52:46Z`，提交时间 `2026-11-26T13:14:07Z`，标题 `test(code-groups): wait for Swup content swap before injecting return link (#730)` | `gh api repos/CuteLeaf/Firefly/commits/5de25c40...`；`gh api repos/CuteLeaf/Firefly` | `VERIFIED_RUNTIME` |
| 文档仓库 HEAD = `f4559e6008040a86ca34981b2c1103dadffc9fb4`，工作树干净，`origin=https://github.com/Skyline-Gazer/Firefly-Docs`，`package.json` 为 `firefly-docs@1.0.0`，devDeps 仅 `vitepress ^1.6.3`、`vue ^3.5.13`，`zh/`+`en/` 共 75 个 `.md` | `git -C /tmp/ff-docs rev-parse HEAD; git status --porcelain \| wc -l`；`cat /tmp/ff-docs/package.json`；`find /tmp/ff-docs/zh /tmp/ff-docs/en -name '*.md' \| wc -l` | `VERIFIED_RUNTIME` |
| 本地仓库只有 `origin` 一个 remote（指向 `Skyline-Gazer/Suntory`），**没有** 上游 remote；上游提交对象是随历史导入的 | `git -C /tmp/qv-suntory remote -v` | `VERIFIED_RUNTIME` |
| 无 git tag（`git describe --tags --always` 直接回 `9df2a1a`，`git tag` 为空），版本号唯一来源是 `package.json:4` | `git describe --tags --always; git tag` | `VERIFIED_RUNTIME` |
| 未决 Issue / PR 快照（采集时刻）：Suntory 8 open issues、0 open PR、1 closed issue、5 closed PR（其中 4 merged）；上游 Firefly 24 open issues、30 open PR | `gh api "search/issues?q=repo:.../Suntory+is:issue+is:open" --jq .total_count`（is:pr / is:closed / is:merged 同法） | `VERIFIED_RUNTIME` |

---

## 2. 工具链与依赖

| 事实 | 证据 | 等级 |
|---|---|---|
| `name=firefly` | `package.json:2` | `VERIFIED_STATIC` |
| `version=6.17.0` | `package.json:4` | `VERIFIED_STATIC` |
| `engines.node = ">=22.23.4"`（仅 node 一项 engine） | `package.json:5-7` | `VERIFIED_STATIC` |
| `packageManager = "pnpm@12.23.0"` | `package.json:8` | `VERIFIED_STATIC` |
| `type=module` | `package.json:3` | `VERIFIED_STATIC` |
| scripts 共 18 条 | `package.json:9-27`；`jq '.scripts\|length' package.json` → 18 | `VERIFIED_STATIC` |
| `build` 为 8 段链：`generate-github-card-data.ts` → `generate-lqips.ts` → `generate-vndb-covers.ts` → `astro build --force` → `prune-pio-assets.ts` → `subset-fonts.ts` → `minify-inline-scripts.ts` → `run-pagefind.ts` | `package.json:13` | `VERIFIED_STATIC` |
| 其余脚本关键项：`dev/start=astro dev`、`check=astro check`、`preview=astro preview`、`type-check=tsc --noEmit --isolatedDeclarations`、`preinstall=npx only-allow pnpm`、`format/lint=biome format|check --write ./src ./scripts`、`lqips`、`github-cards`、`test:code-groups=playwright test`、`check:links=node scripts/check-doc-links.mjs`、`test:links=node --test scripts/check-doc-links.test.mjs`、`new-post`、`new-dynamic`/`new-d` | `package.json:9-27` | `VERIFIED_STATIC` |
| `dependencies=69`、`devDependencies=14`、`peerDependencies=0`（键不存在）、`optionalDependencies=0`（键不存在）；`patchedDependencies`、`pnpm.onlyBuiltDependencies`、`resolutions`、`overrides` **在 package.json 中均不存在**（`grep` 退出码 1） | `package.json:29`（deps 起）、`package.json:100`（devDeps 起）；`jq '{deps:(.dependencies\|length),dev:(.devDependencies\|length)}'`；`grep -n "patchedDependencies\|onlyBuiltDependencies\|resolutions\|overrides" package.json` | `VERIFIED_STATIC` |
| 运行时锚点（`package.json:29-98` dependencies / `package.json:100-115` devDependencies）：`astro=7.4.13`（精确锁定）、`@astrojs/svelte=9.1.6`（精确锁定）、`@astrojs/cloudflare=^14.4.9`、`@astrojs/mdx=^8.1.6`、`@astrojs/sitemap=^3.7.6`、`@swup/astro=^1.8.0`、`astro-expressive-code=^0.44.4`、`@mermanjs/{node,web}=0.11.0`（精确锁定）、`tailwindcss=^4.3.5` 与 `@tailwindcss/vite=^4.3.5`（后者为 devDependency，`package.json:106`，经 `astro.config.mjs:427` 的 `vite.plugins` 调用） | `grep -n "tailwind\|@mermanjs\|swup\|expressive" package.json`；`astro.config.mjs:1-30` import 列表；`astro.config.mjs:426-430` | `VERIFIED_STATIC` |
| 工作区：`package.json` 内无 `workspaces`；`pnpm-workspace.yaml` 声明 `packages: ['.']`（单包），`allowBuilds: {esbuild: true, workerd: true}`，`minimumReleaseAgeExclude: [rehype-code-group@2.0.1]`，`overrides: {katex: "^0.19.1"}` | `pnpm-workspace.yaml:1-7`（7 行） | `VERIFIED_STATIC` |
| pnpm 行为开关：`manage-package-manager-versions = true`（单行，无末尾换行） | `.npmrc`（38 B） | `VERIFIED_STATIC` |
| 锁文件：`pnpm-lock.yaml`，472695 B / 13602 行，`lockfileVersion: '9.0'`；sha256 `1af9b541bf153daeab0daa0f2478376292988be9da73119e1d0cbff7bc3e049f` | `stat -c '%s'; wc -l; head -2`；`sha256sum pnpm-lock.yaml` | `VERIFIED_RUNTIME` |
| 锁文件含 **两个 YAML 文档**：doc#1 为 pnpm 自举锁（`importers.'.'` 只有 `configDependencies: {}` 与 `packageManagerDependencies.pnpm 12.23.0`，17 packages / 17 snapshots，`@pnpm/exe.*` 平台包）；doc#2 为项目图（`importers.'.'` = 69 dependencies + 14 devDependencies，1377 packages / 1379 snapshots，含 `overrides: katex ^0.19.1`） | `python3 -c "list(yaml.safe_load_all(open('pnpm-lock.yaml')))"`；`sed -n '1,13p;176,190p' pnpm-lock.yaml` | `VERIFIED_RUNTIME` |
| 该双文档形态**不是 G2 引入**：`git show 5de25c40:pnpm-lock.yaml`、`git show 6d3a1d5^:pnpm-lock.yaml`、`git show 1f8aac3:pnpm-lock.yaml` 同样各含 2 个 `lockfileVersion` 文档（13957 行版本亦如此） | `for c in ...; do git show $c:pnpm-lock.yaml \| grep -c '^lockfileVersion'; done` | `VERIFIED_STATIC` |
| 同步性：`package.json` 全部 83 个依赖的 `specifier` 与锁文件 doc#2 `importers.'.'.{dependencies,devDependencies}` 逐一相等，**mismatch = 0** | `python3` 逐项比对（复现块第 2 段的 `lockcheck` 注释处） | `VERIFIED_RUNTIME` |
| `pnpm install --frozen-lockfile` 的真实结果：**未执行**（约束禁止 `pnpm install`），双文档锁文件是否被 pnpm 12 接受属 `NOT_VERIFIED` | — | `NOT_VERIFIED` |
| Node/pnpm 版本钉法：无 `.nvmrc`/`.node-version`（顶层目录清单中不存在），仅靠 `engines.node` + `packageManager`；CI 侧为 node 矩阵 `[22, 24]`（`build.yml:19-20,49-50`）与 node `'24'`（`deploy.yml:31`） | `ls -a`；`.github/workflows/build.yml:19-20`；`.github/workflows/deploy.yml:31` | `VERIFIED_STATIC` |

---

## 3. 构建与路由形态

| 事实 | 证据 | 等级 |
|---|---|---|
| `site: siteConfig.site_url`，实值 `https://firefly.cuteleaf.cn`（仍是上游演示域；与仓库 `homepage=https://suntory-two.vercel.app/` 不一致） | `astro.config.mjs:140`；`src/config/siteConfig.ts:51`；`gh api repos/Skyline-Gazer/Suntory --jq .homepage` | `VERIFIED_STATIC` + `VERIFIED_RUNTIME` |
| `base: "/"` | `astro.config.mjs:142` | `VERIFIED_STATIC` |
| `trailingSlash: "always"` | `astro.config.mjs:143` | `VERIFIED_STATIC` |
| `adapter` 条件化：仅当 `process.env.CF_WORKERS` 为真时启用 `cloudflare({ prerenderEnvironment: "node" })`，否则 `undefined`（纯静态） | `astro.config.mjs:132-136` | `VERIFIED_STATIC` |
| `pnpm build` 串联 **8 段命令**（7 个 `npx tsx` 脚本 + 1 次 `astro build --force`），`package.json:13` 原文顺序：`generate-github-card-data.ts` → `generate-lqips.ts` → `generate-vndb-covers.ts` → `astro build --force` → `prune-pio-assets.ts` → `subset-fonts.ts` → `minify-inline-scripts.ts` → `run-pagefind.ts` | `jq -r '.scripts.build' package.json`；`sed -n '13p' package.json` | `VERIFIED_STATIC` |
| `fonts` 为 IIFE：`fontConfig.enable` 为 `false` 时返回 `[]` 跳过 Astro Font API；实际 `enable: true`（`src/config/fontConfig.ts:89`），`selected: ["system"]`（`src/config/fontConfig.ts:92`），故经 `collectUsedFontCssVars` 过滤后按 provider 映射 | `astro.config.mjs:146-179`；`src/config/fontConfig.ts:89-92` | `VERIFIED_STATIC` |
| `image.layout = "none"`（只约束 Markdown 正文图片，组件自传 width/layout） | `astro.config.mjs:184-187` | `VERIFIED_STATIC` |
| integrations 顺序（`astro.config.mjs:189-356`）：`swup`(:190) → `icon`(:221) → `expressiveCode`(:232) → `svelte`(:306) → `sitemap`(:307) → `hideEncryptedFromSitemap`(:354，本地内联) → `mdx`(:355) | `astro.config.mjs:189-356`；`grep -n "swup({\|icon({\|expressiveCode({\|svelte(),\|sitemap({\|mdx(),\|hideEncryptedFromSitemap()," astro.config.mjs` | `VERIFIED_STATIC` |
| `swup` 配置要点：`theme:false`、`animationClass:"transition-swup-"`、6 个 container（`#banner-overlay-container`、`#banner-dim-container`、`#swup-container`、`#left-sidebar-dynamic`、`#right-sidebar-dynamic`、`#floating-toc-wrapper`）、`smoothScrolling:false`、`cache:true`、`preload:{hover:true,visible:true}`、`accessibility:true`、`updateHead:true`、`updateBodyClass:false`、`globalInstance:true`、`skipPopStateHandling` 放行含 `#` 锚点 | `astro.config.mjs:190-220` | `VERIFIED_STATIC` |
| `icon` 集成 include 7 组图标集全量（`material-symbols`、`fa7-brands`、`fa7-regular`、`fa7-solid`、`simple-icons`、`mdi`、`mingcute`） | `astro.config.mjs:221-231` | `VERIFIED_STATIC` |
| `expressiveCode` 主题取 `expressiveCodeConfig.{darkTheme,lightTheme}`，`useDarkModeMediaQuery:false`，`themeCssSelector: [data-theme='<name>']`；插件条件化：`pluginLanguageBadge.enable=true`、`pluginLanguageLogo.enable=false`、`pluginCollapsible.enable=true`（`lineThreshold:15`、`previewLines:8`、`defaultCollapsed:true`）、`pluginCollapsibleSections()` 与 `pluginLineNumbers()` 无条件启用 | `astro.config.mjs:232-305`；`src/config/expressiveCodeConfig.ts:20-38` | `VERIFIED_STATIC` |
| 自定义构建钩子 **`hideEncryptedFromSitemap`**（`astro:build:done`，唯一自定义 hook，`name: "hide-encrypted-from-sitemap"`）：扫描 `dir` 下所有 `.html`，用 `ENCRYPTED_TAG` 正则（`data-encrypted` + `data-slug`）识别加密/受保护页，再按 `galleryConfig.albums[].password` 补充受保护相册路径，逐条从 `sitemap-*.xml` 的 `<url>` 块中删除；目的：配置期读不到 `frontmatter.password`，只能在构建后用产物回填，保持 `noindex` 一致（注释引用 issue #3） | `astro.config.mjs:71-131`（`ENCRYPTED_TAG` 71-72、hook 起 `78`、hook 名 `80`、`astro:build:done` `82`、挂载 `354`） | `VERIFIED_STATIC` |
| `sitemap.filter` 按 `siteConfig.pages.*` 过滤：`/dynamic/`、`/gallery/*`、`/friends/`、`/guestbook/`、`/booknav/`、`/bilibili/`、`/bangumi/`、`/vndb/`、`/myanimelist/`、`/sponsor/`，另在评论关闭时剔除 `/dynamic/comments/` | `astro.config.mjs:307-353` | `VERIFIED_STATIC` |
| 页面特性开关（`siteConfig.pages`）：`friends=true`、`guestbook=true`、`dynamic=true`、`projects=true`、`gallery=true`、`booknav=true`、`bilibili=false`、`bangumi=false`、`vndb=false`、`mal=false`、`sponsor=true`；源码注释原文即“设为false会返回404并自动隐藏对应的导航栏菜单项”（`siteConfig.ts:9`） | `src/config/siteConfig.ts:10-41`；`src/config/siteConfig.ts:9` | `VERIFIED_STATIC` |
| 其他开关：`commentConfig.type="none"`（评论默认关闭）、`plantumlConfig.enable=true`、`dynamicConfig.memos.enable=false`、`siteConfig.post.rehypeCallouts.enablePythonMarkdownAdmonitions=false`、`pioConfig.spineModelConfig.enable=false` 与 `live2dWidget.enable=false` | `src/config/commentConfig.ts:5`；`src/config/plantumlConfig.ts:17`；`src/config/dynamicConfig.ts:30`；`src/config/siteConfig.ts:233`；`src/config/pioConfig.ts:6,88` | `VERIFIED_STATIC` |
| Markdown 处理链：remark `packageManagers`→`codeGroup`→（可选）`admonitionToBlockquoteCallout`→`math`→`readingTime`→`wikiLink`→`imageGrid`→`excerpt`→`directive`→`sectionize`→`parseDirectiveNode`→`mermaid`→`plantuml`；rehype `katex`→`callouts`→`slug`→`codeGroup`→`mermaid`→`plantuml`→`diagramPanZoom`→`figure`→`imageReferrerPolicy`→`externalLinks`→`emailProtection(base64)`→`components(github)`→`autolinkHeadings` | `astro.config.mjs:357-425` | `VERIFIED_STATIC` |
| Vite 构建：`minify:"esbuild"`、`drop:["debugger"]`、`pure:["console.log","console.debug"]`（保留 `warn/error`）、`cssCodeSplit:true`、`cssMinify:"esbuild"`、`assetsInlineLimit:4096` | `astro.config.mjs:426-464` | `VERIFIED_STATIC` |
| 路由文件 32 个 = 25 个 `.astro` + 7 个 `.ts` 端点（`api/allPostMeta.json.ts`、`api/dynamic.json.ts`、`atom.xml.ts`、`llms.txt.ts`、`og/[...slug].ts`、`robots.txt.ts`、`rss.xml.ts`）；同一路由存在 `.astro`+`.ts` 双实现（`atom.astro`/`atom.xml.ts`、`rss.astro`/`rss.xml.ts`） | `find src/pages -type f`；`find src/pages -name '*.astro'\|wc -l`；`find src/pages -name '*.ts'\|wc -l` | `VERIFIED_RUNTIME` |
| `src/components/**/*.svelte` 共 28 个：`common/` 9、`pages/` 14、`controls/` 3、`misc/` 1、`widget/` 1，其余子目录（`analytics/`、`comment/`、`features/`、`layout/`）为 0 | `find src/components -name '*.svelte' \| wc -l`；`for d in src/components/*/; do ...` | `VERIFIED_RUNTIME` |
| `src/content/posts` 共 14 篇（13 `.md` + 1 `.mdx`，含 `guide/` 子目录 3 篇与 `draft.md`），另有 15 个 `.avif` 配图；`src/content` 顶层 4 个集合：`dynamic`、`posts`、`projects`、`spec`（`spec` 含 `about.md`/`friends.mdx`/`guestbook.md`） | `find src/content/posts -name '*.md*'`；`find src/content/posts -type f \| sed 's/.*\.//' \| sort \| uniq -c`；`ls -la src/content`；`ls src/content/spec` | `VERIFIED_RUNTIME` |
| `tests/site/*.spec.ts` **不存在**（`tests/` 目录缺失，计数 0）；真实 Playwright 用例 2 个：`src/components/features/CodeGroupManager.spec.ts`、`src/components/features/EncryptedSurfaces.spec.ts`，`playwright.config.ts` 中 `testDir: "src/components/features"`、`testMatch` 显式列这两文件、port `4336`、`workers:1`、`retries: CI?1:0`、`webServer.command = pnpm preview --host 127.0.0.1 --port 4336` | `find . -name '*.spec.ts'`（2 项）；`playwright.config.ts:3,7-8,11-12,14-21`（文件共 22 行） | `VERIFIED_RUNTIME` + `VERIFIED_STATIC` |
| 顶层目录 8 个（非隐藏）：`dist/`、`docs/`、`node_modules/`、`public/`、`rules/`、`scripts/`、`src/`、`test-results/`；隐藏目录 `.agents/`、`.astro/`、`.github/`、`.git/`；`dist/`、`test-results/`、`.astro/`、`node_modules/` 均被 `.gitignore` 忽略（第 2/4/10/13 行） | `ls -d */; ls -a`；`grep -n "dist\|test-results\|\.astro\|node_modules" .gitignore`（`.gitignore` 共 52 行） | `VERIFIED_RUNTIME` + `VERIFIED_STATIC` |
| 部署面三套并存：`vercel.json`（`buildCommand=pnpm build`、`outputDirectory=dist`、`installCommand=pnpm install`、`framework=astro`、全站 4 个安全头 + `/_astro/*` 一年 immutable）、`wrangler.jsonc`（`name=firefly`、`compatibility_date=2025-01-01`、`nodejs_compat`、`assets.directory=./dist`）、`@astrojs/cloudflare` 适配器（`CF_WORKERS` 门控） | `vercel.json`；`wrangler.jsonc`；`astro.config.mjs:132-136` | `VERIFIED_STATIC` |

---

## 4. CI 与守卫

| 事实 | 证据 | 等级 |
|---|---|---|
| 工作流 3 个：`Code quality`（`biome.yml`）、`Build and Check`（`build.yml`）、`Deploy to GitHub Pages`（`deploy.yml`） | `ls .github/workflows/`；`head -1` 各文件 | `VERIFIED_RUNTIME` |
| `biome.yml`：触发器 `push`/`pull_request` @ `branches:[main]`；单 job `quality`（`ubuntu-latest`）：checkout（pinned SHA `3d3c42e5aac5ba805825da76410c181273ba90b1`，注释 `# v7.0.1`）→ setup-biome（pinned `4c91541eaada48f67d7dbd7833600ce162b68f51`，`# v2.7.1`）→ `biome ci ./src --reporter=github` → `biome ci ./scripts --reporter=github` | `.github/workflows/biome.yml:1-20` | `VERIFIED_STATIC` |
| `build.yml`：触发器 `push`/`pull_request` @ `branches:[main]`；`concurrency.group=${{ github.workflow }}-${{ github.ref }}`、`cancel-in-progress:true`；`permissions.contents=read`；两个 job 均矩阵 `node:[22,24]` | `.github/workflows/build.yml:1-16` | `VERIFIED_STATIC` |
| `build.yml` job `check`：Node（pinned `949feb2413d6458794dcd2491c4babbbce0c15c1`，`# v7.1.0`）→ checkout → pnpm（pinned `ea17c68df8912ef543352723c149a84f56e3d413`，`# v6.1.0`，`run_install:false`）→ `pnpm install --frozen-lockfile` → `pnpm astro check` → 仅 node 22 跑 `pnpm check:links` | `.github/workflows/build.yml:17-45` | `VERIFIED_STATIC` |
| `build.yml` job `build`：同套 setup → `pnpm install --frozen-lockfile` → `pnpm astro build` → 仅 node 22：`pnpm exec playwright install --with-deps chromium` + `pnpm test:code-groups` | `.github/workflows/build.yml:47-79` | `VERIFIED_STATIC` |
| `deploy.yml`：触发器 `push @ branches:[master]` + `workflow_dispatch`（**不含 main**）；`permissions: contents:read, pages:write, id-token:write`；`concurrency.group="pages"`、`cancel-in-progress:false` | `.github/workflows/deploy.yml:3-17` | `VERIFIED_STATIC` |
| `deploy.yml` **上游专属守卫**：`build` 与 `deploy` 两个 job 各有 `if: github.repository == 'CuteLeaf/Firefly'`（`deploy.yml:22`、`deploy.yml:55`，注释 `Bootstrap isolation: this Pages deploy must only ever run in the upstream repository.`）；守卫由 Suntory 提交 `968208c`（`chore(bootstrap): restrict upstream Pages deploy workflow to upstream repository`，仅 `deploy.yml` +3 行）引入 | `.github/workflows/deploy.yml:22,55`；`grep -n "github.repository ==" .github/workflows/deploy.yml`；`git show --stat 968208c` | `VERIFIED_STATIC` |
| `deploy.yml` 步骤：checkout/node 24/pnpm（`run_install:false`）→ `pnpm install --no-frozen-lockfile` → `pnpm run build` → `touch dist/.nojekyll` → `actions/upload-pages-artifact@v5`（`path: dist`、`include-hidden-files: true`）→ `actions/deploy-pages@v5`；action 用**浮动 tag**（`@v7`/`@v6`），与 `build.yml`/`biome.yml` 的 SHA 钉法不一致 | `.github/workflows/deploy.yml:20-63`；`grep -n "uses:" .github/workflows/deploy.yml` | `VERIFIED_STATIC` |
| Suntory 对 CI 触发器的改写：`d11fdbf` 把 `build.yml`/`biome.yml` 的 `branches: [master]` 改为 `[main]`，并新增 `scripts` 的 biome 步骤与 `pnpm check:links` 步骤（`+11/-5`） | `git show d11fdbf -- .github/workflows/build.yml .github/workflows/biome.yml` | `VERIFIED_STATIC` |
| 推论：在 `Skyline-Gazer/Suntory` 上，`build`+`biome` 会随 `main` 的 push/PR 运行；`deploy.yml` 既不匹配 `main` 的 push，又被 `github.repository` 守卫阻断，只有在 `master` 分支 push 或手动 dispatch 时才进入 job，而 job 级 `if` 仍为假 → 该仓库不会通过此工作流部署 | 上述三条事实组合 | `INFERRED` |
| `dependabot.yml`：npm 生态 `/` 每日，group `patch-updates`/`minor-updates`（`ignore` 一切 major）；github-actions 每周，group `github-actions` | `.github/dependabot.yml:1-30` | `VERIFIED_STATIC` |
| 其他 GitHub 元数据文件：`FUNDING.yml`、`ISSUE_TEMPLATE/{01-bug_report,02-feature_request,03-custom_issue}.yml`、`pull_request_template.md` | `find .github -maxdepth 2 -type f` | `VERIFIED_RUNTIME` |

> 注：本环境对部分标识符做了占位渲染（例如 checkout/setup-node/setup-pnpm/setup-biome 的仓库名显示为 `actions/checkout`、`actions/setup-node`、`pnpm/action-setup`、`biomejs/setup-biome`）。上表的用途是引用 `SHA` 与 `# vX` 注释；`owner/repo` 字面量记为 `NOT_VERIFIED`，以 SHA 为准。

---

## 5. 与上游的真实谱系

| 事实 | 证据 | 等级 |
|---|---|---|
| **5de25c40 是 HEAD 的真祖先**：`git merge-base HEAD 5de25c40cf37...` 输出 `5de25c40cf3778451107dd2508e869536dac27ad` 本身；`git merge-base --is-ancestor` 退出码 0 | `git merge-base HEAD 5de25c40...`；`git merge-base --is-ancestor 5de25c40... HEAD && echo YES_ANCESTOR` | `VERIFIED_RUNTIME` |
| 本地 `5de25c4` 的全 SHA 恰为 `5de25c40cf3778451107dd2508e869536dac27ad`，与上游 `commits/5de25c40` 返回的 `sha` 一致 → 同一提交对象，不是同名不同内容的复制 | `git rev-parse 5de25c4`；`gh api repos/CuteLeaf/Firefly/commits/5de25c40... --jq .sha` | `VERIFIED_RUNTIME` |
| ahead = **6**，behind = **0**（本地计数） | `git rev-list --count 5de25c40...HEAD` → 6；`git rev-list --count HEAD..5de25c40...` → 0 | `VERIFIED_RUNTIME` |
| GitHub 侧同结论：`Skyline-Gazer/Suntory/compare/5de25c40...9df2a1a` → `status="ahead"`、`ahead_by=6`、`behind_by=0`、`total_commits=6`、`merge_base_commit.sha=5de25c40cf3778451107dd2508e869536dac27ad` | `gh api repos/Skyline-Gazer/Suntory/compare/5de25c40...9df2a1a --jq '{status,ahead_by,behind_by,total_commits,merge_base}'` | `VERIFIED_RUNTIME` |
| **跨仓库** `CuteLeaf/Firefly/compare/5de25c40...9df2a1a` 不可用：GitHub 返回 `404 Not Found`（compare API 只在单仓库内解析），故谱系结论由“同仓库 compare + 本地 merge-base”两条独立证据支撑 | `gh api repos/CuteLeaf/Firefly/compare/5de25c40...9df2a1a` | `VERIFIED_RUNTIME` |
| Suntory 不是 GitHub fork（`fork=false`），却在仓库内保存了与上游**字节一致**的提交对象（见上一行），且没有 upstream remote → 谱系只能通过对象/merge-base 证明，不能靠 fork 关系推断 | `gh api repos/Skyline-Gazer/Suntory --jq .fork`；`git remote -v`；`git cat-file -p 5de25c4` | `VERIFIED_RUNTIME` |
| 6 个增量提交（基线上全部为 Suntory 自有）：`968208c`（deploy 守卫）、`1f57a0d`（排除未授权模型/音频资产，75 files/-10929）、`1585aab`（agent 文档体系）、`d11fdbf`（CI 触发 main + 文档链接检查）、`fd40ac4`（加密内容排除出 sitemap 与派生元数据）、`9df2a1a`（移除未授权第三方资产并记录 provenance） | `git log --oneline 5de25c40...HEAD` | `VERIFIED_RUNTIME` |

**结论：真祖先**（`5de25c40` 是 `9df2a1a` 的祖先，ahead 6 / behind 0，merge-base = `5de25c40cf37…`）。

---

## 6. 已移出资产

| 事实 | 证据 | 等级 |
|---|---|---|
| `1f57a0d`（`chore(bootstrap): exclude unlicensed third-party model and audio assets from working tree`）：75 files changed，10929 deletions，全为二进制/文本资产删除，无替代文件 | `git show --stat 1f57a0d \| tail -2` | `VERIFIED_STATIC` |
| 其中：Live2D `snow_miku`（`model.json` 23 行、`model.moc` 315236 B、`motions/idle/idle.mtn` 54 行、`textures/texture_00.png` 5661607 B）；Spine `firefly/1310.*`（`1310.atlas` 212 行、`1310.json` 10640 行、`1310.png` 411762 B、`1310.spine` 143368 B + `images/*.png` 数十张）；音频 `*.mp3` 936680 B、`*.wav` 7488044 B；音乐封面 `109951169585655912.webp` 34764 B | `git show --stat 1f57a0d` | `VERIFIED_STATIC` |
| `9df2a1a`（`chore(assets): remove unlicensed third-party assets and record provenance (#6) (#14)`）：15 files，`+80/-296` | `git show --stat 9df2a1a` | `VERIFIED_STATIC` |
| `9df2a1a` 删除的资产：`public/assets/images/ad/ad1.webp`（73824 B）、`public/assets/images/sponsor/alipay.png`（4292 B）、`public/assets/images/sponsor/wechat.png`（128000 B）、`public/pio/README.md`（135 行）、`public/pio/static/spine-player.min.css`（1 行）、`public/pio/static/spine-player.min.js`（142 行）、`src/constants/lqips.json` 减 3 行；新增 `docs/asset-provenance.md`（60 行） | `git show --stat 9df2a1a`；`git show 9df2a1a -- src/constants/lqips.json` | `VERIFIED_STATIC` |
| 代码侧同步收口：`sidebarConfig.ts` 广告位 `image.src`/`image.link` 置空（原 `https://haoka.lot-ml.com/plugreg.html?agentid=1423316`）；`sponsorConfig.ts` 四个打赏渠道 `qrCode`/`link` 置空且 `enabled: false`（支付宝/微信/ko-fi/爱发电，原 ko-fi `https://ko-fi.com/cuteleaf`、爱发电 `https://ifdian.net/a/cuteleaf`） | `git show 9df2a1a -- src/config/sidebarConfig.ts src/config/sponsorConfig.ts` | `VERIFIED_STATIC` |
| 现状：`public/pio/` 目录整体已不存在，`public/assets/images/` 仅剩 `effects/`，`public/assets/images/{ad,sponsor}/` 均不存在 | `ls public/pio`（ENOENT）；`ls public/assets/images`；`ls public/assets/images/sponsor` | `VERIFIED_RUNTIME` |
| 残留引用（未被清理的路径常量）：`pioConfig.ts:11` 仍指向 `/pio/models/spine/firefly/1310.json`、`pioConfig.ts:93` 指向 `/pio/models/live2d/snow_miku/model.json`；`src/components/{widget,features}/SpineModel.astro` 仍引用 `/pio/static/spine-player.min.css|.js`。两个看板娘开关默认 `false`（`pioConfig.ts:6,88`），故默认构建不请求这些 404 路径 | `grep -rn "/pio/" src` | `VERIFIED_STATIC` |
| `build` 链第 5 步 `scripts/prune-pio-assets.ts` 的注释仍描述“`public/pio/` 有 15 MiB 模型，构建后按开关删除”；资产已移除，该步骤当前无可裁剪对象 | `scripts/prune-pio-assets.ts:1-12`；`package.json:13` | `VERIFIED_STATIC` |
| `fd40ac4`（`fix(security): keep encrypted content out of sitemap and derived metadata (#3) (#13)`）**无资产删除**：10 files，`+158/-10`，为 `astro.config.mjs` 新增 sitemap 钩子、`og/[...slug].ts`、`llms.txt.ts`、`api/allPostMeta.json.ts`、`posts/[...slug].astro`、`feed-utils.ts` 的派生元数据收口 + 新增 `EncryptedSurfaces.spec.ts`（65 行） | `git show --stat fd40ac4` | `VERIFIED_STATIC` |
| `d11fdbf`（`fix(ci): run build and biome on main and add a real doc link check (#7)`）**无资产删除**：13 files，`+260/-27`，为 CI 触发分支、`scripts/check-doc-links.mjs`（172 行）+ `check-doc-links.test.mjs`（52 行）、文档与 `package.json` 脚本接线 | `git show --stat d11fdbf` | `VERIFIED_STATIC` |

---

## 7. 未决项

| 项 | 现状 | 等级 |
|---|---|---|
| `pnpm-lock.yaml` 双 YAML 文档的运行时语义 | doc#1=pnpm 自举锁（`pnpm 12.23.0`）、doc#2=项目图，且上游 `5de25c40`/`6d3a1d5^`/`1f8aac3` 同样如此；`pnpm install --frozen-lockfile` 是否接受该形态，本会话受“禁止 install”约束未验证。注意 `build.yml:38,68` 用 `--frozen-lockfile`、`deploy.yml:40` 用 `--no-frozen-lockfile` | `NOT_VERIFIED` |
| CI action 的 `owner/repo` 字面量 | 本环境占位渲染（`actions/checkout` 等）；SHA 与 `# vX` 注释可证，仓库名不可证 | `NOT_VERIFIED` |
| `tests/site/*.spec.ts` | 该路径在三棵工作树中均不存在；真实用例为 `src/components/features/*.spec.ts`（2 个）。若后续文档沿用 `tests/site` 说法，属与树不符 | `VERIFIED_RUNTIME`（“不存在”） |
| `site` 与仓库 homepage 不一致 | `astro.config.mjs:140` → `https://firefly.cuteleaf.cn`（上游演示域），而仓库 `homepage=https://suntory-two.vercel.app/`；G2 是否改写 `siteConfig.site_url` 未在本基线内处置 | `INFERRED`（现象）/ 处置 `NOT_VERIFIED` |
| `public/pio` 资产移除后的 pio 功能可用性 | 两个开关默认关闭，默认构建无请求；一旦开启会命中不存在的 `/pio/**` 路径 | `INFERRED` |
| 上游 `master` 与 Suntory `main` 的分支模型差异 | 上游 `deploy.yml` 仍绑 `master`；Suntory 只保留 `main`，故 Pages 工作流在本仓库结构性失效（另有 repo 守卫） | `VERIFIED_STATIC`（触发配置）/ `INFERRED`（后果） |
| Issue/PR 计数是快照 | 采集于 `2026-11-29T12:58:47Z`；搜索 API 的 `total_count` 会随后续活动变化 | `VERIFIED_RUNTIME`（当刻） |

---

## 复现命令

```bash
# 0) 固定输入
cd /tmp/qv-suntory && git rev-parse HEAD && git status -sb && git status --porcelain | wc -l
git -C /tmp/ff-docs rev-parse HEAD && git -C /tmp/ff-docs status --porcelain | wc -l
gh api repos/Skyline-Gazer/Suntory  --jq '{full_name,visibility,default_branch,fork,homepage,pushed_at,size}'
gh api repos/CuteLeaf/Firefly --jq '{full_name,default_branch,stargazers_count,pushed_at,size}'
gh api repos/Skyline-Gazer/Suntory/branches --jq '.[].name'
git branch --merged main; git branch --no-merged main
gh pr list --state merged --json number,title,mergedAt --jq '.[]|"\(.number) \(.title)"'
date -u +%Y-%m-%dT%H:%M:%SZ

# 1) package.json 摘要
cd /tmp/qv-suntory
jq '{name,version,engines,packageManager,type}' package.json
jq '{scripts:(.scripts|length),deps:(.dependencies|length),dev:(.devDependencies|length),
     peer:(.peerDependencies//{}|length),optional:(.optionalDependencies//{}|length),
     patched:.patchedDependencies}' package.json
jq -r '.scripts|to_entries[]|"\(.key)=\(.value)"' package.json
grep -n "patchedDependencies\|onlyBuiltDependencies\|resolutions\|overrides" package.json
cat pnpm-workspace.yaml .npmrc

# 2) 锁文件：形态 + specifier 同步（run 前先确认 python3 有 PyYAML）
sha256sum pnpm-lock.yaml && wc -l pnpm-lock.yaml && stat -c '%s bytes' pnpm-lock.yaml && head -2 pnpm-lock.yaml
git show HEAD:pnpm-lock.yaml | sha256sum            # 与工作树一致即未改
for c in 5de25c40 6d3a1d5 6d3a1d5^ 1f8aac3; do
  printf '%s docs=%s\n' "$c" "$(git show $c:pnpm-lock.yaml | grep -c '^lockfileVersion')"
done
python3 - <<'PY'   # lockcheck：doc#2 importer 与 package.json 的 specifier 逐项比对
import json, yaml
pkg = json.load(open('package.json'))
doc = list(yaml.safe_load_all(open('pnpm-lock.yaml')))[1]['importers']['.']
bad = [(k,n,s,(doc.get(k,{}).get(n) or {}).get('specifier'))
       for k in ('dependencies','devDependencies')
       for n,s in pkg[k].items()
       if (doc.get(k,{}).get(n) or {}).get('specifier') != s]
print("checked:", sum(len(pkg[k]) for k in ('dependencies','devDependencies')), "mismatch:", len(bad))
for i,d in enumerate(yaml.safe_load_all(open('pnpm-lock.yaml'))):
    print(i, len(d.get('packages',{})), len(d.get('snapshots',{})), list(d['importers']['.'].keys()))
PY

# 3) astro 配置 / 路由 / 组件 / 内容 / 测试形态
grep -n "site:\|base:\|trailingSlash\|adapter =\|integrations:\|hideEncryptedFromSitemap\|astro:build:done\|CF_WORKERS\|sitemap({\|fonts:" astro.config.mjs
grep -n "site_url" src/config/siteConfig.ts
sed -n '1,45p' src/config/siteConfig.ts                 # pages 开关
find src/pages -type f | sort && \
  echo "astro=$(find src/pages -name '*.astro'|wc -l) ts=$(find src/pages -name '*.ts'|wc -l)"
echo "svelte=$(find src/components -name '*.svelte'|wc -l)"
for d in src/components/*/; do printf '%s %s\n' "$d" "$(find $d -name '*.svelte'|wc -l)"; done
find src/content/posts -name '*.md*' | sort && find src/content/posts -type f | sed 's/.*\.//' | sort | uniq -c
find . -name '*.spec.ts' -not -path './node_modules/*'; sed -n '1,25p' playwright.config.ts
ls -d */ && ls -a && cat .gitignore
cat vercel.json wrangler.jsonc

# 4) CI 与守卫
for f in .github/workflows/*.yml; do echo "=== $f ==="; cat "$f"; done
grep -n "uses:" .github/workflows/*.yml
grep -n "github.repository ==" .github/workflows/deploy.yml
git show --stat 968208c && git show --stat d11fdbf
cat .github/dependabot.yml

# 5) 谱系（真祖先判定）
git merge-base HEAD 5de25c40cf3778451107dd2508e869536dac27ad
git merge-base --is-ancestor 5de25c40cf3778451107dd2508e869536dac27ad HEAD && echo YES_ANCESTOR
git rev-parse 5de25c4
git rev-list --count 5de25c40cf3778451107dd2508e869536dac27ad..HEAD   # ahead
git rev-list --count HEAD..5de25c40cf3778451107dd2508e869536dac27ad   # behind
git log --oneline 5de25c40cf3778451107dd2508e869536dac27ad..HEAD
git remote -v && git tag && git describe --tags --always
gh api repos/Skyline-Gazer/Suntory/compare/5de25c40cf3778451107dd2508e869536dac27ad...9df2a1a2ebe895c277ea267434476acff7758fd6 \
  --jq '{status,ahead_by,behind_by,total_commits,merge_base:.merge_base_commit.sha}'
gh api repos/CuteLeaf/Firefly/compare/5de25c40cf3778451107dd2508e869536dac27ad...9df2a1a2ebe895c277ea267434476acff7758fd6   # 预期 404：不支持跨仓库
gh api repos/CuteLeaf/Firefly/commits/5de25c40cf3778451107dd2508e869536dac27ad --jq '{sha,date:.commit.committer.date,msg:.commit.message}'

# 6) 资产移除
git show --stat 9df2a1a
git show --stat 1f57a0d
git show --stat fd40ac4
git show --stat d11fdbf
git show 9df2a1a -- src/config/sidebarConfig.ts src/config/sponsorConfig.ts src/constants/lqips.json
ls public/pio public/assets/images public/assets/images/sponsor
grep -rn "/pio/" src --include=*.ts --include=*.astro --include=*.svelte
sed -n '1,12p' scripts/prune-pio-assets.ts

# 7) Issue / PR 计数（快照）
for q in repo:Skyline-Gazer/Suntory+is:issue+is:open \
         repo:Skyline-Gazer/Suntory+is:pr+is:open \
         repo:Skyline-Gazer/Suntory+is:issue+is:closed \
         repo:Skyline-Gazer/Suntory+is:pr+is:closed \
         repo:Skyline-Gazer/Suntory+is:pr+is:merged \
         repo:CuteLeaf/Firefly+is:issue+is:open \
         repo:CuteLeaf/Firefly+is:pr+is:open; do
  printf '%s -> ' "$q"; gh api "search/issues?q=$q" --jq '.total_count'
done
```