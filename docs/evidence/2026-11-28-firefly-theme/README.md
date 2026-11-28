# Firefly 作为 Astro 主题依赖：运行证据索引

- 研究文档：[`docs/analysis/2026-11-28-firefly-theme-integration-research.md`](../../analysis/2026-11-28-firefly-theme-integration-research.md)
- 架构决策：[`docs/analysis/2026-11-29-firefly-theme-architecture-decision.md`](../../analysis/2026-11-29-firefly-theme-architecture-decision.md)
- SPEC / PLAN：[`docs/specs/2026-11-27-unified-content-architecture-spec.md`](../../specs/2026-11-27-unified-content-architecture-spec.md) 实证状态节、[`docs/plans/2026-11-27-unified-content-contract-plan.md`](../../plans/2026-11-27-unified-content-contract-plan.md) 研究收敛节
- PoC 代码：`audit-and-analysis` 之外的独立分支 `research/firefly-theme-track-b`，内容为二进制安全补丁 `firefly-theme-track-b.patch` 与复现入口 `README.md`

本目录只放证据，不含主题源码、上游美术资源或工作流文件。

## 1. 运行身份

| 项 | 值 |
| --- | --- |
| 主题基线 | `5de25c40cf3778451107dd2508e869536dac27ad`（上游 Firefly） |
| PoC 提交 | `e04a603538b06b05bcfa0bcd84396519e9de37b1`（分支 `poc/firefly-theme-track-b`） |
| PoC 树 | `f17a49fb9282ddb04fb9753253a26aa9ba73ad15`（35 文件，+1025 / −563） |
| 补丁 | 由 `git diff --binary 5de25c40..HEAD` 生成，78,718 B，SHA-256 `002d03f8a9defd69e0070a3538ad3ca24c5a18fb9aa60dc2d668cae3f81c99c8` |
| 补丁自证 | 在基线新工作树上 `git apply --check` 通过，应用后 `git write-tree` = `f17a49fb…`（与源树逐字节一致） |
| 安装产物 `6.17.0-track-b.0` | `firefly-6.17.0-track-b.0.tgz`，16,870,579 B，SHA-256 `ef0f0ae7f162a3b8b025eef5ba2aac1574f4f35d5b0714ac036997dc85708b67`，467 条目，解包 19,901,897 B |
| 升级产物 `6.17.0-track-b.1` | `firefly-6.17.0-track-b.1.tgz`，SHA-256 `f276bf188e3b07b4876a94adafb93b704fc00025b241a5ab15c3d3de40014980`（仅版本号不同的重新打包） |
| 运行环境 | Node `v24.22.3`、npm `11.19.1`、pnpm `12.23.0`、Astro `7.4.13`、Playwright `1.65.1`、Chrome `158.0.8127.88`、Linux `7.0.0-44-generic` x64 |
| 夹具 | `poc/site`：同一份夹具被两种消费模式逐字节复制使用（`cp -a`），两模式差异只有安装目标 |
| 统一环境变量 | `NODE_USE_ENV_PROXY=1`、`ASTRO_TELEMETRY_DISABLED=1` |

## 2. 方法与命令

单一入口：`bash poc/run.sh <一个空的绝对工作目录，且与主题目录共享某个非根祖先>`。

`run.sh` 按顺序执行（`linked` 与 `packed` 各一遍，然后 `packed` 站点上继续升级/回滚）：

1. `npm pack` 生成 `b.0` 产物；把它解包、`npm version …-b.1`、再 `npm pack` 生成升级产物。
2. 复制夹具；对夹具取 sha256+mode+size+symlink 清单。
3. 安装：`linked` = `npm install --no-save <PoC 目录>`（`node_modules/firefly` 为符号链接）；`packed` = `npm install --no-save <b.0 tarball>`（实目录）。安装参数统一 `--legacy-peer-deps --prefer-offline --fetch-retries=0 --no-save --no-audit --no-fund`。
4. 断言解析路径确有链接/实目录之分，并记录 `realpath`。
5. 冷构建、热构建各一次（热构建紧跟冷构建，同一 `node_modules` 与 `.astro` 缓存）。
6. `python3 -m http.server` 提供 `dist`，跑浏览器断言，再断言 `rss.xml` 的 `templateThemeVersion` 等于当前产物版本。
7. `astro dev`（`--ignore-lock`，端口随机）就绪后再跑一次浏览器断言（`draftStatus` 在 dev 下为 200，构建产物下为 404）。
8. 每个阶段结束后重新生成站点与主题清单，并用 `cmp` 与阶段前清单比较：安装、冷构建、热构建、预览、dev 共 5 次 × 2 模式；`packed` 还有升级、回滚 2 次。另有两处跨模式比较：`linked` 与 `packed` 的站点安装前清单、`packed` 安装前与 `rollback` 安装前清单。
   安装/构建阶段不修改受管内容，因此这 12 次比较若全等即证明「消费方没有被写回、主题包没有被改写」。
