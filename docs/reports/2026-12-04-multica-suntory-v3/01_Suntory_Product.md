# 01 — Suntory 产品背景与当前工程状态

## 产品定位

[Suntory](https://github.com/Skyline-Gazer/Suntory) 是独立的 Astro 主题产品，起点是 [Firefly](https://github.com/CuteLeaf/Firefly) 的固定源码。历史 ALNILAM/Shirone 与旧 Suntory 是经验、补丁和研究素材，不是平行产品线。2026-11-29 路线明确：以 Firefly clean bootstrap 重建，不整体搬迁旧产品的复杂治理、代码或未复核审计结论。

目标是一个可分发的 npm 包 suntory-theme、Thin Starter 和 Optional CLI。用户站点拥有 content/config/assets，不随主题更新被覆盖。借鉴 Hugo/Hexo 的内容组织，但采用 Astro native-first，不额外建立强制 AI runtime 或重造 Astro 已有功能。业务价值是可维护的内容创作与发布、稳定多语言身份、搜索与 SEO/GEO、确定性构建、严格安全边界和轻量消费者体验。

## 为什么工程复杂

| 维度 | 必须保持的产品约束 |
|---|---|
| 内容架构 | Markdown 与 Page Bundle，站点自有内容根，文章相对媒体、可配置根、明确生命周期 |
| Identity / i18n | 分开 storageId、declaredId、slug、translationId、feed identity 和 cache key；默认 locale 无 URL 前缀；不静默重定义身份；真实翻译关系 |
| Config / authoring | 用户 YAML，内部类型与 schema 单一权威、精确诊断、可选 CLI；不强制 AI 服务 |
| Taxonomy / routing | 标签/分类身份、label 与 slug 分离，真实静态路由、重复与冲突 fail-closed |
| Publication | 逐表面资格矩阵；private、draft、noindex、unlisted 按合同处理；robots 不能作为保密边界 |
| LLM export | llms.txt、llms-full.txt、逐页 Markdown 镜像，locale scope、完整 eligible 集合、无静默截断 |
| SEO / feed | sitemap、RSS/Atom、canonical、hreflang、结构化数据、稳定 locale-qualified URN |
| Frontend | 保留需求的布局、交互、响应式、a11y、性能；Router 四方案实验不等于选型 |
| Build / packaging | npm + pnpm 干净外部 consumer，真实打包、升级/回滚字节级用户文件不变，cold/warm/incremental 对照 |
| Security | 严格配置/凭据与资源包含边界、遗留内容 fail-closed、公开面最小暴露；扫描器资格不等于安全验收 |

R1–R11 控制性研究源见 [#15](https://github.com/Skyline-Gazer/Suntory/issues/15)。研究输出不是产品实现；已决策功能范围与验证规则优先于本概述。

## 治理与审计

历史输入：124 feature rows、184 upstream issues、557 PRs、192 历史缺陷条目；这四个数字是不同口径的历史材料，不能相加为当前缺陷。跨审计形成稳定 Feature ID、Issue/PR 映射、源码与文档漂移、KEEP/OPTIONAL/REMOVE。82 Feature IDs 是后续 Trim 提案；以逐项 Owner 裁决为准，不把批准删除当作已经删除。已保留的导航、内容、搜索、分页、封面、i18n、字体等须真实回归，OPTIONAL 禁用时不应产生无必要的客户端/网络成本。文章加密 REMOVE，遗留内容仍按安全合同处置。资产许可、上游归属和公开分发边界仍需独立处理。

[Roadmap #1](https://github.com/Skyline-Gazer/Suntory/issues/1)、[Scope #3](https://github.com/Skyline-Gazer/Suntory/issues/3)、[Engineering Acceptance #7](https://github.com/Skyline-Gazer/Suntory/issues/7)、[Research #15](https://github.com/Skyline-Gazer/Suntory/issues/15) 为权威。GitHub Project #19 负责跨工作流治理。未经授权不得合并；PR + review bot + CI 并不替代独立技术验收。

## 基线与真实状态

| Ref | 固定 SHA / 用途 |
|---|---|
| Firefly 研究起点 | 5de25c40cf3778451107dd2508e869536dac27ad |
| main | 9df2a1a2ebe895c277ea267434476acff7758fd6（历史保护读回） |
| dev | f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2，PR #27 AUTH-08 dev-only，2026-12-04 读回 |
| audit-and-analysis | 2d3be761df75c10dbc72c2dbb0c8573941d47c70，研究冻结 |
| Q-Fixture | 0e108359，冻结夹具 |
| Q-SP v7 | 8559fc22，冻结验证合同 |
| Candidates | 921d3ec18709e9ecc53c74bd5ee7469ee08a3baa，W1 候选源 |
| Planning | 84e06ad5cce7da3546ef87e1f64fccbf1e654ebe |
| Frozen Dispatch | task-dispatch@cf174c97ae0db7abcedd78614b83e21db93fe8da |
| Toolchain | chore/r2-poc-toolchain@b4051d41c3127701be5951ced9cf8dfd6b215897 |

dev 安全修复与候选包谱系必须区分。BLK-01=A 明确候选基于 921d3ec1，不嫁接 dev。AUTH-08 必须逐项适用或重验；源代码修复不等于候选包安全。实际 poc.7/poc.8 tarball 及后续新 digest 尚不能宣称合格。

## 当前开发阶段

2026-12-02 P1_FINAL_PASS 后冻结规划，L1 W0 获授权。12-03 W0 最终验收，L2 W1–W3 条件授权必须先满足 LOCKFIX。12-04 THEB-38 六轮失败，原域耗尽；V3 设计冻结，实施暂停。产品 coding 不应被描述为已开始：已有 dev 安全修复、PoC 工具链代码、实验与治理证据，不等于新产品实现。

| Work Package | 本轮范围 | 前置/状态 |
|---|---|---|
| THEB-38 | checkpoint lock / N7 | blocked；后继方案批准但未创建 |
| THEB-39 | config 诊断、安全默认、devPrivatePreview、taxonomy slug | LOCKFIX；todo |
| THEB-40 | taxonomy registry、统一 Feed URN、legacy metadata | LOCKFIX；todo |
| THEB-41 | 公开表面、JSON-LD/OG/Markdown mirror/feeds | LOCKFIX；todo |
| THEB-42 | Pagefind 多 locale/CJK 及 eligibility | LOCKFIX；todo |
| THEB-43 | Attachment lexical + realpath containment | LOCKFIX；todo |
| THEB-44 | 5 个验收 W1 分支集成，poc.7/poc.8 | 5/5 W1；todo |
| THEB-45 | 集成候选资格 | W2；todo |

W4 以后、正式 release、分发和未授权产品范围不在 V3 MVP 权限。最终消费者验收包含干净安装、构建、升级回滚、真实浏览器、可访问性、性能与安全；不得提前发布。

证据：[Owner P1 Freeze](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7350373665)、[Conditional L2](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7370783688)、[Suntory Case Study #29](https://github.com/Skyline-Gazer/Suntory/issues/29)、[V3 HOLD](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825)。
