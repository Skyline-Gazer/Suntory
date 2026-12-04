#!/usr/bin/env python3
"""Stage 1: disable only inventoried obsolete routes; no issue transitions or dispatch."""
import hashlib, json, subprocess, sys

IDS = {"THEB-28":["01a239b9-156a-7194-82c0-e48a59cf7c1b","01a239b9-1bf7-70ea-8706-e4352fb103ee","01a239c7-7ec3-764f-8a41-7f42b762e297","01a239e3-9ab5-74ab-849f-8f225684eb14","01a239e3-ef6b-711c-9092-b2016f822bf7","01a23a32-8ceb-7251-ac3d-badcea39981b","01a23a33-2f9e-7008-b62f-3d1d1186c516","01a23a60-88f7-7594-874e-2fa15135ad54","01a23ac9-5b94-70e4-b837-c0dd6dac12ad","01a23ac9-61e0-7132-91cb-6ba2badaaf75","01a23ac9-6818-7c48-97cc-a9cbc1705ba0","01a23ac9-6b77-7450-a8c0-72e204f4f320","01a23ac9-6e94-75df-ac8f-dd6f207d381c","01a23ac9-7296-7abc-a255-d2624de2fbae","01a23ac9-75b6-7d98-80d9-c56cdf0ece9e","01a23ac9-78f7-72be-ba32-2d33204dc00f","01a23ac9-7d1d-7909-868b-df085d3571c5","01a23ac9-81a2-7ce0-86e4-10889f20b6b9","01a23ac9-86be-716e-84a4-22caada7b96e","01a23ac9-8b50-745b-bab0-cf905df244ca","01a23ac9-9125-7152-81cb-0daf15150c50","01a23ac9-9538-7de1-8d39-cc57ae77348d","01a23ac9-9863-7ddc-9569-3ba4e6f11974","01a23fe6-d06d-707c-ba80-2843325b2c83","01a23fe6-d5c4-7e81-a595-d2f207d12758","01a23fe6-d996-71e8-8077-27f0b9d7c1ce","01a23fe6-dd99-776e-beb3-5132b900e372","01a23fe6-e0f3-731a-8890-42ef7bd6e429","01a23fe6-e7b8-7116-93d7-1aa93dc7b723"],"THEB-39":["01a23ac9-120c-7cab-b76b-70734a166d12"],"THEB-40":["01a23ac9-19ac-7a52-bdf1-bfed63810bd8"],"THEB-41":["01a23ac9-1d91-7d52-b67c-f3191399575c"],"THEB-42":["01a23ac9-209c-708a-9c13-d11800cb2ded"],"THEB-43":["01a23ac9-16a0-7703-9e70-fedc6de8f284"],"THEB-44":["01a23ac9-9d1a-73e9-8c33-8bc8f69430e8"],"THEB-45":["01a23ac9-a0f5-7f00-b527-90ed1c048373"],"THEB-49":["01a2401c-8679-716d-b8b8-ea9cf2a0ad16"]}
KEEP = set(["01a239b9-156a-7194-82c0-e48a59cf7c1b","01a239b9-1bf7-70ea-8706-e4352fb103ee","01a239c7-7ec3-764f-8a41-7f42b762e297","01a239e3-9ab5-74ab-849f-8f225684eb14","01a239e3-ef6b-711c-9092-b2016f822bf7","01a23a32-8ceb-7251-ac3d-badcea39981b","01a23a33-2f9e-7008-b62f-3d1d1186c516","01a23a60-88f7-7594-874e-2fa15135ad54"])
DIGEST = "65a1ca0e3241545d25cb5ac384847d8f3b2426d0c2a6d4c1500e9b12294c1e84"
KEYS = ("id", "agent_name", "kind", "condition", "event_types", "mode", "fire_count", "filter_agent_id")
DONE = {29, 30, 31, 32, 33, 34, 36}
BLOCKED = {38, 49}
REVIEW = {37, 46, 47}


def stop(msg):
    raise SystemExit("STOP: " + msg)


def cli(*args):
    return json.loads(subprocess.check_output(["multica", *args, "--output", "json"], text=True))


def project(row):
    return {key: row.get(key) for key in KEYS}


def status(n):
    return "done" if n in DONE else "blocked" if n in BLOCKED else "in_review" if n in REVIEW else "todo"


def inactive(n):
    issue = f"THEB-{n}"
    row = cli("issue", "get", issue)
    if row.get("identifier") != issue or row.get("status") != status(n):
        stop(f"issue identity/status changed: {issue}")
    runs = cli("issue", "runs", issue, "--active")
    if runs != []:
        stop(f"active or unknown runs: {issue}")


def inventory():
    snapshot, enabled = {}, set()
    for n in range(28, 50):
        issue = f"THEB-{n}"
        inactive(n)
        rules = cli("issue", "wakeup", "list", issue)
        if not isinstance(rules, list):
            stop(f"unexpected list format: {issue}")
        ids = set(IDS.get(issue, []))
        selected = [r for r in rules if r.get("id") in ids]
        if len(selected) != len(ids) or {r.get("id") for r in selected} != ids:
            stop(f"missing/duplicate inventoried rule: {issue}")
        if any(r.get("enabled") is True and r.get("id") not in ids for r in rules):
            stop(f"new enabled route: {issue}")
        if any(type(r.get("enabled")) is not bool for r in selected):
            stop(f"unknown enabled state: {issue}")
        snapshot[issue] = sorted(map(project, selected), key=lambda r: r["id"])
        enabled.update(r["id"] for r in selected if r["enabled"])
    actual = hashlib.sha256(json.dumps(snapshot, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()).hexdigest()
    if actual != DIGEST:
        stop("inventoried routing configuration changed; no further writes")
    return snapshot, enabled


def main():
    if sys.argv[1:] not in (["--apply"], ["--check"]):
        stop("use --check or --apply")
    agents = [a for a in cli("agent", "list") if a.get("name", "").startswith("Suntory")]
    if len(agents) != 6 or any(a.get("status") != "idle" for a in agents):
        stop("Suntory agent inventory not idle")
    snapshot, enabled = inventory()
    all_ids = {r for rows in IDS.values() for r in rows}
    target = all_ids - KEEP
    print(f"PREFLIGHT_PASS: {len(all_ids)} known; {len(target)} retire; {len(KEEP)} retain", flush=True)
    if sys.argv[1] == "--check":
        print(f"PENDING_DISABLE={len(enabled & target)}")
        return
    for issue, rows in snapshot.items():
        for expected in rows:
            rid = expected["id"]
            if rid not in target:
                continue
            inactive(int(issue.split("-")[1]))
            current = cli("issue", "wakeup", "get", issue, rid)
            if project(current) != expected or type(current.get("enabled")) is not bool:
                stop(f"route changed during apply: {issue}")
            if current["enabled"]:
                cli("issue", "wakeup", "disable", issue, rid)
            after = cli("issue", "wakeup", "get", issue, rid)
            if project(after) != expected or after.get("enabled") is not False:
                stop(f"disable not verified: {issue}")
    _, remaining = inventory()
    if remaining & target or remaining != (enabled & KEEP):
        stop("unexpected remaining routes")
    print(f"ROUTING_PASS: {len(target)} obsolete disabled, {len(remaining)} retained enabled")
    print("NO_TASK_DISPATCH / NO_STATUS_OR_DEPENDENCY_CHANGE / NO_W1_RELEASE")


if __name__ == "__main__":
    main()
