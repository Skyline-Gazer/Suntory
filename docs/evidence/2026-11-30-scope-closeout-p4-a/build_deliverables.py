#!/usr/bin/env python3
"""P4-A integrated generator.

Reads the frozen P1/P2/P3 evidence TSVs (authority: P1 a4d32fbb), unifies
Feature Scope / 20 Delta / Trim Impact / OPTIONAL activation / REMOVE shared
dependencies, and emits the P4-A deliverables. Frozen inputs are never
rewritten; unified corrections are recorded in errata-disposition.tsv.
"""
import csv
import hashlib
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
P1_WT = os.environ.get("P1_WT", "/home/ian/workspace/Suntory-p1")
P2_WT = os.environ.get("P2_WT", "/home/ian/workspace/Suntory-p2")
P3_WT = os.environ.get("P3_WT", os.path.expanduser("~/.omp/wt/research-scope-closeout-p3-Suntory"))

P1_EV = os.path.join(P1_WT, "docs/evidence/2026-11-30-scope-closeout-p1")
P2_EV = os.path.join(P2_WT, "docs/evidence/2026-11-30-scope-closeout-p2")
P3_EV = os.path.join(P3_WT, "docs/evidence/2026-11-30-scope-closeout-p3")

P1_SHA = "a4d32fbb38ef3912e0ba699d801bb1c8aa32f225"
P2_SHA = "b9f1d003f7cb9b44c2b26bace13abcc5592f423a"
P3_SHA = "6185a544d21481a48a83f7d33ac9fec4012d0236"
BASE_SHA = "422cf31e7aa0b4d5dda851062f13c31a34928b59"

KEEP_EXPECT = ("F-01","F-02","F-03","F-04","F-07","F-08","F-09","F-10","F-11","F-12","F-13","F-14","F-15","F-16",
  "F-18","F-21","F-22","F-23","F-27","F-28","F-29","F-30","F-31","F-32","F-33","F-35","F-36","F-38","F-39","F-41",
  "F-42","F-43","F-44","F-45","F-46","F-47","F-49","F-51","F-53","F-54","F-56","F-57","F-58","F-64","F-65","F-67",
  "F-68","F-69","F-72","F-74","F-75","F-76","F-77","F-78","F-79","F-80","F-81","F-82")
OPTIONAL_EXPECT = ("F-05","F-06","F-17","F-19","F-20","F-24","F-25","F-26","F-37","F-40","F-52","F-55","F-59","F-66","F-71")
REMOVE_EXPECT = ("F-34","F-48","F-50","F-60","F-61","F-62","F-63","F-70")
DELTA_EXPECT = {  # delta_id -> (feature_id, direction)
 "D-01":("F-22","REMOVE -> KEEP"),"D-02":("F-23","OPTIONAL -> KEEP"),"D-03":("F-34","KEEP -> REMOVE"),
 "D-04":("F-39","OPTIONAL -> KEEP"),"D-05":("F-40","REMOVE -> OPTIONAL"),"D-06":("F-41","OPTIONAL -> KEEP"),
 "D-07":("F-44","OPTIONAL -> KEEP"),"D-08":("F-49","OPTIONAL -> KEEP"),"D-09":("F-51","OPTIONAL -> KEEP"),
 "D-10":("F-53","REMOVE -> KEEP"),"D-11":("F-54","REMOVE -> KEEP"),"D-12":("F-55","REMOVE -> OPTIONAL"),
 "D-13":("F-56","REMOVE -> KEEP"),"D-14":("F-57","REMOVE -> KEEP"),"D-15":("F-60","OPTIONAL -> REMOVE"),
 "D-16":("F-61","OPTIONAL -> REMOVE"),"D-17":("F-62","OPTIONAL -> REMOVE"),"D-18":("F-63","OPTIONAL -> REMOVE"),
 "D-19":("F-65","OPTIONAL -> KEEP"),"D-20":("F-82","DEFER -> KEEP"),
}

def read_tsv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f, delimiter="\t"))

def write_tsv(path, header, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter="\t", lineterminator="\n")
        w.writerow(header)
        for r in rows:
            w.writerow([r.get(h, "") for h in header])

def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()

# ---------- frozen inputs ----------
p1_matrix = read_tsv(os.path.join(P1_EV, "final-feature-decision-matrix.tsv"))
p1_delta = read_tsv(os.path.join(P1_EV, "proposal-owner-delta.tsv"))
p1_impact = read_tsv(os.path.join(P1_EV, "trim-impact-matrix.tsv"))
p2_scope = read_tsv(os.path.join(P2_EV, "feature-scope-reconciliation.tsv"))
p2_removal = read_tsv(os.path.join(P2_EV, "removal-feature-register.tsv"))
p2_opt = read_tsv(os.path.join(P2_EV, "optional-activation-register.tsv"))
p3_opt = read_tsv(os.path.join(P3_EV, "optional-activation-register.tsv"))
p3_delta = read_tsv(os.path.join(P3_EV, "upstream-scope-delta.tsv"))
p3_prs = os.path.join(P3_EV, "upstream-pr-scope-remapping.tsv")
p2_opt_file = os.path.join(P2_EV, "optional-activation-register.tsv")

