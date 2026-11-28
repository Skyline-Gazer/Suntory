# I1-node-tests

Counts: manifest 82, rows 82.

范围：`tests/**/*.test.mjs`（node:test），不含 `tests/site/*.spec.ts`（Playwright，另一组）。全部 82 个文件均为纯文本 `.mjs`，已逐行读完；无二进制、生成物、vendored 文件。

套件入口事实（供读表参考）：CI 用 `node --test "tests/**/*.test.mjs"`（`.github/workflows/ci.yml:131-132`），Windows 只跑 4 个文件（`.github/workflows/ci.yml:161`）；仓库 `package.json` 的 `test` 脚本是 `playwright test`，node:test 套件没有对应 npm script（此为已知发现 id 32，不重复计数）。

## Findings (candidate)

### F1 `subpath-build.test.mjs` 在 CI 与本地默认构建中恒为空断言 [该改]

- 位置：`tests/subpath-build.test.mjs:8-10`、`tests/subpath-build.test.mjs:26-29`
- 问题：测试有两处静默 `return`：(1) `dist/` 不存在时直接返回；(2) `dist/index.html` 不含 `href="/Shirone/` 时直接返回。二者都让测试以"通过"结束，没有任何断言执行。
- 触发/影响：CI 的单元测试 job 在 `pnpm install` 后直接跑 `node --test`，从不执行 `astro build`（`.github/workflows/ci.yml:119-132`），所以 `dist/` 一定不存在 → 走第一个 return。即使本地先 `pnpm build`，`astro.config.mjs` 没有 `base`（`rg -n "base" astro.config.mjs` 无输出），构建产物一定没有 `/Shirone/` 前缀 → 走第二个 return。CI 中没有任何 job 构建子路径版本（`rg -n "Shirone/|--base|subpath" .github/workflows/*.yml` 无匹配）。结论：该测试在任何自动化路径下都不可能失败，子路径部署回归完全不受保护。
- 修：让测试自己产生被测对象——用临时目录 + 显式 `base: "/Shirone/"` 配置跑一次最小构建（或直接把 `dist/` 的 root-relative 链接检查改为对 `src/**/*.astro` 的静态断言），条件不满足时 `t.skip("no subpath build")` 而不是静默 `return`。至少要让 `return` 变成带理由的 skip，使套件报告里能看见"未验证"。
- 不修：子路径（`/Shirone/`）部署是主题文档化的发布方式，链接错误只在部署后由用户发现，且该测试文件存在会让人误以为有保护。
- 证据标签：VERIFIED_STATIC（读了测试全文、CI 全文与 `astro.config.mjs` 的 `base` 缺失；未执行构建）
- verification done：`cat -n tests/subpath-build.test.mjs`；`sed -n 95,175p .github/workflows/ci.yml`；`rg base astro.config.mjs`；`rg "Shirone/|--base|subpath" .github/workflows/*.yml`

### F2 `content-config.test.mjs` 的 `validate()` 会把 fixture 写进受版本控制的 `src/user/user-config.ts` [该改]

- 位置：`tests/content/content-config.test.mjs:332-347`
- 问题：`validate()` 用 `syncUserConfig({dryRun: true})` 跑真实校验，而 `dryRun` 的实现是"先写受版本控制的生成文件、跑 `tsc`、再在 `finally` 里还原"（`scripts/content/config-overlay.mjs:473-477`、`scripts/content/config-overlay.mjs:479-480`、`scripts/content/config-overlay.mjs:490-496`）。文件 `src/user/user-config.ts` 是 tracked 文件（`git ls-files -s` → `100644 b901268a…`），不是生成目录。
- 触发/影响：该文件在每个 `validate()` 调用的整个 `tsc` 期间（数秒）持有一份 fixture 覆盖（`site.title: My Blog`、`lang: zh_CN`、`pageSize: 12`、`layout.mode: grid`，见 `:351-355`），8 个用例串行累计数十秒处于"仓库被临时改写"状态。若进程在此期间被 Ctrl-C / OOM / CI 取消，`finally` 不执行，仓库永久留下这份覆盖；之后 `git commit -a` 会把 "My Blog"/zh_CN/12 条分页提交进主题默认配置。同一窗口内其他测试文件若 import 配置模块，也会读到 fixture 值（`node --test` 默认并行跑多个文件）。仓库自身已在 `scripts/content/config-introspect.mjs:15-17` 记录过同类风险（"进程若被 Ctrl+C 或异常终止，会把一份空覆盖层永久留在磁盘上"），但本测试仍用这条路。
- 修：把 `root` 指向临时目录（复制 `src/config`、`src/user`、`tsconfig` 到 tmp 后在其中跑 `tsc`），或改为在文件级 `before`/`after` 保存并恢复 + `process.on("exit")` 兜底；断言 `result.files` 即可，无需断言磁盘文件被还原。
- 不修：任何中断的本地测试运行都可能污染主题默认配置，且污染以"看起来正常的配置差异"形式进入代码评审。
- 证据标签：VERIFIED_STATIC（测试、实现、tracked 状态、CI 命令均已直接读取；未执行测试）
- verification done：`sed -n 320,400p tests/content/content-config.test.mjs`；`sed -n 425,560p scripts/content/config-overlay.mjs`；`git ls-files -s src/user/user-config.ts`；`git check-ignore` 退出码 1；`sed -n 1,30p src/user/user-config.ts`

