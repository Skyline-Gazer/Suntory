#!/usr/bin/env python3
"""P4-D residual handoff and GitHub reconciliation generator.

Frozen inputs are read from the repository object store at fixed SHAs; no other
worktree, no network, and no GitHub write is used. Every emitted row keeps the
original record ID, source and alias. Statuses are handoff states, never
closure: A/B/C binding errata stay PENDING_P4_RECONCILIATION.
"""
import csv
import hashlib
import io
import json
import os
import re
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get("P4D_REPO", "/home/ian/workspace/Suntory")

P1 = "a4d32fbb38ef3912e0ba699d801bb1c8aa32f225"
P2 = "b9f1d003f7cb9b44c2b26bace13abcc5592f423a"
P3 = "6185a544d21481a48a83f7d33ac9fec4012d0236"
BASE = "422cf31e7aa0b4d5dda851062f13c31a34928b59"
P4A = "07c263a98ae946a362e4173b0d7c3517c4811f41"
P4B = "d95bd0704225ad8d0d31b692d5af6e2b0a0b4aff"
P4C = "d9bb681d2eed125996055dd0db5d056a397333c5"

P1_EV = "docs/evidence/2026-11-30-scope-closeout-p1/"
P2_EV = "docs/evidence/2026-11-30-scope-closeout-p2/"
P3_EV = "docs/evidence/2026-11-30-scope-closeout-p3/"
P4A_EV = "docs/evidence/2026-11-30-scope-closeout-p4-a/"
P4B_EV = "docs/evidence/2026-11-30-scope-closeout-p4-b/"
P4C_EV = "docs/evidence/2026-11-30-scope-closeout-p4-c/"

ISSUES_IN_SCOPE = list(range(3, 10)) + list(range(15, 25))


def git_show(sha, path):
    out = subprocess.run(["git", "-C", REPO, "show", f"{sha}:{path}"],
                         check=True, capture_output=True)
    return out.stdout.decode("utf-8")


def read_frozen_tsv(sha, path):
    return list(csv.DictReader(io.StringIO(git_show(sha, path)), delimiter="\t"))


def write_tsv(name, header, rows):
    path = os.path.join(HERE, name)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter="\t", lineterminator="\n")
        w.writerow(header)
        for r in rows:
            w.writerow(["" if r.get(h) is None else str(r.get(h, "")).replace("\t", " ").replace("\n", " ") for h in header])
    return path


def one_line(value, limit=None):
    v = " ".join(str(value or "").split())
    return v if limit is None else v[:limit]


# ---------------------------------------------------------------- issue inventory
# Responsibility text is read from the actual issue bodies and comments captured
# in github/issues-metadata.jsonl and github/key-comments.md, not inferred from
# issue numbers.
ISSUES = {
    3: dict(
        responsibility="Owner 功能范围裁决台账（82 IDs、20 Delta、7 Research TODO）、Matrix v2 验收与残余治理；不实施。",
        p4d_role="P4-D 授权来源与残余索引的 Owner 决策锚点；P4-E 在此回报最终残余统计。",
        blocking_stage="Owner decision / P4-E handoff",
        owner_decision_required="NO（本轮仅回收已记录决定；任何新决定需 Owner）",
        closure_condition="P4-E 接受 P4-D 残余索引并完成 Issue/Project 同步；#3 仍 OPEN 直至 Trim SPEC/实施与验收完成。",
        unverified_evidence="无运行时/行为证据；82 ID 决策只覆盖功能分类。",
        proposed_project_action="NO_CHANGE", proposed_project_status="In Review", proposed_comment="YES"),
    4: dict(
        responsibility="上游 Issue/PR 采纳与后继核验；消费 P3/P4-C 的 184/557 重映射与 38 个 provisional candidates；不重跑全量审计。",
        p4d_role="承载 10 个 CuteLeaf/Firefly Issue + 2 PR 的定向核验与 #4 开放状态。",
        blocking_stage="after P4-C frozen remap + targeted verification + Owner authorization",
        owner_decision_required="YES（采纳/排除候选需 Owner，本轮不裁决）",
        closure_condition="定向核验完成、采纳/排除决定有证据、无未解释的 GAP/PARTIAL/UNKNOWN，并经独立复审。",
        unverified_evidence="12 个定向目标未运行验证；263 个 merged ancestry 未验证；557 PR 运行时等价 NOT_VERIFIED。",
        proposed_project_action="NO_CHANGE", proposed_project_status="Todo", proposed_comment="YES"),
    5: dict(
        responsibility="内容/配置/资产分离与单一 suntory-theme 包契约实现；消费 #15 契约、诊断/base path/npm 一致性/升级回滚/迁移/兼容矩阵/Starter 契约。",
        p4d_role="绝大多数实现类 residual 与 ICR-OD 的落地 Issue；P4-D 只登记不执行。",
        blocking_stage="after #15 contract approval + #3 trim scope + applicable authorizations",
        owner_decision_required="YES（配置形态、包契约、迁移策略）",
        closure_condition="干净 npm/pnpm 消费者构建、升级/回滚用户数据不变、诊断契约、base path 与 retained 功能验收全部有证据。",
        unverified_evidence="suntory-theme 包不存在；无包构建/安装/升级验证。",
        proposed_project_action="NO_CHANGE", proposed_project_status="Todo", proposed_comment="YES"),
    6: dict(
        responsibility="资产许可、来源与公开分发清理；工作树与 Git 历史、npm tarball 双重核查。",
        p4d_role="接收 remove/retained 资产处置与 P2-NEW-OD-03；不执行删除。",
        blocking_stage="before public distribution",
        owner_decision_required="YES（未清权资产的处置/披露）",
        closure_condition="保留资产许可与 provenance 有证据；未清权资产不进入公开仓库/npm tarball；历史暴露有处置记录。",
        unverified_evidence="本轮未做资产逐项复核；历史暴露未验证。",
        proposed_project_action="NO_CHANGE", proposed_project_status="In Progress", proposed_comment="NO"),
    7: dict(
        responsibility="工程清理、CI/测试、真实消费者验收；承载 RH/SEC 的验收与负向回归。",
        p4d_role="最大 residual 验收责任方；P4-D 把 106 条未关闭 residual 与 35 SEC 的验收入口归集于此。",
        blocking_stage="after implementation / removal",
        owner_decision_required="YES（验收标准与例外）",
        closure_condition="针对每个 residual 有修复或 removal + 负向回归证据；#15 R1–R11 验收通过；无 NOT_VERIFIED 冒充 PASS。",
        unverified_evidence="无 PoC、无真实消费者、无浏览器/CWV/安全扫描验收。",
        proposed_project_action="NO_CHANGE", proposed_project_status="In Progress", proposed_comment="YES"),
    8: dict(
        responsibility="发布就绪与独立 Owner 批准；tarball/许可/包名/干净安装/文档一致性。",
        p4d_role="接收 release 类 residual（RH-07/11/17、SEC-R11-07/12）与授权门。",
        blocking_stage="release gate",
        owner_decision_required="YES（发布/打 tag/publish 需单独批准）",
        closure_condition="发布证据、许可、文档/版本 SHA 一致、干净安装与回滚通过；独立 Owner 批准。",
        unverified_evidence="无任何发布或发布前验收执行。",
        proposed_project_action="NO_CHANGE", proposed_project_status="Todo", proposed_comment="YES"),
    9: dict(
        responsibility="Firefly-Docs 与 Suntory 产品范围/内容契约同步；每个 trim/采纳/实现批次配对 docs PR，覆盖全部支持语言。",
        p4d_role="Firefly-Docs 同步义务唯一承载 Issue；P4-D 只登记范围，不修改文档仓库。",
        blocking_stage="paired with each approved batch; final parity before #8",
        owner_decision_required="NO（执行需对应产品批次批准）",
        closure_condition="paired docs PR 合并、退役功能引用清除、保留功能/默认值准确、语言一致、docs build/link 通过；#7 与 #8 一致。",
        unverified_evidence="本轮未读取/修改 Firefly-Docs；文档构建与链接检查未执行。",
        proposed_project_action="NO_CHANGE", proposed_project_status="In Progress", proposed_comment="YES"),
    15: dict(
        responsibility="R1–R11 统一内容架构研究与契约提案；25 个 OD/ICR-OD 的裁决载体；Shared PoC/SPEC/Gate B 的输入。",
        p4d_role="E1/E2 与 17 个 ICR-OD 的契约归属；P4-D 绑定其 frozen research，不批准任何 OD。",
        blocking_stage="before SPEC / Gate B",
        owner_decision_required="YES（25 个 OD 全部 UNAPPROVED）",
        closure_condition="R1–R11 报告 + 统一 Content Contract SPEC + 隔离 PoC 证据 + Native Capability Matrix + Owner 裁决；#15 保持 OPEN。",
        unverified_evidence="Shared PoC 未授权；Integrated SPEC/Gate B 未批准；25 OD 未裁决。",
        proposed_project_action="NO_CHANGE", proposed_project_status="In Progress", proposed_comment="YES"),
    16: dict(
        responsibility="内容诊断契约：重复 slug 硬失败、未知 frontmatter key、缺失内容目录与合法空站区分。",
        p4d_role="RH-22 与 ICR-OD-04 的诊断实现/验收归属。",
        blocking_stage="after #15 diagnostic contract; before #5 acceptance",
        owner_decision_required="YES（ICR-OD-04 unknown-key 严重度）",
        closure_condition="三项诊断在 future suntory-theme packed consumer 上 npm+pnpm 均通过；合法空站 exit 0。",
        unverified_evidence="仅 VERIFIED_RUNTIME 于 Astro 7.4.13 fixtures；目标包不存在。",
        proposed_project_action="ADD", proposed_project_status="Todo", proposed_comment="NO"),
    17: dict(
        responsibility="部署 base path 契约：base/site 从配置或环境读取、内部 URL 全部 BASE_URL、GH Pages 模板。",
        p4d_role="RH-06/RH-15/RH-23 与 OD-08 的部署验收归属。",
        blocking_stage="after #5 config contract",
        owner_decision_required="YES（OD-08 robots /_astro/ 策略）",
        closure_condition="子路径构建/预览/真实托管通过；grep gate 无未加 base 的内部链接。",
        unverified_evidence="当前产品硬编码 base；未做子路径真实托管验证。",
        proposed_project_action="ADD", proposed_project_status="Todo", proposed_comment="NO"),
    18: dict(
        responsibility="npm/pnpm packed-consumer 一致性：npm 构建失败类、lockfile/sharp optional、install 脚本、engines 元数据。",
        p4d_role="RH-05/RH-21/RH-24/RH-33.5 的消费者一致性归属。",
        blocking_stage="after #5 package exists",
        owner_decision_required="NO（结论需 #24 执行与 #8 门禁）",
        closure_condition="npm 与 pnpm 同协议各跑一遍均通过；npm 失败=release blocker；npm ci 结论有环境限定。",
        unverified_evidence="目标包不存在；prior-art 证据不构成 Suntory 缺陷。",
        proposed_project_action="ADD", proposed_project_status="Todo", proposed_comment="NO"),
    19: dict(
        responsibility="升级/回滚与 semver/migration 契约：用户树 hash 不变、配置 schemaVersion、回滚路径。",
        p4d_role="RH-25 与 ICR-OD-01/03/12/13 的消费者契约归属。",
        blocking_stage="after #5 package exists",
        owner_decision_required="YES（semver 策略与迁移工具形态）",
        closure_condition="patch/minor/major 升级+回滚在 npm 与 pnpm 上用户树 hash 相等；配置跨版本可构建。",
        unverified_evidence="仅 prior-art shirones@0.1.6；目标包未验证。",
        proposed_project_action="ADD", proposed_project_status="Todo", proposed_comment="NO"),
    20: dict(
        responsibility="Firefly→suntory-theme 与 Hugo→suntory-theme 字段映射、URL 兼容与用户侧迁移脚本（文档交付）。",
        p4d_role="P2-NEW-OD-01/02 与 AUTH-07 的文档/迁移范围归属。",
        blocking_stage="after R1/R2/R5 contract + #5 implementation",
        owner_decision_required="YES（迁移策略：quarantine/explicit/decrypt）",
        closure_condition="样例 Firefly/Hugo 站点零 schema 错误迁移；URL 兼容或 redirect map 覆盖；文档可复核。",
        unverified_evidence="未执行迁移测试；迁移脚本不存在。",
        proposed_project_action="ADD", proposed_project_status="Todo", proposed_comment="NO"),
    21: dict(
        responsibility="版本兼容矩阵（Node/Astro/包/docs）与 engines-docs 一致性 CI 门。",
        p4d_role="release 类 residual 的治理门；不新增产品 OD。",
        blocking_stage="before release",
        owner_decision_required="NO（门禁标准可在 #5/#8 制定）",
        closure_condition="矩阵存在且 CI 校验；故意错配 engines 失败；starter 在文档 Node 底线通过 astro check。",
        unverified_evidence="矩阵与 CI 门未实现。",
        proposed_project_action="ADD", proposed_project_status="Todo", proposed_comment="NO"),
    22: dict(
        responsibility="包分发安全与信任边界：tarball 白名单、无 install 脚本、依赖类划分、secret/visibility 边界。",
        p4d_role="SEC-R11-07/08d/12b-d 与 RH-21/RH-33.5 的打包安全归属；SEC-R11-07 责任归属待 P4-E 确认。",
        blocking_stage="before public distribution",
        owner_decision_required="YES（依赖类与发布门禁）",
        closure_condition="tarball 逐项审计、无 install 脚本自动检查、依赖类审计、秘密边界负向测试通过。",
        unverified_evidence="目标包不存在；tarball 审计未执行。",
        proposed_project_action="ADD", proposed_project_status="Todo", proposed_comment="YES"),
    23: dict(
        responsibility="Starter/可选 init CLI 作者入口；单/多语言初始化路径。",
        p4d_role="ICR-OD-14 的形态裁决载体（starter vs init 均未批准）。",
        blocking_stage="after Owner decision ICR-OD-14",
        owner_decision_required="YES（ICR-OD-14）",
        closure_condition="协议 §A/§B 通过；首篇与首个翻译无需主题内部知识；npm/pnpm 一等公民。",
        unverified_evidence="Starter 与 init 均不存在。",
        proposed_project_action="ADD", proposed_project_status="Todo", proposed_comment="NO"),
    24: dict(
        responsibility="真实 suntory-theme 消费者验收协议（A–J，npm+pnpm 全矩阵），包存在后执行。",
        p4d_role="RH-05/RH-24/RH-33.5 的最终执行清单归属。",
        blocking_stage="after #5 package + starter",
        owner_decision_required="NO（执行需授权与包可用）",
        closure_condition="§A–§J 全协议通过；npm 路径必须实跑；升级/回滚用户树 hash 不变。",
        unverified_evidence="目标包、starter、config schema 均不存在。",
        proposed_project_action="ADD", proposed_project_status="Todo", proposed_comment="NO"),
}


