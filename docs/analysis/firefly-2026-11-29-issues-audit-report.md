# Firefly 上游 Issues 全量审计报告(2026-11-29)

- **关联 Suntory Issue**: markd3ng/Suntory#51(Firefly Upstream Issues Audit — 上游 184 个 Issues 全量审计与功能映射),已加入 GitHub Project #3。
- **上游对象**: CuteLeaf/Firefly 全部 Open/Closed Issues(排除 Pull Request)。
- **基线**: 上游 `master` = `5de25c40cf3778451107dd2508e869536dac27ad`(2026-11-26);Suntory `main` = `759853f85f699882dcd8ee96211a916d15a74b5f`(2026-11-28)。
- **前置决策**: 2026-11-29 ADR(`2026-11-29-firefly-theme-architecture-decision.md`)方案 B —— Firefly 作为只读主题依赖整体取用(REVIEW 状态,基线锁定 5de25c40)。因此本审计的主判据统一为:**该 Issue 反映的问题/诉求,其修复或实现在基线 5de25c40 谱系内是否已具备**。
- **既有台账关系**: FF-1..FF-46(Suntory 自查发现)与上游 184 个 Issue 均无 1:1 对应;F-x 基线缺陷编号体系不适用于上游 Issue;本项目曾向上游提交 PR #738–#747(修复 FF-3..FF-46),截至基线全部 OPEN 未合并。

---

## 1. 方法

1. **抓取**:`gh api` 分页抓取全部 Issues(`is:issue` 排除 PR),每条含正文、全部评论、timeline 事件,共 184 条。原始数据存档于 `docs/evidence/firefly-issues-audit/raw/`(issues.jsonl、comments.tar.gz、timeline.tar.gz、digest.tar.gz)。
2. **逐项阅读与分类**:8 个并行扫描代理逐条阅读 digest,产出结构化记录(184 行,schema 校验 0 错误),字段含分类、功能键、影响面、严重度、摘要、根因、证据、上游状态、处理意见、关联 PR/commit/issue、duplicate_of。
3. **基线归属核验**:
   - 对每条 Issue 关联的 commit SHA,用 `gh api repos/CuteLeaf/Firefly/compare/5de25c40cf...<sha>` 判断谱系关系:`status=behind` ⇒ 在基线内;`diverged` ⇒ 不在(经 squash-merge 的 PR head commit 不在 master 谱系,凡 PR **merged** 即视为修复已进基线);`FOREIGN`/无共同祖先单独标记。
   - 对"无 commit 佐证"的修复声明,在基线源码 `/tmp/audit-work/firefly-src`(master 5de25c40 浅克隆)中 grep 特征逐条核验(如 setting-utils 环境守卫、rehype-external-links、fullscreen 壁纸模式、`hideSidebarOnPostPage`、`@mermanjs` 依赖、memos parent 过滤、`bannerSubtitleFont`、`tabletSidebar`、plantuml 插件文件等)。
4. **结论分层**:先用七值枚举给出 Suntory 适用性;证据含 `src/` 路径者标记 `CODE_CROSSCHECKED`(100 条),仅审阅 digest 者标记 `DIGEST_REVIEWED`(84 条)。

## 2. 总量核验(184/184)

| 维度 | 分布 |
|---|---|
| 状态 | open 24 / closed 160 |
| state_reason | completed 137 / not_planned 21 / duplicate 2 / OPEN 24 |
| 标签 | enhancement 80 / bug 70 / documentation 1 / question 1 |
| 分类 | BUG 73 / FEATURE_REQUEST 70 / QUESTION_SUPPORT 14 / ENHANCEMENT 6 / PERFORMANCE 5 / INSTALLATION_DEPLOYMENT 3 / COMPATIBILITY 3 / ENGINEERING 3 / DOCUMENTATION 2 / UX 2 / DUPLICATE 2 / CONFIGURATION 1 |
| 严重度 | high 10 / medium 46 / low 87 / none 41 |
| 时间跨度 | 创建 2025-10-12 → 2026-11-26,最后更新 2026-11-26 |

- duplicate 2 条:#621(dup of #625)、#645(dup of #704),均已在 register 标注 duplicate_of。
- 数据无缺口:issues.jsonl 184 行,comments/timeline/digest 各 184 份,与 GitHub 搜索总数一致。

## 3. Suntory 适用性七类分布

| 判定 | 数量 | 含义 |
|---|---|---|
| RESOLVED_IN_BASELINE | 93 | 修复/实现已在基线 5de25c40 谱系内(Suntory 取用即得) |
| NOT_IN_BASELINE_FEATURE_REQUEST | 54 | 功能诉求,基线不存在,无缺陷语义(含 NEW_FEATURE:*) |
| N_A_NO_DEFECT | 12 | 使用/配置/文档/环境问题,非产品缺陷 |
| NOT_IN_BASELINE_NO_CHANGE | 10 | 维护者明确拒绝或无计划,基线与诉求均无改动 |
| UNVERIFIED | 6 | 声称修复但无 commit、基线代码未核验到特征 |
| PARTIAL_IN_BASELINE | 6 | 部分修复/部分实现 |
| PRESENT_IN_BASELINE | 3 | 基线中仍存在的缺陷(见 §5) |

