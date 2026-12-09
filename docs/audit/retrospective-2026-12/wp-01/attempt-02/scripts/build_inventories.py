#!/usr/bin/env python3
"""Build Attempt-02 inventories from Attempt-01 artifacts + pinned git objects.

Deterministic: no wall-clock values in data files. Emits TSV under attempt-02/inventories
and per-shard attempt-02 inventory fragments.
"""
import csv, json, os, subprocess, hashlib, gzip, collections, re, sys

ROOT = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip()
BASE = os.path.join(ROOT, "docs/audit/retrospective-2026-12/wp-01")
A2 = os.path.join(BASE, "attempt-02")
INV = os.path.join(A2, "inventories")
A1 = BASE

def git(*args):
    p = subprocess.run(["git", "-C", ROOT] + list(args), capture_output=True, text=True)
    return p.stdout

def sha_bytes(b):
    return hashlib.sha256(b).hexdigest()

def sha_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()

def wtsv(path, header, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter="\t", lineterminator="\n")
        w.writerow(header)
        w.writerows(rows)

# ---- canonical commit set: canonical ID <-> SHA from GIT matrix ----
grows = list(csv.DictReader(open(os.path.join(A1, "shards/GIT/shard-matrix.tsv")), delimiter="\t"))
sha2cid = {r["sha"]: r["commit_id"] for r in grows}
cset = set(sha2cid)
commits = [r["sha"] for r in grows]
# parents map from git
parents = {}
for line in git("log", "--all", "--format=%H %P").splitlines():
    parts = line.split()
    if parts and parts[0] in cset:
        parents[parts[0]] = parts[1:]

# ---- commit metadata from attempt-01 ----
meta = {}
for r in csv.reader(open(os.path.join(A1, "evidence/git-canonical/commits.tsv")), delimiter="\t"):
    if not r: continue
    meta[r[0]] = {"parent": r[1], "author": r[2], "email": r[3], "author_date": r[4],
                  "committer_date": r[5], "subject": r[6] if len(r) > 6 else ""}

# ---- paths per commit (attempt-01 occurrences) ----
occ = []
for fn in ("paths-suntory-window.tsv.gz", "paths-post-import-window.tsv.gz"):
    with gzip.open(os.path.join(A1, "evidence/git-canonical", fn), "rt") as f:
        for line in f:
            p = line.rstrip("\n").split("\t")
            if len(p) >= 3:
                occ.append((p[0], p[1], p[2]))
print("path occurrences:", len(occ))
by_commit = collections.defaultdict(list)
for c, s, p in occ:
    by_commit[c].append((s, p))
uniq_paths = sorted({p for _, _, p in occ})
print("unique paths:", len(uniq_paths))

# per-commit changed-path summary over canonical commits
rows = []
for c in commits:
    lst = by_commit.get(c)
    if lst is None:
        # merge commits are not emitted by default git log --name-status; mark separately
        pars = parents.get(c, [])
        kind = "merge" if len(pars) > 1 else "empty_or_unemitted"
        rows.append([sha2cid.get(c, ""), c, kind, 0, 0, 0, 0, "", len(pars), " ".join(pars)])
    else:
        a = sum(1 for s, _ in lst if s == "A"); m = sum(1 for s, _ in lst if s == "M"); d = sum(1 for s, _ in lst if s == "D")
        rows.append([sha2cid.get(c, ""), c, "change", len(lst), a, m, d, "", len(parents.get(c, [])), " ".join(parents.get(c, []))])
wtsv(os.path.join(INV, "change-paths-summary.tsv"),
     ["commit_id", "sha", "kind", "occurrences", "added", "modified", "deleted", "note", "parent_count", "parents"], rows)

# unique vs occurrences artifact
with open(os.path.join(INV, "unique-paths.txt"), "w") as f:
    f.write("\n".join(uniq_paths) + "\n")

# deleted / renamed / reverted (renames need -M; attempt-01 used no rename detection)
deleted = sorted({p for _, s, p in occ if s == "D"})
wtsv(os.path.join(INV, "deleted-paths.tsv"), ["path", "occurrences"],
     [[p, sum(1 for _, s, q in occ if q == p and s == "D")] for p in deleted])

renames = []
for line in git("log", "--all", "-M", "--diff-filter=R", "--name-status", "--format=%H").splitlines():
    if not line.strip(): continue
    if re.fullmatch(r"[0-9a-f]{40}", line.strip()):
        cur = line.strip()
        continue
    parts = line.split("\t")
    if len(parts) >= 3 and parts[0].startswith("R"):
        src, dst = parts[-2], parts[-1]
        if cur in cset:
            renames.append([sha2cid.get(cur, ""), cur, parts[0], src, dst])