def load_github():
    with open(os.path.join(HERE, "github", "issues-metadata.jsonl"), encoding="utf-8") as f:
        meta = {json.loads(line)["number"]: json.loads(line) for line in f if line.strip()}
    with open(os.path.join(HERE, "github", "project-items.tsv"), encoding="utf-8") as f:
        project = list(csv.DictReader(f, delimiter="\t"))
    with open(os.path.join(HERE, "github", "upstream-issues.jsonl"), encoding="utf-8") as f:
        up_issues = {json.loads(line)["number"]: json.loads(line) for line in f if line.strip()}
    with open(os.path.join(HERE, "github", "upstream-prs.jsonl"), encoding="utf-8") as f:
        up_prs = {json.loads(line)["number"]: json.loads(line) for line in f if line.strip()}
    return meta, project, up_issues, up_prs


META, PROJECT, UP_ISSUES, UP_PRS = load_github()
PROJECT_BY_NUM = {int(r["number"]): r for r in PROJECT if r["number"]}
for n in ISSUES:
    assert n in META, f"issue #{n} not captured"
    assert n in ISSUES, f"unregistered issue #{n}"
    ISSUES[n]["title"] = META[n]["title"]
    ISSUES[n]["state"] = META[n]["state"]
    ISSUES[n]["labels"] = "|".join(META[n]["labels"])


# ---------------------------------------------------------------- residuals
RESIDUALS = read_frozen_tsv(P2, P2_EV + "residual-handoff.tsv")
assert len(RESIDUALS) == 112, len(RESIDUALS)

SEC_TRACE = {r["sec_id"]: r for r in read_frozen_tsv(P4C, P4C_EV + "security-traceability-p4.tsv")}
assert len(SEC_TRACE) == 35

E12 = read_frozen_tsv(P2, P2_EV + "icr-e1-e2-residuals.tsv")
assert len(E12) == 16

DECISIONS = read_frozen_tsv(P4B, P4B_EV + "integrated-decision-register.tsv")
assert len(DECISIONS) == 33

TODO = read_frozen_tsv(P1, P1_EV + "research-todo-register.tsv")
assert len(TODO) == 7

DELTA = read_frozen_tsv(P4A, P4A_EV + "final-owner-delta.tsv")
P3_DELTA = read_frozen_tsv(P3, P3_EV + "upstream-scope-delta.tsv")
ALIAS_BY_FEATURE = {r["feature_id"]: r["historical_p3_delta_id"] for r in P3_DELTA}

DECISION_IDS = [r["decision_id"] for r in DECISIONS]
PRODUCT_ODS = [d for d in DECISION_IDS if d.startswith("OD-") or d.startswith("ICR-OD-")]
assert len(PRODUCT_ODS) == 25, PRODUCT_ODS

SEC_FEATURE = {r["sec_id"]: r["related_features"] for r in SEC_TRACE.values()}

# signal words used only to route a residual to the *recorded* owning issue; the
# issue body itself remains the authority.
OWNER_BASIS = {}
for n in ISSUES:
    OWNER_BASIS[n] = META[n]["title"]


def decisions_in(text):
    found = re.findall(r"\b(?:P2-NEW-OD-\d+|ICR-OD-\d+|OD-\d+)\b", text or "")
    return sorted(set(found))


def sec_flags(sec_id):
    t = SEC_TRACE.get(sec_id)
    if not t:
        return ""
    return (f"p2={t['p2_disposition']}; p4_evidence={t['p4_evidence_class']}; "
            f"p4_direct_defect={t['p4_direct_defect_count']}")


