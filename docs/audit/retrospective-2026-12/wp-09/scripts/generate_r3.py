#!/usr/bin/env python3
"""Evaluate frozen G09 predicates and regenerate the producer artifacts from raw captures."""
from collections import Counter
import hashlib
import json
from pathlib import Path
import subprocess

from capture_r3 import FREEZE, RETRY_FREEZE
from wp09_config import AUDIT_ROOT, BASELINE_B, CUTOFF_UTC, FIREFLY_SHA, REPO_ROOT, WP09_ROOT

WP = Path(WP09_ROOT)
SHARDS = ("S1", "S2", "S3", "S4")
ADMISSION = "029ab03acdac518ccf8c3a708c47a8a7c2da8a04"


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_json(path):
    return json.loads(path.read_text())


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2) + "\n")


def read_rows(path):
    return [json.loads(line) for line in path.read_text().splitlines()]


def write_rows(path, rows):
    path.write_text("".join(json.dumps(row) + "\n" for row in rows))


def effective_register(root):
    directory = root / "scenarios/r3"
    retry = {row["scenario_id"]: {**row, "capture_attempt": "retry"}
             for row in read_rows(directory / "retry-register.jsonl")}
    return [retry.get(row["scenario_id"], row) for row in read_rows(directory / "scenario-register.jsonl")]


def git(*args):
    return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def ordered(events, names):
    cursor = iter(events)
    return all(any(event == name for event in cursor) for name in names)


def get_style(frame, selector):
    return frame.get("styles", {}).get(selector) or {}


def identities(sample, selector):
    return {get_style(frame, selector).get("id") for frame in [sample["before"], sample["end"], *sample["frames"]]} - {None}


def effects(sample, selector, name=None):
    tokens = identities(sample, selector)
    return [effect for effect in sample["effects"] if effect["target"] in tokens and
            (name is None or effect["name"] == name)]


def y_translation(value):
    if value == "none":
        return 0
    if value and value.startswith("matrix("):
        return float(value[7:-1].split(",")[-1])
    if value and value.startswith("matrix3d("):
        return float(value[9:-1].split(",")[13])
    return None


def animation_signature(effect):
    timing = effect["timing"]
    return [effect["type"], effect["name"], timing["duration"], timing["easing"],
            [frame["easing"] for frame in effect["keyframes"]]]


def style_effect(sample, selector, expected, name):
    found = effects(sample, selector, name)
    if not found:
        return None, {"effect": name, "missing": True}
    wanted = expected["duration_ms"]
    ease = expected["easing"]
    # CSS transitions can put their easing on the first keyframe rather than the effect.
    measured = [[effect["timing"]["duration"], effect["timing"]["easing"],
                 effect["keyframes"][0]["easing"], effect["outcome"]] for effect in found]
    return any(duration == wanted and ease in (overall, first) for duration, overall, first, _ in measured), measured


