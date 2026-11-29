# G3 / C — Firefly 上游 557 个 PR 相对 Suntory `9df2a1a` 的现状重审

对照树：`/tmp/qv-suntory` @ `9df2a1a`（`main`，fork 自 `CuteLeaf/Firefly`，ahead 6 / behind 0）。
数据：`/tmp/g3/raw/prs.jsonl`（557 条，`number/title/state/labels/created_at/body`）。
明细：`/tmp/g3/C-prs.csv`（557 行，`number,title,cluster,state_pr,status,evidence,note`）。

## 1. 结论

| status | 数量 | 含义 |
|---|---:|---|
| `COVERED` | 374 | 改动已存在于当前树：依赖按 `pnpm-lock.yaml`/`package.json` 实际版本核对，代码按提交图（`(#N)` / `Merge pull request #N`）+ 存活新增行定位到 `path:line` |
| `NOT_APPLICABLE` | 71 | 上游专属（文档站、上游 CI、维护者脚本、个人内容模板）或空壳 PR，与 Suntory 定制无关 |
| `OBSOLETE` | 58 | 目标已被删除/取代：`public/pio` 模型资产、广告与 `docs/images` 预览图、MeiliSearch、TMDB/anime 页、overlayscrollbars、satori、以及未在 manifest 声明的间接依赖升级 |
| `CANDIDATE` | 48 | 当前树仍缺、值得考虑但本次不实现 |
| `PARTIAL` | 4 | 部分落地（列出缺口） |
| `UNKNOWN` | 2 | 标题与正文不足以判定（#25、#393） |
| **合计** | **557** | 557 个唯一编号 |

## 2. 方法与判定边界

1. **不继承上游 triage**：每条结论重新对照 `9df2a1a` 的代码/配置/锁文件；旧 `pr-audit.md` 只用于对比差异。
2. **“合并过”不等于“Suntory 有”**：先用 `git log --format='%H\t%s'` 抽取 `(#N)` 与 `Merge pull request #N` 建立 PR→commit 映射，再对该 commit 的新增行（≥15 字符、剔除空行/纯符号）在当前 HEAD 全树做精确行匹配得到存活率。
3. **锚点必须属于该 PR 自己改过的文件名**：否则只是同名文本的巧合（例如 `Live2DWidget.astro` 组件存活而模型资产已被删）。不满足即退回该 PR 仍存在的目标文件，再退回 `none`。
4. **依赖按实际版本比较**：`pnpm-lock.yaml` importer 的 specifier 为当前值，`package.json` 给出声明行号；当前 ≥ PR 目标 → `COVERED`，< → `CANDIDATE`，包不在 manifest → `NOT_APPLICABLE`/`OBSOLETE`（按被替换与否区分）。群组 PR 正文被截断（1200 字符），只覆盖列出的子集，`note` 中标注。
5. **证据可复核**：405 行给出 `path:line`（或 `path`），全部经 `os.path.exists` 校验，0 失效；其余 152 行为 `none`（多为上游专属、目标已删除、或“某页面不存在”的缺失类 CANDIDATE）。

## 3. 簇分布（top 20，启发式标题/关键词分类，仅用于聚合阅读）

| cluster | 数量 | 代表 PR |
|---|---:|---|
| `deps` | 251 | #729 chore(deps): bump the patch-updates group |
| `misc` | 112 | #679 fix: 防止清空内容目录后构建仍保留旧动态和项目 |
| `layout` | 26 | #699 fix(gallery): 修复移动端相册详情返回按钮被标题遮挡及点击失效 |
| `markdown` | 17 | #723 fix(mermaid): upgrade Merman to 0.10.0 |
| `theme` | 16 | #588 fix: render GitHub cards from build cache |
| `widgets` | 16 | #726 fix(dynamic): 侧栏时间显示 |
| `media` | 14 | #500 fix(og): 生成的 OpenGraph 图片缺少 icon/avatar |
| `comments` | 12 | #242 feat: add emoji configuration to waline |
| `ci` | 11 | #730 test(code-groups): wait for Swup content swap |
| `deploy` | 11 | #591 fix: 修正 Cloudflare 构建产物路径 |
| `music-player` | 10 | #725 feat(music): 新增底部悬浮歌词组件 |
| `bangumi` | 8 | #542 feat: 添加 VNDB 页面 |
| `admin-panel` | 7 | #673 Style/admin follow site theme |
| `config` | 6 | #617 feat: 为文章底部按钮区域添加独立显示开关 |
| `sync` | 6 | #721 feat(code-groups): support rich tabs |
| `docs` | 6 | #583 docs: add Korean README |
| `feature-ai` | 6 | #463 feat: 添加文章 AI 自动总结功能 |
| `search` | 5 | #86 refactor(config): 移除客户端 MeiliSearch |
| `fonts` | 4 | #442 feat: 使用 Astro Font API 重构字体管理 |
| `i18n` | 3 | #722 feat(i18n): add Spanish (es) translation |

## 4. 与旧 `pr-audit.md` 的偏离（≥5）

旧口径：`MERGED_UPSTREAM 269 / SUPERSEDED 167 / REJECTED 102 / ADOPT_LATER 12 / DUPLICATE 6 / ALREADY_COVERED 1`。

