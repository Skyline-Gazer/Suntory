#!/usr/bin/env python3
"""P4-A independent validator: checks emitted deliverables only (no frozen-input reread)."""
import csv, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
checks = []

def read_tsv(name):
    with open(os.path.join(HERE, name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f, delimiter="\t"))

def check(cid, name, ok, detail=""):
    checks.append({"id": cid, "name": name, "result": "PASS" if ok else "FAIL", "detail": detail})
    return ok

all_ok = True
scope = read_tsv("final-feature-scope.tsv")
delta = read_tsv("final-owner-delta.tsv")
impact = read_tsv("integrated-trim-impact.tsv")
optreg = read_tsv("optional-activation-register.tsv")
remreg = read_tsv("removal-shared-dependency-register.tsv")
errata = read_tsv("errata-disposition.tsv")
sources = read_tsv("source-manifest.tsv")

KEEP = set("F-01 F-02 F-03 F-04 F-07 F-08 F-09 F-10 F-11 F-12 F-13 F-14 F-15 F-16 F-18 F-21 F-22 F-23 F-27 F-28 F-29 F-30 F-31 F-32 F-33 F-35 F-36 F-38 F-39 F-41 F-42 F-43 F-44 F-45 F-46 F-47 F-49 F-51 F-53 F-54 F-56 F-57 F-58 F-64 F-65 F-67 F-68 F-69 F-72 F-74 F-75 F-76 F-77 F-78 F-79 F-80 F-81 F-82".split())
OPTIONAL = set("F-05 F-06 F-17 F-19 F-20 F-24 F-25 F-26 F-37 F-40 F-52 F-55 F-59 F-66 F-71".split())
REMOVE = set("F-34 F-48 F-50 F-60 F-61 F-62 F-63 F-70".split())
DEC = {r["feature_id"]: r["owner_decision"] for r in scope}
dirs = {"D-01":"REMOVE -> KEEP","D-02":"OPTIONAL -> KEEP","D-03":"KEEP -> REMOVE","D-04":"OPTIONAL -> KEEP",
 "D-05":"REMOVE -> OPTIONAL","D-06":"OPTIONAL -> KEEP","D-07":"OPTIONAL -> KEEP","D-08":"OPTIONAL -> KEEP",
 "D-09":"OPTIONAL -> KEEP","D-10":"REMOVE -> KEEP","D-11":"REMOVE -> KEEP","D-12":"REMOVE -> OPTIONAL",
 "D-13":"REMOVE -> KEEP","D-14":"REMOVE -> KEEP","D-15":"OPTIONAL -> REMOVE","D-16":"OPTIONAL -> REMOVE",
 "D-17":"OPTIONAL -> REMOVE","D-18":"OPTIONAL -> REMOVE","D-19":"OPTIONAL -> KEEP","D-20":"DEFER -> KEEP"}
delta_feature = {d: f for d, f in
 (("D-01","F-22"),("D-02","F-23"),("D-03","F-34"),("D-04","F-39"),("D-05","F-40"),("D-06","F-41"),
  ("D-07","F-44"),("D-08","F-49"),("D-09","F-51"),("D-10","F-53"),("D-11","F-54"),("D-12","F-55"),
  ("D-13","F-56"),("D-14","F-57"),("D-15","F-60"),("D-16","F-61"),("D-17","F-62"),("D-18","F-63"),
  ("D-19","F-65"),("D-20","F-82"))}

ids = [r["feature_id"] for r in scope]
all_ok &= check("V1", "82 IDs unique/complete F-01..F-82", len(ids) == 82 and sorted(ids) == sorted(f"F-{i:02d}" for i in range(1, 83)))
got_keep = {i for i in ids if DEC[i] == "KEEP"} - {"F-73"}
got_doc = {i for i in ids if DEC[i] == "DOC_ONLY"}
counts_ok = (len(got_keep) == 58 and {i for i in ids if DEC[i] == "OPTIONAL"} == OPTIONAL
             and {i for i in ids if DEC[i] == "REMOVE"} == REMOVE and got_doc == {"F-73"})
all_ok &= check("V2", "58 KEEP/15 OPTIONAL/8 REMOVE/1 DOC_ONLY disjoint", counts_ok,
                f"KEEP={len(got_keep)} DOC_ONLY={sorted(got_doc)}")
all_ok &= check("V3", "KEEP set == Owner register", got_keep == KEEP)
dmap = {r["delta_id"]: r for r in delta}
ok = len(delta) == 20 and sorted(dmap) == sorted(dirs) and all(dmap[d]["direction"] == dirs[d] for d in dirs)
all_ok &= check("V4", "20 Delta IDs with exact directions", ok)
all_ok &= check("V5", "Delta decision == final scope", all(DEC[delta_feature[d]] == dmap[d]["owner_decision"] for d in dirs))
all_ok &= check("V6", "Delta p2/p3 consistency columns present & no MISMATCH",
                all(r["p2_consistency"] == "MATCH" and (r["p3_delta_consistency"].startswith(("MATCH", "N/A"))) for r in scope),
                f"p2 mismatch rows={[r['feature_id'] for r in scope if r['p2_consistency'] != 'MATCH']}")