def observe(row, sample):
    """Return pass/fail/unknown for source-defined assertions, with a comparison value."""
    probe, selector, tolerance = row["predicate"], row["selector"], row["tolerance"]
    if sample.get("error") or not sample.get("frames") or not sample.get("before") or not sample.get("end"):
        return None, sample.get("error", "missing required sample frames")
    before, end = sample["before"], sample["end"]
    events = sample["events"]
    names = [event["name"] for event in events]
    expected_path = row["start"] if row["navigation_sequence"] in ("back", "restore", "anchor", "same_page", "panel", "load") else row["target"]
    if end["path"] != expected_path:
        return False, {"path": end["path"], "expected_path": expected_path}
    if probe == "identity":
        identity = sample["identity"]
        if not identity["before"] or not identity["after"]:
            return None, identity
        expected = tolerance["same_node"]
        removed = any(event.get("kind") == "removed" and event["identity"] == identity["before"]
                      for event in sample["mutations"])
        return (identity["survived"] is expected and removed is not expected), {
            "same_node": identity["survived"], "original_removed": removed}
    if probe == "theme":
        themes = {tuple(frame["theme"]) for frame in sample["frames"] + [before, end]}
        changes = [event for event in sample["mutations"]
                   if event.get("attribute") == "data-theme" and event["old"] != event["value"]]
        return len(themes) == 1 and before["theme"][1] and not changes, {"states": sorted(themes, key=str), "attribute_changes": len(changes)}
    if probe == "ordered_visit":
        class_seen = any(tolerance["class"] in frame["classes"].split() for frame in sample["frames"])
        sequence = [name for name in names if name in tolerance["ordered"]]
        return ordered(names, tolerance["ordered"]) and class_seen, {"events": sequence, "class_seen": class_seen}
    if probe in ("entry", "exit"):
        want_exit = probe == "exit"
        before_end = "content:replace"
        replace = next((event["t"] for event in events if event["name"] == before_end), None)
        if replace is None:
            return None, "content replacement not observed"
        frames = [frame for frame in sample["frames"] if (frame["t"] < replace) == want_exit]
        selected = [get_style(frame, selector) for frame in frames]
        selected = [style for style in selected if style]
        if not selected:
            return None, "no direction-specific frames"
        direction_ids = {animation["id"] for style in selected for animation in style["animations"]}
        direction = {**sample, "effects": [e for e in sample["effects"] if e["id"] in direction_ids]}
        style_ok, timing = style_effect(direction, selector, tolerance, "opacity")
        ys = [y_translation(style["transform"]) for style in selected]
        ys = [y for y in ys if y is not None]
        opacities = [style["opacity"] for style in selected]
        result = {"opacity_spread": [min(opacities), max(opacities)], "y_spread": [min(ys), max(ys)] if ys else None,
                  "opacity_effects": timing}
        if style_ok is None or not ys:
            return None, result
        # The exact endpoints are established by the effect and the full trace records
        # rendering samples, whose outermost frame is quantized by the refresh cadence.
        wanted_start, wanted_end = tolerance["opacity"]
        relevant = effects(direction, selector, "opacity")
        keyframes_ok = any(float(effect["keyframes"][0]["opacity"]) == wanted_start and
                           float(effect["keyframes"][-1]["opacity"]) == wanted_end for effect in relevant)
        sign = min(ys) < 0 if want_exit else max(ys) > 0
        return style_ok and keyframes_ok and sign and min(opacities) < max(opacities), result
    if probe == "duration":
        observed = get_style(before, selector).get("transition")
        if not observed:
            return None, "no computed transition"
        values = [float(value.strip()[:-1]) * 1000 for value in observed[1].split(",")]
        return values == [120, 120] and observed[0].split(", ") == tolerance["properties"], observed
    if probe == "progress":
        animations = [effect for effect in effects(sample, selector) if effect["timing"]["duration"] in tolerance["effects_ms"]]
        if len(animations) < 2:
            return None, [animation_signature(effect) for effect in animations]
        first, second = animations[:2]
        observed = [[effect["timing"]["duration"], effect["timing"]["easing"], effect["outcome"]] for effect in (first, second)]
        return [data[:2] for data in observed] == list(map(list, zip(tolerance["effects_ms"], tolerance["easing"]))) and observed[0][2] == "canceled" and observed[1][2] == "finished", observed
    if probe == "onload":
        passed, timing = style_effect(sample, selector, tolerance, "fade-in-up")
        return passed if passed is None else passed and get_style(end, selector).get("opacity") == 1, timing
    if probe.startswith("flip_"):
        frames = [style for frame in sample["frames"] if (style := get_style(frame, selector))]
        values = [value for style in frames if (value := y_translation(style["transform"])) is not None]
        end_y = y_translation(get_style(end, selector).get("transform"))
        flip = [animation_signature(effect) for effect in effects(sample, selector, "transform")]
        if end_y is None or not values:
            return None, "no panel geometry"
        summary = {"transform_y": [min(values), max(values), end_y], "panel_y": [frames[0]["y"], frames[-1]["y"]], "effects": flip}
        if probe == "flip_absent":
            return not flip and not any(values), summary
        if probe == "flip_ends":
            return end_y == 0, summary
        magnitudes = [abs(value) for value in values if value]
        if not magnitudes:
            return False, summary
        return (len(set(magnitudes)) > 1 and any(size < max(magnitudes) for size in magnitudes) and end_y == 0
                and any(sig[2] == 220 and "linear" in [sig[3], *sig[4]] for sig in flip)), summary
    if probe == "mobile_scroll":
        start = next((event for event in events if event["name"] == "visit:start"), None)
        return (start["scrollY"] > 0 if start and before["scrollY"] > 0 else None), {
            "before_y": before["scrollY"], "visit_start_y": start["scrollY"] if start else None}
    if probe in ("back", "forward"):
        index = "history:back" if probe == "back" else "history:forward"
        return ordered(names, ["visit:end", "history:back", "popstate"] +
                       (["visit:end", index, "popstate", "visit:end"] if probe == "forward" else ["visit:end"])), {
            "events": [event for event in names if event in ("visit:end", "popstate", "history:back", "history:forward")],
            "end": end["path"]}
    if probe == "restore":
        return (True if before["scrollY"] > 0 and "popstate" in names else None), {
            "restoration_delta": end["scrollY"] - before["scrollY"], "before_y": before["scrollY"], "after_y": end["scrollY"]}
    if probe == "anchor":
        offset = sample["anchorOffset"]
        return (None if offset is None else end["hash"] == row["target"] and "content:replace" not in names), {"target_offset": offset, "hash": end["hash"]}
    if probe == "scroll_top":
        return (end["scrollY"] == 0 if before["scrollY"] > 0 else None), [before["scrollY"], end["scrollY"]]
    if probe == "same_page":
        return not any("is-page-transitioning" in frame["classes"].split() for frame in sample["frames"]), {"visit_end": names.count("visit:end")}
    if probe == "reduced_panel":
        closed = next((event for event in events if event["name"] == "panel:closed"), None)
        frames = [frame for frame in sample["frames"] if closed and frame["t"] >= closed["t"]]
        return (sample["reducedMotion"] and not frames[0]["scrollLocked"] if frames else None), {"reduced": sample["reducedMotion"], "first_frame_locked": frames[0]["scrollLocked"] if frames else None}
    if probe in ("native_supported", "native_unsupported", "reduced_nav"):
        available = sample["nativePresent"]
        animations = [animation_signature(effect) for effect in effects(sample, ".transition-main")]
        summary = {"calls": sample["nativeCalls"], "api_present": available, "profile": sorted(animations, key=str)}
        if probe == "reduced_nav":
            return sample["reducedMotion"] and get_style(end, ".transition-main").get("opacity") == 1, summary
        expected_api = probe == "native_supported"
        return (sample["nativeCalls"] == 0 if available is expected_api and "visit:end" in names else None), summary
    if probe == "focus":
        return (True if sample["afterFocus"] and all(sample["tabs"]) else None), {"focus": sample["afterFocus"], "tabs": sample["tabs"]}
    if probe == "keyboard":
        return "product-link:Enter" in sample["steps"] and "visit:end" in names, {"steps": sample["steps"], "path": end["path"]}
    return None, f"Unsupported assertion {probe}"


