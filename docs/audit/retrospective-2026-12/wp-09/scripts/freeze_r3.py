#!/usr/bin/env python3
"""Generate or display the r3 freeze from pinned source ranges."""
import argparse
import json
from pathlib import Path
import subprocess

from wp09_config import BASELINE_B, FIREFLY_SHA, REPO_ROOT, WP09_ROOT

ROOT = Path(WP09_ROOT)
REGISTER = ROOT / "scenarios" / "r3"
SWUP = "src/utils/swup-transitions.ts"
CSS = "src/styles/transition.css"
CONFIG = "astro.config.mjs"
LAYOUT_CSS = "src/styles/layout-base.css"
CONTAINERS = (CONFIG, [122, 152], [204, 234])
HOOKS = (SWUP, [64, 102])
THEME = (SWUP, [250, 272])
FLIP = (SWUP, [136, 185])
PAGE = "/posts/markdown-tutorial/"
OTHER = "/posts/guide/"


def git_blob(commit, path):
    return subprocess.check_output(["git", "-C", REPO_ROOT, "show", f"{commit}:{path}"], text=True)


def anchors(spec):
    path, before, *after = spec
    return [{"source_commit": commit, "path": path, "line_range": bounds}
            for commit, bounds in ((FIREFLY_SHA, before), (BASELINE_B, after[0] if after else before))]