residual_rows = []
sec_rows = []
for r in RESIDUALS:
    rid = r["residual_id"]
    gates = [g.strip() for g in r["gate_mapping"].split(",") if g.strip()]
    decs = decisions_in(" ".join([r["p2_reason"], r["retained_obligation"], r["original_closure_condition"]]))
    owner = r["owning_issue"]
    mapping_flag = "VALID"
    historical_owner = owner
    if rid == "SEC-R11-07":
        # CDN SRI/pin is runtime/supply-chain acceptance (#7) as well as the
        # packaging trust boundary (#22). P2 recorded #22 only; P4-D proposes
        # #7 + #22 and leaves the decision to P4-E.
        owner = "#7, #22"
        mapping_flag = "REALIGNED_PENDING_P4E"
    status = r["status_after_p2"]
    if status == "OPEN_NOT_PASSED":
        p4d_status = "OPEN_NOT_VERIFIED"
    elif status == "SCOPE_REMOVED_NOT_PASSED":
        p4d_status = "OPEN_SCOPE_REMOVED_NOT_VERIFIED"
    elif status == "CLOSED_TEXT":
        p4d_status = "CLOSED_TEXT_HISTORICAL"
    else:
        p4d_status = "OPEN_NOT_VERIFIED"
    alias = []
    if re.fullmatch(r"OD-\d+", rid):
        alias.append(f"decision-register:{rid}")
    if rid.startswith("SEC-R11-"):
        alias.append("P3:security-traceability")
    if rid in {"E1", "E2", "E3", "E4", "E5", "E6", "E7", "E8", "E9"}:
        alias.append("matrix-v2-closeout-errata:" + rid)
    if rid.startswith("G3-U"):
        alias.append("g3:unknowns.csv")
    if rid in {"B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8"}:
        alias.append("matrix-v2-backlog:" + rid)
    row = dict(r)
    row.update({
        "p4d_class": r["class"],
        "p4d_current_status": p4d_status,
        "p4d_scope_effect": r["scope_effect"],
        "p4d_owner_issue": owner,
        "p4d_historical_owner_issue": historical_owner,
        "p4d_mapping_flag": mapping_flag,
        "p4d_owner_basis": "P2 owning_issue + issue body scope" if mapping_flag == "VALID" else "P2 owning_issue; proposed realignment",
        "p4d_blocking_stage": r["acceptance_phase"],
        "p4d_prerequisites": "; ".join(gates) if gates else "NONE_RECORDED",
        "p4d_owner_decision": ("; ".join(decs) + " (UNAPPROVED)") if decs else "NONE_IDENTIFIED",
        "p4d_closure_condition": r["original_closure_condition"],
        "p4d_unverified_evidence": f"source={r['evidence']}; runtime/security acceptance not executed in P4-D",
        "p4d_alias": "; ".join(alias),
        "p4d_silent_closure": "NO",
    })
    residual_rows.append(row)
    if r["class"] == "security":
        t = SEC_TRACE[rid]
        sec_rows.append({
            "sec_id": rid,
            "confirmation_status": t["confirmation_status"],
            "severity_note": t["severity_note"],
            "related_features": t["related_features"],
            "p2_disposition": t["p2_disposition"],
            "p2_reason": t["p2_reason"],
            "retained_obligation": t["retained_obligation"],
            "acceptance_phase": t["acceptance_phase"],
            "frozen_p3_direct_defect_count": t["p3_direct_defect_count"],
            "p4_direct_defect_count": t["p4_direct_defect_count"],
            "p4_evidence_class": t["p4_evidence_class"],
            "p4_relation_summary": t["p4_relation_summary"],
            "owning_issue": owner,
            "historical_owning_issue": historical_owner,
            "mapping_flag": mapping_flag,
            "p4d_status": "OPEN_NOT_VERIFIED" if r["status_after_p2"] == "OPEN_NOT_PASSED" else "OPEN_SCOPE_REMOVED_NOT_VERIFIED",
            "closure_condition": r["original_closure_condition"],
            "unverified_evidence": "fix or removal + negative regression not executed; 0 security PASS",
            "source": f"P2 residual-handoff.tsv; P4-C {P4C[:8]} security-traceability-p4.tsv",
        })

assert len(sec_rows) == 35, len(sec_rows)

# ---------------------------------------------------------------- E1/E2
E12_OWNER = {
    "E1-R01": "#15, #5", "E1-R02": "#15, #5", "E1-R03": "#15, #5", "E1-R04": "#15, #5",
    "E1-R05": "#15, #5", "E1-R06": "#15, #16, #5", "E1-R07": "#15, #5", "E1-R08": "#15, #5",
    "E2-R01": "#15, #5", "E2-R02": "#15, #5", "E2-R03": "#15, #5", "E2-R04": "#15, #5",
    "E2-R05": "#15, #5", "E2-R06": "#15, #7, #5", "E2-R07": "#15, #5", "E2-R08": "#15, #5",
}
e12_rows = []
for r in E12:
    decs = decisions_in(r["related_decision"])
    e12_rows.append({
        **r,
        "owner_issue": E12_OWNER[r["residual_id"]],
        "p4d_status": "OPEN_NOT_VERIFIED" if r["status"] != "REMOVAL_VERIFICATION_REQUIRED" else "OPEN_REMOVAL_VERIFICATION_REQUIRED",
        "owner_decision": ("; ".join(decs) + " (UNAPPROVED)") if decs else "NONE_IDENTIFIED",
        "unverified_evidence": "contract candidate or open residual; no SPEC/PoC execution in P4-D",
        "alias": r["icr_e"],
    })

# ---------------------------------------------------------------- decisions
DEC_OWNER = {
    "OD-01": "#5, #7, #22", "OD-02": "#3, #5, #8", "OD-03": "#3, #5", "OD-04": "#3, #5",
    "OD-05": "#5, #7, #8", "OD-06": "#7", "OD-07": "#9, #5", "OD-08": "#17",
    "ICR-OD-01": "#15, #5", "ICR-OD-02": "#15, #5", "ICR-OD-03": "#15, #5",
    "ICR-OD-04": "#15, #16, #5", "ICR-OD-05": "#15, #5", "ICR-OD-06": "#15, #5",
    "ICR-OD-07": "#15, #5", "ICR-OD-08": "#15, #5, #7", "ICR-OD-09": "#15, #5",
    "ICR-OD-10": "#15, #5, #7", "ICR-OD-11": "#7, #15", "ICR-OD-12": "#15, #5",
    "ICR-OD-13": "#15, #5", "ICR-OD-14": "#23, #5", "ICR-OD-15": "#15, #5",
    "ICR-OD-16": "#15, #5", "ICR-OD-17": "#15, #5",
    "P2-NEW-OD-01": "#5, #7", "P2-NEW-OD-02": "#5, #7", "P2-NEW-OD-03": "#6, #8",
    "P2-NEW-OD-04": "#5, #7", "P2-NEW-OD-05": "#7", "P2-NEW-OD-06": "#15",
    "P2-NEW-OD-07": "#3", "P2-NEW-OD-08": "#15, #5",
}
dec_rows = []
for r in DECISIONS:
    did = r["decision_id"]
    dec_rows.append({
        "decision_id": did,
        "register_origin": r["register_origin"],
        "record_class": r["record_class"],
        "counts_as_product_od": r["counts_as_product_od"],
        "question": r["question"],
        "decision_timing": r["decision_timing"],
        "blocking_class": r["blocking_class"],
        "blocks_poc_execution": r["blocks_poc_execution"],
        "blocks_individual_poc_acceptance": r["blocks_individual_poc_acceptance"],
        "blocks_spec_freeze": r["blocks_spec_freeze"],
        "blocks_gate_b": r["blocks_gate_b"],
        "blocks_release": r["blocks_release"],
        "blocked_gates": r["blocked_gates"],
        "related_original": r["related_original"],
        "merged_into": r["merged_into"],
        "owning_issue": DEC_OWNER[did],
        "p4d_status": "UNAPPROVED" if r["counts_as_product_od"] == "YES" else "UNAPPROVED_NOT_A_PRODUCT_DECISION",
        "owner_decision": "OWNER_REQUIRED",
        "closure_condition": "Owner 裁决 + 相应 SPEC/Gate B/Release 证据" if r["counts_as_product_od"] == "YES" else "按派生记录类型闭合；不得冒充产品 OD",
        "unverified_evidence": "no owner adjudication and no executed PoC/SPEC evidence in P4-D",
        "alias": ("merged_into:" + r["merged_into"]) if r["merged_into"] else "",
    })

assert len([r for r in dec_rows if r["counts_as_product_od"] == "YES"]) == 25

# ---------------------------------------------------------------- research TODO
TODO_OWNER = {
    "TRIM-TODO-01": "#3, #15, #5", "TRIM-TODO-02": "#3, #5, #7",
    "TRIM-TODO-03": "#3, #5", "TRIM-TODO-04": "#3, #5",
    "TRIM-TODO-05": "#3, #5", "TRIM-TODO-06": "#3, #5", "TRIM-TODO-07": "#3, #5",
}
todo_rows = []
for r in TODO:
    todo_rows.append({
        "todo_id": r["todo_id"],
        "status": "OPEN",
        "related_features": r["related_features"],
        "owner_requirement": r["owner_requirement"],
        "research_scope": r["research_scope"],
        "expected_evidence": r["expected_evidence"],
        "dependencies": r["dependencies"],
        "recommended_phase": r["recommended_phase"],
        "owner_issue": TODO_OWNER[r["todo_id"]],
        "owner_decision_gate": r["future_decision_gate"],
        "closure_condition": "研究证据 + Owner 决策；未批准前不改变默认/实现",
        "unverified_evidence": "not executed; P4-D only indexes the OPEN status",
        "source_ref": r["source_ref"],
        "p4d_status": "OPEN_NOT_EXECUTED",
    })

