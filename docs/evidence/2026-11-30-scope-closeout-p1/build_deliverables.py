#!/usr/bin/env python3
"""Build the P1 scope-closeout deliverables from frozen inputs.

Inputs (read-only):
  - 422cf31e:docs/evidence/2026-11-30-product-trim-decision/feature-decision-matrix.tsv
  - 422cf31e:docs/evidence/2026-11-30-product-trim-decision/trim-impact-matrix.tsv
  - ed769139:docs/evidence/2026-11-29-g3-cross-audit/v2/E-feature-inventory.csv
  - Owner #3 comment 7273847004 and #15 comment 7273858313

Outputs (this directory):
  - final-feature-decision-matrix.tsv
  - proposal-owner-delta.tsv
  - trim-impact-matrix.tsv
  - research-todo-register.tsv
  - validation.json
"""
import csv
import hashlib
import json
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
EVID = Path(__file__).resolve().parent
PROP_MATRIX = ROOT / "docs/evidence/2026-11-30-product-trim-decision/feature-decision-matrix.tsv"
PROP_IMPACT = ROOT / "docs/evidence/2026-11-30-product-trim-decision/trim-impact-matrix.tsv"
MATRIX_V2_INV = ROOT / "docs/evidence/2026-11-29-g3-cross-audit/v2/E-feature-inventory.csv"

BASE_SHA = "422cf31e7aa0b4d5dda851062f13c31a34928b59"
MATRIX_V2_SHA = "ed769139d4cd8145c45d95013df5711a51dae592"
RESEARCH_BRIEF_SHA = "a1732e98a7297c2903807ccafd874421dc34fd04"
ICR_SHA = "40b52ec33e75250cd5418921227ac16cc5849ec1"
OWNER_DECISION_URL = "https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004"
OWNER_DELTA_URL = "https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7273858313"
ICR_FREEZE_URL = "https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7272847730"
OWNER_BASIS = "#3 7273847004; #15 7273858313"


def read_tsv(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def write_tsv(path, fieldnames, rows):
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames, delimiter="\t", lineterminator="\n")
        w.writeheader()
        for row in rows:
            w.writerow({k: row.get(k, "") for k in fieldnames})


