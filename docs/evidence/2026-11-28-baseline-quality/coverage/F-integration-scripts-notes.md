# F-integration-scripts

Counts: manifest 71, rows 71.

Scope read: `scripts/**`（content/anime/fonts/ci/lighthouse/perf/tooling）+ `src/integration/**`。全部 71 个文件均为文本，已逐行读完（`full-read`），无二进制、无跳过项。

已知条目互不重复：2（bangumi 吞错，`scripts/anime/providers/bangumi.mjs:100-112`）、21（starter 归属判定，`src/integration/cli.mjs:1153-1166`）、22（字体缓存键，`src/integration/fonts.ts` 以 basename 为 key）、54-62（安装器缺陷）均不在此重复。

## Findings (candidate)

### F1 [该改] 内容同步裁剪把“根级文件”当成内容仓所有，删除用户自有的 `public/` 根文件
- 位置：`scripts/content/sync.mjs:338`、`scripts/content/sync.mjs:366`、`scripts/content/sync.mjs:370`；`scripts/content/resolve-source.mjs:153-156`
- 问题：`ownedSegments` 由 `topSegment()` 得出，而 `topSegment("CNAME")` 返回 `""`（不含 `/` 时返回空串）。于是内容仓 `public/` 只要存在任意一个**根级**文件，`ownedSegments` 就含 `""`，`syncMount` 的裁剪循环会把目标 `public/` 下所有根级、且不在源集合里的文件判定为“内容仓所有”并 `rmSync` 删除。
- 触发/影响：内容仓 `public/CNAME`（GitHub Pages 常见）+ 代码仓 `public/robots.txt`（或 `_headers`、`og-cover.png`、用户自建 `favicon.ico`）→ 每次 `pnpm content:sync` / `pnpm build` 静默删除用户文件；`sync.mjs` 全流程没有任何备份（对比 `scripts/content/clean.mjs:519-560` 会先备份到 `.shirones-clean-backup`），只能靠 git 找回。
- 修：`topSegment` 对根级文件应返回一个永不相交的哨兵（如 `"."`），或裁剪时跳过 `relativePath` 不含 `/` 的条目。
- 不修：内容仓不提供根级文件时不会触发；主题自身 `public/` 只有 `assets/ favicon/ images/ logo/` 四个子目录，默认模板不受影响。
- 证据标签：VERIFIED_STATIC
- verification done：读 `sync.mjs:331-387` 与 `resolve-source.mjs:153-156` 逐行确认；`ls public/` 确认本仓根级无文件（因此默认配置不触发）。

### F2 [该改] `init` 的“先校验后改动”只覆盖 tsconfig；带 BOM 的 package.json 会在已搬走内容/public 之后崩栈
- 位置：`src/integration/cli.mjs:346`（`JSON.parse(await readFile(pkgPath,"utf8"))`）、`src/integration/cli.mjs:1635-1637`（只 `validateExistingTsConfig()`）、`src/integration/cli.mjs:1660-1703`（顺序）、`src/integration/cli.mjs:1924-1942`（无顶层 try/catch）
- 问题：注释声明 “a malformed config cannot leave the project half-initialised”，但只有 tsconfig 走 `jsonc-parser` 预校验。`package.json` 在第 5 步才裸 `JSON.parse`；Node 的 `JSON.parse` 拒绝 U+FEFF，抛 `SyntaxError`。此时第 1、2 步已把 `src/content`、`public/` 移入 `.shirones-backup/`（`replaceDirectory`）或已合并模板文件，`clearStarterFiles` 也已搬走用户页面。
- 触发/影响：Windows 编辑器保存的 `package.json`（UTF-8 BOM）→ `npx shirones init` 打印原始 stack trace、退出码 1，项目停在半初始化状态；用户需自行理解栈信息再重跑（重跑走 merge 分支，`--force` 下的旧 `public/` 已被替换，只能从 `.shirones-backup/` 找回）。
- 修：在 `validateExistingTsConfig()` 旁增加 `package.json` 的 BOM/JSON 预校验（`text.replace(/^\uFEFF/,"")`），或在 `ensurePackageJson` 内用同一容错读法并给出友好报错。
- 不修：无 BOM 的 package.json 正常；崩溃点在写入前无破坏（破坏来自前序步骤）。
- 证据标签：VERIFIED_STATIC
- verification done：读 `cli.mjs:1620-1712` 全序列与入口 switch（`1922-1942`）确认无 try/catch；`init` 中 `JSON.parse` 无 try。