wtsv(os.path.join(INV, "renamed-changes.tsv"), ["commit_id", "sha", "status", "old_path", "new_path"], renames)

reverts = [[sha2cid.get(c, ""), c, meta.get(c, {}).get("subject", "")] for c in commits
           if meta.get(c, {}).get("subject", "").lower().startswith("revert")]
wtsv(os.path.join(INV, "reverted-commits.tsv"), ["commit_id", "sha", "subject"], reverts)

# ---- merge commits and per-parent diff summaries ----
merges = [c for c in commits if len(parents.get(c, [])) > 1]
mrows = []
for c in merges:
    ps = parents[c]
    def diffsum(p):
        out = git("diff", "--name-status", p, c)
        lines = [l for l in out.splitlines() if l.strip()]
        return len(lines), sha_bytes(out.encode())
    n1, h1 = diffsum(ps[0])
    n2, h2 = diffsum(ps[1]) if len(ps) > 1 else (0, "")
    mrows.append([sha2cid.get(c, ""), c, len(ps), " ".join(ps), n1, h1, n2, h2,
                  meta.get(c, {}).get("subject", "")])
wtsv(os.path.join(INV, "merge-parent-diffs.tsv"),
     ["commit_id", "merge_commit", "parent_count", "parents", "first_parent_files", "first_parent_diff_sha256",
      "second_parent_files", "second_parent_diff_sha256", "subject"], mrows)
print("merge commits:", len(merges), "renames:", len(renames), "reverts:", len(reverts), "deleted paths:", len(deleted))

# ---- WPs and gates from pinned DAG (84e06ad5) ----
dag = json.loads(git("show", "84e06ad5:docs/analysis/2026-12-02-round2-neon-planning-closeout/02-corrected-execution-dag.json"))
wp_rows = []
for w in dag.get("work_packages", []):
    wp_rows.append(["WP-R2-" + w["id"], w.get("id"), w.get("wave", ""), w.get("track", ""),
                    (w.get("engineering_objective", "") or "")[:160]])
# L5 units from pinned L5 doc
l5_doc = git("show", "75e2350a:docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md")
l5_ids = sorted(set(re.findall(r"\bL5-WP-[0-9]{2}[A-C]?\b", l5_doc)))
for lid in l5_ids:
    wp_rows.append(["WP-L5-" + lid, lid, "L5", "l5", ""])
wtsv(os.path.join(INV, "wp-inventory.tsv"), ["stable_id", "native_id", "stage_or_wave", "track", "objective"], wp_rows)

gate_rows = []
for g in dag.get("external_gates", []):
    gate_rows.append(["GATE-R2-" + g["id"], g.get("id"), "external_gate", g.get("current_status", ""),
                      g.get("authority_owner", ""), (g.get("description", "") or "")[:160]])
for a in dag.get("authorization_levels", []):
    gid = a.get("gate_id") or a.get("level") or "AUTH"
    gate_rows.append(["GATE-R2-" + gid, gid, "authorization_gate", a.get("status", ""), "", a.get("name", "")])
# L5 gates: derive from L5 WP contracts where present
for m in re.finditer(r"\b(L5-G[0-9A-Z-]+|GATE-[A-Z0-9-]+)\b", l5_doc):
    gid = m.group(1)
    gate_rows.append(["GATE-L5-" + gid, gid, "l5_gate", "", "", ""])
# dedupe by stable_id
seen = set(); gel = []
for r in gate_rows:
    if r[0] in seen: continue
    seen.add(r[0]); gel.append(r)
wtsv(os.path.join(INV, "gate-inventory.tsv"), ["stable_id", "native_id", "kind", "status", "owner", "description"], gel)

edge_rows = []
for e in dag.get("edges", []):
    edge_rows.append(["EDGE-R2-" + sha_bytes((e.get("from","")+"->"+e.get("to","")).encode())[:12],
                      e.get("from"), e.get("to"), e.get("type", ""), e.get("predicate", ""), e.get("reason", "")])
wtsv(os.path.join(INV, "gate-edge-inventory.tsv"), ["stable_id", "from", "to", "type", "predicate", "reason"], edge_rows)

# ---- decisions / requirements ----
tok = collections.Counter(); tok_src = collections.defaultdict(set)
for r in csv.DictReader(open(os.path.join(A1, "shards/ISSUE/shard-matrix.tsv")), delimiter="\t"):
    for t in re.split(r"[;,]", r.get("requirement_or_decision_ids", "")):
        t = t.strip()
        if t:
            tok[t] += 1; tok_src[t].add(r.get("source_id"))
