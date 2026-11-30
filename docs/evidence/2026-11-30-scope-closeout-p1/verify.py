#!/usr/bin/env python3
"""Independent verification for the P1 scope-closeout deliverables.

Reads the four TSVs, validation.json, SHA256SUMS, the report, and git state.
Exits non-zero on any FAIL. Prints a JSON summary.
"""
import csv
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
EVID = Path(__file__).resolve().parent
REPORT = ROOT / "docs/analysis/2026-11-30-scope-closeout-p1.md"
BASE_SHA = "422cf31e7aa0b4d5dda851062f13c31a34928b59"
BRANCH = "research/scope-closeout-p1"
FROZEN = {
    "matrix_v2": "ed769139d4cd8145c45d95013df5711a51dae592",
    "research_brief": "a1732e98a7297c2903807ccafd874421dc34fd04",
    "icr": "40b52ec33e75250cd5418921227ac16cc5849ec1",
    "proposal": "422cf31e7aa0b4d5dda851062f13c31a34928b59",
}
EXPECTED_DELTA = {
    "F-22": ("REMOVE", "KEEP"),
    "F-23": ("OPTIONAL", "KEEP"),
    "F-34": ("KEEP", "REMOVE"),
    "F-39": ("OPTIONAL", "KEEP"),
    "F-40": ("REMOVE", "OPTIONAL"),
    "F-41": ("OPTIONAL", "KEEP"),
    "F-44": ("OPTIONAL", "KEEP"),
    "F-49": ("OPTIONAL", "KEEP"),
    "F-51": ("OPTIONAL", "KEEP"),
    "F-53": ("REMOVE", "KEEP"),
    "F-54": ("REMOVE", "KEEP"),
    "F-55": ("REMOVE", "OPTIONAL"),
    "F-56": ("REMOVE", "KEEP"),
    "F-57": ("REMOVE", "KEEP"),
    "F-60": ("OPTIONAL", "REMOVE"),
    "F-61": ("OPTIONAL", "REMOVE"),
    "F-62": ("OPTIONAL", "REMOVE"),
    "F-63": ("OPTIONAL", "REMOVE"),
    "F-65": ("OPTIONAL", "KEEP"),
    "F-82": ("DEFER", "KEEP"),
}
ALLOWED_PREFIXES = (
    "docs/analysis/2026-11-30-scope-closeout-p1.md",
    "docs/evidence/2026-11-30-scope-closeout-p1/",
)
checks = []


def check(cid, name, ok, detail=""):
    checks.append({"id": cid, "check": name, "result": "PASS" if ok else "FAIL", "detail": detail})
    return ok


def read_tsv(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, text=True, capture_output=True)


def feature_refs(text):
    """Return every F-XX or F-XX..F-YY reference expanded."""
    refs = set()
    for m in re.finditer(r"F-(\d{2})(?:\.\.F-(\d{2}))?", text):
        a = int(m.group(1))
        b = int(m.group(2)) if m.group(2) else a
        if a > b:
            a, b = b, a
        refs.update(f"F-{i:02d}" for i in range(a, b + 1))
    return refs


fm = read_tsv(EVID / "final-feature-decision-matrix.tsv")
delta = read_tsv(EVID / "proposal-owner-delta.tsv")
impact = read_tsv(EVID / "trim-impact-matrix.tsv")
todos = read_tsv(EVID / "research-todo-register.tsv")
validation = json.loads((EVID / "validation.json").read_text(encoding="utf-8"))
prop = {r["feature_id"]: r for r in read_tsv(ROOT / "docs/evidence/2026-11-30-product-trim-decision/feature-decision-matrix.tsv")}
order = [f"F-{i:02d}" for i in range(1, 83)]

# V1/V2: feature IDs.
ids = [r["feature_id"] for r in fm]
check("V1", "82/82 Feature IDs", len(ids) == 82 and set(ids) == set(order), f"rows={len(ids)} unique={len(set(ids))}")
check("V2", "No duplicate/missing/UNDECIDED", len(ids) == len(set(ids)) and not (set(order) - set(ids)) and all(r["owner_decision"] != "UNDECIDED" for r in fm), "duplicates/missing/UNDECIDED absent")

# V3: final classification.
counts = {k: sum(1 for r in fm if r["owner_decision"] == k) for k in ("KEEP", "OPTIONAL", "REMOVE", "DOC_ONLY")}
check("V3", "58 KEEP + 15 OPTIONAL + 8 REMOVE + 1 DOC_ONLY", counts == {"KEEP": 58, "OPTIONAL": 15, "REMOVE": 8, "DOC_ONLY": 1}, json.dumps(counts))