1. **`COVERED` 374 vs 269**：旧报告自己承认“Git 祖先关系不可用”，只能靠产物 basename 猜覆盖（269 个 merged 里仅 5 个 verbatim 命中）。本次提交图在 `9df2a1a` 中可用，`(#N)` 提交是祖先即证明代码在树内，因此覆盖数上升到 374（#558 关闭未合并，改记 `CANDIDATE`），且每条尽量带 `path:line`。
2. **`NOT_APPLICABLE` 71 vs `SUPERSEDED` 167**：旧 `SUPERSEDED` 里 153 个是依赖机器人升级。依赖升级不该按“上游后来也升了”判定，而应按 Suntory 自己的锁文件版本比对——多数直接依赖已满足 → `COVERED`；未在 manifest 声明的间接包（Astro/expressive-code 内部、已换 takumi/satori）→ `OBSOLETE`/`NOT_APPLICABLE`。剩余真·上游专属（文档站、CI、维护者脚本）才计 71。
3. **新增 `OBSOLETE` 58 vs 旧无此桶**：G1 的资产清理（`public/pio` 模型、广告图、`docs/images`）与依赖替换（MeiliSearch→Pagefind、satori→takumi、overlayscrollbars→自研 scrollbar、anime→bangumi）让一批 PR 失去作用对象，旧报告把它们混在 `REJECTED`/`SUPERSEDED` 中。
4. **`CANDIDATE` 48 vs `ADOPT_LATER` 12**：旧报告的 `REJECTED` 102 里含大量“上游关闭但代码仍存活”的修复（本仓作者提交的 #741–#747、#423 导航 URL 图标、#380 未来日期过滤、#270 播放列表滚动条等），本次按当前代码逐条确认缺口后单列，不因上游关闭而丢弃。
5. **`PARTIAL` 4 vs `ALREADY_COVERED` 1**：旧报告只有非黑即白的“产物存在”。本次能分层：#390 `PostCard` 声明了 `updated` 但从未渲染、#473 有 LQIP 但无渐进加载开关、#498 滑块存在但未做单行融合与移动端手势、#32 移动端 TOC 修复在而看板娘消息框随 pio 资产删除失效。
6. **`UNKNOWN` 2 vs 0**：旧报告对空壳 PR 强行归类；本次保留 #25（空正文，标题 `fix: vercel build`）、#393（模板未填）为 `UNKNOWN`，在 20 上限内。

## 5. 十个最值得考虑的实现（均为 `CANDIDATE`，本次不实现）

| PR | 现状证据 | 一句话理由 |
|---|---|---|
| #743 | `src/components/layout/DropdownMenu.astro` | 下拉菜单无焦点陷阱、Bangumi TabNav 缺 `aria-current`，无障碍硬缺口 |
| #741 | `src/pages/[...page].astro:47` | 分页 `responsive` 是硬编码 `true` 的假开关，配置项无效 |
| #742 | `src/pages/search.astro:33` | Pagefind 事件派发在 `window`，消费者监听 `document`，搜索高亮常静默失效 |
| #744 | `src/utils/date-utils.ts:55` | 日期与远端数据缺少校验/降级，远端异常会污染渲染 |
| #745 | `scripts/new-post.js:83` | 新建文章标题未做引号转义，含 `:`/`"` 时 frontmatter 直接损坏 |
| #740 | `.github/workflows/build.yml:71` | CI 跑 `pnpm astro build` 与部署链路不一致，校验覆盖不到真实产物 |
| #705 | 无对应页面 | 友链朋友圈（fcircle）整页缺失，是社区向唯一整块功能空白 |
| #659 | `src/pages/friends.astro` | 友链页无站点截图，纯展示增强、改动面小 |
| #739 | `pnpm-workspace.yaml:6` | `minimumReleaseAgeExclude` 只豁免 `rehype-code-group`，`@mermanjs` 0.11.0 未列入，冻结锁文件安装仍可能被供应链策略拦下 |
| #380 | `src/utils/content-utils.ts:79` | 发布排序未过滤未来日期，定时发布只能靠手工改 frontmatter |

## 6. 自检

```
$ python3 -c "import csv,collections;r=list(csv.DictReader(open('/tmp/g3/C-prs.csv')));print(len(r),len({x['number'] for x in r}),collections.Counter(x['status'] for x in r))"
557 {'CANDIDATE': 48, 'COVERED': 374, 'NOT_APPLICABLE': 71, 'OBSOLETE': 58, 'PARTIAL': 4, 'UNKNOWN': 2}
```

- 557 行 / 557 唯一编号，状态和 = 557，无空 cluster。
- 405 行含路径证据，`os.path.exists` 校验 0 失效（行号未逐条复核，文件存在性已复核）。
- 生成器：`python3 /tmp/g3/gen.py`（可复现；依赖 `raw/prs.jsonl`、`pr_commits.json`、`code_mapped.json`、`anchors.json`、`dep_parsed2.json`）。
- 局限：标题/关键词聚类为启发式；群组依赖 PR 正文截断，只核对了列出的依赖；`COVERED` 证明代码/版本在树内，不等于行为逐行等价。