def compare(row, baseline, candidate):
    if row["applicability"] == "static_authorized_removal":
        if baseline["exit_code"] == candidate["exit_code"] == 0 and baseline["matches"] and not candidate["matches"]:
            return "NOT_APPLICABLE", {"baseline": baseline["matches"], "candidate": [], "owner_decision": "https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004"}
        return "UNVERIFIED", {"reason": "authorized removal scope was not confirmed"}
    if any(cap.get("error") or len(cap.get("samples", [])) != 2 for cap in (baseline, candidate)):
        return "UNVERIFIED", {"reason": "Missing or unsuccessful browser sample set", "baseline": baseline.get("error"), "candidate": candidate.get("error")}
    left = [observe(row, sample) for sample in baseline["samples"]]
    right = [observe(row, sample) for sample in candidate["samples"]]
    observed = {"baseline": left, "candidate": right, "samples_per_role": 2}
    if any(status is not True for status, _ in left):
        return "UNVERIFIED", {**observed, "reason": "Original runtime did not substantiate the frozen assertion in both samples"}
    statuses = [status for status, _ in right]
    if None in statuses or statuses[0] != statuses[1]:
        return "UNVERIFIED", {**observed, "reason": "Candidate sample incomplete or assertion outcome varies"}
    if statuses == [False, False]:
        return "FAIL", observed
    probe = row["predicate"]
    comparable = {"restore": "restoration_delta", "anchor": "target_offset",
                  "native_supported": None, "native_unsupported": None, "reduced_nav": None, "focus": None}
    if probe in comparable:
        field = comparable[probe]
        left_values = [value if field is None else value[field] for _, value in left]
        right_values = [value if field is None else value[field] for _, value in right]
        if left_values[0] != left_values[1] or right_values[0] != right_values[1]:
            return "UNVERIFIED", {**observed, "reason": "Paired comparison values vary between samples"}
        if left_values[0] != right_values[0]:
            return "FAIL", observed
    return "REA_VERIFIED_PASS", observed