### F3 [必改] `pnpm lighthouse` 永远挂起：脚本 await 一个前台服务器进程
- 位置：`scripts/lighthouse/run.mjs:57`（`await run(["astro","preview",...])`）、`scripts/lighthouse/run.mjs:20-34`（`run` 只在子进程 exit 时 resolve）
- 问题：`astro preview` 是前台常驻服务，`run()` 的 Promise 只有子进程退出才 settle，因此第 57 行永不返回，第 58 行 `waitForServer` 与第 62 行 `lhci autorun` 永远不执行；`finally` 里的 `astro preview stop`（第 69 行）也只有 Ctrl-C 后才跑到。顺带：Astro 没有 `preview stop` 子命令，第 56 行依赖 `.catch()` 吞掉非零退出；`killPort4321()`（第 7-18 行）仅在 win32 生效，Linux/macOS 上端口占用无处理。
- 触发/影响：任意平台上执行 `pnpm lighthouse`（或 `node scripts/lighthouse/run.mjs`）→ 进程永久挂住，Lighthouse 一次都不会跑；CI 未接该脚本（`.github/workflows` 无 lighthouse 引用），所以只在人工执行时暴露。
- 修：改为 `spawn` 后不 await（保存 child，`waitForServer` 成功再跑 lhci，`finally` 里 `child.kill()`），或改用 `lighthouserc.cjs` 的 `startServerCommand` 交给 lhci 起停。
- 不修：无；这是脚本的主路径。
- 证据标签：VERIFIED_STATIC
- verification done：读 `run.mjs:1-72` 全文；确认 `lighthouserc.cjs` 无 `startServerCommand`（`lighthouserc.cjs:1-24`），故 serve 必须由脚本负责。

### F4 [该改] `package-skills --force` 会 `rmSync(recursive)` 掉任意用户指定目录（含项目根的祖先）
- 位置：`scripts/package-skills.mjs:38-50`（`assertSafeOutputPath`）、`scripts/package-skills.mjs:97`、`scripts/package-skills.mjs:106`
- 问题：`assertSafeOutputPath` 只拒绝“与项目根相同”和“落在 skills 源目录内”，不拒绝**包含**项目根的路径，也不要求目标看起来是历史产物。`preparePlugin` 随后无条件 `rmSync(resolvedDestination,{recursive:true,force:true})`。
- 触发/影响：`node scripts/package-skills.mjs --force --output /home/<user>`（或少打一层：`--output .`、`--output ..`、`--output ~/workspace`）→ 递归删除用户家目录/工作区；目录里没有 marker 文件也照删（marker 检查只在 `--force` 为假时生效）。无备份、无 dry-run。
- 修：`assertSafeOutputPath` 增加 `resolvedDestination === root || resolvedDestination.startsWith(root + sep) || root.startsWith(resolvedDestination + sep)` 三向包含检查，并要求目标要么不存在、要么含本脚本写过的 marker。
- 不修：不加 `--force` 时 marker 检查能挡住误删，但“用户主动 `--force` 到错目录”仍会全毁。
- 证据标签：VERIFIED_STATIC
- verification done：读 `package-skills.mjs:28-140`，确认 `rmSync` 在 marker 判定之后、`cpSync` 之前无条件执行。

### F5 [该改] 生成配置 schema 时用 `JSON.parse` 读 `.vscode/settings.json`，失败后静默清空并整文件覆写
- 位置：`scripts/content/generate-config-schemas.mjs:220-235`
- 问题：`try { settings = JSON.parse(...) } catch { settings = {} }`，随后 `settings["yaml.schemas"] = {...}` 并 `writeFileSync(settingsPath, JSON.stringify(settings,...))`。`.vscode/settings.json` 是 JSONC（VS Code 允许 `//` 注释与尾逗号），解析失败即视为“文件为空”，写回时把用户全部编辑器设置（`editor.*`、`[typescript]`、`files.exclude` 等）抹掉。
- 触发/影响：在 `.vscode/settings.json` 里加一行 `// 说明`（或尾逗号）后执行 `pnpm schemas` → 该文件只剩 `yaml.schemas`，其余设置永久丢失（无备份；同仓其它配置写入路径用 `jsonc-parser`，如 `cli.mjs:788-830`，此处是唯一例外）。
- 修：复用 `jsonc-parser` 的 `parse`/`modify`（依赖已在 devDependencies），并保留原文本格式；解析失败时直接报错退出，不写文件。
- 不修：仓库当前 `.vscode/settings.json` 是严格 JSON，默认路径不触发；用户一旦加注释必中。
- 证据标签：VERIFIED_STATIC
- verification done：读 `generate-config-schemas.mjs:192-237`；`head .vscode/settings.json` 确认现状无注释（故默认不触发）。