# ---------------------------------------------------------------- errata
P4_ERRATA = [
    # P4-E-P3 (P3 freeze binding errata, resolved by P4-C evidence)
    dict(errata_id="P4-E-P3-01", group="P3_FREEZE", source_comment="7279996046",
         source_ref="#4 7279996046 (P3 FREEZE WITH BINDING ERRATA)",
         requirement="generate-remapping.py 陈旧且与最终 TSV 不一致；需可复现的集成生成/变换，禁止从陈旧 generator 重生成。",
         owner_task="P4-C", abc_self_status="CLOSED_P4",
         abc_evidence="generate-p4c-transform.py + frozen-inputs/ + diff-frozen-vs-p4.tsv (398 cells) + double-run",
         blocking_stage="P4-E accepted input", related_residual_ids="",
         p4e_acceptance_condition="P4-E 复跑 transformation/validator，确认 frozen-input 字节一致、398 changed cells 与双跑 SHA 一致后记录 ACCEPTED。"),
    dict(errata_id="P4-E-P3-02", group="P3_FREEZE", source_comment="7279996046",
         source_ref="#4 7279996046 (P3 FREEZE WITH BINDING ERRATA)",
         requirement="downstream-filters ADOPTION_CANDIDATE 使用非字面枚举且漏掉 TRIM_RELATED retained 子集；需可执行过滤器。",
         owner_task="P4-C", abc_self_status="CLOSED_P4",
         abc_evidence="downstream-filters-p4.tsv + adoption-candidates-p4.tsv (36+2=38) + V-08..V-18",
         blocking_stage="P4-E accepted input", related_residual_ids="",
         p4e_acceptance_condition="P4-E 用实际行复算 38 候选（34 GAP + 4 PARTIAL）并确认候选≠采纳。"),
    dict(errata_id="P4-E-P3-03", group="P3_FREEZE", source_comment="7279996046",
         source_ref="#4 7279996046 / 7282289780 (P4-C freeze)",
         requirement="DIRECT_DEFECT_EVIDENCE 过度声明；需逐记录机制证据，70 条为暂计数。",
         owner_task="P4-C", abc_self_status="CLOSED_P4",
         abc_evidence="security-evidence-reconciliation.tsv (107 edges/70 records -> 1 retained) + security-traceability-p4.tsv",
         blocking_stage="P4-E accepted input", related_residual_ids="SEC-R11-08e; SEC-R11-01; SEC-R11-02; SEC-R11-06; SEC-R11-11",
         p4e_acceptance_condition="P4-E 确认 1 条保留边、106 条降级、35 SEC 原始状态字节不变。"),
    # E-P4A
    dict(errata_id="E-P4A-01", group="P4A", source_comment="7279694960",
         source_ref="#3 7279694960 (P1 freeze); 7278941455/7278980002",
         requirement="P1 把 P3 表述为 UI/UX/视觉/absence 验收阶段；P3 职责仅为上游范围重映射。",
         owner_task="P4-A", abc_self_status="RESOLVED_IN_P4A",
         abc_evidence="final-owner-delta.tsv downstream_scope / integrated-trim-impact.tsv p4_unified_note",
         blocking_stage="下游实现验收", related_residual_ids="",
         p4e_acceptance_condition="P4-E 确认统一措辞进入最终派生输出，冻结 P1 原文不改写。"),
    dict(errata_id="E-P4A-02", group="P4A", source_comment="7279694960",
         source_ref="#3 7279694960; P3 D7",
         requirement="F-44 历史 SEC-06 关联被误当作 SEC-R11-06；后者仅适用 Memos F-48/F-70。",
         owner_task="P4-A", abc_self_status="RESOLVED_IN_P4A",
         abc_evidence="removal-shared-dependency-register.tsv F-48; final-feature-scope.tsv F-44/F-57",
         blocking_stage="下游安全执行", related_residual_ids="SEC-R11-06; SEC-R11-11",
         p4e_acceptance_condition="P4-E 确认 SEC-R11-06 只绑定 F-48/F-70，F-44/F-57 为 KEEP/provider none。"),
    dict(errata_id="E-P4A-03", group="P4A", source_comment="7279694960",
         source_ref="#3 7279694960; #15 7279776008 item 2",
         requirement="F-55 激活模式跨任务差异（site-config vs content-driven）。",
         owner_task="P4-A", abc_self_status="RESOLVED_IN_P4A(shape OPEN)",
         abc_evidence="optional-activation-register.tsv F-55; final-owner-delta.tsv D-12",
         blocking_stage="P2-NEW-OD-04 未批准；下游 SPEC", related_residual_ids="SEC-R11-02",
         p4e_acceptance_condition="P4-E 确认两种配置形态均未批准、默认关、两态验收、SEC-R11-02 启用前门禁。"),
    dict(errata_id="E-P4A-04", group="P4A", source_comment="7279776008",
         source_ref="#15 7279776008 item 1",
         requirement="Q-PKG 通用 gate_prerequisite 仍列 AUTH-04，与 C2-only-SP-08 矛盾。",
         owner_task="P4-A", abc_self_status="RECORDED_RULE",
         abc_evidence="A report §6; P4-B P4B-T01 rewrote Q-PKG row",
         blocking_stage="执行计划调和", related_residual_ids="",
         p4e_acceptance_condition="P4-E 确认 B 的 Q-PKG C1-only 行与 A 规则一致；授权/制品可用性分离。"),
    dict(errata_id="E-P4A-05", group="P4A", source_comment="7279776008",
         source_ref="#15 7279776008 item 1",
         requirement="E44/E45 SP-02/SP-10 → ICR-OD-05-EVIDENCE 是候选探针，不是最终 PASS。",
         owner_task="P4-A / P4-B", abc_self_status="RECORDED_RULE",
         abc_evidence="A report §6; P4-B P4B-T04 probe→evidence→decision→acceptance chain",
         blocking_stage="执行计划调和", related_residual_ids="E1-R01; E1-R07; E2-R03",
         p4e_acceptance_condition="P4-E 确认执行/证据节点与最终验收节点分离且无回边。"),
    dict(errata_id="E-P4A-06", group="P4A", source_comment="7279776008",
         source_ref="#15 7279776008 item 2",
         requirement="SEC-R11-11 旧措辞 'Analytics/comments remain OPTIONAL' 与 Owner KEEP 冲突。",
         owner_task="P4-A", abc_self_status="RESOLVED_IN_P4A",
         abc_evidence="final-feature-scope.tsv F-44/F-57/F-71 p4_unified_note; P4-B P4B-T12",
         blocking_stage="下游 SPEC/实现验收", related_residual_ids="SEC-R11-11",
         p4e_acceptance_condition="P4-E 确认派生措辞为 F-44/F-57 KEEP(provider none)、F-71 OPTIONAL，零额外负担保留。"),
    dict(errata_id="E-P4A-07", group="P4A", source_comment="7279996046",
         source_ref="#4 7279996046 (P4-E-P3-01)",
         requirement="P3 陈旧 generator 逻辑。", owner_task="P4-A -> P4-C",
         abc_self_status="PENDING_P4_C", abc_evidence="A scope-only generation; C transform",
         blocking_stage="P4-C", related_residual_ids="",
         p4e_acceptance_condition="alias of P4-E-P3-01; 以 C 被接受的证据为准。",
         alias_of="P4-E-P3-01", counted_unique="N"),
    dict(errata_id="E-P4A-08", group="P4A", source_comment="7279996046",
         source_ref="#4 7279996046 (P4-E-P3-02)",
         requirement="P3 ADOPTION_CANDIDATE 可执行过滤器。", owner_task="P4-A -> P4-C",
         abc_self_status="CROSS_CHECK_ONLY", abc_evidence="36+2=38 cross-check only",
         blocking_stage="P4-C", related_residual_ids="",
         p4e_acceptance_condition="alias of P4-E-P3-02; 以 C 被接受的证据为准。",
         alias_of="P4-E-P3-02", counted_unique="N"),
    dict(errata_id="E-P4A-09", group="P4A", source_comment="7279996046",
         source_ref="#4 7279996046 (P4-E-P3-03)",
         requirement="P3 direct-defect 过度声明。", owner_task="P4-A -> P4-C",
         abc_self_status="OPEN_TARGETED_REVISION", abc_evidence="superseded by C-F1 adjudication",
         blocking_stage="P4-C", related_residual_ids="SEC-R11-11; SEC-R11-06",
         p4e_acceptance_condition="alias of P4-E-P3-03; 以 C-F1 被接受的证据为准。",
         alias_of="P4-E-P3-03", counted_unique="N"),
    dict(errata_id="E-P4A-10", group="P4A", source_comment="7279776008",
         source_ref="#15 7279776008 item 3; #3 7273847004",
         requirement="112 residual 处置 ≠ 关闭；SEC/OD 均未关闭/批准。",
         owner_task="P4-A (持续约束)", abc_self_status="RECORDED",
         abc_evidence="A report §7", blocking_stage="下游全阶段",
         related_residual_ids="ALL_112",
         p4e_acceptance_condition="P4-E 确认派生状态中无任何 SEC/OD/RH 被标记 CLOSED/PASS。"),
    # P4-B
    dict(errata_id="P4B-T01", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 1; 7279588657 P2-D1",
         requirement="Q-PKG 通用 readiness 仅依赖 C1；C2/AUTH-04 仅阻断 SP-08。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="shared-poc-register Q-PKG row; dependency C2-AVAIL→SP-08-START",
         blocking_stage="P4-E accepted input", related_residual_ids="",
         p4e_acceptance_condition="P4-E 用组合图复核 C2 仅连 SP-08、AUTH-04 不进通用 start。"),
    dict(errata_id="P4B-T02", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 1",
         requirement="分离 authorization / artifact availability / experiment start / candidate evidence / decision / gate acceptance / overall / SPEC / Gate B / Release。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="dependency-nodes.tsv 11 node classes", blocking_stage="P4-E accepted input",
         related_residual_ids="", p4e_acceptance_condition="P4-E 复核节点类与 AUTH-01 入度 0。"),
    dict(errata_id="P4B-T03", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 1",
         requirement="AUTH-05/06/07/08 前置完整建模。", owner_task="P4-B",
         abc_self_status="ACCEPTED_AND_INTEGRATED", abc_evidence="integrated-authorization-ledger prerequisites",
         blocking_stage="P4-E accepted input", related_residual_ids="",
         p4e_acceptance_condition="P4-E 复核四条授权前置与台账一致。"),
    dict(errata_id="P4B-T04", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 1 (E44/E45)",
         requirement="SP-02/SP-10 probe 先于 ICR-OD-05，最终 acceptance 后于裁决，无循环。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="probe→ICR-OD-05-EVIDENCE→DECIDED→acceptance; C-OD05-ORDER/C-NO-BACK-PATH",
         blocking_stage="P4-E accepted input", related_residual_ids="",
         p4e_acceptance_condition="P4-E 复核无 acceptance→decision 回边。"),
    dict(errata_id="P4B-T05", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 items 1,4",
         requirement="SP-07-BASE/INCR 分离；INCR 证据先于 ICR-OD-08；C3 独立授权；Swup 候选；OD-10 OPEN。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="C-INCR-ORDER/C-OD10-OPEN", blocking_stage="P4-E accepted input",
         related_residual_ids="", p4e_acceptance_condition="P4-E 复核 INCR 与 C3 不被并入最小门。"),
    dict(errata_id="P4B-T06", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 1",
         requirement="Q-SP 独立于 Q-PKG；OD-01/ICR-OD-11/Q-SP 只阻断安全验收。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="C-QSP-INDEP/C-SEC-BINDING", blocking_stage="P4-E accepted input",
         related_residual_ids="SEC-R11-16", p4e_acceptance_condition="P4-E 复核 Q-SP 祖先无 Q-PKG/C0-C3。"),
    dict(errata_id="P4B-T07", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 1",
         requirement="安全子门禁失败必须阻断 SP-10/SP-12 与 overall PoC。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="C-SEC-GATE-BLOCK/C-OVERALL-COMPLETE", blocking_stage="P4-E accepted input",
         related_residual_ids="SEC-R11-01; SEC-R11-06; SEC-R11-13; SEC-R11-15",
         p4e_acceptance_condition="P4-E 复核 overall 含全部 12 门禁。"),
    dict(errata_id="P4B-T08", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 1",
         requirement="G-P11-44 保持发布后 smoke。", owner_task="P4-B",
         abc_self_status="ACCEPTED_AND_INTEGRATED", abc_evidence="RELEASE→G-P11-44 sink",
         blocking_stage="P4-E accepted input", related_residual_ids="",
         p4e_acceptance_condition="P4-E 复核其为汇点、无入发布路径。"),
    dict(errata_id="P4B-T09", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 1",
         requirement="跨授权/决策/门禁/台账组合验证，不得靠删依赖消环。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="validate.py C-XREG-*/C-NO-DROPPED-DEP", blocking_stage="P4-E accepted input",
         related_residual_ids="", p4e_acceptance_condition="P4-E 复核 84 条 P2 边均有整合路径。"),
    dict(errata_id="P4B-T10", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 3",
         requirement="G-P11-21/66b legacy fail-closed 必做；66a 与完整迁移可延期；不批准 decrypt。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="integrated-security-gate notes 21/66a/66b/60-65", blocking_stage="P4-E accepted input",
         related_residual_ids="SEC-R11-01; SEC-R11-03; SEC-R11-06; SEC-R11-13; SEC-R11-14b; SEC-R11-14c; SEC-R11-15",
         p4e_acceptance_condition="P4-E 复核无 legacy decrypt 授权、AUTH-07 DEFERRED。"),
    dict(errata_id="P4B-T11", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 3",
         requirement="合成 legacy fixtures、公开出口/资产/tarball/日志/cache/stale 负向验证保留。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="Q-FIXTURE-AVAIL feeds all starts + security subgates", blocking_stage="P4-E accepted input",
         related_residual_ids="SEC-R11-01; SEC-R11-03; SEC-R11-13; SEC-R11-14b; SEC-R11-14c; SEC-R11-15",
         p4e_acceptance_condition="P4-E 确认 mandatory 负向断言仍绑定到阻断门。"),
    dict(errata_id="P4B-T12", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 2",
         requirement="修正 SEC-R11-06/07/11 派生措辞；保留 SEC-R11-16 scanner qualification。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="C-SEC-WORDING/C-SCANNER-QUAL", blocking_stage="P4-E accepted input",
         related_residual_ids="SEC-R11-06; SEC-R11-07; SEC-R11-11; SEC-R11-16",
         p4e_acceptance_condition="P4-E 确认派生措辞与 #3 Owner 决定一致，冻结记录未改写。"),
    dict(errata_id="P4B-T13", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 2 (F-55)",
         requirement="F-55 默认关、两态验收、SEC-R11-02 启用前门禁；配置形态 OPEN。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="C-F55-RECONCILED", blocking_stage="P4-E accepted input",
         related_residual_ids="SEC-R11-02",
         p4e_acceptance_condition="P4-E 确认两候选均未批准、默认关与两态验收保留。"),
    dict(errata_id="P4B-T14", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 preamble",
         requirement="钉住 frozen SHAs 与不变量（39/40, 25/8, 112/16, 35, 50, 16, 8, 0 PASS）。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_VERIFIED",
         abc_evidence="source-manifest.tsv + C-INV-01..10", blocking_stage="P4-E accepted input",
         related_residual_ids="ALL_112",
         p4e_acceptance_condition="P4-E 复算全部不变量并与本索引一致。"),
    dict(errata_id="P4B-T15", group="P4B", source_comment="7279776008",
         source_ref="#15 7279776008 item 4",
         requirement="阻断清单原样前推（AUTH-01..06/08 NOT_AUTHORIZED；AUTH-07 DEFERRED 等）。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="C-BLOCKERS", blocking_stage="P4-E accepted input",
         related_residual_ids="ALL_112",
         p4e_acceptance_condition="P4-E 确认阻断清单未被放宽。"),
    dict(errata_id="P4B-MC-01", group="P4B", source_comment="7281085496",
         source_ref="#15 7281085496 B-F1",
         requirement="blocked_gates / blocks_individual_poc_acceptance 必须成为可执行依赖边或验收谓词；聚合满足全部成员条件。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="28 decision nodes; 46 pairs (44 direct + 2 predicates); C-MUT-01..16",
         blocking_stage="P4-E accepted input", related_residual_ids="",
         p4e_acceptance_condition="P4-E 用 46 对清单复核并区分候选取证/最终验收。"),
    dict(errata_id="P4B-MC-02", group="P4B", source_comment="7281085496",
         source_ref="#15 7281085496 B-F2",
         requirement="F-55 配置形态 OPEN，不得把 site-config 当最终形态。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_INTEGRATED",
         abc_evidence="P4B-T13 rewritten; C-F55-RECONCILED", blocking_stage="P4-E accepted input",
         related_residual_ids="SEC-R11-02",
         p4e_acceptance_condition="P4-E 确认输出中无已批准配置形态。"),
    dict(errata_id="P4B-MC-03", group="P4B", source_comment="7281085496",
         source_ref="#15 7281085496 B-F3",
         requirement="精确计数 24 REQUIRED_SECURITY / 7 ARCH / 2 DEFERRED / 1 REMOVAL / 6 N/A（40 处置）。",
         owner_task="P4-B", abc_self_status="ACCEPTED_AND_VERIFIED",
         abc_evidence="C-INV-GATE-APPLICABILITY; earlier 25 was a reporting error",
         blocking_stage="P4-E accepted input", related_residual_ids="",
         p4e_acceptance_condition="P4-E 复算 24/7/2/1/6 且不改 disposition。"),
    dict(errata_id="P4-C-F1", group="P4C", source_comment="7281938547",
         source_ref="#4 7281938547 C-F1",
         requirement="仅重审 15 条残留 direct-defect 边；无直接机制证据者降级，不设最低保留数。",
         owner_task="P4-C", abc_self_status="ACCEPTED_AND_VERIFIED",
         abc_evidence="107 edges/70 records adjudicated; 1 retained (#86/SEC-R11-08e); 106 downgraded",
         blocking_stage="P4-E accepted input", related_residual_ids="SEC-R11-08e; SEC-R11-11; SEC-R11-06; SEC-R11-01; SEC-R11-02",
         p4e_acceptance_condition="P4-E 复核 1/106 分流与 35 SEC 原始字段不变。"),
    # P4-E integration errata from A/B/C freeze comments
    dict(errata_id="E-INT-01", group="P4E_INTEGRATION", source_comment="7281888748",
         source_ref="#3 7281888748 (A freeze)",
         requirement="F-37 激活说明仍引用 ICR-OD-17（identity/storage）；应改挂 P2-NEW-OD-04。",
         owner_task="P4-E", abc_self_status="OPEN", abc_evidence="A optional register F-37",
         blocking_stage="P4-E final output", related_residual_ids="",
         p4e_acceptance_condition="P4-E 派生输出中 F-37 指向 P2-NEW-OD-04，配置机制未批准。"),
    dict(errata_id="E-INT-02", group="P4E_INTEGRATION", source_comment="7281888748",
         source_ref="#3 7281888748 (A freeze)",
         requirement="shared_cost 仍重复继承的独占成本（F-05/F-55/F-71）；需区分共享足迹与独占增量，成本 NOT_MEASURED。",
         owner_task="P4-E", abc_self_status="OPEN", abc_evidence="A optional register shared_cost",
         blocking_stage="P4-E final output", related_residual_ids="",
         p4e_acceptance_condition="P4-E 归一化派生成本字段并保留 NOT_MEASURED，不声称零成本。"),
    dict(errata_id="E-INT-03", group="P4E_INTEGRATION", source_comment="7281888748",
         source_ref="#3 7281888748 (A freeze)",
         requirement="E-P4A-04/05 指向 B，E-P4A-07/08/09 指向 C；不得仅凭 A 报告关闭。",
         owner_task="P4-E", abc_self_status="OPEN", abc_evidence="A errata cross-refs",
         blocking_stage="P4-E final output", related_residual_ids="",
         p4e_acceptance_condition="P4-E 以 B/C 实际被接受证据裁决，而不是 A 的转述。"),
    dict(errata_id="E-INT-04", group="P4E_INTEGRATION", source_comment="7281840741",
         source_ref="#15 7281840741 (B freeze)",
         requirement="P4-B 报告/MC-01 称 29 relationships / 27 direct edges；实际为 46 pairs（44 direct + 2 predicates）。",
         owner_task="P4-E", abc_self_status="OPEN", abc_evidence="B freeze erratum",
         blocking_stage="P4-E final output", related_residual_ids="",
         p4e_acceptance_condition="P4-E 派生统计改为 46 对，并说明图结构≠已执行验收。"),
    dict(errata_id="E-INT-05", group="P4E_INTEGRATION", source_comment="7281840741",
         source_ref="#15 7281840741 (B freeze)",
         requirement="图前置/聚合并未证明实际接受；AUTH-08 需真实正负证据；不得把 TRIM-TODO 引用升级为强制研究门。",
         owner_task="P4-E", abc_self_status="OPEN", abc_evidence="B freeze erratum",
         blocking_stage="P4-E final output", related_residual_ids="",
         p4e_acceptance_condition="P4-E 保留 SEC-FIX regression 门，禁止把 TODO 引用写成 mandatory gate。"),
    dict(errata_id="E-INT-06", group="P4E_INTEGRATION", source_comment="7282289780",
         source_ref="#4 7282289780 (C freeze)",
         requirement="C generator 以未分型 upstream_number 建索引；统计缺 type；validator 自比较与 V21 子集断言。",
         owner_task="P4-E", abc_self_status="OPEN", abc_evidence="C freeze robustness erratum",
         blocking_stage="P4-E final output", related_residual_ids="",
         p4e_acceptance_condition="P4-E 使用 (record_type,number) 键、长度唯一性与精确三元组相等。"),
    dict(errata_id="E-INT-07", group="P4E_INTEGRATION", source_comment="7282289780",
         source_ref="#4 7282289780 (C freeze)",
         requirement="携带最终 P2 ledger 差异（7 条 legacy fixture p2_reason）、旧 authoritative_source 引用、SEC-R11-11 历史措辞、F-55 形态 OPEN。",
         owner_task="P4-E", abc_self_status="OPEN", abc_evidence="C provenance reconciliation",
         blocking_stage="P4-E final output", related_residual_ids="SEC-R11-01; SEC-R11-03; SEC-R11-06; SEC-R11-13; SEC-R11-14b; SEC-R11-14c; SEC-R11-15",
         p4e_acceptance_condition="P4-E 区分历史字段与当前集成权威，并绑定 P2 b9f1d003。"),
]
assert len(P4_ERRATA) == 39, len(P4_ERRATA)
for e in P4_ERRATA:
    e.setdefault("alias_of", "")
    e.setdefault("counted_unique", "Y")
    e["p4d_status"] = "PENDING_P4_RECONCILIATION"
    e["owner_decision"] = "NOT_A_PRODUCT_DECISION" if e["group"] == "P4E_INTEGRATION" else "DERIVED_ERRATA"