# V4: 20 deltas, exact directions, recommendation preserved.
delta_map = {r["feature_id"]: (r["proposal_recommendation"], r["owner_decision"]) for r in delta}
check("V4", "20 Proposal deltas with exact directions", len(delta) == 20 and delta_map == EXPECTED_DELTA, f"rows={len(delta)}")
fm_map = {r["feature_id"]: r for r in fm}
rec_preserved = all(fm_map[fid]["recommendation"] == rec for fid, (rec, _) in EXPECTED_DELTA.items())
check("V4b", "Original recommendation preserved for delta rows", rec_preserved)
delta_flags = {r["feature_id"] for r in fm if r["delta_from_proposal"] == "YES"}
check("V4c", "delta_from_proposal flags match the 20 deltas", delta_flags == set(EXPECTED_DELTA), f"flags={len(delta_flags)}")
rec_all = len(prop) == 82 and all(fm_map[fid]["recommendation"] == prop[fid]["recommendation"] for fid in order)
check("V4d", "Original recommendation preserved for all 82 rows", rec_all)
flags_all = all(fm_map[fid]["delta_from_proposal"] == ("YES" if fid in EXPECTED_DELTA else "NO") for fid in order)
check("V4e", "delta flags exhaustive and disjoint", flags_all)
notes_ok = all(r["owner_note"].strip() for r in fm)
check("V4f", "Owner note present for every row", notes_ok)


# V5: TODOs.
todo_ids = [r["todo_id"] for r in todos]
check("V5", "7/7 Research TODOs OPEN", len(todos) == 7 and set(todo_ids) == {f"TRIM-TODO-{i:02d}" for i in range(1, 8)} and all(r["status"] == "OPEN" for r in todos), f"rows={len(todos)}")

# V6: impact matrix completeness and semantics.
impact_ids = [r["feature_id"] for r in impact]
check("V6", "Impact matrix covers 82 features", len(impact) == 82 and set(impact_ids) == set(order) and len(set(impact_ids)) == 82, f"rows={len(impact)}")
impact_map = {r["feature_id"]: r for r in impact}
final_map = {r["feature_id"]: r["owner_decision"] for r in fm}
check("V6b", "Impact final_decision matches final matrix", all(impact_map[fid]["final_decision"] == final_map[fid] for fid in order))
optional_modes = all(impact_map[fid]["activation_mode"] and impact_map[fid]["activation_mode"] != "N/A（删除）" for fid in order if final_map[fid] == "OPTIONAL")
check("V6c", "OPTIONAL rows have an activation mode", optional_modes)
remove_absence = all("删除" in impact_map[fid]["disabled_behavior_required"] for fid in order if final_map[fid] == "REMOVE")
check("V6d", "REMOVE rows require absence behavior", remove_absence)
keep_na = all(
    impact_map[fid]["disabled_behavior_required"].startswith("N/A")
    or "默认关闭" in impact_map[fid]["activation_mode"]
    for fid in order if final_map[fid] == "KEEP"
)
check("V6e", "KEEP rows do not inherit REMOVE semantics", keep_na)

# V6f: Owner-specific conditions present.
conditions = {
    "F-35": "海报", "F-47": "series", "F-82": "不批准重复索引", "F-29": "未预先指定",
    "F-22": "广告", "F-57": "留言板", "F-34": "不授权", "F-50": "文章图片",
    "F-48": "其他合法 JSON", "F-55": "SEC-02", "F-40": "不得改为 DEFER",
    "F-53": "KEEP", "F-54": "KEEP", "F-56": "KEEP",
}
cond_ok = all(needle in (impact_map[fid]["impact_notes"] + impact_map[fid]["authorization"] + impact_map[fid]["migration"] + impact_map[fid]["activation_mode"]) for fid, needle in conditions.items())
check("V6f", "Owner-specific conditions recorded (F-22/29/34/35/40/47/48/50/53/54/55/56/57/82)", cond_ok)
# V13: D1-D4 correction semantics.
d1_text = impact_map["F-44"]["impact_notes"] + impact_map["F-57"]["impact_notes"]
d1 = (
    final_map["F-44"] == "KEEP" and final_map["F-57"] == "KEEP"
    and "不是 OPTIONAL" in d1_text
    and "零请求" in impact_map["F-44"]["disabled_behavior_required"]
    and "零 DOM" in impact_map["F-44"]["disabled_behavior_required"]
    and "零全局脚本" in impact_map["F-44"]["disabled_behavior_required"]
)
check("V13", "D1 F-44/F-57 KEEP; comments default none, not OPTIONAL", d1)
delta_full = {r["feature_id"]: r for r in delta}
d2_downstream = delta_full["F-55"]["downstream_scope"]
d2 = (
    "启用/禁用两态" in impact_map["F-55"]["tests"]
    and "SEC-02" in impact_map["F-55"]["tests"]
    and "无 /vndb/ 路由" in impact_map["F-55"]["disabled_behavior_required"]
    and "启用/禁用两态" in d2_downstream
    and "SEC-02" in d2_downstream
    and "仅在启用时验收" not in d2_downstream
)
check("V13b", "D2 F-55 two-state acceptance with SEC-02 gate", d2)
d3 = (
    "文档义务" in impact_map["F-82"]["documentation"]
    and "ICR-OD-07" in impact_map["F-82"]["documentation"]
    and "不批准重复索引" in impact_map["F-82"]["impact_notes"]
    and "不得预设删除" in impact_map["F-82"]["impact_notes"]
    and "文档义务" in fm_map["F-82"]["docs_impact"]
)
check("V13c", "D3 F-82 capability/docs retained; OD-07 open", d3)
d4 = (
    "effectsConfig" in impact_map["F-60"]["configuration"]
    and "SakuraConfig" in impact_map["F-60"]["configuration"]
    and all(t in impact_map["F-60"]["impact_notes"] for t in ["F-25", "F-66", "reduced-motion"])
)
check("V13d", "D4 F-60 field-level boundary preserves F-25/F-66/reduced-motion", d4)