### F6 [该改] `new-post` 把参数直接当 YAML 值写进 frontmatter，且允许 `..` 越出 posts 目录
- 位置：`scripts/new-post.js:80-89`（`path.join("./src/content/posts/", fileName)`）、`scripts/new-post.js:115-116`（`title: ${args[0]}`）
- 问题：标题未做 YAML 转义/加引号；`path.join` 会规范化 `..`，没有任何目录约束。
- 触发/影响：(a) `pnpm new-post "Hello: world"` → frontmatter 变成 `title: Hello: world`，YAML 解析报 “mapping values are not allowed in this context”，整站构建失败；标题以 `#`、`[`、`-` 开头或含 `"` 时同理。(b) `pnpm new-post ../../src/pages/evil.md` → 在 `src/pages/` 下创建文件（`existsSync` 只防覆盖，不防越界）。
- 修：`title: ${JSON.stringify(args[0])}`（YAML 双引号串合法），并在 join 后用 `path.relative` 校验结果仍在 `src/content/posts/` 内。
- 不修：只用纯 ASCII 无特殊字符的标题时正常。
- 证据标签：VERIFIED_STATIC
- verification done：读 `new-post.js:72-130` 全文。

### F7 [可改] `FONT_MAX_*_BYTES` 传带单位的值时校验静默失效（fails open）
- 位置：`scripts/fonts/check-fonts.mjs:10-16`、`scripts/fonts/check-fonts.mjs:111`、`scripts/fonts/check-fonts.mjs:124`、`scripts/fonts/check-fonts.mjs:130-131`
- 问题：`Number(process.env.FONT_MAX_TOTAL_BYTES ?? default)`；`Number("8MB")` 为 `NaN`，`size > NaN`、`totalBytes > NaN` 恒为 false，两处预算检查全部跳过，日志打印 `NaN KB budget` 后仍输出 “✓ Passed”。
- 触发/影响：CI/本地设置 `FONT_MAX_TOTAL_BYTES=8MB`（单位化写法）→ 超预算字体产物照常通过，`check:fonts` 这道体积闸门失效；退出码为 0。
- 修：`const raw = ...; const n = Number(raw); if (!Number.isFinite(n) || n <= 0) { error + exitCode=1 }`。
- 不修：默认值来自 `resolvedFontOptions.budget`（number），未设置该 env 时行为正确。
- 证据标签：VERIFIED_STATIC
- verification done：读 `check-fonts.mjs:1-145`；`Number("8MB")` 语义由 JS 规范确定。