facts = {"p2_optional_file_sha256": sha256_file(p2_opt_file),
         "p2_optional_file_sha_expected": "232e816b3f35b5def73257a4d6893ef75c0c2132415b9ae928eb1f823c5262ce"}

# ---------- consistency checks against frozen inputs ----------
ids = [r["feature_id"] for r in p1_matrix]
expect_ids = [f"F-{i:02d}" for i in range(1, 83)]
facts["p1_matrix_rows"] = len(p1_matrix)
facts["p1_ids_complete"] = sorted(ids) == sorted(expect_ids)

p1_dec = {r["feature_id"]: r["owner_decision"] for r in p1_matrix}
p2_dec = {r["feature_id"]: ("DOC_ONLY" if r["owner_decision"] == "KEEP_DOC_ONLY" else r["owner_decision"]) for r in p2_scope}
facts["p2_rows"] = len(p2_scope)
facts["p2_decision_matches_p1"] = sum(1 for f in expect_ids if p1_dec.get(f) == p2_dec.get(f))
facts["p2_decision_mismatches"] = [f for f in expect_ids if p1_dec.get(f) != p2_dec.get(f)]

facts["p3_delta_rows"] = len(p3_delta)
p3_delta_by_feature = {r["feature_id"]: r for r in p3_delta}
facts["p3_delta_matches_p1"] = sum(
    1 for d,(f,_) in DELTA_EXPECT.items()
    if p3_delta_by_feature.get(f, {}).get("owner_scope") == p1_dec.get(f)
    and p3_delta_by_feature.get(f, {}).get("delta_id") == d)
facts["p3_delta_mismatches"] = [d for d,(f,_) in DELTA_EXPECT.items()
    if p3_delta_by_feature.get(f, {}).get("owner_scope") != p1_dec.get(f)
    or p3_delta_by_feature.get(f, {}).get("delta_id") != d]

facts["p2_removal_set_matches"] = sorted(r["feature_id"] for r in p2_removal) == sorted(REMOVE_EXPECT)
facts["p3_opt_set_matches_optional"] = sorted(r["feature_id"] for r in p3_opt) == sorted(OPTIONAL_EXPECT)
facts["p2_opt_set_matches_optional"] = sorted(r["feature_id"] for r in p2_opt) == sorted(OPTIONAL_EXPECT)

# corrected P3 ADOPTION_CANDIDATE executable filter (erratum P4-E-P3-02):
# ordinary: scope IN (RETAIN_RELEVANT,OPTIONAL_RELEVANT,SHARED_FOUNDATION) AND adoption_candidate=Y
#           AND technical_disposition IN (GAP_FIX_CANDIDATE,PARTIAL_MISSING_PART)
# split:    retained_subset_adoption_candidate=Y AND retained_subset_technical_disposition IN (GAP,PARTIAL)
ordinary, split = 0, []
with open(p3_prs, newline="", encoding="utf-8") as f:
    rdr = csv.reader(f, delimiter="\t")
    hdr = next(rdr)
    ix = {name: i for i, name in enumerate(hdr)}
    for row in rdr:
        scope, tech, adopt = row[ix["applicability_primary"]], row[ix["technical_disposition"]], row[ix["adoption_candidate"]]
        if scope in ("RETAIN_RELEVANT","OPTIONAL_RELEVANT","SHARED_FOUNDATION") and adopt == "Y" \
           and tech in ("GAP_FIX_CANDIDATE","PARTIAL_MISSING_PART"):
            ordinary += 1
        elif row[ix["retained_subset_adoption_candidate"]] == "Y" \
           and row[ix["retained_subset_technical_disposition"]] in ("GAP_FIX_CANDIDATE","PARTIAL_MISSING_PART"):
            split.append(row[ix["upstream_number"]])
facts["p3_filter_ordinary"] = ordinary
facts["p3_filter_split"] = split
facts["p3_filter_total"] = ordinary + len(split)
facts["p3_filter_expected"] = 38

# ---------- 1. final-feature-scope.tsv (P1 authoritative, unified) ----------
p4_notes = {"F-55": "F-55 激活形态统一为 OPEN（全站配置 vs 内容驱动未批准）；默认关；启用/禁用两态验收；启用前 SEC-R11-02 门禁（E-P4A-03）。",
            "F-44": "SEC-R11-11 旧 OPTIONAL 措辞不覆盖 Owner Decision：F-44 KEEP，提供方默认 none/零请求/零 DOM/零全局脚本（E-P4A-06）。",
            "F-57": "SEC-R11-11 旧 OPTIONAL 措辞不覆盖 Owner Decision：F-57 KEEP（E-P4A-06）。",
            "F-71": "F-71 维持 OPTIONAL，默认关，关闭零脚本/零请求；SEC-R11-07 SRI/pin 义务保留（E-P4A-06）。",
            "F-40": "F-40 OPTIONAL：仅本地渲染，禁止外部渲染服务；交付可按 TRIM-TODO-01 延期，分类不变（Owner 决策保留）。",
            "F-82": "F-82 KEEP：能力与文档义务保留；接口/合并等待 ICR-OD-07（未批准）。",
            "F-29": "F-29 KEEP：能力保留；router 实现等待 ICR-OD-10（未批准）。",
            "F-34": "F-34 REMOVE：fail-closed 隔离/迁移；绝不自动公开或解密既有受保护内容（E-P4A-10）。",
            "F-60": "F-60 REMOVE：仅删樱花独占面；F-25/F-66/reduced-motion 共享面保留。",
            "F-73": "DOC_ONLY；不计入 81 个可判产品功能。"}