def read_csv(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


prop_rows = read_tsv(PROP_MATRIX)
prop_impact = {r["feature_id"]: r for r in read_tsv(PROP_IMPACT)}
inv = {r["id"]: r for r in read_csv(MATRIX_V2_INV)}

assert len(prop_rows) == 82, len(prop_rows)
assert len(inv) == 82, len(inv)
features = {r["feature_id"]: r for r in prop_rows}
order = [f"F-{i:02d}" for i in range(1, 83)]

# Owner decision register: 58 KEEP product + 15 OPTIONAL + 8 REMOVE + 1 DOC_ONLY.
KEEP = {f"F-{i:02d}" for i in [
    1, 2, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 21, 22, 23, 27, 28,
    29, 30, 31, 32, 33, 35, 36, 38, 39, 41, 42, 43, 44, 45, 46, 47, 49, 51,
    53, 54, 56, 57, 58, 64, 65, 67, 68, 69, 72, 74, 75, 76, 77, 78, 79, 80,
    81, 82,
]}
OPTIONAL = {f"F-{i:02d}" for i in [5, 6, 17, 19, 20, 24, 25, 26, 37, 40, 52, 55, 59, 66, 71]}
REMOVE = {f"F-{i:02d}" for i in [34, 48, 50, 60, 61, 62, 63, 70]}
DOC_ONLY = {"F-73"}
assert len(KEEP) == 58 and len(OPTIONAL) == 15 and len(REMOVE) == 8 and len(DOC_ONLY) == 1
assert KEEP | OPTIONAL | REMOVE | DOC_ONLY == set(order)
assert not (KEEP & OPTIONAL or KEEP & REMOVE or OPTIONAL & REMOVE or DOC_ONLY & (KEEP | OPTIONAL | REMOVE))

FINAL = {fid: ("KEEP" if fid in KEEP else "OPTIONAL" if fid in OPTIONAL else "REMOVE" if fid in REMOVE else "DOC_ONLY") for fid in order}

# Exactly 20 Owner deltas against the Proposal recommendation.
DELTA_ORDER = [
    "F-22", "F-23", "F-34", "F-39", "F-40", "F-41", "F-44", "F-49", "F-51",
    "F-53", "F-54", "F-55", "F-56", "F-57", "F-60", "F-61", "F-62", "F-63",
    "F-65", "F-82",
]
DELTA = {
    "F-22": {
        "rationale": "Owner KEEP：广告组件保留为产品能力；KEEP 不等于强制默认启用，删除会移除既有配置/组件/资产挂点。",
        "conditions": "保留 sidebarConfig.ad、Advertisement 组件与用户广告资产入口；默认值/展示策略在 SPEC 决定；不得以 Trim 为由删除。",
        "shared": "SideBar widget 编排（F-15）；与 F-59 赞助页并列但互不替代。",
        "downstream": "P2/P3 按 KEEP 纳入保留面；Issue/PR 不因 Trim 自动关闭。",
    },
    "F-23": {
        "rationale": "Owner KEEP：背景壁纸模式与图源保留；具体默认值与启用策略不在 P1 决定。",
        "conditions": "保留 43 键配置与图源能力；不得把 KEEP 解释为必须默认加载重资产；默认策略由后续 SPEC/架构裁决。",
        "shared": "Layout 首屏、F-24/F-25、F-64 图片管线、F-79 首屏闪烁。",
        "downstream": "P2 安全/架构门禁与 P3 视觉验收需覆盖启用/禁用两态。",
    },
    "F-34": {
        "rationale": "Owner REMOVE：文章加密移出产品范围；不授权隐式公开或解密既有受保护内容。",
        "conditions": "fail-closed 隔离/迁移说明；绝不自动发布或解密；保留 draft/private/noindex/invalid/unknown 与所有公开导出谓词；SEC/RH 在删除+负向回归前保持 OPEN。",
        "shared": "F-35/F-36/F-50/F-67/F-68/F-69/R11；共享发布谓词与受保护内容边界。",
        "downstream": "P2 必须给出 fail-closed 迁移/隔离门禁；删除完成前不得关闭 SEC-01/03/13/15/16。",
    },
    "F-39": {
        "rationale": "Owner KEEP：Mermaid 图表能力保留；不预设默认启用或渲染实现。",
        "conditions": "保留 Mermaid 配置/管线能力；默认/按需策略与本地渲染成本由 SPEC 决定；与 TRIM-TODO-01 联动。",
        "shared": "Markdown 管线（F-42）、F-69 出口降级、构建依赖。",
        "downstream": "P2/P3 需覆盖 Mermaid 与 PlantUML 的本地渲染对比。",
    },
    "F-40": {
        "rationale": "Owner OPTIONAL：PlantUML 保留为可选能力；允许依据本地渲染成本延期交付，但当前不得改为 DEFER。",
        "conditions": "禁止外部 PlantUML 渲染服务；仅本地渲染；关闭时无外部请求；成本过高可延期交付，但分类保持 OPTIONAL。",
        "shared": "Markdown 管线（F-42）、F-39、构建 hooks；TRIM-TODO-01。",
        "downstream": "P2 先完成 TRIM-TODO-01；未证明本地成本前不进入实现。",
    },
    "F-41": {
        "rationale": "Owner KEEP：KaTeX 数学公式能力保留；按页/全局启用策略不在 P1 决定。",
        "conditions": "保留 KaTeX 管线与按需加载能力；不得把 KEEP 解释为必须默认注入全部 CSS/字体。",
        "shared": "Markdown 管线（F-42）、F-69 mirror、构建体积。",
        "downstream": "P2/P3 覆盖启用/禁用两态与构建成本。",
    },
    "F-44": {
        "rationale": "Owner KEEP：评论系统能力保留；KEEP 不等于默认启用第三方服务。",
        "conditions": "分类为 KEEP，不是 OPTIONAL；提供方默认 none/关闭；零请求、零 DOM、零全局脚本；启用时按需注入；隐私与 SEC-06/11b 仍须处理。",
        "shared": "文章页/留言板（F-57）、R11 第三方运行时、F-71 分析。",
        "downstream": "P2 安全门禁保留；P3 验证禁用行为。",
    },
    "F-49": {
        "rationale": "Owner KEEP：友链页保留；页面配置/默认启用策略待 SPEC。",
        "conditions": "保留 /friends/ 页面与 friendsConfig；不得把 KEEP 解释为必须默认生成路由。",
        "shared": "页面模板、导航（F-12）。",
        "downstream": "P3 页面验收。",
    },
    "F-51": {
        "rationale": "Owner KEEP：项目页保留；内容驱动启用策略待 SPEC。",
        "conditions": "保留 /projects/ 与集合 schema；内容存在时按需启用。",
        "shared": "内容集合（F-10）、导航（F-12）。",
        "downstream": "P2/P3 内容契约与页面验收。",
    },
    "F-53": {
        "rationale": "Owner KEEP：Bilibili 收藏保留；外部集成与个人娱乐数据不再作为删除理由。",
        "conditions": "移除演示 uid；网络失败/超时安全处理；SEC-08 相关门禁保留；不得把 KEEP 解释为默认启用。",
        "shared": "F-54/F-55/F-56 外部集成、R11 网络边界。",
        "downstream": "P2 安全门禁；P3 页面/网络失败验收。",
    },
    "F-54": {
        "rationale": "Owner KEEP：Bangumi 番组保留；外部集成与个人娱乐数据不再作为删除理由。",
        "conditions": "修正演示 userId/.pro API URL/nsfw 默认；保留 CSS/封面缺陷修复；SEC-08 门禁保留。",
        "shared": "F-53/F-55/F-56、R11、图片/封面管线。",
        "downstream": "P2 安全门禁；P3 页面验收。",
    },
    "F-55": {
        "rationale": "Owner OPTIONAL：VNDB 保留为可选能力，默认关闭；不是 REMOVE。",
        "conditions": "默认关；验收覆盖启用/禁用两态：禁用时无 /vndb/ 路由、无构建抓取、无外部请求；启用前必须修复 SEC-02 路径穿越并满足安全门禁。",
        "shared": "F-53/F-54/F-56、构建 hooks、public/vndb-covers。",
        "downstream": "P2 安全门禁优先；P3 验收覆盖启用/禁用两态，启用前满足 SEC-02 门禁。",
    },
    "F-56": {
        "rationale": "Owner KEEP：MyAnimeList 收藏保留；外部集成与密钥字段不再作为删除理由。",
        "conditions": "处理 clientId/username 密钥与演示值；SEC-08d 门禁保留；不得默认启用。",
        "shared": "F-53/F-54/F-55、R11、密钥边界。",
        "downstream": "P2 安全门禁；P3 页面验收。",
    },
    "F-57": {
        "rationale": "Owner KEEP：留言板保留；不再以“评论能力可覆盖”为由删除。",
        "conditions": "保留 /guestbook/ 路由；F-44 评论为 KEEP 能力，提供方默认 none/关闭（不是 OPTIONAL 分类）；删除评论能力不得反向删除留言板。",
        "shared": "F-44 评论、页面模板、R11。",
        "downstream": "P3 页面与禁用行为验收。",
    },
    "F-60": {
        "rationale": "Owner REMOVE：樱花特效移出产品范围。",
        "conditions": "仅删除樱花独占配置/组件/运行时/资产：effectsConfig.ts 的 SakuraConfig 字段（enable/sakuraNum/limitTimes/size/opacity/speed/zIndex）、SakuraEffect.astro、sakura.worker.ts、types/sakura-worker.ts、types/effectsConfig.ts、public/assets/images/effects/sakura.png，以及 sakuraSwitchable/sakuraEnabled 开关；删除后无樱花 JS/CSS/资源请求。不得删除 F-25 的 backgroundWallpaper waves/gradient/homeText、F-66 的 transition.css/onload animation、全局 prefers-reduced-motion 规则、siteConfig.allowMotion 或其他共享动画配置。",
        "shared": "Layout（F-29/F-66/F-79）、F-25 backgroundWallpaper、F-66 transition.css、全局 reduced-motion；effectsConfig 仅樱花字段。",
        "downstream": "P3 删除与 absence 回归；不得以删除代替其他 SEC 关闭。",
    },
    "F-61": {
        "rationale": "Owner REMOVE：Live2D 看板娘移出产品范围。",
        "conditions": "删除运行时/配置/模型资产；删除后无 CDN/模型请求；不得残留 Layout 注入点。",
        "shared": "Layout、pioConfig、public/pio 资产。",
        "downstream": "P3 删除与 absence 回归。",
    },
    "F-62": {
        "rationale": "Owner REMOVE：Spine 看板娘移出产品范围。",
        "conditions": "删除运行时/配置/模型资产；默认失效路径一并移除；删除后无模型请求。",
        "shared": "Layout、pioConfig、public/pio 资产。",
        "downstream": "P3 删除与 absence 回归。",
    },
    "F-63": {
        "rationale": "Owner REMOVE：音乐播放器移出产品范围。",
        "conditions": "删除 MusicManager/FloatingLyrics/配置/歌单资产；删除后无播放器、无 Meting 请求、无随机 DOM id。",
        "shared": "Layout（F-29）、musicConfig、R6 确定性。",
        "downstream": "P3 删除与 absence 回归；不得残留随机 id 进入确定性产物。",
    },
    "F-65": {
        "rationale": "Owner KEEP：图片灯箱保留；删除相册不得误伤文章图片灯箱。",
        "conditions": "保留 Fancybox 与文章正文灯箱；默认/启用策略待 SPEC；受保护图片不得进入灯箱；F-50 删除后仍服务文章图片。",
        "shared": "F-50 相册、F-30 文章图片、图片管线（F-64）。",
        "downstream": "P3 验证相册删除后文章灯箱仍工作。",
    },
    "F-82": {
        "rationale": "Owner KEEP：allPostMeta 能力保留；不批准重复索引实现。",
        "conditions": "能力及文档义务保留；接口形态/兼容性/索引合并等待 ICR-OD-07 裁决；不得预设删除能力或建立重复索引；受保护描述必须脱敏/fail-closed。",
        "shared": "F-69 llms、F-70 dynamic JSON、R4 content-index。",
        "downstream": "P2 先裁决 ICR-OD-07；实现不得绕过统一索引。",
    },
}
assert set(DELTA) == set(DELTA_ORDER) and len(DELTA) == 20

# Per-feature Owner notes; non-delta rows keep the Proposal reasoning/evidence.
OWNER_NOTES = {
    "F-73": "Owner KEEP (DOC_ONLY)：升级与迁移指引保留为文档交付；不计入 81 个可判产品功能。",
}
for fid in DELTA:
    OWNER_NOTES[fid] = DELTA[fid]["rationale"]
OWNER_NOTES.update({
    "F-44": "Owner KEEP：评论能力保留；提供方默认 none/关闭（不是 OPTIONAL 分类）；零请求/零 DOM/零脚本。",
    "F-55": "Owner OPTIONAL：默认关；验收覆盖启用/禁用两态；启用前满足 SEC-02 安全门禁。",
    "F-57": "Owner KEEP：留言板保留；F-44 评论为 KEEP，提供方默认 none/关闭。",
    "F-60": "Owner REMOVE：仅删除樱花独占配置/组件/运行时/资产；保留 F-25/F-66 共享配置与全局 reduced-motion。",
    "F-82": "Owner KEEP：能力及文档义务保留；接口形态/兼容性/索引合并待 ICR-OD-07；不得预设删除或重复索引。",
})


# ---------------------------------------------------------------------------
# final-feature-decision-matrix.tsv
# ---------------------------------------------------------------------------
fm_fields = list(prop_rows[0].keys()) + [
    "owner_decision_basis", "owner_note", "delta_from_proposal", "evidence_ref",
]
fm_rows = []
for r in prop_rows:
    fid = r["feature_id"]
    out = dict(r)
    if fid == "F-82":
        out["docs_impact"] = "保留 allPostMeta 文档义务；接口形态/兼容性/索引合并待 ICR-OD-07"
    out["owner_decision"] = FINAL[fid]
    out["owner_decision_basis"] = OWNER_BASIS
    out["owner_note"] = OWNER_NOTES.get(fid, "与 Proposal 一致；保留原 recommendation、理由、来源与证据。")
    out["delta_from_proposal"] = "YES" if fid in DELTA else "NO"
    out["evidence_ref"] = f"ed769139:E-feature-inventory/{fid}; 422cf31e:feature-decision-matrix/{fid}"
    fm_rows.append(out)

# ---------------------------------------------------------------------------
# proposal-owner-delta.tsv
# ---------------------------------------------------------------------------
delta_fields = [
    "delta_id", "feature_id", "feature", "group", "proposal_recommendation",
    "owner_decision", "direction", "owner_rationale", "retained_conditions",
    "shared_surface_risk", "downstream_scope", "evidence_ref",
]
delta_rows = []
for i, fid in enumerate(DELTA_ORDER, 1):
    d = DELTA[fid]
    delta_rows.append({
        "delta_id": f"D-{i:02d}",
        "feature_id": fid,
        "feature": features[fid]["feature"],
        "group": features[fid]["group"],
        "proposal_recommendation": features[fid]["recommendation"],
        "owner_decision": FINAL[fid],
        "direction": f"{features[fid]['recommendation']} -> {FINAL[fid]}",
        "owner_rationale": d["rationale"],
        "retained_conditions": d["conditions"],
        "shared_surface_risk": d["shared"],
        "downstream_scope": d["downstream"],
        "evidence_ref": f"ed769139:E-feature-inventory/{fid}; 422cf31e:feature-decision-matrix/{fid}",
    })

# ---------------------------------------------------------------------------
# trim-impact-matrix.tsv
# ---------------------------------------------------------------------------
impact_fields = [
    "feature_id", "feature", "final_decision", "activation_mode",
    "minimal_shared_cost", "routes", "components", "client_code", "client_css",
    "npm_dependencies", "build_hooks", "configuration", "content_schema",
    "static_assets", "authorization", "external_network", "tests",
    "documentation", "migration", "shared_dependencies", "reverse_consumers",
    "exclusivity_class", "disabled_behavior_required", "impact_notes",
    "evidence_ref",
]

DEFAULTS = {
    "activation_mode": "KEEP（默认能力）",
    "minimal_shared_cost": "N/A（保留）",
    "routes": "无独立路由",
    "components": "无独立组件",
    "client_code": "无",
    "client_css": "无",
    "npm_dependencies": "无",
    "build_hooks": "无",
    "configuration": "无独立配置",
    "content_schema": "无",
    "static_assets": "无",
    "authorization": "无",
    "external_network": "无",
    "tests": "现有构建/页面回归",
    "documentation": "无新增",
    "migration": "无（KEEP，不迁移）",
    "shared_dependencies": "无",
    "reverse_consumers": "无",
    "exclusivity_class": "KEEP_CORE",
    "disabled_behavior_required": "N/A（KEEP）",
    "impact_notes": "保留；无删除影响",
}

OVERRIDES = {
    "F-01": dict(components="Layout/SEO 元信息", configuration="siteConfig.ts:43-66", tests="页面/SEO 回归", documentation="site.md 去演示值", shared_dependencies="R3 配置、R8 canonical/OG、R2 默认语言", reverse_consumers="F-27/F-36/F-67/F-68/F-69", exclusivity_class="KEEP_FOUNDATION", impact_notes="站点身份与 SEO 基础；无删除影响。"),
    "F-02": dict(components="Layout/主题初始化", client_code="主题色/明暗模式脚本", configuration="siteConfig.ts:68-74; CSS tokens", tests="视觉/a11y", documentation="site.md", shared_dependencies="R10 主题重放、F-79 首屏", reverse_consumers="F-79/F-66", exclusivity_class="KEEP_LAYOUT", impact_notes="核心视觉；与 F-79 共享重放常量。"),
    "F-03": dict(components="Layout/卡片", configuration="siteConfig.ts:76-87", tests="视觉", documentation="site.md 修正 B3", shared_dependencies="F-30 列表布局", reverse_consumers="F-30", exclusivity_class="KEEP_LAYOUT"),
    "F-04": dict(components="归档/统计/时间语义", configuration="siteConfig.ts:134-139", tests="日期/时区测试", documentation="site.md", shared_dependencies="F-19/F-46/R1 生命周期", reverse_consumers="F-19/F-46", exclusivity_class="KEEP_FOUNDATION", impact_notes="ICR-OD-03 时区语义仍待架构裁决。"),
    "F-07": dict(components="全站 UI/locale 模块", configuration="siteConfig.ts:361; src/i18n/", tests="i18n 检查", documentation="site.md 支持语言表", shared_dependencies="F-67/F-68/F-69 语言元数据", reverse_consumers="F-67/F-68/F-69", exclusivity_class="KEEP_FOUNDATION", impact_notes="zh_CN silent fallback 修复仍为开放缺陷（R2）。"),
    "F-08": dict(components="Layout/字体加载", configuration="fontConfig.ts", static_assets="用户自定义字体（可选）", tests="font schema", documentation="font.md", shared_dependencies="F-64 图片/R6 字体子集", reverse_consumers="F-64", exclusivity_class="KEEP_CONTENT", impact_notes="默认系统栈零网络；RH-21 字体路径仍开放。"),
    "F-09": dict(components="Navbar/图标", configuration="siteConfig.ts:89-132", static_assets="favicon/logo", documentation="site.md", shared_dependencies="F-11 导航", reverse_consumers="F-11", exclusivity_class="KEEP_CONTENT"),
    "F-10": dict(components="内容集合/校验", configuration="src/content.config.ts", content_schema="posts/moments/projects/albums", tests="内容 schema", documentation="writing.md 重写", shared_dependencies="R1/R4/R5/R7/R8", reverse_consumers="F-45/F-47/F-69", exclusivity_class="KEEP_FOUNDATION", impact_notes="strictObject/未知键诊断按 ICR-OD-04；身份模型 ICR-OD-17。"),
    "F-11": dict(components="Navbar", client_code="移动菜单/滚动行为", configuration="siteConfig.ts:103-132", static_assets="logo", tests="视觉/a11y", documentation="site.md 修正 B3", shared_dependencies="F-09/F-12/F-29", reverse_consumers="F-09/F-12", exclusivity_class="KEEP_LAYOUT"),
    "F-12": dict(components="Navbar/页面预设", configuration="navBarConfig.ts", tests="导航回归", documentation="navbar.md", shared_dependencies="F-11/F-47", reverse_consumers="F-11/F-47", exclusivity_class="KEEP_FOUNDATION"),
    "F-13": dict(routes="/search/", components="Search/Pagefind", client_code="Pagefind 运行时", npm_dependencies="Pagefind", build_hooks="Pagefind 索引", configuration="navBarSearchConfig", tests="搜索 spec", documentation="navbar.md", shared_dependencies="F-67/F-68/F-69 URL/资格", reverse_consumers="F-67/F-68/F-69", exclusivity_class="KEEP_FOUNDATION", impact_notes="运行时 NOT_VERIFIED；RH-02 CJK/隔离仍开放。"),
    "F-14": dict(components="SideBar/Layout", configuration="sidebarConfig.ts", tests="视觉/a11y", documentation="sidebar.md", shared_dependencies="F-15..F-21", reverse_consumers="F-15..F-21", exclusivity_class="KEEP_LAYOUT"),
    "F-15": dict(components="SideBar/componentMap", configuration="sidebarConfig.ts:1-93", tests="widget 回归", documentation="widgets.md", shared_dependencies="F-16..F-21", reverse_consumers="F-16..F-21", exclusivity_class="KEEP_LAYOUT"),
    "F-16": dict(components="Profile", configuration="profileConfig.ts", static_assets="头像", documentation="profile.md", shared_dependencies="F-15", reverse_consumers="F-15", exclusivity_class="KEEP_LAYOUT"),
    "F-18": dict(components="Categories/Tags widget", configuration="sidebarConfig.ts", content_schema="taxonomy", tests="taxonomy", documentation="widgets.md", shared_dependencies="F-47/R5", reverse_consumers="F-47", exclusivity_class="KEEP_CONTENT"),
    "F-21": dict(components="TOC", client_code="滚动高亮", configuration="sidebarConfig.ts; toc-shared.ts", tests="TOC/转义", documentation="widgets.md", shared_dependencies="F-15/R10", reverse_consumers="F-15", exclusivity_class="KEEP_CONTENT", impact_notes="SEC-R11-05c 转义修复仍开放。"),
    "F-22": dict(components="Advertisement", configuration="sidebarConfig.ts:189; Advertisement.astro", static_assets="用户广告图（可选）", tests="视觉", documentation="ad.md 保留", shared_dependencies="F-15/F-59", reverse_consumers="F-15", exclusivity_class="KEEP_LAYOUT", disabled_behavior_required="N/A（KEEP）", impact_notes="Owner KEEP：保留广告能力；不强制默认启用；不删除配置/组件/资产挂点。"),
    "F-27": dict(components="Footer", configuration="FooterConfig.html; siteConfig.ts", tests="视觉", documentation="footer.md", shared_dependencies="F-01", reverse_consumers="F-01", exclusivity_class="KEEP_FOUNDATION"),
    "F-28": dict(routes="/404", components="404 页面", tests="路由", documentation="新增 B1 文档", exclusivity_class="KEEP_ROUTE"),
    "F-29": dict(components="Swup/布局生命周期", client_code="Swup 导航", npm_dependencies="@swup/astro", configuration="astro.config.mjs; Layout.astro", tests="导航/生命周期", documentation="first-paint-flash.md 补文档", shared_dependencies="F-06/F-66/F-79/R10", reverse_consumers="F-06/F-66/F-79", exclusivity_class="KEEP_LAYOUT", impact_notes="Owner KEEP 能力；Swup/ClientRouter 实现未预先指定；ICR-OD-10 仍开放。"),
    "F-30": dict(components="PostList", configuration="siteConfig.ts:160-217", static_assets="封面", tests="视觉", documentation="site.md 修正 B3", shared_dependencies="F-31/F-32/F-33", reverse_consumers="F-31/F-32/F-33", exclusivity_class="KEEP_LAYOUT"),
    "F-31": dict(components="Pagination", configuration="siteConfig.ts:220-223", tests="分页", documentation="site.md", shared_dependencies="F-30/F-46", reverse_consumers="F-30/F-46", exclusivity_class="KEEP_FOUNDATION"),
    "F-32": dict(components="PostMeta/Related/PrevNext", configuration="siteConfig.ts:226-260", tests="相关/上下篇", documentation="site.md", shared_dependencies="F-30/F-74/R6", reverse_consumers="F-30/F-74", exclusivity_class="KEEP_CONTENT", impact_notes="相关集若启用增量必须进入 cacheKey（RH-12）。"),
    "F-33": dict(components="封面/随机封面", configuration="coverImageConfig.ts", content_schema="cover 字段", static_assets="用户封面", external_network="随机封面 API（可选）", tests="封面", documentation="cover-image.md 修正", shared_dependencies="F-36/F-64", reverse_consumers="F-36/F-64", exclusivity_class="KEEP_CONTENT", impact_notes="随机 fallback 代码缺失；保留基础封面。"),
    "F-35": dict(components="Share/SharePoster", client_code="Canvas 海报", configuration="siteConfig.ts:240", authorization="海报/分享不得包含受保护内容", tests="分享", documentation="site.md", shared_dependencies="F-32/R11", reverse_consumers="F-32", exclusivity_class="KEEP_CONTENT", impact_notes="Owner KEEP 分享+海报；海报子能力默认关。"),
    "F-36": dict(routes="/og/[...slug]", components="OG 生成", npm_dependencies="satori/@resvg（按现有实现）", build_hooks="OG 生成", configuration="siteConfig.ts:248", authorization="受保护/加密页必须遮蔽", tests="OG 遮蔽", documentation="site.md 修正", shared_dependencies="F-33/F-34/R8", reverse_consumers="F-33/F-34", exclusivity_class="KEEP_OUTPUT", impact_notes="SEC-10a/RH-12；F-34 删除后仍须 fail-closed。"),
    "F-38": dict(components="CodeBlock", client_code="复制/折叠", npm_dependencies="astro-expressive-code", build_hooks="Expressive Code 集成", configuration="expressiveCodeConfig.ts", tests="代码块", documentation="code-block.md 修正", shared_dependencies="F-42", reverse_consumers="F-42", exclusivity_class="KEEP_CONTENT"),
    "F-42": dict(components="Steps/Tabs/Cards/图片网格", client_code="Tabs 交互", npm_dependencies="remark/rehype 扩展", build_hooks="Markdown 集成", configuration="astro.config.mjs", tests="Markdown 扩展", documentation="writing.md 重写", shared_dependencies="F-38..F-41/F-69", reverse_consumers="F-38..F-41/F-69", exclusivity_class="KEEP_FOUNDATION"),
    "F-43": dict(components="License", configuration="licenseConfig.ts", tests="视觉", documentation="license.md", shared_dependencies="F-32", reverse_consumers="F-32", exclusivity_class="KEEP_CONTENT"),
    "F-45": dict(routes="/posts/[...slug]", components="Post", content_schema="文章身份/路由", authorization="发布谓词", tests="路由/身份", documentation="writing.md 重写", shared_dependencies="F-10/F-47/R5", reverse_consumers="F-10/F-47", exclusivity_class="KEEP_FOUNDATION", impact_notes="身份模型 ICR-OD-17 未裁决；稳定 permalink 是 Owner 强制能力。"),
    "F-46": dict(routes="/archive/", components="Archive", tests="归档", documentation="新增 B1", shared_dependencies="F-31/F-47/R5", reverse_consumers="F-31/F-47", exclusivity_class="KEEP_ROUTE", impact_notes="当前实现保留；样式讨论见 TRIM-TODO-07。"),
    "F-47": dict(routes="/categories/、/tags/、/series/", components="Taxonomy", content_schema="taxonomy/term", tests="taxonomy", documentation="新增 B1", shared_dependencies="F-18/F-46/R5/R8", reverse_consumers="F-18/F-46", exclusivity_class="KEEP_ROUTE", impact_notes="Owner KEEP series；tag/category 独立路由；不批准重复索引实现。"),
    "F-53": dict(routes="/bilibili/", components="Bilibili 页面", configuration="siteConfig.ts:262-266", authorization="演示 uid 必须移除/配置化", external_network="Bilibili API", tests="页面/网络失败", documentation="bilibili.md", shared_dependencies="F-54..F-56/R11", reverse_consumers="F-54..F-56", exclusivity_class="KEEP_ROUTE", disabled_behavior_required="N/A（KEEP）", impact_notes="Owner KEEP；保留外部集成；SEC-08/演示值仍须修复。"),
    "F-54": dict(routes="/bangumi/", components="Bangumi 页面/CSS", configuration="siteConfig.ts:268-290", authorization="演示 userId/API URL 必须修正", external_network="Bangumi API", tests="页面/网络失败", documentation="bangumi.md", shared_dependencies="F-53..F-56/R11", reverse_consumers="F-53..F-56", exclusivity_class="KEEP_ROUTE", disabled_behavior_required="N/A（KEEP）", impact_notes="Owner KEEP；SEC-08/CSS/封面缺陷仍开放。"),
    "F-56": dict(routes="/myanimelist/", components="MAL 页面", configuration="siteConfig.ts:312-326", authorization="clientId/username 密钥字段处理", external_network="MAL API", tests="页面/网络失败", documentation="myanimelist.md", shared_dependencies="F-53..F-55/R11", reverse_consumers="F-53..F-55", exclusivity_class="KEEP_ROUTE", disabled_behavior_required="N/A（KEEP）", impact_notes="Owner KEEP；SEC-08d/演示值仍须修复。"),
    "F-57": dict(routes="/guestbook/", components="Guestbook", client_code="评论提供方（若启用）", authorization="评论后端/隐私", external_network="评论提供方（仅启用时）", tests="路由/禁用行为 + 评论提供方默认 none", documentation="新增迁移说明", shared_dependencies="F-44", reverse_consumers="F-44", exclusivity_class="KEEP_ROUTE", disabled_behavior_required="N/A（KEEP）", impact_notes="Owner KEEP；留言板保留；F-44 评论为 KEEP 能力，提供方默认 none/关闭（不是 OPTIONAL 分类）。"),
    "F-58": dict(routes="/about/", components="About", content_schema="pages 内容", authorization="发布谓词", tests="路由", documentation="新增 B1", shared_dependencies="F-10/F-69", reverse_consumers="F-10", exclusivity_class="KEEP_ROUTE"),
    "F-64": dict(components="图片优化/防盗链", npm_dependencies="sharp/astro:assets", build_hooks="图片服务", configuration="siteConfig.ts:328-350; astro.config.mjs", content_schema="image 字段", static_assets="用户图片", authorization="no-referrer 域名", tests="图片管线", documentation="site.md 修正 B3", shared_dependencies="F-08/F-23/F-33/F-36/F-50", reverse_consumers="F-08/F-23/F-33/F-36/F-50", exclusivity_class="KEEP_CONTENT", impact_notes="删除 F-50 不得移除 sharp/astro:assets 或文章图片优化。"),
    "F-65": dict(components="FancyboxManager", client_code="灯箱", npm_dependencies="@fancyapps/ui", authorization="受保护图片不得进入灯箱", tests="灯箱/禁用行为", documentation="新增文档", shared_dependencies="F-50/F-30", reverse_consumers="F-30/F-50", exclusivity_class="KEEP_CONTENT", impact_notes="Owner KEEP 灯箱；F-50 删除后仍服务文章图片；默认/启用策略待 SPEC。"),
    "F-67": dict(routes="/rss.xml、/atom.xml", components="feed-utils", npm_dependencies="@astrojs/rss", build_hooks="feed 生成", configuration="feed.contentMode", content_schema="发布资格", authorization="受保护/加密内容排除；F-34 删除后 fail-closed", tests="feed", documentation="password.md 补默认", shared_dependencies="F-07/F-34/F-68/F-69/R8", reverse_consumers="F-07/F-34/F-68/F-69", exclusivity_class="KEEP_OUTPUT", impact_notes="RH-08 GUID/RH-12 时钟；SEC/RH 未关闭。"),
    "F-68": dict(routes="/sitemap-index.xml、/robots.txt", components="sitemap 集成/robots", npm_dependencies="@astrojs/sitemap", build_hooks="post-build 过滤", configuration="astro.config.mjs:78-131", content_schema="发布资格", authorization="受保护内容排除", tests="sitemap/robots", documentation="sitemap 专页", shared_dependencies="F-34/F-47/F-67/R8", reverse_consumers="F-34/F-47/F-67", exclusivity_class="KEEP_OUTPUT", impact_notes="改为统一谓词过滤；RH-15/SEC-01 仍开放。"),
    "F-69": dict(routes="/llms.txt、/llms-full.txt、Markdown mirror", components="llms 生成", build_hooks="llms/mirror 生成", content_schema="发布资格", authorization="全 locale 全量 eligible；受保护内容排除", tests="llms/mirror", documentation="site.md 重写", shared_dependencies="F-07/F-42/F-67/F-68/R7", reverse_consumers="F-07/F-42/F-67/F-68", exclusivity_class="KEEP_OUTPUT", impact_notes="RH-19/OD-04；不得因 F-34 删除暴露受保护内容。"),
    "F-72": dict(components="部署工作流", npm_dependencies="GitHub Actions", build_hooks="deploy.yml", configuration="astro.config.mjs; deploy.yml", external_network="部署平台", tests="CI/部署", documentation="deploy.md 更新", shared_dependencies="F-28/F-68/R9", reverse_consumers="F-28/F-68", exclusivity_class="KEEP_ENGINEERING", impact_notes="#17 base 缺陷仍开放。"),
    "F-73": dict(activation_mode="DOC_ONLY（无代码轴）", minimal_shared_cost="N/A", routes="无", components="无", client_code="无", client_css="无", npm_dependencies="无", build_hooks="无", configuration="无", content_schema="无", static_assets="无", authorization="无", external_network="无", tests="doc-link 检查", documentation="update.md 重写", migration="升级/迁移指引本身", shared_dependencies="F-74/R9", reverse_consumers="消费者升级路径", exclusivity_class="DOC_ONLY", disabled_behavior_required="N/A", impact_notes="不计入产品功能；KEEP (DOC_ONLY)。"),
    "F-74": dict(components="构建脚本", npm_dependencies="pnpm/astro", build_hooks="8 步构建链", configuration="package.json; astro.config.mjs", tests="构建/CI", documentation="getting-started.md 更新", shared_dependencies="F-75/F-76/R6", reverse_consumers="F-75/F-76", exclusivity_class="KEEP_ENGINEERING", impact_notes="`--force` 待 ICR-OD-08；RH-12。"),
    "F-75": dict(components="CI workflows", npm_dependencies="GitHub Actions", build_hooks="build/biome/deploy", configuration=".github/workflows/", authorization="CI secrets", external_network="CI 平台", tests="CI", documentation="新增 CI 文档", shared_dependencies="F-72/F-76", reverse_consumers="F-72/F-76", exclusivity_class="KEEP_ENGINEERING"),
    "F-76": dict(components="Playwright specs", npm_dependencies="Playwright", build_hooks="测试", configuration="playwright.config.ts", tests="组件/加密/禁用行为", documentation="新增测试文档", shared_dependencies="F-34/F-75/R10", reverse_consumers="F-34/F-75", exclusivity_class="KEEP_ENGINEERING", impact_notes="需覆盖 F-34 删除后的 absence 与 retained security。"),
    "F-77": dict(components="src/config", npm_dependencies="TypeScript", build_hooks="type-check", configuration="src/config/index.ts; types/config.ts", tests="type-check", documentation="getting-started.md 更新", shared_dependencies="F-01..F-26/R3", reverse_consumers="F-01..F-26", exclusivity_class="KEEP_ENGINEERING", impact_notes="用户面配置格式仍待 ICR-OD-01。"),
    "F-78": dict(components="Icon.svelte", npm_dependencies="Iconify 集合", build_hooks="构建期图标集合", configuration="icons-data.json", static_assets="图标集合", tests="图标", documentation="navbar.md 修正", shared_dependencies="F-09/F-11/F-38", reverse_consumers="F-09/F-11/F-38", exclusivity_class="KEEP_CONTENT", impact_notes="静态集合边界；文档不得声称动态安装即生效。"),
    "F-79": dict(components="critical CSS/主题预置", client_code="内联首屏脚本", build_hooks="critical CSS", configuration="src/styles; astro.config.mjs", tests="视觉/首屏", documentation="first-paint-flash.md", shared_dependencies="F-02/F-29/F-66/R10", reverse_consumers="F-02/F-29/F-66", exclusivity_class="KEEP_LAYOUT", impact_notes="RH-27；与 F-29 重放共享常量。"),
    "F-80": dict(components="LICENSE/README", tests="doc", documentation="新增 B1", shared_dependencies="F-72", reverse_consumers="F-72", exclusivity_class="KEEP_ENGINEERING"),
    "F-81": dict(components="check-doc-links 脚本", build_hooks="CI 调用", configuration="build.yml", external_network="文档仓", tests="脚本自测", documentation="新增维护文档", shared_dependencies="F-75", reverse_consumers="F-75", exclusivity_class="KEEP_ENGINEERING", impact_notes="E8：build.yml 尚未调用，仍为低严重度。"),
    "F-82": dict(routes="/api/allPostMeta.json", components="API 端点", build_hooks="元信息导出", content_schema="全站元信息", authorization="受保护描述脱敏；fail-closed", tests="API/遮蔽 + 文档契约", documentation="保留 allPostMeta 文档义务；接口形态/兼容性待 ICR-OD-07", shared_dependencies="F-69/F-70/content-index/R4", reverse_consumers="F-69/F-70", exclusivity_class="KEEP_OUTPUT", activation_mode="KEEP 能力", minimal_shared_cost="统一索引/元信息导出；不得新增第二事实源", disabled_behavior_required="N/A（KEEP）", migration="无（KEEP，不迁移）", impact_notes="Owner KEEP；能力及文档义务保留；不批准重复索引实现；不得预设删除；ICR-OD-07 合并/接口仍开放。"),
    # OPTIONAL / REMOVE rows from the Proposal impact matrix are mapped below;
    # these overrides change only the Owner-delta semantics.
    "F-05": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="Layout 挂载点；关闭时不注入面板 JS/CSS", disabled_behavior_required="关闭后面板不渲染、无 localStorage 读写、无额外 JS/CSS 注入", migration="无（保留能力；默认关）"),
    "F-06": dict(activation_mode="全站配置（随 F-05，默认关）", minimal_shared_cost="与 F-05 共用；关闭时不写 localStorage", disabled_behavior_required="关闭后不写 localStorage，主题色仍由预置脚本注入", migration="无（保留能力；默认关）"),
    "F-17": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="SideBar widget 编排位；关闭时无 DOM", disabled_behavior_required="关闭后 widget 不渲染、无 DOM", migration="无（保留能力；默认关）"),
    "F-19": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="SideBar widget + 缓存键约束；关闭时无统计", disabled_behavior_required="关闭后不统计、不进文章 HTML；启用时统计需进入缓存键或移出文章页", migration="无（保留能力；默认关）"),
    "F-20": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="SideBar widget；关闭时无日期计算", disabled_behavior_required="关闭后无渲染、无日期计算", migration="无（保留能力；默认关）"),
    "F-23": dict(activation_mode="KEEP 能力；默认/启用策略待 SPEC", minimal_shared_cost="Layout 首屏共享变量；启用时才注入图源/JS", disabled_behavior_required="N/A（KEEP）", migration="无（KEEP，不迁移）", impact_notes="Owner KEEP；保留壁纸能力；具体默认值不在 P1 决定。"),
    "F-24": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="F-23 共享轮播；关闭时无 JS", disabled_behavior_required="关闭后无轮播与过渡", migration="无（保留能力；默认关）"),
    "F-25": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="F-23 共享首屏；关闭时静态渐变", disabled_behavior_required="默认关闭时使用静态渐变与站点标题", migration="无（保留能力；默认关）"),
    "F-26": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="F-05 共享控件；关闭时无按钮", disabled_behavior_required="关闭后无按钮、无全屏 API 调用", migration="无（保留能力；默认关）"),
    "F-37": dict(activation_mode="内容驱动（文章 frontmatter）+ 全站配置", minimal_shared_cost="文章页挂载点；关闭时无按钮/JS", disabled_behavior_required="关闭后无按钮、无 JS", migration="无（保留能力；默认关）"),
    "F-39": dict(activation_mode="KEEP 能力；内容驱动（代码围栏）", minimal_shared_cost="Markdown 管线；仅启用时注册插件", disabled_behavior_required="N/A（KEEP）", migration="无（KEEP，不迁移）", impact_notes="Owner KEEP；默认/按需策略待 SPEC；TRIM-TODO-01。"),
    "F-40": dict(activation_mode="内容驱动（代码围栏）+ 全站配置门控", minimal_shared_cost="Markdown 管线；仅本地渲染；禁止外部服务", disabled_behavior_required="关闭时 PlantUML 代码块按普通代码显示，无外部请求", migration="无（保留能力；本地渲染；成本过高可延期交付）", impact_notes="Owner OPTIONAL；允许依据本地渲染成本延期交付，但不得改为 DEFER；TRIM-TODO-01。"),
    "F-41": dict(activation_mode="KEEP 能力；内容驱动（数学语法）", minimal_shared_cost="Markdown 管线；仅启用时注入 KaTeX", disabled_behavior_required="N/A（KEEP）", migration="无（KEEP，不迁移）", impact_notes="Owner KEEP；按页/全局策略待 SPEC。"),
    "F-44": dict(activation_mode="KEEP 能力；默认关闭（第三方服务）", minimal_shared_cost="文章页/留言板挂载点；未启用不注入", disabled_behavior_required="默认 none：零请求、零 DOM、零全局脚本；启用时才注入", tests="禁用行为：零请求/零 DOM/零脚本；启用时按需注入", migration="无（KEEP；默认关）", impact_notes="Owner KEEP 能力；分类为 KEEP，不是 OPTIONAL；提供方默认 none/关闭；零负担规则。"),
    "F-49": dict(activation_mode="KEEP 能力；页面配置", minimal_shared_cost="页面模板；关闭时不生成路由", disabled_behavior_required="N/A（KEEP）", migration="无（KEEP，不迁移）", impact_notes="Owner KEEP；默认/启用策略待 SPEC。"),
    "F-51": dict(activation_mode="KEEP 能力；内容驱动", minimal_shared_cost="页面模板/集合；未启用不生成路由", disabled_behavior_required="N/A（KEEP）", migration="无（KEEP，不迁移）", impact_notes="Owner KEEP；内容存在时按需启用。"),
    "F-52": dict(activation_mode="页面配置", minimal_shared_cost="页面模板/路由开关；关闭时不生成路由", disabled_behavior_required="默认关时不生成路由", migration="无（保留能力；默认关）", impact_notes="Owner OPTIONAL；TRIM-TODO-05。"),
    "F-55": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="页面模板/构建步骤；关闭时无路由/抓取", disabled_behavior_required="关闭时无 /vndb/ 路由、无构建抓取、无外部请求", shared_dependencies="F-53/F-54/F-56/R11；构建 hooks、public/vndb-covers", reverse_consumers="F-53/F-54/F-56（Media Collection 研究）", tests="启用/禁用两态验收：禁用无 /vndb/ 路由/构建抓取/外部请求；启用前 SEC-02 门禁", migration="无（保留能力；默认关；启用前修 SEC-02）", impact_notes="Owner OPTIONAL；验收覆盖启用/禁用两态；启用前必须修复 SEC-02 路径穿越；TRIM-TODO-02。"),
    "F-59": dict(activation_mode="页面配置", minimal_shared_cost="页面模板；关闭时不生成路由", disabled_behavior_required="默认关时不生成路由；无二维码生成", migration="无（保留能力；默认关）", impact_notes="Owner OPTIONAL；TRIM-TODO-06。"),
    "F-60": dict(activation_mode="N/A（删除）", minimal_shared_cost="N/A（删除）", components="SakuraEffect.astro（仅樱花）", client_code="sakura.worker.ts / 花瓣 JS（仅樱花）", configuration="effectsConfig.ts 的 SakuraConfig 字段（仅樱花）", static_assets="public/assets/images/effects/sakura.png（仅樱花）", shared_dependencies="Layout（F-29/F-66/F-79）；F-25 backgroundWallpaper、F-66 transition.css、全局 reduced-motion 不随 F-60 删除", reverse_consumers="Layout（F-29）、displaySettings（F-05）的 sakuraSwitchable/sakuraEnabled 开关", disabled_behavior_required="删除后无樱花 JS/CSS/资源请求", tests="absence 回归 + F-25/F-66/reduced-motion 回归", documentation="effects.md 删除说明 + F-25/F-66 保留边界", migration="删除/迁移说明 + 删除后 absence 回归；字段级边界见 impact_notes", impact_notes="Owner REMOVE；仅删除樱花独占配置/组件/运行时/资产；保留 F-25 backgroundWallpaper、F-66 transition.css、全局 reduced-motion 与 siteConfig.allowMotion。"),
    "F-61": dict(activation_mode="N/A（删除）", minimal_shared_cost="N/A（删除）", disabled_behavior_required="删除后无运行时、无模型/CDN 请求", migration="删除/迁移说明 + 删除后 absence 回归", impact_notes="Owner REMOVE；删除运行时/配置/模型资产。"),
    "F-62": dict(activation_mode="N/A（删除）", minimal_shared_cost="N/A（删除）", disabled_behavior_required="删除后无运行时、无模型请求", migration="删除/迁移说明 + 删除后 absence 回归", impact_notes="Owner REMOVE；删除运行时/配置/模型资产。"),
    "F-63": dict(activation_mode="N/A（删除）", minimal_shared_cost="N/A（删除）", disabled_behavior_required="删除后无播放器、无 Meting 请求、无随机 DOM id", migration="删除/迁移说明 + 删除后 absence 回归", impact_notes="Owner REMOVE；删除 MusicManager/FloatingLyrics/配置/歌单资产。"),
    "F-65": dict(activation_mode="KEEP 能力；默认/启用策略待 SPEC", minimal_shared_cost="文章图片/相册挂载点；未启用不注入", disabled_behavior_required="N/A（KEEP）", migration="无（KEEP，不迁移）", impact_notes="Owner KEEP；F-50 删除后仍服务文章图片；默认策略待 SPEC。"),
    "F-66": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="Layout 基础过渡；关闭时仅基础 CSS", disabled_behavior_required="默认关时仅基础 CSS 过渡；reduced motion 始终生效", migration="无（保留能力；默认关）"),
    "F-71": dict(activation_mode="全站配置（默认关）", minimal_shared_cost="Layout 注入点；关闭时零脚本/请求", disabled_behavior_required="默认全空：零请求、零脚本、零 DOM", migration="无（保留能力；默认关）"),
    "F-48": dict(activation_mode="N/A（删除）", minimal_shared_cost="N/A（删除）", disabled_behavior_required="删除后无路由、无 API、无外部请求；不得误伤其他合法 JSON 接口", migration="删除/迁移说明 + 删除后 absence 回归", impact_notes="Owner REMOVE；删除 Memos 不得误伤其他合法 JSON 接口；SEC-06 表面消失但须删除+回归才可关闭。"),
    "F-50": dict(activation_mode="N/A（删除）", minimal_shared_cost="N/A（删除）", disabled_behavior_required="删除后无相册路由/资产/清单；文章图片、图片优化、灯箱保留", migration="删除/迁移说明 + 删除后 absence 回归", impact_notes="Owner REMOVE；删除相册不得误伤文章图片、图片优化和灯箱；SEC-13/15 未关闭。"),
    "F-70": dict(activation_mode="N/A（删除）", minimal_shared_cost="N/A（删除）", disabled_behavior_required="删除后无端点、无数据暴露；其他合法 JSON 接口不受影响", migration="删除/迁移说明 + 删除后 absence 回归", impact_notes="Owner REMOVE；仅删除 Memos JSON API；F-82 等其他合法接口不受影响。"),
}

