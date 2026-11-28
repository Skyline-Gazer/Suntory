# G-root-governance

Counts: manifest 60, rows 60.

## Findings (candidate)

### F1 [可改] 文档把 `pnpm format` 定为提交前唯一强制步骤，CI 却按 linter 规则拦截
- 位置: `README.md:180,226`；`README.ja.md:163,201`；`README.zh-CN.md:163,205`；`README.zh-TW.md:163,201`；`CONTRIBUTING.md:117,132,152`；`package.json:58-59`；`.github/workflows/ci.yml:90`；`biome.json:28-45,51-66`
- 问题: `format` 脚本是 `biome format --write ./src`（`package.json:58`），只跑格式化；CI 的 Code quality job 跑 `pnpm exec biome ci ./src`（`ci.yml:90`），同时执行 lint 与格式只读校验。`biome.json:28-45` 启用 linter（recommended + 若干 error 规则），`:51-66` 的 overrides 只对 `.svelte/.astro/.vue` 关闭 `noUnusedImports`/`noUnusedVariables`，因此 `src/**/*.ts` 仍受 lint 约束。能自动修 lint 的 `pnpm lint`（`biome check --write ./src`，`package.json:59`）只出现在 `AGENTS.md:46`，四份 README 与 CONTRIBUTING 的命令表都没有它。
- 触发/影响: 在 `src/**/*.ts` 新增一个未使用 import，按 README 的“提交前必跑 pnpm format”执行后提交；format 不改 lint 违规，`ci.yml:90` 的 Code quality job 失败。文档未给出自动修复命令，贡献者只能手工改或将规则降级。
- 修: README/CONTRIBUTING/`rules/project-rules.md:76` 统一写成 `pnpm lint`（或让 `format` 同时执行 `biome check --write`），并在命令表中标注 CI 同名检查。
- 不修: 每个新贡献者的第一次 lint 失败都要自行猜命令；`--write` 脚本（`AGENTS.md:46`）与只读校验的职责边界只在 agent 文档里说明。
- 证据标签: VERIFIED_STATIC
- verification done: 读 `package.json` scripts 全段、`biome.json` 全文、`ci.yml:85-96`、四份 README 与 `CONTRIBUTING.md:88-155`；`grep -n 'pnpm lint' README*.md CONTRIBUTING.md` 无命中。

### F2 [该改] Issue 模板把新 issue 自动指派给上游作者，并把仓库 owner 写成 @saicaca
- 位置: `.github/ISSUE_TEMPLATE/01-bug_report.yml:5-7`；`.github/ISSUE_TEMPLATE/02-feature_request.yml:5-6,41`；对照 `README.md:11,230,238`
- 问题: bug 模板 `assignees: [L4Ph, saicaca]`，feature 模板 `assignees: [saicaca]`；feature 模板正文声明“repository owner, @saicaca”。本仓库 owner 是 `LyraVoid`（`README.md:11` 的 issues 链接、`README.md:238` 的 contributors 图、`README.zh-CN.md:11`）；`saicaca` 是上游 Fuwari 作者（`README.md:230`）。
- 触发/影响: 任何人在本仓库提交 bug/feature issue 都会被自动指派给 L4Ph、saicaca。若二者不是本仓库协作者，GitHub 静默丢弃指派；若是，则把无关的上游作者卷入 triage。feature 模板还向报告者传达错误的 owner 归属，并暴露第三方账号名作为责任主体。
- 修: 删除两个模板的 `assignees:` 块；`02-feature_request.yml:41` 改为当前 owner 或不点名。
- 不修: 每个新 issue 携带错误指派与错误责任归属，贡献者按模板提示去找错误的人。
- 证据标签: VERIFIED_STATIC
- verification done: 读三个 issue 模板全文；`grep -n 'saicaca' README.md` 仅命中致谢行（`:230`），非 owner 声明。