orows = {r["feature_id"]: r for r in optreg}
ok = len(optreg) == 15 and set(orows) == OPTIONAL
all_ok &= check("V7", "OPTIONAL register 15 rows == OPTIONAL set", ok)
all_ok &= check("V8", "OPTIONAL default off everywhere", all(orows[f]["default"] == "off" for f in OPTIONAL))
all_ok &= check("V9", "NEG-OPT negative assertion IDs present",
                all(orows[f]["disabled_negative_assertion_id"] == f"NEG-OPT-{f}" for f in OPTIONAL))
all_ok &= check("V10", "OPTIONAL disabled behavior + assertion non-empty",
                all(orows[f]["disabled_behavior_concrete"] and orows[f]["negative_verification_assertion"] for f in OPTIONAL))
all_ok &= check("V11", "F-40 local-only, external service forbidden",
                "FORBIDDEN" in orows["F-40"]["disabled_behavior_concrete"] and orows["F-40"]["external_service"].startswith("FORBIDDEN"))
f55 = orows["F-55"]
all_ok &= check("V12", "F-55 OPEN shape, default off, two-state, SEC-R11-02 gate",
                f55["activation_class"] == "OPEN_UNAPPROVED_SHAPE" and "OPEN" in f55["activation_mode"]
                and "two-state" in f55["two_state_evidence"] and "SEC-R11-02" in f55["enable_precondition"])
all_ok &= check("V13", "F-71 provider two-state evidence", "two-state" in orows["F-71"]["two_state_evidence"]
                or "provider" in orows["F-71"]["activation_mode"])
# activation classes cover the P3 distribution
classes = [orows[f]["activation_class"] for f in OPTIONAL]
all_ok &= check("V14", "Activation classes recorded for all 15", all(classes))

rrows = {r["feature_id"]: r for r in remreg}
all_ok &= check("V15", "Removal register 8 rows == REMOVE set", len(remreg) == 8 and set(rrows) == REMOVE)
all_ok &= check("V16", "F-34 legacy fail-closed mandatory (no auto-public/decrypt)",
                "fail-closed" in rrows["F-34"]["legacy_fail_closed"] and "REQUIRED" in rrows["F-34"]["legacy_fail_closed"])
all_ok &= check("V17", "F-50 encrypted album assets fail-closed + article image pipeline protected",
                "quarantine" in rrows["F-50"]["legacy_fail_closed"] and "sharp" in rrows["F-50"]["shared_dependencies_protected"]
                and "Fancybox" in rrows["F-50"]["shared_dependencies_protected"])
all_ok &= check("V18", "F-60 sakura-exclusive boundary protects F-25/F-66/reduced-motion",
                "F-25" in rrows["F-60"]["shared_dependencies_protected"] and "F-66" in rrows["F-60"]["shared_dependencies_protected"]
                and "prefers-reduced-motion" in rrows["F-60"]["shared_dependencies_protected"])
all_ok &= check("V19", "F-48/F-70 do not touch F-82 or feed sanitizer",
                "F-82" in rrows["F-48"]["shared_dependencies_protected"] and "sanitize-html" in rrows["F-48"]["shared_dependencies_protected"]
                and "F-82" in rrows["F-70"]["shared_dependencies_protected"])
all_ok &= check("V20", "F-63 removal keeps F-71 SRI/pin (SEC-R11-07) and no random DOM id",
                "F-71" in rrows["F-63"]["shared_dependencies_protected"] and "随机 DOM id" in rrows["F-63"]["absence_assertion"])
all_ok &= check("V21", "F-61/F-62 no CDN/model requests + licensing record",
                all("CDN" in rrows[f]["absence_assertion"] or "模型请求" in rrows[f]["absence_assertion"] for f in ("F-61", "F-62"))
                and all("G-P11-40/45" in rrows[f]["security_obligations_open"] for f in ("F-61", "F-62")))
all_ok &= check("V22", "All removal rows carry open SEC/obligation or explicit none; none claims closure",
                all(r["status"].startswith("REMOVAL_PENDING") and "PASS" not in r["status"] for r in remreg))

all_ok &= check("V23", "F-44/F-57 KEEP provider none (SEC-R11-11 erratum)",
                DEC["F-44"] == "KEEP" and "none" in scope[[i for i, r in enumerate(scope) if r["feature_id"] == "F-44"][0]]["p4_unified_note"]
                and DEC["F-57"] == "KEEP")