### F8 [该改] dev 监听器里两处路径前缀比较漏了 `normalisePath`，Windows 下永不命中
- 位置：`src/integration/index.ts:519`（`file.startsWith(`${paths.configDir}/`)`）、`src/integration/index.ts:544-546`（`file.startsWith(`${dir}/`)`），对比同函数内 `src/integration/index.ts:525-531` 已对两侧 `normalisePath`
- 问题：`paths.configDir` / `createOverlayTargets().userDir` 是 `path.resolve` 得到的本机分隔符路径（Windows 为 `\`），chokidar 回传的 `file` 在同一文件里被当作 POSIX 路径处理（第 531 行）。同一函数内两种写法必有一种错：在 Windows 上第 519 行的 `"C:\\p\\src\\config".startsWith("C:\\p\\src\\config/")` 为 false。
- 触发/影响：Windows `astro dev` 下修改 `src/config/*.ts` 不会 `invalidateConfigCache()`（继续用旧配置直到重启），修改 `shirones/` 覆盖文件不会重建 override registry（新增覆盖要重启才生效）。`scripts/type-check.mjs:82-84` 明确把 Windows 称为 “the project's primary development platform”。
- 修：两处都改成 `normalisePath(file).startsWith(`${normalisePath(dir)}/`)`。
- 不修：macOS/Linux 与全部 build 流程不受影响，仅 Windows 交互式 dev 的即时性丢失。
- 证据标签：INFERRED（代码内部不一致已静态确认；chokidar 在 Windows 回传的分隔符未实机验证）
- verification done：读 `index.ts:512-550`；对照同文件 `525-531` 的正常写法。

## Feature / lean / standards notes

- **快照级“词替换”污染（评审需知，非产品缺陷）**：全仓把某个词统一替换成了 `checkout`，包括可执行路径 `scripts/content/sync.mjs:281`（`runGit(["checkout","--detach",...])`，git 无此子命令）、`scripts/ci/test-shirones-pipeline.mjs:62`（`git checkout`）、`.github/workflows/ci.yml`（`uses: actions/checkout@v4`）、`src/integration/README.md:87`、`src/integration/verify-peers.ts:192`。这是审计快照的字符串替换痕迹（`.git/logs` 同样被替换），不应计为产品缺陷；但意味着任何“git 内容仓同步”在快照里不可执行，不能用它复现运行时行为。
- 字体子集化有**两套实现**：`src/integration/fonts.ts:29-31` 注释称 `scripts/fonts/subset-fonts.mjs` 已 “retired”，但 `package.json:46` 仍绑 `fonts:subset` → 该脚本，`docs/font-system.md:268` 仍文档化。两者字符集收集逻辑各写一遍（`fonts.ts:107-164` 与 `scripts/fonts/subset-fonts.mjs`+`scripts/fonts/text-collector.mjs`），且只有集成版写 `.stamp` 缓存（`fonts.ts:236-241`）——手工跑 `fonts:subset` 不会污染缓存，但两处规则漂移时产物会不同。
- `scripts/fonts/inspect-font.mjs` 是**未被引用的个人调试脚本**：无 CLI 参数、硬编码读取当前目录的 `zk.ttf`（`inspect-font.mjs:124`），无引用点（`grep inspect-font|zk.ttf` 在 package.json/docs/.github 无命中）。建议删除。
- 安装器把备份写到 `<project>/.shirones-backup/`（`src/integration/cli.mjs:839-849`），但本仓 `.gitignore`（`1-25` 行）只忽略 `.shirones/`、`.shirones-ts-*`；发布包的 `template/_gitignore` 不在本快照内，无法确认用户项目是否忽略该目录 → 用户可能把旧配置备份提交进仓库（未验证，仅提示）。
- `init` 对 `pnpm-workspace.yaml` 做**行级字符串手术**（`cli.mjs:259-301`）：`allowBuilds:` 若写成 flow 映射（`allowBuilds: {sharp: true}`）或嵌套子键，会追加出重复 key / 孤立子键导致 YAML 非法；且写回无备份（同流程其它文件都有）。当前 pnpm 生成的块状形式不触发。
- `clean.mjs` 的裁剪保护是闭合的：`CLEAN_EXCLUDES`（`clean.mjs:551-561`）覆盖了全部 `PROTECTED_PATHS`（`resolve-source.mjs:64-69`），且删除前统一做备份（`clean.mjs:519-560`）；这是 F1 问题的反面参照——`sync.mjs` 缺同类备份。
- 权限/信任模型一致且成文：`src/integration/plugins.ts:1-47` 明确插件脚本等价于项目内任意代码、`shirones init` 与 `content:sync` 被视为同一信任边界；`export.mjs:157-176` 与 `clean.mjs:6-14` 同理。eval/`new Function` 全仓 0 处（`plugins.ts:38-42` 注释即为此写）。
- 网络失败处理基本到位：`anime` provider 统一 `AbortSignal.timeout` + `User-Agent`（`bangumi.mjs:7-20`、`bilibili.mjs:9-20`、`cover.mjs:47-60`），`content config --remote` 关闭终端提示并要求 `SHIRONE_ALLOW_INSECURE_TLS` 显式开启（`config-overlay.mjs:404-420`），`status --remote` 用 `GIT_TERMINAL_PROMPT=0` + 凭据脱敏（`status.mjs:690-712`）。
- `export --commit` 的备份先于写入（`export.mjs:1081-1130`），`clean` 先备份后删（`clean.mjs:519-560`），`eject` 先用 `assertCleanWorktree` 再动手（`eject.mjs:411-455`，注意它校验的是**代码仓**工作区，不是 `--out` 目标）——eject 在 `--force` 且目标已存在时会直接覆盖目标目录文件（`eject.mjs:445-453`），无备份，属 `--force` 语义可接受但应在文档中写明。
- 危险分支测试缺口：`scripts/content/*` 与 `src/integration/*` 无单元测试，仅 `scripts/ci/test-shirones-pipeline.mjs` 走端到端 CLI；F1（裁剪归属）、F3（lighthouse 挂起）、F5（settings 覆写）都落在无测试覆盖的路径上。

## Coverage exceptions

无。71 个清单文件全部为文本并逐行读取（`full-read`），没有 EXCLUDED/NOT_REVIEWED 行。