### F3 [该改] a11y 与组件规范仍要求往已被删除的 `tests/atoms/` 补测试
- 位置: `rules/a11y.md:3-5,108-109`；`rules/component-api.md:102-107`；对照 `rules/project-rules.md:55`
- 问题: `rules/a11y.md:5` 把 `tests/atoms/a11y.spec.ts`、`tests/atoms/interaction-depth.spec.ts` 写成“配套/质量闸门”，`:108-109` 要求把新组件加进其 `pages` 数组；`rules/component-api.md:106-107` 同样要求 `tests/atoms/*.spec.ts` 与 a11y 扫描清单。仓库 `tests/` 实际只有 `content/`、`fixtures/`、`plugins/`、`site/`、`utils/`（无 `atoms/`），且 `rules/project-rules.md:55` 明说“atoms 级测试体系已移除（2026-08，测试页/spec 删除、组件保留）”。
- 触发/影响: 新增原子组件时按 `rules/component-api.md:102-107` 执行，找不到可编辑的 spec；按 `rules/a11y.md:4-5` 认为 axe 双模式门禁覆盖组件级交互。实际只剩 `tests/site/a11y.spec.ts` 的真实页面扫描（`ci.yml:233` 的 comment-tests 与 `ci.yml:333` 的 style 分片都不含 atoms 页面）。
- 修: 两条规范改成“在 `tests/site/a11y.spec.ts` 增页 + 组件断言落在现有 site/plugins 测试”，或显式标注 atoms 测试体系重建前的适用范围。
- 不修: 规范与现实相反，贡献者按规范做的动作没有落点，组件级 a11y 覆盖被高估。
- 证据标签: VERIFIED_STATIC
- verification done: `ls tests`（无 `atoms`）；读 `rules/a11y.md` 全文、`rules/component-api.md:100-110`、`rules/project-rules.md:55`。

### F4 [可改] 规则与部署示例中 3 个仓库内路径不存在
- 位置: `.github/workflows/deploy.yml.example:12`；`rules/pitfalls.md:597`；`rules/pitfalls.md:601`
- 问题: 示例写“前置条件见 docs/content-separation.md”，实际文件是 `docs/content-separation/README.md`（`README.md:139`、`README.zh-CN.md:122` 均用正确路径）；pitfalls 写 `vite/icon/collections.ts`，实际文件在 `src/integration/vite/icon/collections.ts`；pitfalls 称 local 集合来自 `src/icons/*.svg`，但 `src/icons/` 不存在，`find src -name '*.svg'` 为空（该文件自身头注释 `src/integration/vite/icon/collections.ts:12` 也只把 `src/icons/*.svg` 记为历史来源）。
- 触发/影响: 使用者复制 `deploy.yml.example` 后按 `:12` 找前置条件文档得到 404；维护者按 pitfalls §11.1 打开图标集合实现得到 ENOENT，按 `src/icons/` 理解 local 图标落点也找不到目录。
- 修: 三处改为真实路径（`docs/content-separation/README.md`、`src/integration/vite/icon/collections.ts`），并说明 local 集合目录已不存在或已迁走。
- 不修: 照文档操作的人多一次无效查找；示例流水线的启用入口在第一步被文档阻断。
- 证据标签: VERIFIED_STATIC
- verification done: 用脚本抽取 `rules/`、`.agents/`、`README*.md`、`AGENTS.md`、`CONTRIBUTING.md`、`DESIGN.md`、`INDEX.md`、`.github/workflows/*.yml*` 中 199 个形如 `docs|tests|scripts|src|vite|public/...` 的引用做 `existsSync` 检查；20 个未命中里排除示例内容目录（`public/images/albums/summer/`）、被忽略的生成目录（`tests/site/visual.spec.ts-snapshots/`）、规范约定的待重建目录（`tests/atoms/*`、`docs/{audits,analysis,specs,plans,reports,evidence}/`）、前缀/外部仓库路径（`src/pages/atoms-`、`scripts/config.mjs`、`scripts/quick_validate.py`）后，剩上述 3 处真实断链；`find src -maxdepth 2 -type d -name '*icon*'` 仅返回 integration 侧目录。

### F5 [该改] Dependabot 只覆盖 npm，不覆盖 GitHub Actions，而所有 action 都是 SHA 固定
- 位置: `.github/dependabot.yml:2-4`；`.github/workflows/ci.yml:27,73,79`（同文件共 21 处 `uses:`）；`.github/workflows/content-validate.yml:55,69,79`；`.github/workflows/deploy.yml.example:81,84,100,109,116,138`
- 问题: dependabot 只有 `package-ecosystem: npm` 一项。三个 workflow 里每个 action 都用 40 位 SHA 固定（带 `# vX.Y.Z` 注释），且同一 action 在不同文件固定到不同大版本：`ci.yml:27` 为 `# v7.0.1`，`content-validate.yml:55` 为 `# v4.2.2`，`deploy.yml.example:81` 亦为 `# v4.2.2`。
- 触发/影响: 上游 action 发布安全修复或 EOL 时不会有任何自动 PR，SHA 固定永远停留；SHA 不可读，只有注释里的版本能提示新旧，而注释无人自动更新。content-validate 复用工作流（`content-validate.yml:15` 的 `@main` 调用约定）与被本仓库 CI 使用的同族 action 已跨两个大版本，修正需要人工比对 SHA。
- 修: `dependabot.yml` 增加 `package-ecosystem: github-actions`（`directory: "/"`），按现有 patch/minor 分组并保留版本注释；同时把 v4 系列的固定对齐到 v7（或反向对齐并在两处注明原因）。
- 不修: 供应链补丁靠人肉发现；跨 workflow 的大版本漂移继续存在。
- 证据标签: VERIFIED_STATIC
- verification done: `grep -n 'uses:' .github/workflows/*` 共 31 处以 `owner/repo@<40-hex>` 形式出现；读 `dependabot.yml` 全文（无 github-actions）。