# ---------------------------------------------------------------- unified index
unified = []
for r in residual_rows:
    unified.append(dict(
        record_family="RESIDUAL",
        record_id=r["residual_id"],
        alias_ids=r["p4d_alias"],
        class_or_type=r["class"],
        source=r["source"],
        source_ref="#15 7279776008 (P2 freeze) / P2 residual-handoff.tsv",
        related_features=r["related_features"],
        owner_issue=r["p4d_owner_issue"],
        secondary_owner_issues="",
        current_status=r["p4d_current_status"],
        blocking_stage=r["p4d_blocking_stage"],
        prerequisites=r["p4d_prerequisites"],
        owner_decision=r["p4d_owner_decision"],
        closure_condition=r["p4d_closure_condition"],
        unverified_evidence=r["p4d_unverified_evidence"],
        counted_in_112="Y", counted_in_35_sec="Y" if r["class"] == "security" else "N",
        counted_in_od25="Y" if re.fullmatch(r"OD-\d+", r["residual_id"]) else "N",
        duplicate_of="",
        p4d_note="historical status preserved: " + r["status_after_p2"],
    ))
for r in e12_rows:
    unified.append(dict(
        record_family="ICR_E1E2", record_id=r["residual_id"], alias_ids=r["alias"],
        class_or_type=r["icr_e"], source=r["original_conflict"],
        source_ref="#15 7272847730 (ICR freeze); P2 icr-e1-e2-residuals.tsv",
        related_features="", owner_issue=r["owner_issue"], secondary_owner_issues="",
        current_status=r["p4d_status"], blocking_stage=r["blocking_stage"],
        prerequisites=r["related_decision"], owner_decision=r["owner_decision"],
        closure_condition=r["closure_condition"], unverified_evidence=r["unverified_evidence"],
        counted_in_112="N", counted_in_35_sec="N", counted_in_od25="N", duplicate_of="",
        p4d_note="frozen P2 status: " + r["status"],
    ))