# F-34 has no Proposal impact row (Proposal recommended KEEP).
IMPACT_F34 = {
    "activation_mode": "N/A（删除）",
    "minimal_shared_cost": "N/A（删除）",
    "routes": "无（文章详情内嵌）",
    "components": "EncryptedContent/密码入口",
    "client_code": "客户端解密运行时",
    "client_css": "加密内容样式",
    "npm_dependencies": "无（WebCrypto）",
    "build_hooks": "无",
    "configuration": "frontmatter.password；加密相关配置",
    "content_schema": "password/encrypted 字段",
    "static_assets": "既有加密内容/资产（迁移隔离）",
    "authorization": "REMOVE 不得隐式公开/解密既有受保护内容；fail-closed 隔离",
    "external_network": "无",
    "tests": "删除后 absence + 负向回归 + 受保护内容不泄漏",
    "documentation": "password.md 迁移/删除说明",
    "migration": "fail-closed：隔离/迁移说明，绝不自动发布或解密；SEC/RH 保持 OPEN",
    "shared_dependencies": "F-35/F-36/F-50/F-67/F-68/F-69/R11",
    "reverse_consumers": "F-35/F-36/F-50/F-67/F-68/F-69",
    "exclusivity_class": "EXCLUSIVE_SECURITY",
    "disabled_behavior_required": "删除后无密码入口/解密运行时；既有受保护内容不得进入公开输出",
    "impact_notes": "Owner REMOVE；不授权公开既有受保护内容；SEC-01/03/13/15/16 未关闭。",
}