### F6 [该改] README 让人跑 `pnpm test`，干净 checkout 上视觉用例没有基线图；视觉回归也不在任何 CI 分片
- 位置: `README.md:184`；`README.ja.md:167`；`README.zh-CN.md:167`；`README.zh-TW.md:167`；`package.json:61`；`playwright.config.ts:9`；`tests/site/visual.spec.ts:12,31-38,103`；`.gitignore:71`；`scripts/ci/list-style-regression-specs.mjs:6-9`；`rules/pitfalls.md:643,649-650`；`rules/visual-regression.md:19,44-46`
- 问题: `pnpm test` 就是 `playwright test`（`package.json:61`），`testDir: "./tests"`（`playwright.config.ts:9`）包含 `tests/site/visual.spec.ts` 的 12 个 `toHaveScreenshot` 断言（6 个页面 × light/dark，`visual.spec.ts:31-38,103`）。黄金图目录 `tests/site/visual.spec.ts-snapshots/` 被 `.gitignore:71` 忽略，规则文档要求新环境先跑 `--update-snapshots`（`rules/visual-regression.md:46`、`visual.spec.ts:12`），但四份 README 的命令表只写“Run the Playwright test suite”。同时该 spec 被 `scripts/ci/list-style-regression-specs.mjs:6-9` 从 CI style 分片排除，CI 从不运行它。`rules/pitfalls.md:643,649-650` 又断言“Playwright 测试不在 CI / 浏览器测试只能手工跑”，与 `ci.yml:233`、`ci.yml:333` 实际运行 comment-tests 与 style-tests 分片相矛盾；`rules/visual-regression.md:19` 说 8 张黄金图，实际 6 页面 × 2 = 12 张。
- 触发/影响: 新贡献者 clone 后执行 README 的 `pnpm test`，视觉用例因缺少基线图失败（Playwright 默认行为：无快照即失败；本次未执行，仅静态推断），必须先手工 `--update-snapshots` 才能得到绿色；维护者读 pitfalls 11.4 会认为浏览器测试没有 CI 保护，可能省略相应回归。
- 修: README 命令表把 `pnpm test` 标注为需先 `--update-snapshots`，或给视觉套件单独 script 并从默认 `test` 排除；pitfalls 11.4 改写为“CI 只跑被路径过滤命中的 comment/style 分片，visual 不在 CI”；`visual-regression.md:19` 改为 12。
- 不修: 默认测试入口在干净环境失败，测试策略文档继续误导回归决策。
- 证据标签: VERIFIED_STATIC
- verification done: 读 `package.json:26-63`、`playwright.config.ts` 全文、`visual.spec.ts:1-117`、`.gitignore` 全文、`list-style-regression-specs.mjs` 全文、`rules/visual-regression.md`、`rules/pitfalls.md:643-660`、`ci.yml:197-210,299-335`；未执行 Playwright。

### F7 [可改] AGENTS.md 的“常用命令”只有 Windows `.cmd` 形式
- 位置: `AGENTS.md:45-46`
- 问题: 仓库级 agent 指令人手一份的常用命令全部写成 `pnpm.cmd` / `npx.cmd`（Windows 批处理 shim）。同一仓库的 README 面向全平台，并把 `.cmd` 作为 Windows 特例（`README.zh-CN.md:91`）；CI 运行在 `ubuntu-24.04`（`ci.yml:201,303`）；`rules/project-rules.md:115` 把该写法明确限定为“系统 PowerShell，禁脚本执行”。
- 触发/影响: Linux/macOS 上的 agent 或贡献者照抄 `AGENTS.md:45` 的第一条 `pnpm.cmd astro dev --port 4321`，得到 `pnpm.cmd: command not found`（`pnpm.cmd` 是 Windows 专用 shim）；`AGENTS.md` 没有 project-rules §9 的 PowerShell 限定语境，因而该文档本身成为跨平台故障源。
- 修: `AGENTS.md:45-46` 改用 `pnpm`/`npx`，另起一行注明“PowerShell 执行策略禁脚本时改用 `.cmd` 变体”。
- 不修: 非 Windows 环境照文档执行的第一条命令即失败。
- 证据标签: VERIFIED_STATIC
- verification done: 读 `AGENTS.md` 全文；对照 `README.zh-CN.md:91`、`rules/project-rules.md:113-118`、`ci.yml` 的 `runs-on`。