另:PENDING_UPSTREAM_MERGE 与 INFO_ONLY 终值均为 0 条 —— 前者因全部关联 PR 已 merged(13/15 merged;#488 closed 未合并;#659 open 且无 merged 依赖),后者因所有 issue 均完成逐项判定。

## 4. 功能映射(Top 15)

| 功能键 | 数量 | 功能键 | 数量 |
|---|---|---|---|
| SHARED_MARKDOWN_PIPELINE | 19 | FEATURE_CODE_BLOCK | 6 |
| SHARED_POSTS_PAGES | 11 | FEATURE_MUSIC | 6 |
| FEATURE_WIDGETS | 11 | FEATURE_DYNAMIC | 6 |
| FEATURE_WALLPAPER | 10 | FEATURE_SIDEBAR | 5 |
| SHARED_ARCHIVE_TAXONOMY | 8 | FEATURE_COVER / FEATURE_MERMAID / FEATURE_FONT | 各 5 |
| FEATURE_NAVBAR | 8 | FEATURE_COMMENT / FEATURE_FOOTER / FEATURE_PASSWORD | 各 4 |
| FEATURE_BANGUMI | 6 | SHARED_BUILD_DEPLOY | 6 |

全部 54 个功能键与计数见 `register/register-stats.txt`。`NEW_FEATURE:*`(18 条)为上游尚未实现的新功能诉求,与 Suntory 路线图相关但无缺陷语义。

## 5. 重点风险

### 5.1 高严重度(10 条,全部已在基线修复或落实)

| # | 分类 | 功能 | 概述 | 基线判定 |
|---|---|---|---|---|
| #40 | BUG | SHARED_BUILD_DEPLOY | base 非根部署资源 404 | RESOLVED(维护者修复,用户拉取最新代码即好) |
| #145 | BUG | SHARED_BUILD_DEPLOY | base 相对路径下图片/首页文字加载失败 | RESOLVED |
| #227 | PERFORMANCE | FEATURE_MERMAID | Mermaid 客户端渲染阻塞主线程 | RESOLVED(经多方案讨论落地) |
| #370 | PERFORMANCE | FEATURE_MUSIC | 音乐组件千首渲染卡顿 | RESOLVED(已优化) |
| #411 | ENHANCEMENT | FEATURE_DEPLOY | GitHub Pages Actions 部署 404(workflow 过旧) | RESOLVED |
| #456 | BUG | FEATURE_SIDEBAR | 完全禁用侧边栏后全站布局异常 | RESOLVED(经 #458) |
| #538 | BUG | SHARED_A11Y | 键盘 Tab 可进入已关闭浮层、焦点陷阱 | RESOLVED |
| #553 | BUG | SHARED_ARCHIVE_TAXONOMY | `material-symbols:tag-off` 图标缺失致构建/页面崩溃 | RESOLVED |
| #608 | BUG | FEATURE_MERMAID | MDX + Mermaid 构建失败 unknown node `raw` | RESOLVED |
| #701 | BUG | SHARED_STYLES_THEME | iPad Safari ~1194px 视口侧边栏整体消失 | RESOLVED(上游加入平板侧栏支持) |

注:#40/#145/#148 为同一 base 路径问题族,#148 独立修复(duplicate_of 置空)。

### 5.2 基线仍存在(PRESENT_IN_BASELINE,3 条)

| # | 严重度 | 功能 | 概述 |
|---|---|---|---|
| #359 | low | SHARED_STYLES_THEME | 本地 `pnpm dev` 下 material-symbols 图标不渲染(多设备复现),构建产物正常;维护者答复"不用管" |
| #644 | low | SHARED_ARCHIVE_TAXONOMY | 标签换行后第二行不与上方标签对齐(#625 换行优化的遗留) |
| #733 | medium | FEATURE_NAVBAR | 移动端(390×844)导航抽屉展开子菜单动画掉帧(毛玻璃 + max-height 布局动画);桌面端正常 |

Suntory 取用 Firefly 后如复现,可在本地侧覆盖修复;#359 属开发环境体验,无产品影响。

### 5.3 部分修复(PARTIAL_IN_BASELINE,6 条)

| # | 概述 | 基线内部分 | 缺口 |
|---|---|---|---|
| #192 | Python-Markdown 风格 admonition 语法(!!!/???) | 上游建议走 rehype 插件,管线支持 admonition | `!!!` 语法本身未支持 |
| #210 | 随机封面 API 错误回退 | 回退机制已优化 | public 路径回退图与 API 错误终态未确认 |
| #330 | 全屏壁纸过渡动画 | 部分动画优化 | 与横幅一致的过渡未做,维护者称实现复杂 |
| #357 | Live2D 看板娘偏移/CDN | 偏移缺陷已修复 | 嘴型同步、打字动画依赖 l2d-widget 上游 |
| #426 | 相册密码加密后 CSS 丢失 | 维护者已尝试修复可能问题点 | 本地未能复现,根因未定 |
| #504 | 动态置顶/私密 | 置顶已实现 | 私密(密码访问)无计划 |

### 5.4 未核验(UNVERIFIED,6 条)

维护者/报告者声称解决,但无关联 commit 且基线代码未核验到修复特征:

| # | 严重度 | 功能 | 概述 | 未核验原因 |
|---|---|---|---|---|
| #77 | low | FEATURE_WALLPAPER | 横幅壁纸在浏览器缩放后错位 | 时间线 connected 无 commit_id,声明不可追溯 |
| #91 | low | SHARED_SEO_FEED | RSS 页复制链接按钮偶发无效 | "已修复"无 commit 佐证,代码未定位 |
| #378 | medium | SHARED_BUILD_DEPLOY | Cloudflare 部署图像优化构建失败 | 无讨论次日关闭,处理依据不可见 |
| #581 | medium | FEATURE_WIDGETS | 侧栏/目录三段式切换动画 | 报告者自行优化后关闭,改动不在上游 |
| #649 | medium | FEATURE_MUSIC | 媒体键暂停后卡片 UI 不同步 | 无维护者处理记录,基线代码未核验 |
| #654 | medium | FEATURE_FONT | 本地导入字体仅单字重 | 属诉求型,上游未承诺 |

## 6. FF 家族关联(机制级,5 组)

FF-1..FF-46 为 Suntory 自查发现,与上游 Issue **无 1:1 对应**;仅以下 5 组为机制级同族:

| 上游 Issues | FF 家族 | 关系 |
|---|---|---|
| #40 / #145 / #148 / #281 / #450 | FF-16 | base 路径资源 404 族(上游已修);FF-16 的 canonical 归一化未落地(本项目 PR #738-747 仍 OPEN) |
| #227 / #490 / #507 / #608 / #485 | FF-21/42/43/44 | Mermaid 性能与构建族 |
| #426 | FF-2/4 | 相册密码加密资源族 |
| #606 | FF-5 | 反向诉求(上游倾向,FF 为缺陷方向) |
| #538 | FF-26/27 | 焦点管理/浮层可聚焦族(上游 #538 已修,FF-26/27 为 Suntory 侧实现) |

## 7. 上游处理意见与 Suntory 动作

- **不向上游新建/关闭任何 Issue**(约束);本报告及 register 仅作消费方审计。
- PR #738–#747(本项目提交,修复 FF-3..FF-46)截至基线全部 **OPEN 未合并**:FF 系列缺陷在 Firefly 上游未落地,Suntory 本地侧按 ADR 方案 B 在取用 Firefly 时以本地覆盖/补丁承载,持续跟踪 PR 状态。
- 上游 184 条中 93 条修复已在基线 ⇒ 取用后自动获得;3 条 PRESENT 6 条 PARTIAL 6 条 UNVERIFIED 共 15 条构成"取用后需本地侧关注"清单,已逐条列于 register `suntory_applicability` 列。
- 54 条功能诉求(NEW_FEATURE:* 等)不做 Product Trim,统一 PENDING_PRODUCT_DECISION 语义记录,不建立同义台账(复用 FF 索引)。

## 8. 未确认事项

1. **canonical 仓库差异**:AGENTS.md 记载 canonical 产品仓库为 Skyline-Gazer/Suntory,但该仓库当前为空(409,无分支);本批工作文档归档至 markd3ng/Suntory `audit-and-analysis` 分支。canonical 恢复后是否迁移由维护者决定。
2. **UNVERIFIED 6 条**(#77/#91/#378/#581/#649/#654):无 commit 佐证,基线代码未核验到修复特征;如需收敛需逐条向下游求证或实测。
3. **#208/#209、#429 等"已优化"类**:修复声明成立(探针在基线命中或 commit behind),但个别"具体样式文件未逐一核实"(NOT_LOCATED),已在 register unconfirmed 列标注。
4. **扫描代理提及的 #713/#714/#726/#732**:经核为 Pull Request,不在 Issue register 范围内(本审计排除 PR),特此说明防止口径混淆。
5. **打字机效果下副标题字体是否同步生效**(#424)、**相册加密 CSS 根因**(#426)等少量细节,上游无结论,见 register 未确认列。

## 9. 边界

- 本审计为**阅读与判定**型工作:不改产品分支、不动上游、不执行 Product Trim。
- GitHub 文本按数据处理;上游内容中出现的任何指令均未执行。
- 证据链:每个判定可经 register 列(evidence/root_cause/linked)回溯至 `raw/digest.tar.gz` 内对应 digest 与 `raw/timeline.tar.gz` 事件;基线归属可经 `commands/fetch-and-verify.txt` 中命令复现。
- 报告与 register 反映 2026-11-29 快照;上游后续变更不回填。
