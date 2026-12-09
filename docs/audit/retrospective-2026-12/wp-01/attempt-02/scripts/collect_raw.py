#!/usr/bin/env python3
"""Attempt-02 raw evidence collector (network). Reads GitHub API + external refs.

Writes compact raw JSON into attempt-02/raw/ and a capture manifest with
timestamps and digests. This is a record of *present-day* API state; frozen
snapshots from Attempt 01 remain the historical baseline.
"""
import subprocess, json, os, hashlib, datetime, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(BASE, "raw")
REPO = "Skyline-Gazer/Suntory"
CAPTURE = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
REFS = {
    "firefly": "https://github.com/CuteLeaf/Firefly.git",
    "fuwari": "https://github.com/saicaca/fuwari.git",
    "kirari": "https://github.com/markd3ng/KIRARI.git",
    "mizuki": "https://github.com/matsuzaka-yuki/Mizuki.git",
    "shirone": "https://github.com/LyraVoid/Shirone.git",
    "shirones": "https://github.com/yCENzh/shirones.git",
    "shirone-content": "https://github.com/LyraVoid/Shirone-Content.git",
    "shirone-fork": "https://github.com/markd3ng/Shirone.git",
    "legacy-markd3ng": "https://github.com/markd3ng/Suntory.git",
    "firefly-docs": "https://github.com/Skyline-Gazer/Firefly-Docs",
}

def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    return p.returncode, p.stdout, p.stderr

def sha(b):
    return hashlib.sha256(b).hexdigest()

manifest = {"capture_utc": CAPTURE, "repo": REPO, "files": {}}

def save(name, text):
    path = os.path.join(RAW, name)
    data = text.encode()
    with open(path, "wb") as f:
        f.write(data)
    manifest["files"][name] = {"bytes": len(data), "sha256": sha(data)}
    print("saved", name, len(data), sha(data)[:12])

# 1. All issue+PR conversation comments (trimmed). Use --paginate per page jq.
rc, out, err = run(["gh", "api", "--paginate", f"repos/{REPO}/issues/comments?per_page=100",
                    "--jq", ".[] | {id,issue_url,html_url,created_at,updated_at,user:.user.login,body}"])
if rc != 0:
    print("ERR issue comments:", err[:300]); sys.exit(1)
save("api-issue-comments.jsonl", out)

# 2. Collaborators
rc, out, err = run(["gh", "api", f"repos/{REPO}/collaborators", "--jq",
                    ".[] | {login,permissions,role_name}"])
save("api-collaborators.jsonl", out)

# 3. Events (push/relevant) - up to 4 pages
rc, out, err = run(["gh", "api", "--paginate",
                    f"repos/{REPO}/events?per_page=100",
                    "--jq", ".[] | {id,type,actor:.actor.login,created_at,payload:{before:.payload.before,head:.payload.head,ref:.payload.ref}}"])
save("api-events.jsonl", out)

# 4. Current refs
rc, out, err = run(["gh", "api", "--paginate", f"repos/{REPO}/git/refs?per_page=100",
                    "--jq", ".[] | {ref,sha:.object.sha,type:.object.type}"])
save("api-refs.jsonl", out)

# 5. PR 112/113 and file/commit authenticity anchors
for n in (112, 113):
    rc, out, err = run(["gh", "api", f"repos/{REPO}/pulls/{n}", "--jq",
                        "{number,state,merged_at,merge_commit_sha,created_at,updated_at,head:.head.sha,base:.base.ref}"])
    save(f"api-pr-{n}.json", out.strip())

# 6. External refs via ls-remote
ext_lines = []
for name, url in REFS.items():
    rc, out, err = run(["git", "ls-remote", "--heads", "--tags", url])
    rec = {"repo": name, "url": url, "exit": rc,
           "refs": [l.split("\t") for l in out.strip().splitlines() if l.strip()] if rc == 0 else [],
           "error": err.strip()[:200]}
    ext_lines.append(rec)
save("external-refs.json", json.dumps(ext_lines, indent=2, sort_keys=True))

with open(os.path.join(RAW, "raw-capture-manifest.json"), "w") as f:
    json.dump(manifest, f, indent=2, sort_keys=True)
print("CAPTURE", CAPTURE)