def scenario_rows():
    historical = {row["scenario_id"]: row for row in map(json.loads, (ROOT / "scenarios/scenario-register.jsonl").read_text().splitlines())}
    rows = []

    def add(dim, number, predicate, expected, *sources, start="/", target=PAGE, action="link",
            selector=None, mobile=False, dark=False, reduced=False, unsupported=False, cross_reference=None):
        sid = f"G09:D{dim}:{number:04}"
        prior = historical[sid]
        row = {
            "scenario_id": sid, "dimension": prior["dimension"], "shard": prior["shard"],
            "predicate": predicate, "tolerance": expected, "start": start, "target": target,
            "navigation_sequence": action, "selector": selector, "viewport": [390, 844] if mobile else [1280, 720],
            "config_theme": "dark" if dark else "light", "reduced_motion": reduced,
            "native_view_transition": "unsupported" if unsupported else "supported",
            "applicability": "static_authorized_removal" if action == "static" else "runtime",
            "stable_refs": ["F-66", "EV-WP02-MOTION-0030"] + ([cross_reference] if cross_reference else []),
            "sources": [anchor for source in sources for anchor in anchors(source)],
        }
        rows.append(row)

    navbar = ("src/components/layout/HeaderTopRow.astro", [22, 29])
    wallpaper = ("src/components/layout/WallpaperSection.astro", [29, 34])
    panel = ("src/components/layout/NavMenuPanel.astro", [13, 16])
    progress = ("src/layouts/Layout.astro", [539, 541], [538, 540])
    add(1, 1, "identity", {"same_node": True}, CONTAINERS, navbar, selector="#navbar-wrapper")
    add(1, 2, "theme", {"every_sample_keeps_initial_dark_theme": True}, THEME, dark=True)
    add(1, 3, "identity", {"same_node": True}, CONTAINERS, navbar, selector="#navbar-wrapper", mobile=True)
    add(1, 4, "theme", {"every_sample_keeps_initial_dark_theme": True}, THEME, start=PAGE, target=OTHER, dark=True, mobile=True)
    add(1, 5, "identity", {"same_node": False}, CONTAINERS, selector="#left-sidebar-dynamic", start=PAGE, target=OTHER)
    add(1, 6, "identity", {"same_node": True}, CONTAINERS, wallpaper, selector="#wallpaper-wrapper", target="/archive/")
    add(1, 7, "identity", {"same_node": True}, CONTAINERS, progress, selector="#progress-bar")
    add(1, 8, "music_removed", {"owner_decision": "REMOVE F-63"}, CONTAINERS, action="static", cross_reference="G08:func:F-63")

    add(2, 1, "ordered_visit", {"ordered": ["visit:start", "content:replace", "page:view", "visit:end"], "class": "is-changing"}, CONTAINERS, (CSS, [23, 46]))
    add(2, 2, "entry", {"duration_ms": 120, "easing": "cubic-bezier(0.25, 0.46, 0.45, 0.94)", "opacity": [0, 1], "translate_y": ["2rem", "0"]}, (CSS, [30, 47]), selector=".transition-main")
    add(2, 3, "exit", {"duration_ms": 120, "easing": "cubic-bezier(0.55, 0.055, 0.675, 0.19)", "opacity": [1, 0], "translate_y": ["0", "-2rem"]}, (CSS, [16, 28]), (CSS, [49, 53]), selector=".transition-leaving", mobile=True)
    add(2, 4, "duration", {"computed_ms": 120, "properties": ["opacity", "transform"]}, (CSS, [9, 14]), selector=".transition-main")
    add(2, 5, "progress", {"effects_ms": [8000, 500], "easing": ["cubic-bezier(0.1, 0.05, 0.1, 1)", "ease-out"], "first_canceled_by_finish": True}, (SWUP, [26, 57]), selector="#progress-bar")
    add(2, 6, "onload", {"duration_ms": 120, "easing": "ease-out", "opacity": [0, 1]}, (CSS, [69, 94]), start=PAGE, action="load", selector=".onload-animation")

    add(3, 1, "flip_interpolates", {"nonzero_invert_then_intermediate_then_identity": True, "duration_ms": 220, "easing": "linear"}, FLIP, (LAYOUT_CSS, [147, 149]), selector=".content-panel")
    add(3, 2, "flip_absent", {"no_transform_effect": True}, FLIP, selector=".content-panel", start=PAGE, target=OTHER)
    add(3, 3, "mobile_scroll", {"no_instant_reset_before_content_replace": True}, FLIP, selector=".content-panel", mobile=True, action="from_scroll")
    add(3, 4, "flip_ends", {"transform_identity": True}, FLIP, selector=".content-panel", start=PAGE, target="/")

    add(4, 1, "back", {"last_path": "start"}, CONTAINERS, action="back")
    add(4, 2, "restore", {"compare_original_scroll_delta": True}, CONTAINERS, FLIP, start=PAGE, target="/", action="restore")
    add(4, 3, "anchor", {"hash_matches_target": True, "compare_target_viewport_offset": True, "no_content_replace": True}, CONTAINERS, ("src/content/posts/markdown-tutorial.md", [109, 115]), start=PAGE, target="#this-is-an-h2", action="anchor")
    add(4, 4, "scroll_top", {"scroll_y": 0}, FLIP, start=PAGE, target=OTHER, action="from_scroll")
    add(4, 5, "back", {"last_path": "start"}, CONTAINERS, action="back", mobile=True)
    add(4, 6, "restore", {"compare_original_scroll_delta": True}, CONTAINERS, FLIP, start=PAGE, target="/", action="restore", mobile=True)
    add(4, 7, "forward", {"last_path": "target"}, CONTAINERS, action="forward")
    add(4, 8, "same_page", {"transition_guard_absent": True}, HOOKS, start="/", target="/", action="same_page")

    add(5, 1, "reduced_panel", {"scroll_unlock_precedes_next_render": True}, panel, ("src/utils/floating-panel-utils.ts", [92, 116]), mobile=True, reduced=True, action="panel", selector="#nav-menu-panel")
    add(5, 2, "reduced_nav", {"compare_original_motion_properties_and_readable_end": True}, (CSS, [9, 53]), reduced=True, selector=".transition-main")
    add(5, 3, "native_supported", {"record_native_invocation_and_completed_visit": True}, CONTAINERS, (CSS, [30, 63]))
    add(5, 4, "native_unsupported", {"completed_visit_and_equivalent_motion_profile": True}, CONTAINERS, (CSS, [30, 63]), unsupported=True)
    add(6, 1, "focus", {"compare_focus_destination_and_tab_order": True}, CONTAINERS, action="focus")
    add(6, 2, "keyboard", {"target_reached_via_enter": True}, CONTAINERS, action="keyboard")
    add(6, 3, "focus", {"compare_focus_destination_and_tab_order": True}, CONTAINERS, action="focus", start=PAGE, target=OTHER, reduced=True)
    add(6, 4, "keyboard", {"target_reached_via_enter": True}, CONTAINERS, action="keyboard", mobile=True)
    return rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    rows = scenario_rows()
    for row in rows:
        for anchor in row["sources"]:
            first, last = anchor["line_range"]
            lines = git_blob(anchor["source_commit"], anchor["path"]).splitlines()
            if not 0 < first <= last <= len(lines):
                raise SystemExit(f"Invalid anchor for {row['scenario_id']}: {anchor}")
            if not args.write:
                print(row["scenario_id"], anchor)
                print("\n".join(f"{i}: {lines[i - 1]}" for i in range(first, last + 1)))
    if args.write:
        REGISTER.mkdir(parents=True, exist_ok=True)
        (REGISTER / "scenario-register.jsonl").write_text("".join(json.dumps(row) + "\n" for row in rows))
        (REGISTER / "expected-behavior.json").write_text(json.dumps({
            "baseline": FIREFLY_SHA, "candidate": BASELINE_B,
            "contract": "Pinned Firefly behavior, F-66 and Issue 115 REA revision 4. Compare source-defined states and effect timings using exact computed values. Compare event/state ordering independent of frame jitter. Swup-owned user-agent behavior is compared with the pinned Firefly observation.",
            "expectations": {row["scenario_id"]: row["tolerance"] for row in rows},
        }, indent=2) + "\n")
        (REGISTER / "exclusions.jsonl").write_bytes((ROOT / "scenarios" / "exclusions.jsonl").read_bytes())
        (REGISTER / "shard-contract.json").write_text(json.dumps({
            shard: [row["scenario_id"] for row in rows if row["shard"] == shard]
            for shard in ("S1", "S2", "S3", "S4")
        }, indent=2) + "\n")
        (REGISTER / "delta-register.jsonl").write_text(json.dumps({
            "delta_id": "WP09-R3-001", "classification": "BREAKING_CORRECTION",
            "authority": "GC handoff msg_849da3a03948 and wp-09-remediation-1.md",
            "affected": [row["scenario_id"] for row in rows],
            "impact": "Supersedes r1/r2 producer claims and captures. All IDs retained and require r3 disposition.",
        }) + "\n")


if __name__ == "__main__":
    main()