### F3 `feature-data.test.mjs` 断言耦合到仓库自带的示例内容 [可改]

- 位置：`tests/feature-data.test.mjs:27-37`、`:39-48`、`:50-61`
- 问题：测试不传第二参数，因此 `resolveProjectsData/SkillsData/TimelineData` 落到 `src/utils/feature-data.ts:7-11` 的真实数据模块，然后断言具体内容项：`shirone`/`kernelpatch`/`folkpatch`（`:34-36`）、`TypeScript`/`PHP`（`:46-47`）、`"Computer Science & Engineering Degree"`（`:60`，注释还写着"timelineData 中最旧的条目是 2020.09 – 2024.06"）。
- 触发/影响：主题的文档化工作流包含内容分离/eject（`content:eject`），用户替换 `src/data/projects.ts`、`src/data/skills.ts`、`src/data/timeline.ts` 后，即使 `feature-data.ts` 逻辑完全正确，`node --test` 也会红；反向而言，删掉 `disabledKeys` 过滤逻辑只有在示例数据恰好含这些 key 时才会被抓到。同文件 `:63-81` 已示范正确做法（注入 `customItems`）。
- 修：这三个用例改为传入固定 fixture 数组（与 `:63-81` 一致），只保留"disabled 过滤 + 排序"的行为断言。
- 不修：维护者改示例内容（加一个项目、改一条时间线标题）就会得到假失败，测试对真实回归的信噪比下降。
- 证据标签：VERIFIED_STATIC（测试与 `src/utils/feature-data.ts:7-11` 默认参数均直接读取；未运行）
- verification done：`cat -n tests/feature-data.test.mjs`；`sed -n 1,60p src/utils/feature-data.ts`

### F4 若干 "contract" 测试断言源码文本而不是行为，重构必红、行为回归可绿 [可改]

- 位置：`tests/font-css-contract.test.mjs:18-30`、`tests/giscus-shell-contract.test.mjs:13`、`tests/giscus-shell-contract.test.mjs:23-24`
- 问题：`font-css-contract` 用四条正则直接匹配 `src/styles/font-faces.css` 与 `src/styles/main.css` 的声明文本（含空格/顺序敏感）；`giscus-shell-contract` 先从 `.astro` 源码里正则抠出 `const giscusStylus = \`…\`;`（`:13`，抠不到就断言失败），再对编译后 CSS 断言 `color-scheme: light dark`（`:23`）。同类模式另见 `tests/icon-call-site-contract.test.mjs`、`tests/style-regression-specs.test.mjs`、`tests/page-scope.test.mjs`、`tests/wavy-progress.test.mjs`、`tests/font-asset-path.test.mjs`。
- 触发/影响：两个方向都真实。(a) 假失败：把 `--m3e-font-mono-family: var(...)` 拆行、调整 `!important` 位置、或把 `giscusStylus` 改名/移到独立 `.css` 文件，CSS 语义未变而测试失败（`:13` 的 `assert.ok(block, ...)` 直接报错）。(b) 假通过：正则只要求"某处出现 `color-scheme: light dark;`"，若 `.giscus-frame` 上又追加更高优先级的 `color-scheme: only light` 覆盖、或该规则被后续规则覆盖，`:23-24` 仍可能匹配到旧片段——测试没有渲染/计算样式，检查不了最终生效值。
- 修：`giscus` 这类已有 stylus 编译入口，改为对编译产物做结构化断言（解析规则块，确认 `.giscus-frame` 最终声明）；`font-css-contract` 同样解析 CSS（如 `postcss`，仓库已依赖 `postcss`）比较声明值而非整段文本。
- 不修：这类测试在样式重构时持续产生噪声失败，而真正要防的"变量环/配色被覆盖"仍可能漏过，长期会被维护者习惯性忽略。
- 证据标签：VERIFIED_STATIC（两个文件全文已读，正则与提取逻辑逐行确认；未执行 stylus/CSS 解析）
- verification done：`cat -n tests/font-css-contract.test.mjs`；`cat -n tests/giscus-shell-contract.test.mjs`

### F5 `locale-utils.test.mjs` 用 `notEqual` 断言 ICU 输出，CLDR/ICU 变体会让正确代码失败 [可改]