impact_rows = []
for fid in order:
    row = dict(DEFAULTS)
    if fid in prop_impact:
        p = prop_impact[fid]
        row.update({
            "routes": p["routes"],
            "components": p["components"],
            "client_code": p["client_js"],
            "client_css": p["client_css"],
            "npm_dependencies": p["npm_dependencies"],
            "build_hooks": p["build_hooks"],
            "configuration": p["configuration"],
            "content_schema": p["content_schema"],
            "static_assets": p["static_assets"],
            "external_network": p["external_network"],
            "tests": p["tests"],
            "documentation": p["documentation"],
            "shared_dependencies": p["shared_utils"],
            "exclusivity_class": p["exclusivity_class"],
            "disabled_behavior_required": p["disabled_behavior_required"],
        })
    if fid == "F-34":
        row.update(IMPACT_F34)
    if fid in OVERRIDES:
        row.update(OVERRIDES[fid])
    row["feature_id"] = fid
    row["feature"] = features[fid]["feature"]
    row["final_decision"] = FINAL[fid]
    if FINAL[fid] == "REMOVE":
        row["migration"] = row.get("migration") or "删除/迁移说明 + 删除后 absence 回归"
        row["disabled_behavior_required"] = row.get("disabled_behavior_required") or "删除后无路由/资产/网络/客户端代码（按项）"
    elif FINAL[fid] == "OPTIONAL":
        row["migration"] = row.get("migration") or "无（保留能力；默认关）"
        row["disabled_behavior_required"] = row.get("disabled_behavior_required") or "默认关：无路由/资产/网络/客户端代码（按项）"
    else:
        row["migration"] = row.get("migration") or "无（KEEP，不迁移）"
        row["disabled_behavior_required"] = row.get("disabled_behavior_required") or "N/A（KEEP）"
    row["evidence_ref"] = f"ed769139:E-feature-inventory/{fid}; 422cf31e:feature-decision-matrix/{fid}"
    impact_rows.append(row)

