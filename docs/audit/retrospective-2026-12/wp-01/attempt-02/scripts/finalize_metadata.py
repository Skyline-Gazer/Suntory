#!/usr/bin/env python3
"""Finalize Attempt-02 shard manifests with recovered contributor identity.

Attempt-02 shards reuse Attempt-01 evidence by immutable reference; the
Attempt-02 correction itself was produced by the correction principal session.
"""
import json, os, glob

BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WP = BASE
A2 = os.path.join(WP, "attempt-02")
ident = json.load(open(os.path.join(A2, "identity-reconciliation.json"), encoding="utf-8"))
corr = ident["correction_producer"]["session_id"]
orig = ident["original_producer"]["recovered_principal_session_id"]
qa = ident["prior_independent_qa"]["session_id"]

updated = []
for p in sorted(glob.glob(os.path.join(WP, "shards", "*", "attempt-02", "shard-manifest.json"))):
    d = json.load(open(p, encoding="utf-8"))
    d["owner_identity"] = corr
    d["owner_role"] = "correction producer (principal execution session)"
    d["contributor_identity"] = {
        "correction_producer_session_id": corr,
        "original_producer_principal_session_id": orig,
        "prior_independent_qa_session_id": qa,
        "attempt01_reuse": "Attempt-01 shard outputs reused by immutable path/digest; see reused_attempt01.",
    }
    if d.get("shard_id") == "WP01-RECON":
        d["assigned_ids"] = 0
        d["completed_ids"] = 0
        d["coordination_shard"] = True
        d["contributes_to"] = ["coverage", "validation", "non_pass_reconciliation", "identity"]
        d["note"] = ("RECON is a first-class coordination shard with no assigned criterion IDs; "
                     "it represents coverage, validation and identity reconciliation and is "
                     "counted separately from the six criterion-bearing shards.")
        d["represented_shards"] = 7
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f, indent=2, sort_keys=True)
    updated.append(os.path.relpath(p, WP))

print(json.dumps({"updated": updated, "correction_session": corr,
                  "original_producer_session": orig, "prior_qa_session": qa}, sort_keys=True))