# V6g: shared dependency and reverse-consumer references valid.
ref_ok = True
bad_refs = []
for r in impact:
    for field in ("shared_dependencies", "reverse_consumers"):
        for ref in feature_refs(r[field]):
            if ref not in final_map:
                ref_ok = False
                bad_refs.append((r["feature_id"], field, ref))
check("V6g", "Shared dependency and reverse-consumer feature references valid", ref_ok, f"bad={bad_refs[:5]}")

# V6h: TODO feature references valid.
todo_ref_ok = True
for r in todos:
    for ref in feature_refs(r["related_features"]):
        if ref not in final_map:
            todo_ref_ok = False
check("V6h", "Research TODO feature references valid", todo_ref_ok)

# V7: SHA256SUMS.
sums_path = EVID / "SHA256SUMS"
if sums_path.exists():
    sums_ok = True
    entries = 0
    for line in sums_path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        digest, name = line.split("  ", 1)
        p = EVID / name
        entries += 1
        if not p.exists() or sha256(p) != digest:
            sums_ok = False
    check("V7", "SHA256SUMS matches evidence files", sums_ok, f"entries={entries}")
else:
    check("V7", "SHA256SUMS exists", False, "missing")

# V8: committed diff and working tree are both limited to the exclusive paths.
head = git("rev-parse", "HEAD").stdout.strip()
diff = git("diff", "--name-only", f"{BASE_SHA}..HEAD").stdout.splitlines() if head != BASE_SHA else []
status = git("status", "--porcelain=v1").stdout.splitlines()
paths = []
for line in status:
    p = line[3:]
    if " -> " in p:
        p = p.split(" -> ", 1)[1]
    paths.append(p)
all_paths = diff + paths
scope_ok = all(any(p.startswith(prefix) for prefix in ALLOWED_PREFIXES) for p in all_paths)
check("V8", "Git diff and working tree limited to exclusive paths", scope_ok, f"head={head[:12]} committed={len(diff)} worktree={len(paths)}")

# V9: frozen SHAs.
frozen_ok = True
frozen_detail = {}
for name, sha in FROZEN.items():
    r = git("rev-parse", "--verify", f"{sha}^{{commit}}")
    ok = r.returncode == 0 and r.stdout.strip() == sha
    frozen_detail[name] = ok
    frozen_ok = frozen_ok and ok
check("V9", "Frozen input SHAs resolve exactly", frozen_ok, json.dumps(frozen_detail))

# V10: report exists and declares the required status/STOP.
if REPORT.exists():
    text = REPORT.read_text(encoding="utf-8")
    report_ok = "P1_REVIEW_READY" in text and "STOP" in text and BASE_SHA in text
    check("V10", "Report declares P1_REVIEW_READY and STOP", report_ok)
else:
    check("V10", "Report exists", False, "missing")

# V11: remote readback (only meaningful after push).
remote = git("ls-remote", "--heads", "canonical", f"refs/heads/{BRANCH}")
remote_sha = remote.stdout.split()[0] if remote.stdout.split() else ""
if remote_sha:
    check("V11", "Remote branch SHA readback matches local HEAD", remote_sha == head, f"remote={remote_sha[:12]} local={head[:12]}")
elif os.environ.get("ALLOW_PENDING_REMOTE") == "1":
    checks.append({"id": "V11", "check": "Remote branch readback (post-push)", "result": "PENDING", "detail": "remote branch not found yet; allowed pre-push"})
else:
    check("V11", "Remote branch readback (post-push)", False, "remote branch not found yet")

# V12: validation.json counts agree with TSVs.
v = validation
v_ok = (
    v["feature_counts"] == {"total": 82, "keep": 58, "optional": 15, "remove": 8, "doc_only": 1, "defer": 0, "undecided": 0}
    and v["proposal_delta"]["count"] == 20
    and v["research_todos"]["count"] == 7
    and v["referential_integrity"]["impact_rows"] == 82
)
check("V12", "validation.json counts agree with deliverables", v_ok)

failed = [c for c in checks if c["result"] == "FAIL"]
print(json.dumps({
    "status": "PASS" if not failed else "FAIL",
    "checks": checks,
    "failed": failed,
    "local_head": head,
    "remote_head": remote_sha,
}, ensure_ascii=False, indent=2))
sys.exit(0 if not failed else 1)