for r in dec_rows:
    if r["counts_as_product_od"] == "YES" and re.fullmatch(r"OD-\d+", r["decision_id"]):
        continue  # already indexed as a residual record; alias only, no double count
    unified.append(dict(
        record_family="OWNER_DECISION" if r["counts_as_product_od"] == "YES" else "DERIVED_RECORD",
        record_id=r["decision_id"], alias_ids=r["alias"], class_or_type=r["record_class"],
        source=r["question"], source_ref="#15 ICR / P2 pre-poc-decision-register (P4-B integrated)",
        related_features="", owner_issue=r["owning_issue"], secondary_owner_issues="",
        current_status=r["p4d_status"], blocking_stage=r["blocking_class"],
        prerequisites=r["blocked_gates"], owner_decision=r["owner_decision"],
        closure_condition=r["closure_condition"], unverified_evidence=r["unverified_evidence"],
        counted_in_112="N", counted_in_35_sec="N",
        counted_in_od25="Y" if r["counts_as_product_od"] == "YES" else "N",
        duplicate_of="", p4d_note=r["decision_timing"],
    ))
for e in P4_ERRATA:
    unified.append(dict(
        record_family="P4_ERRATUM", record_id=e["errata_id"], alias_ids=e["alias_of"],
        class_or_type=e["group"], source=e["requirement"], source_ref=e["source_ref"],
        related_features="", owner_issue="#3" if e["group"] == "P4A" else ("#15" if e["group"] == "P4B" else ("#4" if e["group"] in ("P3_FREEZE", "P4C") else "P4-E")),
        secondary_owner_issues=e["owner_task"],
        current_status=e["p4d_status"], blocking_stage=e["blocking_stage"],
        prerequisites=e["source_comment"], owner_decision=e["owner_decision"],
        closure_condition=e["p4e_acceptance_condition"], unverified_evidence="P4-E reconciliation not executed; A/B/C evidence recorded only",
        counted_in_112="N", counted_in_35_sec="N", counted_in_od25="N",
        duplicate_of=e["alias_of"], p4d_note="ABC self-status: " + e["abc_self_status"] + "; evidence: " + e["abc_evidence"],
    ))

# uniqueness: exactly one row per record_id; the three A/C aliases are distinct
# rows whose duplicate_of points at the canonical P3 erratum.
ids = [r["record_id"] for r in unified]
assert len(ids) == len(set(ids)), "duplicate record_id in unified index"
assert len([i for i in ids if i.startswith("RH-")]) == 34
assert len([i for i in ids if i.startswith("SEC-R11-")]) == 35
assert len([r for r in unified if r["counted_in_112"] == "Y"]) == 112
assert len([r for r in unified if r["record_family"] == "ICR_E1E2"]) == 16
assert len(set(ids) & set(PRODUCT_ODS)) == 25
assert len([r for r in unified if r["record_family"] == "P4_ERRATUM"]) == 39
assert len([r for r in unified if r["record_family"] == "DERIVED_RECORD"]) == 8