def load_role(root, row, role):
    stem = row["scenario_id"].replace(":", "_")
    attempt = root / "shards/r3"
    if row.get("capture_attempt") == "retry":
        attempt = attempt / "retry"
    path = attempt / row["shard"] / "raw" / f"{stem}-{role}.json"
    metadata = read_json(path)
    if row["applicability"] == "runtime":
        raw = root / metadata["raw_log_path"]
        if metadata["exit_code"] or not raw.stat().st_size:
            data = {"error": f"Browser exit {metadata['exit_code']} or empty stdout"}
        else:
            try:
                data = read_json(raw)
            except ValueError:
                data = {"error": "Browser output is not valid JSON"}
            if not data.get("error") and (data.get("source_commit") != metadata["source_commit"] or
                                           data.get("scenario_id") != row["scenario_id"] or
                                           data.get("fixture") != {key: value for key, value in row.items() if key != "capture_attempt"}):
                data = {"error": "Browser envelope does not match its pin or frozen fixture"}
    else:
        data = metadata
        metadata = {**metadata, "raw_log_path": path.relative_to(root).as_posix(), "output_sha256": digest(path)}
    return {"metadata_path": path.relative_to(root).as_posix(), **metadata}, data


def evidence_for(root, row):
    role_data = [load_role(root, row, name) for name in ("baseline", "candidate")]
    verdict, observed = compare(row, *(data for _, data in role_data))
    if row["predicate"] == "native_unsupported" and verdict == "REA_VERIFIED_PASS":
        supported = next(s for s in effective_register(root) if s["predicate"] == "native_supported")
        pairs = [load_role(root, supported, role)[1] for role in ("baseline", "candidate")]
        supported_verdict, supported_observed = compare(supported, *pairs)
        for role in ("baseline", "candidate"):
            without_api = observed[role][0][1]["profile"]
            with_api = supported_observed.get(role, [[None, {}]])[0][1]
            if supported_verdict != "REA_VERIFIED_PASS" or without_api != with_api.get("profile"):
                verdict = "UNVERIFIED"
                observed["reason"] = "Supported and unsupported motion profiles could not be reproduced as equivalent"
        observed["supported_path_reference"] = supported["scenario_id"]
    candidate_anchor = next(anchor for anchor in row["sources"] if anchor["source_commit"] == BASELINE_B)
    return {
        "evidence_id": f"EV-WP09-R3-{row['scenario_id'][4:].replace(':', '-')}",
        "audit_wp": "REA-WP-09", "audit_gate": "REA-G09", "criterion_id": row["scenario_id"],
        "scenario_id": row["scenario_id"], "dimension": row["dimension"], "shard": row["shard"],
        "stable_refs": row["stable_refs"], "source_repository": "Skyline-Gazer/Suntory",
        "source_commit": BASELINE_B, "evidence_path": candidate_anchor["path"], "line_range": candidate_anchor["line_range"],
        "source_anchors": row["sources"], "expected": row["tolerance"], "observed": observed, "verdict": verdict,
        "fixture": row,
        "verification_type": "runtime-playwright" if row["applicability"] == "runtime" else "static",
        "applicability": row["applicability"], "executions": {role: metadata for role, (metadata, _) in zip(("baseline", "candidate"), role_data)},
    }