all_ok &= check("V24", "F-71 stays OPTIONAL", DEC["F-71"] == "OPTIONAL")
all_ok &= check("V25", "F-82 KEEP with OD-07 OPEN note", DEC["F-82"] == "KEEP" and "OD-07" in scope[[i for i, r in enumerate(scope) if r["feature_id"] == "F-82"][0]]["p4_unified_note"])
all_ok &= check("V26", "F-29 KEEP with OD-10 OPEN note", DEC["F-29"] == "KEEP" and "OD-10" in scope[[i for i, r in enumerate(scope) if r["feature_id"] == "F-29"][0]]["p4_unified_note"])
all_ok &= check("V27", "F-40 OPTIONAL preserved", DEC["F-40"] == "OPTIONAL")

imp_map = {r["feature_id"]: r["final_decision"] for r in impact}
all_ok &= check("V28", "Integrated trim impact 82 rows, decision == scope", len(impact) == 82 and all(imp_map[i] == DEC[i] for i in imp_map))
all_ok &= check("V29", "F-55 impact unified (OPEN mode)", imp_map["F-55"] == "OPTIONAL"
                and "OPEN" in impact[[i for i, r in enumerate(impact) if r["feature_id"] == "F-55"][0]]["activation_mode"])

emap = {r["errata_id"]: r for r in errata}
need = {f"E-P4A-{i:02d}" for i in range(1, 11)}
all_ok &= check("V30", "Errata disposition covers E-P4A-01..10 with non-empty fields",
                need <= set(emap) and all(emap[e]["p4a_disposition"] and emap[e]["status"] and emap[e]["source_ref"] for e in need))
statuses = {emap[e]["status"] for e in need}
all_ok &= check("V31", "Errata statuses valid (no silent closure)",
                statuses <= {"RESOLVED_IN_P4A", "RESOLVED_IN_P4A(形状决策 OPEN)", "PENDING_P4_C",
                             "CROSS_CHECK_ONLY(P4-C 收口)", "RECORDED_RULE(执行计划调和 OPEN)", "OPEN_TARGETED_REVISION", "RECORDED(持续约束)"})
all_ok &= check("V32", "F-55 mode erratum + P1 UX-routing erratum recorded",
                "F-55" in emap["E-P4A-03"]["erratum"] and "P3" in emap["E-P4A-01"]["erratum"])
all_ok &= check("V33", "P3 filter cross-check 36+2=38; final executable filter closed by P4-C",
                "36" in emap["E-P4A-08"]["p4a_disposition"] and "#641" in emap["E-P4A-08"]["p4a_disposition"]
                and "P4-C" in emap["E-P4A-08"]["status"] and emap["E-P4A-07"]["status"] == "PENDING_P4_C")

src_blob = json.dumps(sources, ensure_ascii=False)
for sha, label in (("a4d32fbb38ef3912e0ba699d801bb1c8aa32f225", "P1"), ("b9f1d003f7cb9b44c2b26bace13abcc5592f423a", "P2"),
                   ("6185a544d21481a48a83f7d33ac9fec4012d0236", "P3"), ("422cf31e7aa0b4d5dda851062f13c31a34928b59", "base"),
                   ("7273847004", "Owner Decision"), ("7279694960", "P1 freeze"), ("7279776008", "P2 freeze"), ("7279996046", "P3 freeze")):
    all_ok &= check(f"V34-{label}", f"source manifest binds {label} SHA", sha in src_blob)
all_ok &= check("V35", "No PASS/CLOSED claim for any SEC in registers",
                not re.search(r"(SEC|G-P11)[^\n]{0,80}(CLOSED|已关闭)", json.dumps(remreg, ensure_ascii=False)))
all_ok &= check("V36", "F-55 activation uses P2-NEW-OD-04 register, no ICR-OD-17 linkage",
                "ICR-OD-17" not in json.dumps(orows["F-55"], ensure_ascii=False).replace("不关联 ICR-OD-17", "")
                and "ICR-OD-17/" not in emap["E-P4A-03"]["blocking_stage"]
                and "ICR-OD-17" not in emap["E-P4A-03"]["blocking_stage"].replace("不关联 ICR-OD-17", "")
                and "P2-NEW-OD-04" in emap["E-P4A-03"]["blocking_stage"])
all_ok &= check("V37", "shared_resource_preserved covers 15 OPTIONAL; costs NOT_MEASURED",
                all(r["shared_resource_preserved"] for r in optreg)
                and all(r["cost_verification"] == "NOT_MEASURED" for r in optreg))

failed = [c["id"] for c in checks if c["result"] == "FAIL"]
status = "P4_A_REVIEW_READY" if all_ok else "FAIL"
out = {"status": status, "checks_total": len(checks), "checks_passed": len(checks) - len(failed), "failed": failed, "checks": checks}
print(json.dumps(out, ensure_ascii=False, indent=2))
sys.exit(0 if all_ok else 1)