- 位置：`tests/locale-utils.test.mjs:42-44`、`tests/locale-utils.test.mjs:54`
- 问题：测试先构造 `new Intl.DateTimeFormat(locale, {dateStyle:"full"})`（`:42-44`），再断言自定义 formatter 的输出与其**不相等**（`:54`）。这个断言检验的是运行环境 ICU/CLDR 对 `fa-IR`/`ar-EG` 默认 numbering system 的选择，而不是 `createGregorianDateFormatter` 的契约。`:46-53` 已经把真正要保证的三件事断言完整（calendar=gregory、numberingSystem=latn、无阿拉伯-波斯数字）。
- 触发/影响：具体失败条件：ICU 版本把 `fa-IR` 默认 numbering system 也定为 `latn`（CLDR 已多次调整该默认值），或 Node 以 small-icu 构建/`NODE_ICU_DATA` 指向精简数据导致 `fa-IR` 回落 en-US —— 此时两个 formatter 输出相同，`:54` 失败，而 `:46-47`、`:53` 全部通过，即代码正确、测试红。反向：如果实现退回默认 formatter 但 `resolvedOptions()` 恰好仍是 latn，`:54` 可能因日期文本格式差异而通过，保护力也不如 `:46-53`。
- 修：删掉 `:42-44` 与 `:54`，只保留 `resolvedOptions()` 与数字字符集断言（必要时对具体日期字符串做固定期望值断言）。
- 不修：套件在 ICU 升级或非标准 Node 构建上出现无法归因的失败，且该断言与产品行为无因果关系。
- 证据标签：VERIFIED_STATIC（测试全文已读；ICU 行为未在本机切换验证）
- verification done：`cat -n tests/locale-utils.test.mjs`

## Feature / lean / standards notes

- 套件规模与入口：82 个 node:test 文件，全部 `.test.mjs`；自动化入口只有一个 CI step（`.github/workflows/ci.yml:131-132`）。`package.json` 中无 `test:unit` 脚本，`test` 指向 Playwright —— 本地开发者想跑单测必须知道原始命令（已知 id 32 的另一面，不重复立 finding）。
- 平台覆盖不对称：Windows job 只跑 `paths/overlay/pagefind/cli-package-init` 四个文件（`.github/workflows/ci.yml:161`）。`font-asset-path`、`subpath-build`、`content-*` 等含路径/换行处理的测试从不在 Windows 上验证；而 `scripts/content/config-overlay.mjs:473-474` 明确处理了 Windows CRLF，该分支只有 Linux CI 覆盖。
- 测试卫生的正例（可作模板）：`tests/verify-peers.test.mjs:12-53` 在 `mkdtemp` 里构造 package.json fixture，`reset()` 还主动删 `node_modules` 防止上一用例残留决定结论；`tests/content/content-eject.test.mjs` 用临时 git 仓库；`tests/pagefind.test.mjs:25-34` 用假 index 对象断言调用序列。这些都不触碰仓库文件。
- 测试卫生的反例：`tests/anime-snapshot.test.mjs:312-336` 直接在仓库内写 `src/data/anime-snapshots/bilibili.json` 并 `finally` 还原（该目录当前只有 `.gitkeep`，`git ls-files src/data/anime-snapshots/` 仅 `.gitkeep`）。中断会留下未跟踪快照文件，虽不污染 tracked 文件，但会让后续运行/`anime:sync` 看到一份 `items: []` 的假快照。同 F2 一类风险，仅未跟踪所以不单列。
- 依赖 pin 的注释漂移：`tests/dependency-overrides.test.mjs:23` 注释写 "0.18.2 fixes GHSA-238p-pmpm-9mq7"，而 `:30` 要求 `^0\.19\.\d+`、`package.json` 实为 `0.19.1`（`jq .dependencies.katex` → `"0.19.1"`）。注释不再解释当前 pin 的理由；同时 `:38` 要求 `lockedDependency.version === manifestSpecifier`，即 KaTeX 必须是精确版本，任何 `^0.19.1` 形式的升级都会失败（`tests/dependency-overrides.test.mjs:31-38`）。
- 少数测试用退出码 + 消息子串双重断言（`tests/content/content-status.test.mjs`、`content-eject.test.mjs`），比只断言消息子串的用例强；`tests/subpath-build.test.mjs` 是唯一完全无断言路径的 node 测试（F1）。
- 已知发现 id 32（`pnpm test` 收集错文件）、id 33（Playwright 79 个通过被当作 node 测试）不在本组重复；本组 82 个文件与 `tests/site/*.spec.ts` 无交集（`rg` 清单比对）。

## Coverage exceptions

无。82 个 manifest 路径全部按全文读取（长文件分段连续读完），无 EXCLUDED/NOT_REVIEWED 行。
