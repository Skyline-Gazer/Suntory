#!/usr/bin/env python3
"""OD-03 / OD-10 isolation receipts for REA-WP-01 Attempt-02.

Modes:
  prepare       verify immutable inputs, source-worktree read-only state,
                original-artifact immutability, worktree cleanliness, branch state
  write-scope   validate the predicted publication write set against the exact
                versioned allowlist (called before the manifest is generated)
  verify-staged compare the actually staged path set with the predicted set
                (prints JSON; writes nothing inside the repository)
"""
import json, os, subprocess, sys, datetime

ROOT = subprocess.run(["git", "-C", os.path.dirname(os.path.abspath(__file__)),
                       "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip()
WPREL = "docs/audit/retrospective-2026-12/wp-01"
WP = os.path.join(ROOT, WPREL)
OUT = os.path.join(WP, "attempt-02", "isolation")
SOURCE = "/home/ian/workspace/rea/rea-wp-01-source"
B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
TREE = "9a91e06e1928f55a2088b42f379e4abb22a133a6"
PRODUCER = "6082759e0e5c680321aa3146c476b96cbdb5c692"
QA = "9baa855fe91c43e63eb67f9993ad9f1733d3f963"
BRANCH = "audit/rea-2026-12"
ALLOW = [WPREL + "/attempt-02/", WPREL + "/shards/"]
PREDICTED_MANIFEST = WPREL + "/attempt-02/manifest.json"

def git(*args, cwd=ROOT):
    p = subprocess.run(["git", "-C", cwd] + list(args), capture_output=True, text=True)
    return p.returncode, p.stdout.strip(), p.stderr.strip()

def sha(path):
    import hashlib
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()

def allowed(rel):
    if not rel.startswith(WPREL + "/"):
        return False
    tail = rel[len(WPREL) + 1:]
    if tail.startswith("attempt-02/"):
        return True
    parts = tail.split("/")
    return len(parts) >= 3 and parts[0] == "shards" and parts[2] == "attempt-02"

def status_paths():
    rc, out, err = git("status", "--porcelain", "-uall")
    rows = []
    for line in out.splitlines():
        if not line.strip():
            continue
        xy = line[:2]
        path = line[3:].strip()
        if " -> " in path:
            path = path.split(" -> ", 1)[1]
        rows.append((xy, path))
    return rows

def write(name, obj):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2, sort_keys=True)
    print(json.dumps({k: obj[k] for k in obj if k in ("mode", "ok", "captured_utc")}, sort_keys=True))

def prepare():
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    head = git("rev-parse", "HEAD")[1]
    rows = status_paths()
    allowed_paths = sorted(p for _, p in rows if allowed(p))
    disallowed = sorted(p for _, p in rows if not allowed(p))
    tracked = git("diff", "--name-only", "HEAD")[1].splitlines()
    tracked = [p for p in tracked if p]
    orig_diff = git("diff", "--name-only", QA, "--", WPREL)[1].splitlines()
    src_head = git("rev-parse", "HEAD", cwd=SOURCE)[1]
    src_tree = git("rev-parse", "HEAD^{tree}", cwd=SOURCE)[1]
    src_status = git("status", "--porcelain", "-uall", cwd=SOURCE)[1].splitlines()
    src_status = [l for l in src_status if l.strip()]
    remote = git("ls-remote", "origin", "refs/heads/" + BRANCH)[1]
    remote_dev = git("ls-remote", "origin", "refs/heads/dev")[1]
    qa_absent = not os.path.exists(os.path.join(WP, "attempt-02", "qa-receipt.json"))
    orig_hashes = {}
    for rel in ("manifest.json", "evidence.jsonl", "qa-receipt.json"):
        disk = os.path.join(WP, rel)
        committed = git("show", QA + ":" + WPREL + "/" + rel)[1]
        orig_hashes[rel] = {
            "disk_sha256": sha(disk) if os.path.exists(disk) else None,
            "committed_at_failed_qa_sha256": __import__("hashlib").sha256(committed.encode()).hexdigest(),
        }
    obj = {
        "mode": "prepare",
        "captured_utc": now,
        "audit_worktree": ROOT,
        "head": head,
        "head_expected": QA,
        "head_ok": head == QA,
        "branch": BRANCH,
        "tracked_modifications": tracked,
        "tracked_modifications_empty": not tracked,
        "attempt01_diff_vs_failed_qa_receipt": orig_diff,
        "attempt01_unmodified": not orig_diff,
        "changed_paths_allowed": allowed_paths,
        "changed_paths_disallowed": disallowed,
        "worktree_clean_outside_scope": not disallowed,
        "source_worktree": {
            "path": SOURCE,
            "head": src_head,
            "head_expected": B,
            "head_ok": src_head == B,
            "tree": src_tree,
            "tree_expected": TREE,
            "tree_ok": src_tree == TREE,
            "status_porcelain": src_status,
            "clean_readonly": not src_status,
        },
        "original_artifact_hashes": orig_hashes,
        "qa_receipt_absent": qa_absent,
        "remote_branch": remote,
        "remote_dev": remote_dev,
        "write_allowlist": ALLOW,
        "baseline": B,
        "baseline_tree": TREE,
        "producer_commit": PRODUCER,
        "failed_qa_receipt_commit": QA,
    }
    ok = (obj["head_ok"] and obj["worktree_clean_outside_scope"]
          and obj["attempt01_unmodified"] and obj["source_worktree"]["head_ok"]
          and obj["source_worktree"]["tree_ok"] and obj["source_worktree"]["clean_readonly"]
          and qa_absent)
    obj["ok"] = ok
    write("preparation.json", obj)
    return 0 if ok else 1

def predicted_set():
    paths = set()
    for base in (os.path.join(WP, "attempt-02"),):
        for root, _, files in os.walk(base):
            for fn in files:
                rel = os.path.relpath(os.path.join(root, fn), ROOT)
                paths.add(rel)
    shards = os.path.join(WP, "shards")
    for d in sorted(os.listdir(shards)):
        a2 = os.path.join(shards, d, "attempt-02")
        if os.path.isdir(a2):
            for root, _, files in os.walk(a2):
                for fn in files:
                    rel = os.path.relpath(os.path.join(root, fn), ROOT)
                    paths.add(rel)
    paths.add(PREDICTED_MANIFEST)
    paths.add(WPREL + "/attempt-02/isolation/write-scope.json")
    return paths

def write_scope():
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    pred = sorted(predicted_set())
    bad = [p for p in pred if not allowed(p)]
    qa_in = [p for p in pred if p.endswith("/attempt-02/qa-receipt.json")]
    rows = status_paths()
    disallowed_now = sorted(p for _, p in rows if not allowed(p))
    obj = {
        "mode": "write-scope",
        "captured_utc": now,
        "write_allowlist": ALLOW,
        "predicted_write_set": pred,
        "predicted_count": len(pred),
        "disallowed_predicted_paths": bad,
        "qa_receipt_in_predicted_set": qa_in,
        "staged_changes_at_receipt_time": git("diff", "--cached", "--name-only")[1].splitlines(),
        "worktree_disallowed_paths": disallowed_now,
        "manifest_path_in_set": PREDICTED_MANIFEST in pred,
        "notes": [
            "Generated before merge_effective.py writes attempt-02/manifest.json.",
            "The predicted set already contains attempt-02/manifest.json, so the post-merge staged set can be compared for exact equality.",
            "No Attempt-01 artifact and no failed QA receipt is in the predicted set.",
        ],
    }
    ok = not bad and not qa_in and not disallowed_now and obj["manifest_path_in_set"]
    obj["ok"] = ok
    write("write-scope.json", obj)
    return 0 if ok else 1

def verify_staged():
    pred = set(predicted_set())
    staged = set(p for p in git("diff", "--cached", "--name-only")[1].splitlines() if p)
    missing = sorted(pred - staged)
    extra = sorted(staged - pred)
    bad = sorted(p for p in staged if not allowed(p))
    obj = {
        "mode": "verify-staged",
        "predicted_count": len(pred),
        "staged_count": len(staged),
        "missing_from_stage": missing,
        "extra_in_stage": extra,
        "disallowed_staged": bad,
        "exact_match": not missing and not extra and not bad,
        "ok": not missing and not extra and not bad,
    }
    print(json.dumps(obj, indent=2, sort_keys=True))
    return 0 if obj["ok"] else 1

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode == "prepare":
        sys.exit(prepare())
    if mode == "write-scope":
        sys.exit(write_scope())
    if mode == "verify-staged":
        sys.exit(verify_staged())
    print("usage: isolation_check.py prepare|write-scope|verify-staged")
    sys.exit(2)