# ---------------------------------------------------------------- issue register
def owned_residual_ids(n, include_all=True):
    out = []
    for r in RESIDUALS:
        raw = r["owning_issue"]
        if raw == "all":
            if include_all:
                out.append(r["residual_id"])
            continue
        nums = {x.strip() for x in raw.replace("，", ",").split(",") if x.strip()}
        if f"#{n}" in nums:
            out.append(r["residual_id"])
    return out


issue_rows = []
for n in ISSUES:
    info = ISSUES[n]
    residual_ids = owned_residual_ids(n, include_all=False)
    governance_ids = [r["residual_id"] for r in RESIDUALS if r["owning_issue"] == "all"]
    sec_count = sum(1 for i in residual_ids if i.startswith("SEC-R11-"))
    od_ids = [d for d in DECISION_IDS if f"#{n}" in DEC_OWNER.get(d, "")]
    errata_ids = [e["errata_id"] for e in P4_ERRATA
                  if (e["group"] == "P4A" and n == 3) or (e["group"] == "P4B" and n == 15)
                  or (e["group"] in ("P3_FREEZE", "P4C") and n == 4)]
    proj = PROJECT_BY_NUM.get(n)
    issue_rows.append({
        "issue_number": n,
        "repository": "Skyline-Gazer/Suntory",
        "title": info["title"],
        "state": info["state"],
        "labels": info["labels"],
        "project_membership": "Y" if proj else "N",
        "project_status": proj["project_status"] if proj else "NOT_IN_PROJECT",
        "project_priority": proj["project_priority"] if proj else "NOT_IN_PROJECT",
        "real_responsibility": info["responsibility"],
        "p4d_role": info["p4d_role"],
        "owned_residual_ids": ";".join(residual_ids),
        "owned_residual_count": len(residual_ids),
        "governance_all_issue_records": ";".join(governance_ids),
        "owned_sec_count": sec_count,
        "owned_od_ids": ";".join(od_ids),
        "owned_errata_ids": ";".join(errata_ids),
        "blocking_stage": info["blocking_stage"],
        "owner_decision_required": info["owner_decision_required"],
        "closure_condition": info["closure_condition"],
        "unverified_evidence": info["unverified_evidence"],
        "proposed_project_action": info["proposed_project_action"],
        "proposed_project_status": info["proposed_project_status"],
        "proposed_comment": info["proposed_comment"],
        "source_readback": "gh api issue + comments; Project #19 GraphQL",
    })

# ---------------------------------------------------------------- project snapshot
project_rows = []
for r in PROJECT:
    item_kind = "ISSUE" if r["number"] else "DRAFT_ISSUE"
    project_rows.append({
        "snapshot_utc": "2026-11-30T15:30:00Z",
        "project_number": 19,
        "project_title": "Suntory",
        "item_kind": item_kind,
        "repository": r["repo"] or "Skyline-Gazer/Suntory",
        "number": r["number"],
        "title": r["title"],
        "state": r["state"] or "DRAFT",
        "project_membership": "Y",
        "project_status": r["project_status"],
        "project_priority": r["project_priority"],
        "p4d_note": "read-only GraphQL snapshot; no Project mutation executed",
    })
for n in ISSUES:
    if n in PROJECT_BY_NUM:
        continue
    project_rows.append({
        "snapshot_utc": "2026-11-30T15:30:00Z",
        "project_number": 19,
        "project_title": "Suntory",
        "item_kind": "ISSUE",
        "repository": "Skyline-Gazer/Suntory",
        "number": n,
        "title": ISSUES[n]["title"],
        "state": ISSUES[n]["state"],
        "project_membership": "N",
        "project_status": "NOT_IN_PROJECT",
        "project_priority": "NOT_IN_PROJECT",
        "p4d_note": "in scope but absent from Project #19 item list; P4-E proposal: add as Todo",
    })

# ---------------------------------------------------------------- upstream targets
UPSTREAM_CLASS = {
    654: "REFERENCE_ONLY;TARGETED_VERIFICATION", 649: "SECURITY_REMEDIATION;REMOVAL_VERIFICATION;REFERENCE_ONLY;TARGETED_VERIFICATION",
    615: "TARGETED_VERIFICATION", 581: "TARGETED_VERIFICATION", 471: "TARGETED_VERIFICATION",
    378: "REFERENCE_ONLY;TARGETED_VERIFICATION", 208: "TARGETED_VERIFICATION",
    131: "OPTIONAL_GATED;TARGETED_VERIFICATION", 91: "REFERENCE_ONLY;TARGETED_VERIFICATION",
    77: "REFERENCE_ONLY;TARGETED_VERIFICATION",
}
upstream_rows = []
for n, cls in UPSTREAM_CLASS.items():
    d = UP_ISSUES[n]
    upstream_rows.append({
        "target_key": f"CuteLeaf/Firefly#{n}",
        "repository": "CuteLeaf/Firefly",
        "record_type": "ISSUE",
        "number": n,
        "title": d["title"],
        "upstream_state": d["state"],
        "closed_at": d.get("closed_at") or "",
        "p3_screen": cls,
        "owner_issue": "#4",
        "p4d_status": "NOT_VERIFIED",
        "closure_condition": "定向核验实际行为/机制并给出采纳、等价、排除或保留未知的结论；上游 closed 不等于本产品已修复。",
        "unverified_evidence": "no targeted runtime/diff verification executed in P4-D",
        "source": "gh api CuteLeaf/Firefly issue + P3 upstream-issue-scope-remapping.tsv",
    })
for n, d in UP_PRS.items():
    upstream_rows.append({
        "target_key": f"CuteLeaf/Firefly#{n}",
        "repository": "CuteLeaf/Firefly",
        "record_type": "PR",
        "number": n,
        "title": d["title"],
        "upstream_state": d["state"] + ("/MERGED" if d.get("merged_at") else "/CLOSED_UNMERGED"),
        "closed_at": d.get("closed_at") or "",
        "p3_screen": "TARGETED_VERIFICATION",
        "owner_issue": "#4",
        "p4d_status": "NOT_VERIFIED",
        "closure_condition": "定向核验实际 diff/行为；无 artifact 记录 ≠ 代码不存在；不作为默认采纳。",
        "unverified_evidence": "PR #393 body empty; PR #25 body empty; no diff/runtime verification in P4-D",
        "source": "gh api CuteLeaf/Firefly pull + P3 upstream-pr-scope-remapping.tsv",
    })
assert len(upstream_rows) == 12

# ---------------------------------------------------------------- stages / auth
STAGES = [
    dict(stage="P4-E reconciliation", prerequisite="P4-A 07c263a9; P4-B d95bd070; P4-C d9bb681d; P4-D this delivery",
         authorization="NONE (docs-only)", required_decisions="P4-E accepts 36 unique errata + 1 realignment proposal",
         evidence_gate="P4-D validator PASS + independent review", status="READY_FOR_REVIEW"),
    dict(stage="Integrated Content Contract SPEC", prerequisite="25 OD/ICR-OD applicable decisions; 16 E1/E2 contract rows; ICR freeze",
         authorization="Owner decision approval", required_decisions="19 PRE_SPEC + 3 POC_DEPENDENT (+2 scope-removed, 1 deferred)",
         evidence_gate="SPEC approved + Gate B", status="BLOCKED"),
    dict(stage="Minimum Shared PoC", prerequisite="AUTH-01 + Q-FIXTURE-AVAIL + Q-PKG/C1 (C2 only for SP-08)",
         authorization="AUTH-01 NOT_AUTHORIZED", required_decisions="OD-01 + ICR-OD-11 for security subgates only",
         evidence_gate="12 gate acceptances + security subgates + overall", status="NOT_AUTHORIZED"),
    dict(stage="SP-07-INCR experiment", prerequisite="SP-07-BASE accepted; AUTH-05",
         authorization="AUTH-05 NOT_AUTHORIZED", required_decisions="ICR-OD-08 after evidence",
         evidence_gate="300-post/nine-class/L1-L3 evidence", status="NOT_AUTHORIZED"),
    dict(stage="C3 four-router comparison", prerequisite="AUTH-06; C1 availability",
         authorization="AUTH-06 NOT_AUTHORIZED", required_decisions="ICR-OD-10 after evidence",
         evidence_gate="C3 executed + decision", status="NOT_AUTHORIZED"),
    dict(stage="Legacy migration tooling", prerequisite="Basic fail-closed policy P2-NEW-OD-01/02 approved",
         authorization="AUTH-07 DEFERRED", required_decisions="P2-NEW-OD-01/02",
         evidence_gate="migration tool + author confirmation + no auto-public", status="DEFERRED"),
    dict(stage="Security remediation execution", prerequisite="OD-01 + ICR-OD-11 decisions; AUTH-08",
         authorization="AUTH-08 NOT_AUTHORIZED", required_decisions="OD-01; ICR-OD-11",
         evidence_gate="SEC-FIX-EXECUTED -> regression -> subgate", status="NOT_AUTHORIZED"),
    dict(stage="Trim implementation", prerequisite="Owner scope + SPEC + Gate B + approved PLAN",
         authorization="NOT_AUTHORIZED", required_decisions="OD-03/07/ICR-OD-* applicable",
         evidence_gate="removal + retained acceptance", status="BLOCKED"),
    dict(stage="Upstream adoption (#4)", prerequisite="Targeted verification of 10 issues + 2 PRs; 38 provisional candidates",
         authorization="Owner adoption decision", required_decisions="none new; existing gates",
         evidence_gate="diff/runtime evidence + no duplicate upstream PR", status="BLOCKED"),
    dict(stage="Packaging / #5 implementation", prerequisite="#15 contract + #3 scope + SPEC/Gate B",
         authorization="NOT_AUTHORIZED", required_decisions="ICR-OD-01/05/12/13/14/17 etc.",
         evidence_gate="clean packed consumer npm+pnpm", status="BLOCKED"),
    dict(stage="Release (#8)", prerequisite="All retained acceptance; #6 licensing; #9 docs parity",
         authorization="Separate Owner approval", required_decisions="release decisions",
         evidence_gate="tarball/package/docs/hash + independent approval", status="BLOCKED"),
]
AUTH_ROWS = [
    ("AUTH-01", "Minimum PoC execution", "NOT_AUTHORIZED", "grants permission only; Q-FIXTURE/Q-PKG readiness separate"),
    ("AUTH-02", "C0 artifacts", "NOT_AUTHORIZED", "C0 is a minimum artifact, not acceptance"),
    ("AUTH-03", "C1 artifacts", "NOT_AUTHORIZED", "C1 availability gates general experiment start"),
    ("AUTH-04", "C2 artifacts", "NOT_AUTHORIZED", "C2 gates SP-08 only"),
    ("AUTH-05", "SP-07-INCR experiment", "NOT_AUTHORIZED", "requires SP-07-BASE accepted"),
    ("AUTH-06", "C3 router experiment", "NOT_AUTHORIZED", "independent of SP-09 execution"),
    ("AUTH-07", "Full migration tooling", "DEFERRED", "basic fail-closed policy remains mandatory"),
    ("AUTH-08", "Security fixes", "NOT_AUTHORIZED", "requires OD-01 + ICR-OD-11"),
]