scope_header = list(p1_matrix[0].keys()) + ["p2_consistency", "p3_delta_consistency", "p4_unified_note"]
scope_rows = []
for r in p1_matrix:
    fid = r["feature_id"]
    row = dict(r)
    row["p2_consistency"] = "MATCH" if p2_dec.get(fid) == r["owner_decision"] else f"MISMATCH:{p2_dec.get(fid)}"
    if fid in p3_delta_by_feature:
        row["p3_delta_consistency"] = ("MATCH" if p3_delta_by_feature[fid]["owner_scope"] == r["owner_decision"]
                                       else f"MISMATCH:{p3_delta_by_feature[fid]['owner_scope']}")
    else:
        row["p3_delta_consistency"] = "N/A(UNCHANGED;P3 delta registry covers changed rows only)"
    row["p4_unified_note"] = p4_notes.get(fid, "")
    scope_rows.append(row)
write_tsv(os.path.join(HERE, "final-feature-scope.tsv"), scope_header, scope_rows)

# ---------- 2. final-owner-delta.tsv (20 rows, unified downstream_scope) ----------
unified_ds = {
 "D-01": "下游实现验收按 KEEP 纳入保留面；上游 Issue/PR 适用性由 P3 重映射（不因 Trim 自动关闭）。",
 "D-02": "P2 安全/架构门禁覆盖；启用/禁用两态与视觉行为归下游实现验收（P3 为上游 Issue/PR 重映射，不承担 UI/UX 验收）。",
 "D-03": "P2 给出 fail-closed 迁移/隔离门禁；SEC-01/03/13/15/16 在删除+负向回归+共享面验证前保持 OPEN（由下游执行）。",
 "D-04": "TRIM-TODO-01（研究，未执行）覆盖 Mermaid 与 PlantUML 本地渲染对比；行为验收归下游实现。",
 "D-05": "TRIM-TODO-01 先行；本地成本未证明前不进入实现（可延期交付，分类保持 OPTIONAL，不改 DEFER）。",
 "D-06": "启用/禁用两态与构建成本归下游实现验收；P2 架构门禁覆盖。",
 "D-07": "P2 安全门禁保留（SEC-R11-11b）；提供方默认 none/关闭，零请求/零 DOM/零脚本；禁用行为归下游实现验收。",
 "D-08": "页面行为归下游实现验收。",
 "D-09": "内容契约由集成契约裁决；页面行为归下游实现验收。",
 "D-10": "P2 安全门禁；页面/网络失败行为归下游实现验收。",
 "D-11": "P2 安全门禁；页面行为归下游实现验收。",
 "D-12": "P2 安全门禁优先（SEC-R11-02 启用前门禁）；启用/禁用两态验收归下游实现验收；激活形态 OPEN（全站配置 vs 内容驱动未批准），默认关。",
 "D-13": "P2 安全门禁；页面行为归下游实现验收。",
 "D-14": "留言板 KEEP；提供方默认 none/关闭；页面与禁用行为归下游实现验收。",
 "D-15": "删除仅限樱花独占面（F-25/F-66/reduced-motion 保留）；absence 与共享面回归归下游实现验收；不得以删除代替其他 SEC 关闭。",
 "D-16": "删除与 absence 回归归下游实现验收；无 CDN/模型请求。",
 "D-17": "删除与 absence 回归归下游实现验收；无模型请求。",
 "D-18": "删除与 absence 回归归下游实现验收；不得残留随机 DOM id 进入确定性产物。",
 "D-19": "相册删除后文章灯箱仍工作的回归归下游实现验收。",
 "D-20": "ICR-OD-07 未批准；实现不得绕过统一索引；能力与文档义务保留。",
}
delta_note = {"D-12": "E-P4A-03：激活形态 OPEN（P1 全站配置 vs P2/P3 内容驱动差异不裁决为任一已批准形态）。",
              "D-02": "E-P4A-01：UI/UX 验收路由到下游实现验收。"}
delta_header = list(p1_delta[0].keys()) + ["p4_unified_note"]
delta_rows = []
for r in p1_delta:
    row = dict(r)
    row["downstream_scope"] = unified_ds[row["delta_id"]]
    row["p4_unified_note"] = delta_note.get(row["delta_id"], "E-P4A-01：UI/UX 验收路由到下游实现验收。")
    delta_rows.append(row)