for c in dag.get("authority_comments", []):
    t = "AUTH-ISSUE-%s-C%s" % (c.get("issue"), c.get("comment_id"))
    tok[t] += 1; tok_src[t].add("issue#" + str(c.get("issue")))
dec_rows = []
for k in sorted(tok):
    cls = re.match(r"([A-Za-z]+(?:-[A-Za-z]+)?)", k)
    dec_rows.append([k, cls.group(1) if cls else "", tok[k], ";".join(sorted(tok_src[k])[:20])])
wtsv(os.path.join(INV, "decision-requirement-inventory.tsv"),
     ["stable_id", "id_class", "issue_ref_count", "source_issues"], dec_rows)

# ---- tests ----
lsB = git("ls-tree", "-r", "--name-only", "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd")
test_re = re.compile(r"(^|/)(tests?|__tests__|e2e)/|\.(test|spec)\.[cm]?[jt]sx?$|\.test\.mjs$")
test_paths = sorted({p for p in lsB.splitlines() if test_re.search(p)})
hist_test = sorted({p for p in uniq_paths if test_re.search(p)})
trows = []
for i, p in enumerate(sorted(set(test_paths) | set(hist_test)), 1):
    inc = p in test_paths
    occ_n = sum(1 for _, _, q in occ if q == p)
    trows.append(["TEST-%04d" % i, p, "present_at_B" if inc else "historical_only", occ_n])
wtsv(os.path.join(INV, "test-inventory.tsv"), ["stable_id", "path", "presence", "change_occurrences"], trows)
print("tests:", len(trows), "(at B:", len(test_paths), ", historical union:", len(set(test_paths)|set(hist_test)), ")")

# ---- active writers ----
authors = collections.Counter(); emails = collections.defaultdict(set); dates = collections.defaultdict(list)
for c, m in meta.items():
    authors[m["author"]] += 1; emails[m["author"]].add(m["email"]); dates[m["author"]].append(m["committer_date"])
aw = []
for i, (a, n) in enumerate(sorted(authors.items(), key=lambda x: (-x[1], x[0])), 1):
    aw.append(["AW-%04d" % i, a, ";".join(sorted(emails[a])), n, min(dates[a]), max(dates[a])])
wtsv(os.path.join(INV, "active-writers-commits.tsv"), ["stable_id", "author", "emails", "commit_count", "first_commit", "last_commit"], aw)
# API collaborators + event actors
try:
    coll = [json.loads(l) for l in open(os.path.join(A2, "raw/api-collaborators.jsonl")) if l.strip()]
    ev = [json.loads(l) for l in open(os.path.join(A2, "raw/api-events.jsonl")) if l.strip()]
except Exception:
    coll, ev = [], []
ev_actors = collections.Counter(e.get("actor", "") for e in ev if e.get("actor"))
wrows = [["API-COLLAB", c.get("login", ""), "collaborator", json.dumps(c.get("permissions", {})), ""] for c in coll]
for a, n in sorted(ev_actors.items(), key=lambda x: (-x[1], x[0])):
    wrows.append(["API-EVENT-ACTOR", a, "event_actor", "events_retained=%d" % n, ""])
wtsv(os.path.join(INV, "active-writers-api.tsv"), ["stable_id", "actor", "kind", "detail", "note"], wrows)
print("authors:", len(aw), "api collaborators:", len(coll), "event actors:", len(ev_actors))

# ---- external evidence ----
ext = json.load(open(os.path.join(A2, "raw/external-refs.json")))
erows = []
for rec in ext:
    for ref, sha in rec.get("refs", []):
        erows.append([rec["repo"], rec["url"], ref, sha])
wtsv(os.path.join(INV, "external-evidence.tsv"), ["repo", "url", "ref", "sha"], erows)
print("external refs:", len(erows), "repos:", len(ext))

# ---- counts summary ----
summary = {
    "canonical_commits": len(commits),
    "merge_commits": len(merges),
    "path_occurrences": len(occ),
    "unique_paths": len(uniq_paths),
    "deleted_paths": len(deleted),
    "renamed_changes": len(renames),
    "reverted_commits": len(reverts),
    "wps": len(wp_rows),
    "gates": len(gel),
    "gate_edges": len(edge_rows),
    "decision_requirement_ids": len(dec_rows),
    "tests": len(trows),
    "test_files_at_B": len(test_paths),
    "authors": len(aw),
    "external_refs": len(erows),
}
with open(os.path.join(INV, "inventory-summary.json"), "w") as f:
    json.dump(summary, f, indent=2, sort_keys=True)
print(json.dumps(summary, indent=2, sort_keys=True))