# ---------------------------------------------------------------- docs sync scope
DOCS_ROWS = [
    ("DOCS-01", "#9", "每个 approved trim batch 的配对 docs PR", "退役 guides/nav/examples/screenshots/config keys；保留 KEEP/OPTIONAL 能力与默认值", "B1,B2,B3; E7,E8,E9", "OPEN"),
    ("DOCS-02", "#9", "全部支持语言，不只中文", "语言一致性检查；保留 attribution/license", "B1,B2,B3", "OPEN"),
    ("DOCS-03", "#9", "R7 LLM export 文档", "llms.txt/llms-full.txt/每页 Markdown mirror；locale 作用域", "ICR-OD-15 (deferred extras only)", "OPEN"),
    ("DOCS-04", "#9", "R8 多语言 sitemap/feed/SEO/GEO 文档", "canonical/hreflang/feed identity/visibility；无排名保证；GSC/Bing 验证", "RH-07,RH-17", "OPEN"),
    ("DOCS-05", "#9", "R9–R11 作者/消费者/安全文档", "init/new/translate/preview/validate/upgrade/rollback；隐私/加密限制；信任域", "RH-25; SEC-R11-10c,T1; OD-07", "OPEN"),
    ("DOCS-06", "#9", "迁移/升级文档", "Firefly→target / Hugo→target 字段映射；URL redirect map；legacy 限制", "SEC-R11-14b,14c; ICR-OD-01", "OPEN"),
    ("DOCS-07", "#9", "#7/#8 一致性", "#7 code/docs alignment; #8 docs 与产品版本/SHA 匹配", "RH-30; B4", "OPEN"),
    ("DOCS-08", "#9", "基线修正证据", "保留 22 处历史 drift 与 pre/post mapping；不 speculative 文档", "E1,E2,E3,E8,E9", "OPEN"),
]

# ---------------------------------------------------------------- source manifest
SOURCES = [
    ("P1", P1, "docs/analysis/2026-11-30-scope-closeout-p1.md + evidence", "#3 7279694960", "git object store"),
    ("P2", P2, "docs/analysis/2026-11-30-scope-closeout-p2.md + evidence", "#15 7279776008", "git object store"),
    ("P3", P3, "docs/analysis/2026-11-30-scope-closeout-p3.md + evidence", "#4 7279996046", "git object store"),
    ("BASE", BASE, "docs/analysis/2026-11-30-product-trim-decision.md", "#3 7273847004", "git object store"),
    ("P4-A", P4A, "docs/analysis/2026-11-30-scope-closeout-p4-a.md + evidence", "#3 7281888748", "git object store"),
    ("P4-B", P4B, "docs/analysis/2026-11-30-scope-closeout-p4-b.md + evidence", "#15 7281840741", "git object store"),
    ("P4-C", P4C, "docs/analysis/2026-11-30-scope-closeout-p4-c.md + evidence", "#4 7282289780", "git object store"),
    ("ICR", "40b52ec33e75250cd5418921227ac16cc5849ec1", "docs/analysis/2026-11-30-integrated-cross-review.md (frozen research)", "#15 7272847730", "git object store / #15 readback"),
    ("Matrix v2", "ed769139d4cd8145c45d95013df5711a51dae592", "docs/evidence/2026-11-29-g3-cross-audit/v2", "#3 7267208979", "git object store"),
    ("Brief", "a1732e98a7297c2903807ccafd874421dc34fd04", "docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md", "#15 body", "git object store"),
    ("Product baseline", "9df2a1a2ebe895c277ea267434476acff7758fd6", "product source", "P2/P3 provenance", "git object store"),
    ("Upstream", "5de25c40cf3778451107dd2508e869536dac27ad", "CuteLeaf/Firefly baseline", "#3 audit standard", "git object store"),
    ("Firefly-Docs", "f4559e6008040a86ca34981b2c1103dadffc9fb4", "pinned docs reference; not modified", "#15 body / #9", "external pinned reference"),
    ("GitHub issues", "17 issues", "github/issues-metadata.jsonl", "gh api", "read-only 2026-11-30"),
    ("GitHub comments", "129 comments", "github/comments-index.tsv + key-comments.md", "gh api", "read-only 2026-11-30"),
    ("Project 19", "PVT_kwDOEwGMMc4BtsUA", "github/project19-suntory.json + project-items.tsv", "GraphQL", "read-only 2026-11-30"),
    ("Upstream targets", "10 issues + 2 PRs", "github/upstream-issues.jsonl + upstream-prs.jsonl", "gh api", "read-only 2026-11-30"),
]

# ---------------------------------------------------------------- write TSVs
write_tsv("residual-handoff.tsv",
          list(RESIDUALS[0].keys()) + ["p4d_class", "p4d_current_status", "p4d_scope_effect",
                                       "p4d_owner_issue", "p4d_historical_owner_issue", "p4d_mapping_flag",
                                       "p4d_owner_basis", "p4d_blocking_stage", "p4d_prerequisites",
                                       "p4d_owner_decision", "p4d_closure_condition",
                                       "p4d_unverified_evidence", "p4d_alias", "p4d_silent_closure"],
          residual_rows)
write_tsv("security-traceability-p4d.tsv", list(sec_rows[0].keys()), sec_rows)
write_tsv("e1e2-register.tsv", ["residual_id", "icr_e", "original_conflict", "current_applicability",
                                "responsibility", "closure_condition", "blocking_stage", "related_decision",
                                "status", "owner_issue", "p4d_status", "owner_decision",
                                "unverified_evidence", "alias"], e12_rows)
write_tsv("decision-register-p4d.tsv", list(dec_rows[0].keys()), dec_rows)
write_tsv("research-todo-register.tsv", list(todo_rows[0].keys()), todo_rows)
write_tsv("issue-handoff-register.tsv", list(issue_rows[0].keys()), issue_rows)
write_tsv("project-state-snapshot.tsv", list(project_rows[0].keys()), project_rows)
write_tsv("integration-errata-register.tsv", ["errata_id", "group", "source_ref", "source_comment",
                                              "requirement", "owner_task", "abc_self_status", "abc_evidence",
                                              "p4d_status", "blocking_stage", "p4e_acceptance_condition",
                                              "owner_decision", "related_residual_ids", "alias_of",
                                              "counted_unique"], P4_ERRATA)
write_tsv("upstream-targeted-verification.tsv", list(upstream_rows[0].keys()), upstream_rows)
write_tsv("unified-residual-index.tsv", list(unified[0].keys()), unified)
write_tsv("stage-dependency-authorization.tsv", list(STAGES[0].keys()), STAGES)
write_tsv("authorization-ledger.tsv", ["authorization_id", "scope", "status", "note"],
          [dict(zip(["authorization_id", "scope", "status", "note"], a)) for a in AUTH_ROWS])
write_tsv("firefly-docs-sync-scope.tsv", ["doc_id", "owning_issue", "scope", "content_obligation",
                                          "related_residuals", "status"],
          [dict(zip(["doc_id", "owning_issue", "scope", "content_obligation",
                     "related_residuals", "status"], d)) for d in DOCS_ROWS])
write_tsv("source-manifest.tsv", ["source_id", "sha_or_ref", "path", "authority", "readback"],
          [dict(zip(["source_id", "sha_or_ref", "path", "authority", "readback"], s)) for s in SOURCES])

print("emitted")