write_tsv(os.path.join(HERE, "final-owner-delta.tsv"), delta_header, delta_rows)

# ---------- 3. integrated-trim-impact.tsv (P1 authority, F-55 unified) ----------
impact_header = list(p1_impact[0].keys()) + ["p4_unified_note"]
impact_rows = []
for r in p1_impact:
    row = dict(r)
    fid = r["feature_id"]
    if fid == "F-55":
        row["activation_mode"] = "OPEN（未批准配置形态；候选：全站配置 / 内容驱动）默认关"
        row["disabled_behavior_required"] = "两态验收：禁用无 /vndb/ 路由、无构建抓取、无外部请求；启用前 SEC-R11-02 门禁"
        row["impact_notes"] = row["impact_notes"] + "；激活形态 OPEN（E-P4A-03），两态验收，启用前必须修复 SEC-R11-02。"
        row["p4_unified_note"] = "E-P4A-03"
    elif fid in ("F-44","F-57","F-71"):
        row["p4_unified_note"] = "E-P4A-06"
    elif fid in ("F-40","F-82","F-29"):
        row["p4_unified_note"] = "OWNER_PRESERVED"
    else:
        row["p4_unified_note"] = ""
    impact_rows.append(row)
write_tsv(os.path.join(HERE, "integrated-trim-impact.tsv"), impact_header, impact_rows)

# ---------- 4. optional-activation-register.tsv (15 rows unified) ----------
opt_header = ["feature_id","feature","activation_class","activation_mode","default",
  "disabled_behavior_concrete","negative_verification_assertion","exclusive_incremental_cost","shared_cost",
  "shared_resource_preserved","cost_verification","enable_precondition","two_state_evidence",
  "disabled_negative_assertion_id","external_service","owner_decision_status","p1_mode_ref","p4_unified_note","source_ref"]
p1_modes = {r["feature_id"]: r["activation_mode"] for r in p1_impact}
opt_rows = []
for r in p3_opt:
    fid = r["feature_id"]
    note = ""
    cls, mode = r["activation_class"], r["activation_mode"]
    if fid == "F-55":
        cls = "OPEN_UNAPPROVED_SHAPE"
        mode = "OPEN：未批准配置形态（候选：全站配置 / 内容驱动）；默认关"
        note = "E-P4A-03：P1 记录全站配置，P2/P3 记录内容驱动；未批准前不裁决任一形态；保持默认关、两态验收与 SEC-R11-02 门禁；激活登记归属 P2-NEW-OD-04，不关联 ICR-OD-17。"
    elif fid == "F-37":
        note = "P1 表述为“内容驱动 + 全站配置”；统一为页面级显式启用（具体形态未批准，ICR-OD-17/P2-NEW-OD-04 UNAPPROVED）。"
    elif fid == "F-40":
        note = "仅本地渲染；外部渲染服务 FORBIDDEN；TRIM-TODO-01 研究后可延期交付，分类保持 OPTIONAL。"
    opt_rows.append({
        "feature_id": fid, "feature": r["feature"], "activation_class": cls, "activation_mode": mode,
        "default": r["default"], "disabled_behavior_concrete": r["disabled_behavior_concrete"],
        "negative_verification_assertion": r["negative_verification_assertion"],
        "exclusive_incremental_cost": r["exclusive_incremental_cost"],
        "shared_cost": r["shared_cost"], "shared_resource_preserved": r["shared_resource_preserved"],
        "enable_precondition": r["enable_precondition"],
        "two_state_evidence": r["two_state_evidence"],
        "disabled_negative_assertion_id": r["disabled_negative_assertion_id"],
        "external_service": r["external_service"], "owner_decision_status": r["owner_decision_status"],
        "p1_mode_ref": p1_modes.get(fid, ""), "cost_verification": "NOT_MEASURED",
        "p4_unified_note": note,
        "source_ref": f"P3 optional-activation-register.tsv@{P3_SHA}; P2 optional-activation-register.tsv sha256:{facts['p2_optional_file_sha256']}@{P2_SHA}; P1 authority {P1_SHA}"})
write_tsv(os.path.join(HERE, "optional-activation-register.tsv"), opt_header, opt_rows)

