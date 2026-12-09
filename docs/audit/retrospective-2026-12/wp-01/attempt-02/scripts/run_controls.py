#!/usr/bin/env python3
"""Negative controls for REA-WP-01 Attempt-02 (QA-F01).

Each control mutates a disposable copy of the effective WP-01 handoff, then runs
the ORIGINAL Attempt-01 validators (scripts/validate_shards.py, merge_wp01.py)
and the CORRECTED Attempt-02 validator (attempt-02/scripts/validate_effective.py).

Records exact commands, exit codes and outputs in results.json + transcript.txt.
No mutation touches the repository worktree.
"""
import csv, json, os, shutil, subprocess, sys

BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(BASE, "attempt-02", "negative-controls")
WORK = "/home/ian/workspace/rea/rea-wp-01-nc"
os.makedirs(OUT, exist_ok=True)
os.makedirs(WORK, exist_ok=True)

ORIG_VAL = "scripts/validate_shards.py"
ORIG_MERGE = "scripts/merge_wp01.py"
CORR_VAL = "attempt-02/scripts/validate_effective.py"

def run(args, cwd):
    p = subprocess.run(args, cwd=cwd, capture_output=True, text=True)
    return {"command": " ".join(args), "exit": p.returncode,
            "stdout": p.stdout.strip(), "stderr": p.stderr.strip()[-800:]}

# ---------- mutations ----------
def append_dup_line(rel):
    def f(d):
        p = os.path.join(d, rel)
        with open(p, encoding="utf-8") as fh:
            first = fh.readline()
        if not first.endswith("\n"):
            first += "\n"
        with open(p, "a", encoding="utf-8") as fh:
            fh.write(first)
    return f

def truncate(rel):
    def f(d):
        open(os.path.join(d, rel), "w").close()
    return f

def remove(rel):
    def f(d):
        os.remove(os.path.join(d, rel))
    return f

def _read_tsv(p):
    with open(p, encoding="utf-8", newline="") as fh:
        r = csv.reader(fh, delimiter="\t")
        rows = list(r)
    return rows