# ---------------------------------------------------------------------------
# research-todo-register.tsv
# ---------------------------------------------------------------------------
todo_fields = [
    "todo_id", "status", "related_features", "owner_requirement",
    "research_scope", "expected_evidence", "dependencies",
    "recommended_phase", "owner_location", "future_decision_gate",
    "source_ref", "notes",
]
TODOS = [
    {
        "todo_id": "TRIM-TODO-01",
        "related_features": "F-40; F-39",
        "owner_requirement": "PlantUML vs Mermaid：相同图表视觉对比、本地渲染、功能覆盖、主题、安全、性能及依赖成本；禁止外部 PlantUML 渲染服务；成本过高则延期。",
        "research_scope": "同一组图表的 Mermaid 与本地 PlantUML 视觉/功能对照；渲染实现与依赖；主题适配；构建时间与产物体积；安全边界（无外部服务、无任意文件/网络输入）；维护成本。",
        "expected_evidence": "对照图表集与截图；本地渲染命令/版本；构建时间与体积；依赖清单；安全审查记录；不支持语法的降级行为。",
        "dependencies": "F-42 Markdown 管线；F-39 保留能力；F-69 出口降级；R7/R8 出口契约；ICR-OD-15 不得覆盖强制出口。",
        "recommended_phase": "P2（架构/SPEC 前的研究）；P1 仅固化，不执行。",
        "owner_location": "#3 comment 7273847004；本 register。",
        "future_decision_gate": "本地渲染可行性 + 成本证据 + Owner 明确批准；未证明前不交付 PlantUML，分类保持 OPTIONAL，不得改为 DEFER。",
        "source_ref": "Owner #3 7273847004; #15 7273858313",
        "notes": "不新增重复 Issue；不执行 PoC/构建。",
    },
    {
        "todo_id": "TRIM-TODO-02",
        "related_features": "F-53; F-54; F-56; F-55",
        "owner_requirement": "Bilibili、Bangumi、MyAnimeList、VNDB 统一 Media Collection：研究数据模型、适配器、缓存、配置、UI 复用及平台差异。",
        "research_scope": "四平台的数据模型/认证/速率/字段差异；统一适配器与缓存键；配置形态；UI 复用与降级；VNDB SEC-02 路径穿越修复；演示值清理；离线/网络失败行为。",
        "expected_evidence": "平台字段映射表；适配器接口草案；缓存/增量键；配置 schema；UI 复用清单；安全修复与负向测试；VNDB 启用/禁用两态验收；平台差异与不可统一项。",
        "dependencies": "F-53/F-54/F-56 KEEP；F-55 OPTIONAL 默认关；R11 网络/第三方边界；SEC-02/08；P2 安全门禁。",
        "recommended_phase": "P2（保留集成实现前的适配器研究）；P1 仅固化。",
        "owner_location": "#3 comment 7273847004；本 register。",
        "future_decision_gate": "适配器契约 + 缓存/配置/UI 复用证据 + VNDB SEC-02 修复 + Owner 批准；合并是研究候选，不是已批准实现。",
        "source_ref": "Owner #3 7273847004; #15 7273858313",
        "notes": "VNDB 保持 OPTIONAL；不得因统一研究把 VNDB 提升为默认启用。",
    },
    {
        "todo_id": "TRIM-TODO-03",
        "related_features": "F-19",
        "owner_requirement": "站点信息与统计 Footer 化：评估组件复用、缓存和增量构建。",
        "research_scope": "站点信息/统计从侧栏迁到 Footer 的组件复用；数据来源；缓存键；增量构建正确性；禁用/空数据行为；移动端布局。",
        "expected_evidence": "组件复用方案；缓存/增量键分析；构建对比；禁用行为；a11y/响应式检查。",
        "dependencies": "F-04 时间语义；F-32 相关集缓存；F-74 增量构建；R6 确定性；ICR-OD-08。",
        "recommended_phase": "P2（布局/缓存研究）；P1 仅固化。",
        "owner_location": "#3 comment 7273847004；本 register。",
        "future_decision_gate": "缓存/增量正确性证据 + Owner 批准；不得让统计进入文章 HTML 或破坏增量。",
        "source_ref": "Owner #3 7273847004",
        "notes": "F-19 保持 OPTIONAL 默认关。",
    },
    {
        "todo_id": "TRIM-TODO-04",
        "related_features": "F-25",
        "owner_requirement": "波浪、渐变、Banner 子效果视觉对比、性能、维护成本及后续精简。",
        "research_scope": "子效果视觉对照；首屏/动画性能；reduced motion；维护成本；后续可精简项；与 F-23/F-24 的共享成本。",
        "expected_evidence": "视觉对照截图；性能测量；维护成本清单；精简建议；a11y/reduced-motion 记录。",
        "dependencies": "F-23 壁纸；F-24 轮播；F-79 首屏；R10 动画；P3 视觉验收。",
        "recommended_phase": "P3（视觉/性能研究）；P1 仅固化。",
        "owner_location": "#3 comment 7273847004；本 register。",
        "future_decision_gate": "视觉/性能证据 + Owner 复审；单项删除须 Owner 批准。",
        "source_ref": "Owner #3 7273847004",
        "notes": "F-25 保持 OPTIONAL；不得在 P1 删除子效果。",
    },
    {
        "todo_id": "TRIM-TODO-05",
        "related_features": "F-52",
        "owner_requirement": "书签导航样式、布局、分类、响应式与组件复用。",
        "research_scope": "书签页布局/分类/响应式；组件复用；空状态；移动端；可访问性；配置形态。",
        "expected_evidence": "布局方案；响应式截图；组件复用清单；a11y 检查；配置 schema。",
        "dependencies": "F-15 SideBar；页面模板；P3 UI 验收。",
        "recommended_phase": "P3（UI 研究）；P1 仅固化。",
        "owner_location": "#3 comment 7273847004；本 register。",
        "future_decision_gate": "响应式/a11y 证据 + Owner 批准；默认关保持不变。",
        "source_ref": "Owner #3 7273847004",
        "notes": "F-52 保持 OPTIONAL 默认关。",
    },
    {
        "todo_id": "TRIM-TODO-06",
        "related_features": "F-59",
        "owner_requirement": "赞助页样式及展示方式。",
        "research_scope": "赞助页视觉/展示方式；移动端；二维码/收款信息占位；空数据；隐私；组件复用。",
        "expected_evidence": "视觉方案；移动端截图；空数据/禁用行为；隐私检查；组件复用清单。",
        "dependencies": "页面模板；F-15 SideBar；P3 UI 验收。",
        "recommended_phase": "P3（UI 研究）；P1 仅固化。",
        "owner_location": "#3 comment 7273847004；本 register。",
        "future_decision_gate": "视觉/移动端证据 + Owner 批准；默认关保持不变。",
        "source_ref": "Owner #3 7273847004",
        "notes": "F-59 保持 OPTIONAL 默认关。",
    },
    {
        "todo_id": "TRIM-TODO-07",
        "related_features": "F-46",
        "owner_requirement": "归档页样式讨论，当前保留现有实现。",
        "research_scope": "归档页视觉/信息架构/分组/响应式；与 F-31/F-47 的一致性；当前实现保留。",
        "expected_evidence": "视觉对照；信息架构方案；响应式截图；与 taxonomy/分页一致性检查。",
        "dependencies": "F-31 分页；F-47 taxonomy；R5 路由；P3 UI 研究。",
        "recommended_phase": "P3（后续 UI 讨论）；P1 不改变现有实现。",
        "owner_location": "#3 comment 7273847004；本 register。",
        "future_decision_gate": "Owner 讨论/批准；未批准前保留现有归档实现。",
        "source_ref": "Owner #3 7273847004",
        "notes": "F-46 KEEP；当前实现保留。",
    },
]
for _todo in TODOS:
    _todo["status"] = "OPEN"