def generate():
    rows = effective_register(WP)
    evidence = [evidence_for(WP, row) for row in rows]
    write_rows(WP / "evidence.jsonl", evidence)
    for shard in SHARDS:
        root = WP / "shards/r3" / shard
        subset = [row for row in evidence if row["shard"] == shard]
        write_rows(root / "shard-evidence.jsonl", subset)
        fields = ["scenario_id", "dimension", "verdict", "evidence_id"]
        (root / "shard-matrix.tsv").write_text("\t".join(fields) + "\n" + "".join("\t".join(row[key] for key in fields) + "\n" for row in subset))
        write_json(root / "shard-manifest.json", {
            "id": shard, "producer_session": "orca_session_id:a7698061-82ff-46d9-8614-daf505ed2cfe",
            "scenario_ids": [row["scenario_id"] for row in subset], "freeze": FREEZE,
            "artifact_digests": {path.relative_to(root).as_posix(): digest(path) for path in sorted(root.rglob("*"))
                                 if path.is_file() and path.name != "shard-manifest.json"},
        })

    summary = []
    for dim in sorted({row["dimension"] for row in evidence}):
        distribution = Counter(row["verdict"] for row in evidence if row["dimension"] == dim)
        summary.append((dim, dict(sorted(distribution.items()))))
    exceptions = [row for row in evidence if row["verdict"] in ("FAIL", "UNVERIFIED")]
    skipped = [{"scenario_id": row["scenario_id"], "verdict": row["verdict"]}
               for row in evidence if row["verdict"] in ("NOT_APPLICABLE", "UNVERIFIED")]
    code = ["# REA-WP-09 / REA-G09 r3", "",
            f"Firefly `{FIREFLY_SHA}` and Suntory `{BASELINE_B}` were compared using freeze `{FREEZE}`.",
            f"The targeted retry at `{git('rev-parse', RETRY_FREEZE)}` kept all 34 IDs. It replaced the absent keyboard link fixture under a recorded correction and retried three capture methods without changing their assertions.",
            "The r1 producer handoff and r2 diagnostics are superseded. Their commits and the r2 blocker receipt are retained.",
            "", "| Dimension | Pass | Fail | Unverified | N/A |", "| --- | ---: | ---: | ---: | ---: |"]
    for dim, counts in summary:
        code.append("| " + " | ".join([dim, *(str(counts.get(name, 0)) for name in ("REA_VERIFIED_PASS", "FAIL", "UNVERIFIED", "NOT_APPLICABLE"))]) + " |")
    code += ["", "Each browser observation uses two fresh contexts per role. Timings and geometry vary with browser scheduling. "
             "The evaluator requires agreement between repeated verdicts and with frozen tolerances. "
             "The exception records include paired values and measured spreads. The committed event and frame records preserve the full measurements.",
             "", "D1 uses original-node identity, DOM mutations and theme samples. D2 uses Swup events and CSS and Web Animations effects. "
             "D3 uses panel bounds, compositor transforms and the scroll position at visit start. D4 uses browser history, final scroll positions and anchor offsets. "
             "D5 uses reduced-motion media emulation and counts API calls in supported and unsupported contexts. D6 records active elements, the tab sequence and keyboard activation.",
             "", "## Findings and limitations", ""]
    descriptions = {
        "G09:D2:0003": "The mobile exit samples stayed at opacity 1 and translateY 0 in both products. Neither baseline pass captured the frozen exit effect.",
        "G09:D4:0003": "Both products reached the heading without a container replacement. The target offset varied across repeats, so the offset comparison is unresolved.",
    }
    for row in exceptions:
        observed = row["observed"]
        reason = descriptions.get(row["scenario_id"], observed.get("reason", "Candidate differs from the Firefly assertion result."))
        raw = row["executions"]["candidate"]["raw_log_path"]
        baseline = row["executions"]["baseline"]["raw_log_path"]
        code.append(f"- `{row['scenario_id']}` {row['verdict']}. {reason} "
                    f"Evidence `{row['evidence_id']}`. [Firefly capture]({baseline}) and [candidate capture]({raw}).")
    code += ["", "Music continuity is excluded by the accepted F-63 removal. Independent G09 review remains separate.", ""]
    (WP / "report.md").write_text("\n".join(code))
    artifact_paths = [WP / "report.md", WP / "evidence.jsonl", *(WP / "scenarios/r3").glob("*"),
                      *(WP / "scripts").glob("*.py"), *(WP / "scripts").glob("*.mjs"),
                      *(path for path in (WP / "shards/r3").rglob("*") if path.is_file())]
    manifests = {f"G{number:02}": digest(Path(AUDIT_ROOT) / f"wp-{number:02}" / "manifest.json") for number in range(1, 9)}
    write_json(WP / "manifest.json", {
        "version": "3.0.0", "audit_wp": "REA-WP-09", "audit_gate": "REA-G09", "upstream_manifest_digests": manifests,
        "baseline_B": BASELINE_B, "baseline_B_tree": git("rev-parse", f"{BASELINE_B}^{{tree}}"),
        "baseline_firefly": FIREFLY_SHA, "baseline_firefly_tree": git("rev-parse", f"{FIREFLY_SHA}^{{tree}}"),
        "cutoff_utc": CUTOFF_UTC, "admission_base": ADMISSION, "freeze": FREEZE,
        "retry_freeze": git("rev-parse", RETRY_FREEZE),
        "producer_output_commit": "Bound by handoff-commit.json in a subsequent commit",
        "independent_review": "Pending separate REV-09 receipt",
        "coverage": {"scenarios_total": len(rows), "scenarios_dispositioned": len(evidence), "by_dimension": dict(summary)},
        "skips": skipped,
        "open_findings": [{"scenario_id": row["scenario_id"], "evidence_id": row["evidence_id"], "verdict": row["verdict"],
                           "repair_scope": "F-66 navigation and motion", "severity": "requires independent triage"}
                          for row in exceptions],
        "artifacts": {p.relative_to(WP).as_posix(): digest(p) for p in sorted(artifact_paths)},
    })


if __name__ == "__main__":
    generate()