9. 收尾：`linked` 与 `packed` 的站点安装前清单比较（同一夹具）。

计测量：`/usr/bin/time -f 'elapsed=%e exit=%x'`，每个阶段一行写入对应 `*.log` 末尾；`*.command` 记录实际 argv。

补充实验：`matrix-8/cover-probe`（packed 模式站点，两个探针页）用于确认封面图解析边界，输出见 `matrix-8/cover-probe-build.log`（该实验只做构建，不做浏览器断言）。

## 3. matrix-8 阶段结果（唯一权威运行）

`matrix8_exit=0`，14 个阶段全部 `exit=0`，总墙钟 437.60 s。

| 阶段 | 模式 | 耗时 s | exit | 关键输出 |
| --- | --- | --- | --- | --- |
| `linked-install` | linked | 16.58 | 0 | `node_modules/firefly` → PoC 目录（符号链接） |
| `linked-build-cold` | linked | 31.88 | 0 | 27 个 HTML；Pagefind `Indexed 5 pages` / `Indexed 2 languages` / `Found 27 files matching **/*.{html}` |
| `linked-build-warm` | linked | 18.63 | 0 | 同上（命中 `.astro` 缓存） |
| `linked-browser` | linked | 28.08 | 0 | 见 §4 断言行 |
| `linked-dev-browser` | linked | 12.30 | 0 | dev server ready 15,027 ms；`rss.xml` 版本 = `6.17.0-track-b.0` |
| `packed-install` | packed | 34.43 | 0 | `node_modules/firefly` 为实目录 |
| `packed-build-cold` | packed | 31.32 | 0 | 27 个 HTML；Pagefind 与 linked 完全相同 |
| `packed-build-warm` | packed | 18.34 | 0 | 同上 |
| `packed-browser` | packed | 28.09 | 0 | 见 §4 |
| `packed-dev-browser` | packed | 12.02 | 0 | dev server ready 14,887 ms；`rss.xml` 版本 = `6.17.0-track-b.0` |
| `upgrade-install` | packed | 4.85 | 0 | 换成 `b.1` 产物，解析路径不变 |
| `upgrade-build` | packed | 23.10 | 0 | `rss.xml` 版本 = `6.17.0-track-b.1` |
| `rollback-install` | packed | 7.47 | 0 | 换回 `b.0` 产物 |
| `rollback-build` | packed | 18.89 | 0 | `rss.xml` 版本 = `6.17.0-track-b.0` |

升级、回滚两次安装后，站点与主题清单与 `packed` 安装前逐字节相同（`cmp` 全等），说明换版本不写回站点、不留下上一版本的残留文件。

## 4. 浏览器断言（两模式同一脚本，`poc/browser.mjs`）

`linked-browser.log` / `packed-browser.log` 的 JSON 行：

```json
{"mode":"linked","sameDocument":true,"retainedFooter":true,"replacedContent":true,"swupHead":{"lang":"en","canonical":"https://track-b.example/posts/field/aurora/","published":"2025-05-09T00:00:00.000Z"}}
{"navbarSearch":"/posts/field/aurora/","indexes":["zh-cn","en"]}
{"mode":"linked","markdown":true,"mdx":true,"overrideMarkers":true,"directSeo":true,"seriesOrder":true,"rss":true,"draftStatus":404}
```

`packed` 三行只有 `mode` 与 dev 的规范化 URL 不同（`http://127.0.0.1:<port>/…`），其余字段一致。

覆盖面与含义：

| 字段 | 覆盖的上游行为 |
| --- | --- |
| `sameDocument` / `retainedFooter` / `replacedContent` | Swup 站内导航：页容器替换、持久外壳（Footer 若在容器外）保留、同一 document 不刷新 |
| `swupHead.lang` / `canonical` / `published` | 导航后 `astro:head` 的 `<html lang>`、canonical、文章时间被替换 |
| `navbarSearch` | 导航栏搜索入口在新页面上仍指向当前文章 |
| `indexes` | Pagefind 索引同时含 `zh-cn`、`en` |
| `markdown` / `mdx` | `.md` 与 `.mdx` 内容在消费方渲染 |
| `overrideMarkers` | 站点对 `MainGridLayout`、`Footer` 的覆盖别名生效（覆盖文件里写入固定标记） |
| `directSeo` | 直连文章 URL 的 `<title>`/`description`/canonical |
| `seriesOrder` | 系列文章排序 |
| `rss` | `rss.xml` 可访问且版本正确 |
| `draftStatus` | 草稿在生产构建下 404 |