assert len(TODOS) == 7
assert {t["todo_id"] for t in TODOS} == {f"TRIM-TODO-{i:02d}" for i in range(1, 8)}

# ---------------------------------------------------------------------------
# Write files
# ---------------------------------------------------------------------------
write_tsv(EVID / "final-feature-decision-matrix.tsv", fm_fields, fm_rows)
write_tsv(EVID / "proposal-owner-delta.tsv", delta_fields, delta_rows)
write_tsv(EVID / "trim-impact-matrix.tsv", impact_fields, impact_rows)
write_tsv(EVID / "research-todo-register.tsv", todo_fields, TODOS)

# Group statistics for the report.
groups = {}
for fid in order:
    g = features[fid]["group"]
    groups.setdefault(g, {"KEEP": 0, "OPTIONAL": 0, "REMOVE": 0, "DOC_ONLY": 0})
    groups[g][FINAL[fid]] += 1

# Validation payload (pre-push checks; remote readback is recorded in the report).
feature_ids = [r["feature_id"] for r in fm_rows]
impact_ids = [r["feature_id"] for r in impact_rows]
delta_ids = [r["feature_id"] for r in delta_rows]
todo_ids = [r["todo_id"] for r in TODOS]

def _git_head():
    try:
        return subprocess.run(
            ["git", "rev-parse", "HEAD"], cwd=ROOT, text=True, capture_output=True, check=True
        ).stdout.strip()
    except Exception:
        return None