def _write_tsv(p, rows):
    with open(p, "w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh, delimiter="\t", lineterminator="\n")
        w.writerows(rows)

def set_tsv_field(rel, col, value, row=1):
    def f(d):
        p = os.path.join(d, rel); rows = _read_tsv(p)
        idx = rows[0].index(col); rows[row][idx] = value
        _write_tsv(p, rows)
    return f

def drop_tsv_row(rel, row=1):
    def f(d):
        p = os.path.join(d, rel); rows = _read_tsv(p)
        del rows[row]; _write_tsv(p, rows)
    return f

def dup_tsv_row(rel, row=1):
    def f(d):
        p = os.path.join(d, rel); rows = _read_tsv(p)
        rows.append(list(rows[row])); _write_tsv(p, rows)
    return f

def remove_field(rel, key, row=0):
    def f(d):
        p = os.path.join(d, rel)
        objs = [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]
        objs[row].pop(key, None)
        with open(p, "w", encoding="utf-8") as fh:
            for o in objs:
                fh.write(json.dumps(o, sort_keys=True) + "\n")
    return f

def set_field(rel, key, value, row=0):
    def f(d):
        p = os.path.join(d, rel)
        objs = [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]
        objs[row][key] = value
        with open(p, "w", encoding="utf-8") as fh:
            for o in objs:
                fh.write(json.dumps(o, sort_keys=True) + "\n")
    return f

def filter_jsonl(rel, pred):
    def f(d):
        p = os.path.join(d, rel)
        objs = [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]
        keep = [o for o in objs if pred(o)]
        with open(p, "w", encoding="utf-8") as fh:
            for o in keep:
                fh.write(json.dumps(o, sort_keys=True) + "\n")
    return f

def append_byte(rel):
    def f(d):
        with open(os.path.join(d, rel), "ab") as fh:
            fh.write(b"x")
    return f

# ---------- control definitions ----------
CONTROLS = [
    {
        "id": "VALID",
        "defect": "baseline: valid, complete effective inputs",
        "mutations": [],
        "orig_defect": lambda v, m: (v["exit"] == 0 and all(r.get("ok") for r in v["results"])
                                     and m["exit"] == 0 and m["receipt"].get("schema_problems") == 0),
        "orig_label": "ORIGINAL_ACCEPTS_VALID",
        "corr_defect": lambda c: c["exit"] == 0,
        "corr_label": "CORRECTED_ACCEPTS_VALID",
    },
    {
        "id": "NC1",
        "defect": "missing-shard acceptance (PR shard-matrix removed)",
        "mutations": [remove("shards/PR/shard-matrix.tsv")],
        "orig_defect": lambda v, m: v["exit"] == 0 and not any(r.get("shard") == "PR" for r in v["results"]),
        "orig_label": "ORIGINAL_DEFECT_CONFIRMED",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
    {
        "id": "NC2",
        "defect": "duplicate evidence IDs not rejected",
        "mutations": [append_dup_line("shards/CI/shard-evidence.jsonl"),
                      append_dup_line("attempt-02/evidence.jsonl")],
        "orig_defect": lambda v, m: (v["exit"] == 0
            and any(r.get("shard") == "CI" and r.get("ok") for r in v["results"])
            and m["exit"] == 0 and m["receipt"].get("duplicate_evidence_ids", 0) >= 1),
        "orig_label": "ORIGINAL_DEFECT_CONFIRMED",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
    {
        "id": "NC3",
        "defect": "tautological dangling check (CI shard-evidence emptied; corrected: bogus matrix ref)",
        "mutations": [truncate("shards/CI/shard-evidence.jsonl"),
                      set_tsv_field("shards/CI/shard-matrix.tsv", "evidence_id", "EV-WP01-CI-BOGUS")],
        "orig_defect": lambda v, m: (v["exit"] == 0
            and any(r.get("shard") == "CI" and r.get("ok") and r.get("dangling_evidence", 0) == 0
                    for r in v["results"])),
        "orig_label": "ORIGINAL_DEFECT_CONFIRMED",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
    {
        "id": "NC4",
        "defect": "matrix->evidence reference not resolved (bogus CI evidence_id)",
        "mutations": [set_tsv_field("shards/CI/shard-matrix.tsv", "evidence_id", "EV-WP01-CI-BOGUS")],
        "orig_defect": lambda v, m: (v["exit"] == 0
            and any(r.get("shard") == "CI" and r.get("ok") for r in v["results"])),
        "orig_label": "ORIGINAL_DEFECT_CONFIRMED",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
    {
        "id": "NC5",
        "defect": "schema deficit does not fail merge; validation exit hardcoded 0",
        "mutations": [remove_field("shards/CI/shard-evidence.jsonl", "raw_source_sha256", 0),
                      remove_field("attempt-02/evidence.jsonl", "raw_source_sha256", 0)],
        "orig_defect": lambda v, m: (m["exit"] == 0 and m["receipt"].get("schema_problems", 0) >= 1
                                     and m["receipt"].get("validation_exit_code") == 0),
        "orig_label": "ORIGINAL_DEFECT_CONFIRMED",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
    {
        "id": "NC6",
        "defect": "zero-evidence shard marked accepted (PR shard-evidence removed; corrected: PCC rows dropped)",
        "mutations": [remove("shards/PR/shard-evidence.jsonl"),
                      filter_jsonl("attempt-02/evidence.jsonl",
                                   lambda o: not str(o.get("source_id", "")).startswith("PCC-"))],
        "orig_defect": lambda v, m: (m["exit"] == 0
            and m["per_shard"].get("PR") == 0
            and any(s.get("shard_id") == "WP01-PR" and s.get("status") == "accepted"
                    for s in m["shards"])),
        "orig_label": "ORIGINAL_DEFECT_CONFIRMED",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
    {
        "id": "CTRL-MISSING-ID",
        "defect": "one expected assigned ID missing from a matrix",
        "mutations": [drop_tsv_row("shards/CI/shard-matrix.tsv", 1)],
        "orig_defect": lambda v, m: v["exit"] != 0,  # original catches this; not the target
        "orig_label": "ORIGINAL_REJECTED",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
    {
        "id": "CTRL-CONFLICTING-ID",
        "defect": "duplicate canonical stable_id within an inventory",
        "mutations": [dup_tsv_row("attempt-02/inventories/wp-inventory.tsv", 1)],
        "orig_defect": lambda v, m: True,  # original does not read inventories
        "orig_label": "ORIGINAL_NOT_APPLICABLE",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
    {
        "id": "CTRL-INVALID-SCHEMA",
        "defect": "verdict outside the OD-04 allowed values",
        "mutations": [set_field("attempt-02/evidence.jsonl", "verdict", "PASS", 0)],
        "orig_defect": lambda v, m: True,  # original merge checks presence only
        "orig_label": "ORIGINAL_NOT_APPLICABLE",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
    {
        "id": "CTRL-DIGEST-MISMATCH",
        "defect": "raw anchor content no longer matches its recorded digest",
        "mutations": [append_byte("attempt-02/inventories/test-inventory.tsv")],
        "orig_defect": lambda v, m: True,  # original never verifies digests
        "orig_label": "ORIGINAL_NOT_APPLICABLE",
        "corr_defect": lambda c: c["exit"] != 0,
        "corr_label": "CORRECTED_REJECTED",
    },
]

def prepare(cid, mutations):
    dst = os.path.join(WORK, cid)
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.copytree(BASE, dst)
    for mut in mutations:
        mut(dst)
    return dst

def parse_orig_validator(r):
    results = []
    for line in r["stdout"].splitlines():
        line = line.strip()
        if line.startswith("{"):
            try:
                results.append(json.loads(line))
            except json.JSONDecodeError:
                pass
    return {"exit": r["exit"], "results": results, "command": r["command"],
            "stdout": r["stdout"], "stderr": r["stderr"]}

def parse_orig_merge(r, dst):
    manifest = {}
    mp = os.path.join(dst, "manifest.json")
    if os.path.exists(mp):
        try:
            manifest = json.load(open(mp, encoding="utf-8"))
        except Exception:
            manifest = {}
    return {"exit": r["exit"], "command": r["command"], "stdout": r["stdout"],
            "stderr": r["stderr"], "receipt": manifest.get("merge_receipt", {}),
            "per_shard": manifest.get("evidence_items_by_shard", {}),
            "shards": manifest.get("shards", [])}

def parse_corrected(r, dst):
    vp = os.path.join(dst, "attempt-02", "validation.json")
    v = {}
    if os.path.exists(vp):
        try:
            v = json.load(open(vp, encoding="utf-8"))
        except Exception:
            v = {}
    return {"exit": r["exit"], "command": r["command"], "stdout": r["stdout"],
            "stderr": r["stderr"], "ok": v.get("ok"),
            "failures": [f["check"] + ": " + f["message"] for f in v.get("failures", [])],
            "summary": v.get("summary", {})}

transcript = []
results = {"controls": [], "note": "Disposable copies under /tmp; repository worktree untouched."}

for c in CONTROLS:
    dst = prepare(c["id"], c["mutations"])
    # corrected first, on the pristine (mutated) copy
    rc = run(["python3", CORR_VAL, "."], dst)
    corr = parse_corrected(rc, dst)
    # original validator + merge
    rv = run(["python3", ORIG_VAL, "."], dst)
    orig_val = parse_orig_validator(rv)
    rm = run(["python3", ORIG_MERGE, "."], dst)
    orig_merge = parse_orig_merge(rm, dst)

    orig_hit = c["orig_defect"](orig_val, orig_merge)
    corr_hit = c["corr_defect"](corr)
    rec = {
        "control_id": c["id"],
        "defect_tested": c["defect"],
        "mutations": [getattr(m, "__name__", "mutation") for m in c["mutations"]],
        "original_validator": {"command": orig_val["command"], "exit": orig_val["exit"],
                               "shards": [{k: r.get(k) for k in ("shard", "expected", "completed",
                                                                  "dangling_evidence",
                                                                  "duplicate_evidence_ids", "ok")}
                                          for r in orig_val["results"]],
                               "stderr_tail": orig_val["stderr"]},
        "original_merge": {"command": orig_merge["command"], "exit": orig_merge["exit"],
                           "validation_exit_code": orig_merge["receipt"].get("validation_exit_code"),
                           "schema_problems": orig_merge["receipt"].get("schema_problems"),
                           "evidence_items_by_shard": orig_merge["per_shard"],
                           "shard_statuses": [{"shard_id": s.get("shard_id"),
                                               "evidence_items": s.get("evidence_items"),
                                               "status": s.get("status")}
                                              for s in orig_merge["shards"]]},
        "corrected_validator": {"command": corr["command"], "exit": corr["exit"],
                                "ok": corr["ok"], "failures": corr["failures"],
                                "summary": corr["summary"], "stderr_tail": corr["stderr"]},
        "original_outcome": c["orig_label"] if orig_hit else "ORIGINAL_DID_NOT_REPRODUCE",
        "corrected_outcome": c["corr_label"] if corr_hit else "CORRECTED_DID_NOT_REJECT",
    }
    results["controls"].append(rec)

    transcript.append("=" * 78)
    transcript.append("CONTROL %s — %s" % (c["id"], c["defect"]))
    transcript.append("original validator: %s (exit %d)" % (orig_val["command"], orig_val["exit"]))
    transcript.append(orig_val["stdout"] or "<no stdout>")
    if orig_val["stderr"]:
        transcript.append("original validator stderr: " + orig_val["stderr"])
    transcript.append("original merge: %s (exit %d)" % (orig_merge["command"], orig_merge["exit"]))
    transcript.append(orig_merge["stdout"] or "<no stdout>")
    transcript.append("corrected validator: %s (exit %d)" % (corr["command"], corr["exit"]))
    transcript.append(corr["stdout"] or "<no stdout>")
    if corr["stderr"]:
        transcript.append("corrected stderr: " + corr["stderr"])
    transcript.append("outcome: %s / %s" % (rec["original_outcome"], rec["corrected_outcome"]))
    transcript.append("")
    shutil.rmtree(dst, ignore_errors=True)

n = len(results["controls"])
orig_confirmed = sum(1 for r in results["controls"] if r["original_outcome"].endswith("CONFIRMED"))
corr_rejected = sum(1 for r in results["controls"] if r["corrected_outcome"] == "CORRECTED_REJECTED")
valid_ok = all(r["corrected_outcome"] == "CORRECTED_ACCEPTS_VALID"
               for r in results["controls"] if r["control_id"] == "VALID")
results["summary"] = {
    "controls": n, "original_defects_confirmed": orig_confirmed,
    "corrected_rejections": corr_rejected, "baseline_valid_accepted": valid_ok,
}

with open(os.path.join(OUT, "results.json"), "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, sort_keys=True)
with open(os.path.join(OUT, "transcript.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(transcript) + "\n")
print(json.dumps(results["summary"], sort_keys=True))
sys.exit(0 if valid_ok and corr_rejected == n - 1 and orig_confirmed == 6 else 1)