截图（同一夹具、同一视口）：`linked-home.png`、`linked-post.png`、`linked-search.png`、`packed-home.png`、`packed-post.png`、`packed-search.png`、`dev-home.png`、`dev-post.png`。两模式截图对应页面在版式、配色、组件结构上一致；dev 截图仅用于确认开发态外观与产物态一致。

## 5. 安装形态与依赖树（同一夹具实测）

| 项 | linked | packed |
| --- | --- | --- |
| 主题入口 | 符号链接 → PoC 工作树 | 实目录 |
| `node_modules` 体积 | 417 MB | 1.2 GB |
| 安装包数（`-maxdepth 3 -name package.json`） | 696 | 1031 |
| 顶层条目 | 509 | 786 |
| 主题声明 | `dependencies` 75 / `peerDependencies` 0 / `devDependencies` 8 | 同 |
| `npm ls` 状态 | 大量 `extraneous`（主题解析跨越到 PoC 自身 `node_modules`，借用其 devDependencies） | 大量 `extraneous`（`--no-save` 安装后 `package.json` 未更新，属夹具安装方式所致） |

结论性事实：Firefly 把 75 个运行时依赖（含 `wrangler`、`workerd`、`cloudflare`、`@takumi-rs/*`、各 `@iconify-json/*`）放在 `dependencies` 而非 `peerDependencies`，因此 `packed` 模式让消费方装上部署工具链，体积约为 linked 的 3 倍；linked 模式则反向借用主题自带的 devDependencies，得到一份对消费者不可见、也不受其锁文件约束的依赖树。两种模式都不是「只装主题运行时」的干净结果。

`npm ls` 的完整树（`linked-dependencies.json` 140 MB、`packed-dependencies.json` 720 KB）与原始日志未入库，摘要见 `matrix-8/artifacts.sha256`；本文档 §5 的计数由这些文件统计得到。

## 6. 构建产物对比

| 项 | linked | packed |
| --- | --- | --- |
| `dist` 文件数 | 361 | 346 |
| `dist` 体积 | 31,557,459 B | 30,366,028 B |
| HTML | 27 | 27 |
| Pagefind | `Indexed 5 pages`、`Indexed 2 languages`、`Found 27 files` | 同 |

两模式有 16 组同名模块的哈希文件名不同（模块解析路径不同导致的正常差异），但 `linked` 多出 15 个纯资源文件，全部是 AVIF：`_astro/{1.b…, both-grid, both-list, cover, docusaurus, firefly1, firefly2, firefly3, github, left-grid3, left-list, masonry, obsidian, right-grid2, vitepress}.avif`，合计约 1.14 MB。它们是上游主题 `src/content` 里的演示文章配图，被主题内部 `import.meta.glob` 在 linked 模式下命中并打进消费方产物；packed 模式因为只打包显式文件而没有把 `src/content` 带出去，所以不出现。这是 linked 模式的产物污染，不是内容错误。

## 7. 封面图契约（`cover-probe`）

`matrix-8/cover-probe` 是 packed 模式站点（`node_modules/firefly` 复用 `matrix-8/packed`），两个探针页在同一棵内容树里：

| frontmatter | 结果 |
| --- | --- |
| `image: ./cover.png`（`cover.png` 确实在 `content/posts/field/` 内） | 不产出任何封面 `<img>`；构建输出 `[schema-image] 图片资源未找到: content/posts/field/cover.png（src="./cover.png", basePath="content/posts/field"）` 与两行 `[ERROR] Image file not found: src/content/posts/field/cover.png`，构建仍照常完成 |
| `image: /cover-public.png`（站点 `public/` 内） | 产出 `<img src="/cover-public.png" … data-cover-img data-remote="true">` |
| 两页的 `og:image` | 均为生成图（`/og/field/aurora.png`、`/og/manual-id.png`），与 frontmatter 无关 |