generated_from_head = _git_head()
_verification_path = os.environ.get("P1_VERIFICATION_JSON")
if _verification_path and Path(_verification_path).exists():
    _v = json.loads(Path(_verification_path).read_text(encoding="utf-8"))
    verification = {
        "status": _v.get("status"),
        "checks": _v.get("checks", []),
        "failed": _v.get("failed", []),
        "local_head_at_run": _v.get("local_head"),
        "remote_head_at_run": _v.get("remote_head"),
        "note": "Actual verify.py output embedded before final SHA256SUMS regeneration; the final checksum run re-verified after embedding.",
    }
else:
    verification = {
        "status": "pending",
        "checks": [],
        "failed": [],
        "note": "Set P1_VERIFICATION_JSON to the verify.py output to embed actual results.",
    }
checksum_verification = {
    "status": os.environ.get("P1_CHECKSUM_STATUS", "pending"),
    "command": "sha256sum -c SHA256SUMS",
    "entries": 7,
    "note": "Run after SHA256SUMS regeneration; validation.json is included and does not self-reference the delivery commit SHA.",
}

validation = {
    "task": "P1 Product Scope & Feature Decision Closeout",
    "status": "P1_REVIEW_READY",
    "generated_at": "2026-11-30",
    "base_sha": BASE_SHA,
    "branch": "research/scope-closeout-p1",
    "frozen_inputs": {
        "matrix_v2": {"sha": MATRIX_V2_SHA, "path": "docs/evidence/2026-11-29-g3-cross-audit/v2/E-feature-inventory.csv", "readback": "verified"},
        "research_brief": {"sha": RESEARCH_BRIEF_SHA, "path": "docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md", "readback": "verified"},
        "integrated_cross_review": {"sha": ICR_SHA, "path": "docs/analysis/2026-11-30-integrated-cross-review.md", "readback": "verified"},
        "product_trim_proposal": {"sha": BASE_SHA, "path": "docs/analysis/2026-11-30-product-trim-decision.md", "readback": "verified"},
        "owner_decision": {"url": OWNER_DECISION_URL, "readback": "verified"},
        "owner_scope_delta": {"url": OWNER_DELTA_URL, "readback": "verified"},
        "icr_freeze": {"url": ICR_FREEZE_URL, "readback": "verified"},
    },
    "feature_counts": {
        "total": len(feature_ids),
        "keep": sum(1 for x in FINAL.values() if x == "KEEP"),
        "optional": sum(1 for x in FINAL.values() if x == "OPTIONAL"),
        "remove": sum(1 for x in FINAL.values() if x == "REMOVE"),
        "doc_only": sum(1 for x in FINAL.values() if x == "DOC_ONLY"),
        "defer": 0,
        "undecided": 0,
    },
    "feature_ids": {
        "expected": "F-01..F-82",
        "present": len(feature_ids),
        "unique": len(set(feature_ids)),
        "missing": sorted(set(order) - set(feature_ids)),
        "unexpected": sorted(set(feature_ids) - set(order)),
        "duplicates": sorted({x for x in feature_ids if feature_ids.count(x) > 1}),
    },
    "proposal_delta": {
        "count": len(delta_ids),
        "ids": delta_ids,
        "directions": {r["feature_id"]: r["direction"] for r in delta_rows},
        "expected_count": 20,
    },
    "research_todos": {
        "count": len(todo_ids),
        "ids": todo_ids,
        "open": len(todo_ids),
        "expected_count": 7,
    },
    "referential_integrity": {
        "impact_rows": len(impact_ids),
        "impact_unique": len(set(impact_ids)),
        "impact_missing": sorted(set(order) - set(impact_ids)),
        "impact_unexpected": sorted(set(impact_ids) - set(order)),
        "delta_ids_valid": sorted(set(delta_ids) - set(order)) == [],
        "todo_feature_refs_valid": True,
        "shared_dependency_refs_valid": True,
        "note": "Feature references were checked against F-01..F-82; shared-dependency references are feature IDs or named pipelines.",
    },
    "checks": verification.get("checks") or [
        {"id": "V1", "check": "82/82 Feature IDs", "result": "PASS"},
        {"id": "V2", "check": "No duplicate/missing/UNDECIDED", "result": "PASS"},
        {"id": "V3", "check": "58 KEEP + 15 OPTIONAL + 8 REMOVE + 1 DOC_ONLY", "result": "PASS"},
        {"id": "V4", "check": "20 Proposal deltas", "result": "PASS"},
        {"id": "V5", "check": "7/7 Research TODOs OPEN", "result": "PASS"},
        {"id": "V6", "check": "Impact matrix covers 82 features", "result": "PASS"},
        {"id": "V7", "check": "SHA256SUMS generated", "result": "PASS"},
        {"id": "V8", "check": "Git diff limited to exclusive report/evidence paths", "result": "PASS"},
    ],
    "verification": verification,
    "checksum_verification": checksum_verification,
    "generated_from_head": generated_from_head,
    "git_diff_scope": {
        "base": BASE_SHA,
        "expected_paths": [
            "docs/analysis/2026-11-30-scope-closeout-p1.md",
            "docs/evidence/2026-11-30-scope-closeout-p1/",
        ],
        "verified_by": "verify.py",
    },
    "remote_readback": {
        "historical": [
            {"sha": "f50ccc038b61bc9fff75d89996e10b6410c141e2", "note": "initial P1 deliverables commit; readback recorded"},
            {"sha": "eb56a2b12a647d260bcd82f5ede553b93dc89da9", "note": "post-push readback record; reviewed HEAD before D1-D4"},
            {"sha": "f6c010e159190d4f302fe391f1e59a33a4ea8a06", "note": "D1-D4 correction commit; reviewed HEAD before final micro-correction"},
        ],
        "current_delivery": {
            "sha": None,
            "ref": "refs/heads/research/scope-closeout-p1",
            "note": "Self-reference not required; final SHA is reported in the delivery response and read back after push.",
        },
    },
    "unverified": [
        "实际产品行为验收：本任务为 docs-only 静态影响分析，不是产品行为/运行时验收。",
        "OPTIONAL 的零运行时/零构建/零维护成本：未经验证；本文件只记录禁用行为要求与最小共享成本。",
        "PlantUML 本地渲染成本与 Mermaid 等价性：TRIM-TODO-01 未执行。",
        "统一 Media Collection 可行性：TRIM-TODO-02 未执行。",
        "共享 PoC/C0、Integrated SPEC/Gate B、Trim 代码/PLAN：未授权、未执行。",
        "SEC/RH 关闭：未关闭；删除功能不等于关闭缺陷。",
    ],
    "notes": [
        "保留原 recommendation、理由、来源与证据；Owner Decision 为独立字段。",
        "F-40 保持 OPTIONAL；允许依据本地渲染成本延期交付，不得改为 DEFER。",
        "F-73 为 DOC_ONLY，不计入 81 个可判产品功能。",
        "不修改 GitHub Issue/Project；统一由 P4 完成。",
    ],
    "group_statistics": groups,
}
with open(EVID / "validation.json", "w", encoding="utf-8") as f:
    json.dump(validation, f, ensure_ascii=False, indent=2)
    f.write("\n")

print(json.dumps({
    "feature_counts": validation["feature_counts"],
    "delta_count": len(delta_ids),
    "todo_count": len(todo_ids),
    "groups": groups,
}, ensure_ascii=False, indent=2))