# ---------- 5. removal-shared-dependency-register.tsv (8 rows unified) ----------
rem_content = {
 "F-34": dict(
   exclusive="文章加密独占面：password/encrypted schema 字段、EncryptedContent/EncryptedPost、解密运行时、sessionStorage 密码、密文缓存、加密演示内容",
  shared="发布谓词与资格语义共享（F-35/F-36/F-50/F-67/F-68/F-69）：draft/private/noindex/invalid/unknown 独立语义与全部公开导出谓词（HTML/列表/sitemap/RSS/Atom/OG/llms/mirror/allPostMeta/缓存）保留",
   protection="fail-closed：既有密码/加密/受保护内容与资产不自动公开、不自动解密、不静默降级；迁移/隔离细节需 Owner 明确批准（P2-NEW-OD-01/02 候选）；外部既有副本不可撤回须文档明示",
   absence="无 password schema、无解密 UI、无密文缓存、无加密演示；legacy 密码条目 fail-closed 拒绝/隔离（负向回归，非安全 PASS）",
   legacy="REQUIRED fail-closed：合成 legacy 密码/加密/受保护 fixtures 必须进入最小 PoC（P2 D3）；G-P11-66b 无静默降级必须执行；66a 兼容性 DEFERRED",
   sec="SEC-R11-01,SEC-R11-03,SEC-R11-13,SEC-R11-14b,SEC-R11-14c,SEC-R11-15 全部 OPEN/REMOVAL_VERIFICATION；删除不关闭 SEC"),
 "F-48": dict(
   exclusive="/dynamic/** 路由、Dynamic* 组件、dynamicConfig、dynamic 集合 schema、Memos 抓取/innerHTML 运行时、marked（Memos 适配器，SD-01 RETIRE_WITH_TRIM）、动态演示内容",
   shared="sanitize-html（SD-02）：仅 feed 消毒保留，不描述为 Memos 依赖；其他合法 JSON 接口（含 F-82 allPostMeta）保留",
   protection="删除 Memos 不得误伤其他 JSON 接口或 feed 消毒；SEC-R11-06 不映射 F-44（F-44 历史 SEC-06 关联不是 SEC-R11-06，E-P4A-02）",
   absence="无 /dynamic 路由、无 Memos fetch/innerHTML、无 dynamic 集合、无增量残留产物",
   legacy="无",
   sec="SEC-R11-06（confirmed medium）REMOVAL_VERIFICATION：删除+负向回归前不关闭"),
 "F-50": dict(
   exclusive="/gallery/** 路由、AlbumCard/PhotoCard、galleryConfig、相册数据/加密相册 manifest、public/gallery/**（含 urls.txt、封面、encrypted-test 夹具）",
   shared="sharp（SD-03）与 astro:assets 文章图片管线、Fancybox 灯箱（SD-05，F-65 KEEP 服务文章图片）、OG 输入保留",
   protection="删除相册不得移除文章图片优化/灯箱/sharp；加密相册资产 fail-closed 隔离或排除 dist/npm tarball；不删除站主内容而不留备份",
   absence="无相册路由、无相册 manifest/urls.txt、无加密相册资产泄漏；文章图片/灯箱/图片优化回归通过",
   legacy="加密相册资产：quarantine/排除（P2-NEW-OD-02 候选，未批准）；不自动公开",
   sec="SEC-R11-13,SEC-R11-15 REMOVAL_VERIFICATION；未关闭"),
 "F-60": dict(
   exclusive="仅樱花独占面：SakuraEffect.astro、sakura.worker.ts、types/sakura-worker.ts、effectsConfig.ts 的 SakuraConfig 字段、sakuraSwitchable/sakuraEnabled 开关、public/assets/images/effects/sakura.png",
   shared="F-25 backgroundWallpaper、F-66 transition.css/onload animation、全局 prefers-reduced-motion、siteConfig.allowMotion、Layout（F-29/F-79）保留",
   protection="删除边界为 effectsConfig 字段级；F-25/F-66/reduced-motion 回归必须通过（下游）",
   absence="无樱花 JS/CSS/资源请求；reduced-motion 行为不变",
   legacy="无",
   sec="无专属 SEC；共享面回归为删除验证的一部分"),
 "F-61": dict(
   exclusive="l2d-widget 依赖（SD-04 RETIRE_WITH_TRIM）、Live2DWidget、pioConfig live2d 键、public/pio/live2d 模型资产",
   shared="Layout/首屏/导航保留；无共享运行时残留",
   protection="无 CDN/模型请求；tarball 排除；G-P11-40/45 许可证/来源记录",
   absence="无 pio live2d 资产/路由/运行时；无模型或 CDN 请求",
   legacy="无",
   sec="G-P11-40/45 许可记录；无 SEC 关闭"),
 "F-62": dict(
   exclusive="Spine 运行时依赖、SpineModel 组件、spineModelConfig、public/pio/spine 模型资产",
   shared="Layout/首屏/导航保留；无共享运行时残留",
   protection="无模型请求；tarball 排除；G-P11-40/45 许可证/来源记录",
   absence="无 spine 资产/路由/运行时；无模型请求",
   legacy="无",
   sec="G-P11-40/45 许可记录；无 SEC 关闭"),
 "F-63": dict(
   exclusive="MusicManager/MusicPlayer/FloatingLyrics、musicConfig 14 键、public/assets/music/**、Meting 客户端集成、本地歌单/封面",
   shared="Layout/首屏/导航保留；SEC-R11-07 的 SRI/pin 义务归属 F-71 保留（删除 F-63 不关闭 F-71）",
   protection="无 Meting 请求；无随机 DOM id 进入确定性产物（SP-07 确定性边界）；版权/许可记录",
   absence="无播放器路由/资产/运行时；无 Meting 外部请求；无随机 DOM id 进入确定性产物",
   legacy="无",
   sec="SEC-R11-07（F-71 侧）保持 OPEN；版权/许可记录"),
 "F-70": dict(
   exclusive="/api/dynamic.json 端点（src/pages/api/dynamic.json.ts）、dynamicConfig 关联、缓存残留产物",
   shared="F-82 allPostMeta 与其他合法 JSON 接口保留",
   protection="仅删 Memos JSON API；F-82 能力及文档义务不受影响",
   absence="无 /api/dynamic.json、无陈旧缓存产物",
   legacy="无",
   sec="SEC-R11-06 REMOVAL_VERIFICATION（与 F-48 同一面）；未关闭"),
}
rem_header = ["feature_id","feature","owner_decision","removed_surface","exclusive_deletion_boundary",
  "shared_dependencies_protected","shared_protection_assertion","absence_assertion","legacy_fail_closed",
  "security_obligations_open","migration_or_data_disposition","owner_decision_need","status","evidence_ref"]