原因：`src/utils/schema-image.ts` 用 `import.meta.glob('../**/*')` 收集可解析的图片，glob 根固定在主题包自身 `src/` 下，错误行里的 `src/content/posts/field/cover.png` 就是这个锚点；消费方内容根的相对路径永远不在候选集里。失败只产生 WARN/ERROR 日志与缺失的封面，不中断构建，所以作者要自己去发现。该行为在两种消费模式下一致，属上游设计缺口，需要在正式集成里补诊断。

## 8. 失效运行（不得引用为通过证据）

| 运行 | 状态 | 原因 |
| --- | --- | --- |
| `matrix-6` | INVALIDATED（测试装置缺陷） | `poc/run.sh` 的就绪探测 `curl --retry 10 --retry-delay 1` 只有约 11 s 预算，而 Astro dev 冷启动实测 19.6 s；`set -e` 在 packed 半程之前中止，packed 从未执行。 |
| `matrix-7` | INVALIDATED（测试装置缺陷） | dev 模式的 canonical 断言被硬编码为 `https://track-b.example`，而 `Layout.astro` 使用 `getCanonicalUrl(Astro.url)`，dev 下规范 URL 是 dev 端口来源，属上游正确行为。 |

两处均已在 PoC 中修正：`run.sh` 改为 `--retry 30 --retry-connrefused --retry-delay 1 --retry-max-time 180 --max-time 60`；`browser.mjs` 在 dev 模式断言 `new URL(base).origin`。修正后的权威运行即 `matrix-8`。

## 9. 局限（NOT_VERIFIED）

- 只验证了本地产物（`npm pack` tarball）与本地目录两种消费方式，未验证从真实 registry 发布版本的安装，也未验证跨越一个真正已发布版本的升级路径（`b.1` 是同机重打包）。
- linked 模式要求消费方目录与主题目录共享非根祖先（Astro 7.4.13 的 `normalizeFilename()`/`commonAncestorPath()` 在跨根时抛 `No cached compile metadata found`）；该限制只在目录布局上发现，未在正式集成中给出诊断路径。
- 未验证 CSS 扫描边界（主题 Tailwind/`@source` 对消费方组件目录的覆盖）、HMR、增量构建、`pnpm`/`yarn` 消费、Windows 消费方。
- Pagefind 只断言了页数与语言数，未断言分片清单逐字节相等（分片文件名含构建哈希）。
- OG 图只断言 200 + PNG 魔数 + 尺寸 > 1，未做像素级比对；字体目录与渲染器通过注入常量解析，未验证字体缺省时的降级。
- 未验证部署目标（Cloudflare Workers 等）下的实际运行、Function 路由、`/api/*` 行为；`rss.xml`/`sitemap` 只做本地断言。
- 未验证评论、统计等可选集成在两种模式下的关闭态（零请求、零 DOM）。
- `npm ls` 在两种模式下均报 `extraneous`，夹具用 `--no-save` 安装，无法据此判断依赖声明是否合规；§5 只报告体积与计数。

## 10. 文件索引（`matrix-8/`）

- `*.command`（20）：14 个阶段的 argv、6 个服务器启动命令的 argv（`printf '%q '`），是复现命令的直接来源。
- `*.log`（22）：20 个运行日志的末行为 `elapsed=<秒> exit=<码>`；另 2 个是 `cover-probe-build.log`（手工构建）与 `final-astro-check.log`。`*-dependencies.{json,log}`（140 MB / 720 KB）因体积未入库，摘要见 `artifacts.sha256`。
- `linked-rss-version.txt`、`packed-rss-version.txt`、`upgrade-rss-version.txt`、`rollback-rss-version.txt`：`rss.xml` 中 `templateThemeVersion` 的实测值。
- `linked-resolved-path.txt`、`packed-resolved-path.txt`：主题入口的 `realpath`。
- `package.sha256`、`upgrade-package.sha256`：两个产物的 SHA-256。
- `artifacts.sha256`（40 行）：产物、站点与主题清单、依赖树、依赖日志、预览/开发服务器日志的摘要；清单文件本身未入库。
- `*-home.png`、`*-post.png`、`*-search.png`、`dev-home.png`、`dev-post.png`（8）：两模式与 dev 的视觉证据。
- `cover-probe-build.log`：§7 的构建输出（手工 `npm run build`，因此没有 `elapsed=`/`exit=` 行）。
- `final-astro-check.log`：在 PoC 上执行 `astro check` 的结果，`Result (264 files): 0 errors, 0 warnings, 0 hints`，exit 0。

文本证据中的机器路径已归一化为 `$HOME`、`$SITES`、`$POC`、`$EVIDENCE` 占位符，其余内容未改动。