## Feature / lean / standards notes

- 依赖一致性: `package.json` 的 73 个依赖条目与 `pnpm-lock.yaml` `importers:`（`:14-238`）一一对应，脚本比对结果 0 missing / 0 extra / 0 specifier mismatch；`lockfileVersion: '9.0'`（`pnpm-lock.yaml:1`），`svelte-check` 在 `package.json:138` 与 lock 中均为 4.7.8。
- pnpm 版本承诺可落地: `package.json:141-144` 同时有 `engines` 与 `packageManager: pnpm@11.28.2`，README 的 `corepack enable`（`README.zh-CN.md:84`）有对应字段；`ci.yml:318-319` 的注释也依赖该字段（`run_install: false`）。
- Action 固定: ci.yml 21 处 `uses:` 全为 40 位 SHA，`content-validate.yml:55-79` 4 处、`deploy.yml.example:81-138` 5 处同样固定；大版本在 ci（v7/v6/v7）与 content-validate（v4 系列）之间不一致（见 F5）。
- Dependabot 策略: 除 npm 外还显式屏蔽 semver-major，并对 `katex` 做了两条定向 ignore（minor 与 0.18.11，`dependabot.yml:20-31`），与 `pnpm-workspace.yaml` 的 override 注释互相印证。
- CI 门控结构: comment-tests 由 `changes.outputs.comments` 门控（`ci.yml:200`），style-tests 由 `styles` 门控（`:302`），两者都有同名汇总 job 维持 required check 名称稳定（`:271-297`、`:335-362`）；`shirones-pipeline-tests` 无路径过滤（`AGENTS.md:50` 亦如此声明）。
- 视觉回归实际规模: 规则写 8 张（`rules/visual-regression.md:19`），spec 实际 6 页面 × 2 模式 = 12 张（`tests/site/visual.spec.ts:31-38`）。
- Lighthouse: 仅本地脚本 `package.json:49-53`，`grep -rn lighthouse .github/` 无命中；`docs/lighthouse.md:39` 说明采集 3 次与配置位置，`lighthouserc.cjs` 只被这些脚本引用；`artifacts/lighthouse/` 只有 `.gitkeep` 且目录内容被 `.gitignore:74-75` 忽略。
- 技能清单: manifest 内 13 个 `SKILL.md` + `.agents/skills/README.md` + 3 个 `agents/openai.yaml`；`pnpm check:manifest` 包含 `scripts/check-skills.mjs`（`package.json:39`），技能文档与打包校验在同一条命令里。
- `src/integration/package.manifest.json`: `extraDependencies` 4 项（esbuild、@types/hast、@types/mdast、jsonc-parser）、`viteAliases` 2 项；文件头 `$comment` 声明 `scripts/check-package-manifest.mjs` 在“runtime bare import 未覆盖”时失败，`ci.yml:127-129` 每次 CI 都跑该检查。
- `rules/pitfalls.md:633-638` 声称 `svelte-check` 当前固定为 4.7.7，实际 `package.json:138` 与 lock 均为 4.7.8（文档与仓库漂移；`ci.yml:123` 的调用未传 `--threshold`，与文档建议一致）。
- 无 CI 覆盖的治理点: `.github/dependabot.yml`、issue 模板、`deploy.yml.example` 均无自动校验（`tests/ci-path-filter.test.mjs:336` 只把 `lighthouserc.cjs` 这类配置文件纳入路径分类断言，不覆盖 dependabot/issue 模板）。

## Coverage exceptions

- `pnpm-lock.yaml` — 仅 `group-read`：读了 `lockfileVersion`/`settings`（`:1-13`）、完整 `importers:`（`:14-238`），并对 `svelte-check`、`katex`、`rehype-katex`、`@swup/*` 快照条目定点核对；`packages:`（`:239-6862`）与 `snapshots:`（`:6863-`）未逐行通读，依赖完整性以 importers↔package.json 全量比对代替。
- `Benchmark.webp` — 二进制（WebP 图片），未解码；按 `README.md:33`、`README.zh-CN.md:33` 的引用确认其为 README 性能跑分截图，属文档资产而非代码。
- `artifacts/lighthouse/.gitkeep` — 占位文件（EXCLUDED_GENERATED）：`.gitignore:74-75` 忽略 `artifacts/lighthouse/*` 并白名单该占位文件，目录内无审计产物可读。
- 未执行任何构建、测试、安装或格式化；F6 中“缺快照即失败”为 Playwright 默认语义的静态推断，已在条目中标注。