rem_rows = []
for r in p2_removal:
    fid = r["feature_id"]; c = rem_content[fid]
    rem_rows.append({
      "feature_id": fid, "feature": r["feature"], "owner_decision": "REMOVE",
      "removed_surface": r["removed_surface"],
      "exclusive_deletion_boundary": c["exclusive"],
      "shared_dependencies_protected": c["shared"],
      "shared_protection_assertion": c["protection"],
      "absence_assertion": c["absence"],
      "legacy_fail_closed": c["legacy"],
      "security_obligations_open": c["sec"],
      "migration_or_data_disposition": r["migration_or_data_disposition"],
      "owner_decision_need": r["owner_decision_need"],
      "status": "REMOVAL_PENDING（未执行；absence 为下游负向回归，不构成安全验收）",
      "evidence_ref": f"P2 removal-feature-register.tsv@{P2_SHA}; P1 trim-impact-matrix/{fid}@{P1_SHA}; P3 shared-security-dependency-register@{P3_SHA}"})
write_tsv(os.path.join(HERE, "removal-shared-dependency-register.tsv"), rem_header, rem_rows)

# ---------- 6. errata-disposition.tsv ----------
err_header = ["errata_id","source_ref","erratum","p4a_disposition","status","blocking_stage","evidence"]
errata = [
 ("E-P4A-01", "#3 7279694960 (P1 freeze); #3 7278941455/7278980002",
  "P1 报告与 Delta 将 P3 表述为 UI/UX/视觉/absence 验收阶段",
  "统一后的 final-owner-delta.tsv 与 integrated-trim-impact.tsv 将 UI/UX/行为/absence 验收路由到下游实现验收；P3 职责限定为上游 Issue/PR 范围重映射；冻结的 P1 原文不改写",
  "RESOLVED_IN_P4A","下游实现验收计划","final-owner-delta.tsv downstream_scope/p4_unified_note"),
 ("E-P4A-02", "#3 7279694960 (P1 freeze); P3 D7",
  "继承的 F-44 SEC-06/11b 引用混淆历史 proposal 关联与 SEC-R11-06",
  "登记表记录 SEC-R11-06（confirmed medium）仅映射 F-48/F-70（Memos）；F-44 历史 SEC-06 缩写不作为 SEC-R11-06，非已确认评论缺陷；F-44/F-57 KEEP 提供方默认 none",
  "RESOLVED_IN_P4A","下游安全执行","removal-shared-dependency-register.tsv F-48; final-feature-scope.tsv F-44/F-57"),
 ("E-P4A-03", "#3 7279694960; #15 7279776008 (P2 freeze errata 2)",
  "F-55 激活模式跨任务差异：P1 全站配置默认关 vs P2/P3 内容驱动",
  "统一为 OPEN 未批准配置形态（候选两者并存记录）；保持默认关、启用/禁用两态验收、SEC-R11-02 启用前门禁；不裁决为任一已批准形态",
  "RESOLVED_IN_P4A(形状决策 OPEN)","P2-NEW-OD-04 逐功能激活登记未批准（不关联 ICR-OD-17）；下游 SPEC","optional-activation-register.tsv F-55; final-owner-delta.tsv D-12"),
 ("E-P4A-04", "#15 7279776008 (P2 freeze errata 1)",
  "Q-PKG 通用 gate_prerequisite 仍列 AUTH-04，与 C2-only-SP-08 注记矛盾",
  "集成口径记录：非升级门禁使用 C1-only readiness，SP-08 使用 C2；授权与实际制品可用性分离；dependency graph/mapping 的执行前调和归执行计划，本轮不执行 PoC",
  "RECORDED_RULE(执行计划调和 OPEN)","执行计划","本报告 §6"),
 ("E-P4A-05", "#15 7279776008 (P2 freeze errata 1)",
  "E44/E45 SP-02/SP-10 → ICR-OD-05-EVIDENCE 为已执行候选探针，非最终 PASS",
  "记录：执行/证据节点与已接受门禁节点分离，避免与 OD-05 循环终验；归执行计划，本轮无实验授权",
  "RECORDED_RULE(执行计划调和 OPEN)","执行计划","本报告 §6"),
 ("E-P4A-06", "#15 7279776008 (P2 freeze errata 2)",
  "SEC-R11-11 旧措辞 “Analytics/comments remain OPTIONAL” 与 Owner Decision 冲突",
  "派生集成措辞修正：F-44/F-57 KEEP（提供方默认 none，零请求/零 DOM/零全局脚本），F-71 OPTIONAL 默认关；零额外负担规则保留；冻结 P2 记录不改写",
  "RESOLVED_IN_P4A","下游 SPEC/实现验收","final-feature-scope.tsv F-44/F-57/F-71 p4_unified_note"),
 ("E-P4A-07", "#4 7279996046 (P3 freeze, P4-E-P3-01)",
  "generate-remapping.py 旧逻辑（EXPECTED_ANCESTOR…、旧 security_fields、SHARED_FOUNDATION_REVIEW 早退）与最终 TSV 不一致",
  "P4-A 集成输出由本目录 build_deliverables.py 以正确逻辑重新生成并经 verify.py 校验；冻结 P3 证据保持原样；不从陈旧 generator 重生成；原始 ID 与历史保留；最终可复现集成生成/变换由 P4-C 收口",
  "PENDING_P4_C","P4-C 最终可复现集成生成","validation.json"),
 ("E-P4A-08", "#4 7279996046 (P3 freeze, P4-E-P3-02)",
  "downstream-filters ADOPTION_CANDIDATE 使用非字面 RETAIN/OPTIONAL/SHARED 枚举且排除 TRIM_RELATED retained 子集",
  "修正后的可执行表达式（全枚举名 + retained_subset 子句）对冻结 P3 upstream-pr-scope-remapping.tsv 实测：36 普通 + 2 split（#641,#32）= 38 adoption candidates；仅拆分范围，不扩大 adoption；本轮仅作筛选计数交叉核验，最终 executable filter 由 P4-C 收口",
  "CROSS_CHECK_ONLY(P4-C 收口)","P4-C","validation.json p3_filter_*"),
 ("E-P4A-09", "#4 7279996046 (P3 freeze, P4-E-P3-03)",
  "DIRECT_DEFECT_EVIDENCE 部分边缘过度声明（#348/#347/#346/#345 背景样式 PR、#715 代码组评论；70 条为暂计数）",
  "集成安全措辞要求逐记录源证据；无直接证据的标签降级为 feature/shared/uncertain exposure；35 条 SEC 状态与义务不变；逐记录重分类与统计重算归定向证据修订，不新开全量审计",
  "OPEN_TARGETED_REVISION","定向安全证据修订轮","P3 security-traceability.tsv（冻结）"),
 ("E-P4A-10", "#15 7279776008 (P2 freeze errata 3); #3 7273847004",
  "112 项 residual 处置 ≠ 关闭；SEC 一律未关闭；OD/ICR-OD 均未批准",
  "全量承接：P4-A 不新增台账、不重复审计、不宣布任何 PASS；F-34/F-50 legacy fail-closed、保留外部集成安全、TRIM-TODO-01..07 全部保持 OPEN",
  "RECORDED(持续约束)","下游各阶段","residual 承接见本报告 §7"),
]
write_tsv(os.path.join(HERE, "errata-disposition.tsv"), err_header, [dict(zip(err_header, e)) for e in errata])

# ---------- 7. source-manifest.tsv ----------
src_header = ["name","path_or_reference","sha256_or_git_sha","readback_method","note"]
sources = [
 ("P4-A base / Product Trim Proposal", "git commit "+BASE_SHA, BASE_SHA, "git rev-parse", "docs-only 提案基线；82 行 PROPOSED"),
 ("P1 frozen (authority)", "research/scope-closeout-p1 @ "+P1_SHA, P1_SHA, "git ls-remote + local worktree", "Feature Scope / Delta / Trim Impact 权威；worktree: Suntory-p1"),
 ("P2 frozen", "research/scope-closeout-p2 @ "+P2_SHA, P2_SHA, "git ls-remote + local worktree", "安全/架构/PoC 收口；worktree: Suntory-p2"),
 ("P3 frozen", "research/scope-closeout-p3 @ "+P3_SHA, P3_SHA, "git ls-remote + local worktree", "上游 Issue/PR 重映射；worktree: ~/.omp/wt/research-scope-closeout-p3-Suntory"),
 ("Owner Decision register", "issues/3#issuecomment-7273847004", "7273847004", "gh api", "58 KEEP/15 OPTIONAL/8 REMOVE/1 DOC_ONLY；TRIM-TODO-01..07"),
 ("P1 Freeze", "issues/3#issuecomment-7279694960", "7279694960", "gh api", "P1 PASS/FREEZE；D1–D4 accepted"),
 ("P2 Freeze", "issues/15#issuecomment-7279776008", "7279776008", "gh api", "P2 PASS/FREEZE；binding errata（#15）"),
 ("P3 Freeze", "issues/4#issuecomment-7279996046", "7279996046", "gh api", "FREEZE WITH BINDING ERRATA（#4）"),
 ("P1 final-feature-decision-matrix.tsv", "docs/evidence/2026-11-30-scope-closeout-p1/final-feature-decision-matrix.tsv @ "+P1_SHA, P1_SHA, "本地 worktree 读取", "82 行权威分类"),
 ("P1 proposal-owner-delta.tsv", "docs/evidence/2026-11-30-scope-closeout-p1/proposal-owner-delta.tsv @ "+P1_SHA, P1_SHA, "本地 worktree 读取", "20 Delta 权威"),
 ("P1 trim-impact-matrix.tsv", "docs/evidence/2026-11-30-scope-closeout-p1/trim-impact-matrix.tsv @ "+P1_SHA, P1_SHA, "本地 worktree 读取", "82 行影响权威"),
 ("P2 feature-scope-reconciliation.tsv", "docs/evidence/2026-11-30-scope-closeout-p2/feature-scope-reconciliation.tsv @ "+P2_SHA, P2_SHA, "本地 worktree 读取", "82 行一致性核对"),
 ("P2 removal-feature-register.tsv", "docs/evidence/2026-11-30-scope-closeout-p2/removal-feature-register.tsv @ "+P2_SHA, P2_SHA, "本地 worktree 读取", "8 REMOVE 面"),
 ("P2 optional-activation-register.tsv", "docs/evidence/2026-11-30-scope-closeout-p2/optional-activation-register.tsv @ "+P2_SHA, facts["p2_optional_file_sha256"], "sha256sum", "冻结 P2 文件实测哈希 = P3 登记 232e816b…；P2 accepted SHA 绑定为 "+P2_SHA),
 ("P3 optional-activation-register.tsv", "docs/evidence/2026-11-30-scope-closeout-p3/optional-activation-register.tsv @ "+P3_SHA, P3_SHA, "本地 worktree 读取", "15 行禁用行为/负向断言"),
 ("P3 upstream-scope-delta.tsv", "docs/evidence/2026-11-30-scope-closeout-p3/upstream-scope-delta.tsv @ "+P3_SHA, P3_SHA, "本地 worktree 读取", "20 Delta 一致性核对"),
 ("P3 upstream-pr-scope-remapping.tsv", "docs/evidence/2026-11-30-scope-closeout-p3/upstream-pr-scope-remapping.tsv @ "+P3_SHA, P3_SHA, "本地 worktree 读取", "557 行；E-P4A-08 表达式实测数据源"),
 ("Matrix v2", "docs/evidence/2026-11-29-g3-cross-audit @ ed769139d4cd8145c45d95013df5711a51dae592", "ed769139d4cd8145c45d95013df5711a51dae592", "冻结引用", "82 Feature ID 来源"),
 ("Product baseline", "Skyline-Gazer/Suntory main @ 9df2a1a2ebe895c277ea267434476acff7758fd6", "9df2a1a2ebe895c277ea267434476acff7758fd6", "冻结引用", "静态事实源"),
 ("Firefly upstream", "CuteLeaf/Firefly @ 5de25c40cf3778451107dd2508e869536dac27ad", "5de25c40cf3778451107dd2508e869536dac27ad", "冻结引用", "上游基线"),
 ("ICR freeze", "research/integrated-cross-review @ 40b52ec33e75250cd5418921227ac16cc5849ec1", "40b52ec33e75250cd5418921227ac16cc5849ec1", "冻结引用", "OD/ICR-OD 记录来源"),
]
write_tsv(os.path.join(HERE, "source-manifest.tsv"), src_header, [dict(zip(src_header, s)) for s in sources])

# ---------- 8. verify.py run ----------
res = subprocess.run([sys.executable, os.path.join(HERE, "verify.py")], capture_output=True, text=True)
sys.stdout.write(res.stdout)
if res.returncode != 0:
    sys.stdout.write(res.stderr)
    sys.exit(1)
validation = json.loads(res.stdout)
validation["frozen_input_facts"] = facts
with open(os.path.join(HERE, "validation.json"), "w", encoding="utf-8") as f:
    json.dump(validation, f, ensure_ascii=False, indent=2)
    f.write("\n")
print(f"\nfacts: p2 82/82 match={facts['p2_decision_matches_p1']}/82, p3 delta {facts['p3_delta_matches_p1']}/20, "
      f"filter {ordinary}+{split}={facts['p3_filter_total']}/38, p2opt sha ok={facts['p2_optional_file_sha256']==facts['p2_optional_file_sha_expected']}")
if not (facts["p2_decision_matches_p1"] == 82 and facts["p3_delta_matches_p1"] == 20 and facts["p3_filter_total"] == 38
        and facts["p2_optional_file_sha256"] == facts["p2_optional_file_sha_expected"]):
    sys.exit(1)
