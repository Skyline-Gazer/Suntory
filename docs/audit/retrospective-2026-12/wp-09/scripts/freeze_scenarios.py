#!/usr/bin/env python3
"""Freeze REA-WP-09 scenario register, tolerances, exclusions, shard contract."""
from __future__ import annotations

import json
import os

from wp09_config import (
	BASELINE_B,
	FIREFLY_SHA,
	FROZEN_EXCLUSIONS,
	FROZEN_EXPECTED,
	FROZEN_REGISTER,
	SHARD_CONTRACT,
	WP09_ROOT,
)

# Stable refs to upstream evidence (read-only inputs).
REF_F66 = "EV-WP02-MOTION-0030"
REF_F29 = "F-29"
REF_G08_EXCL = "docs/audit/retrospective-2026-12/wp-08/criteria/exclusions.jsonl:F-66"

SCENARIOS: list[dict] = [
	# --- D1 Continuity (S1) ---
	{
		"scenario_id": "G09:D1:0001",
		"dimension": "D1",
		"shard": "S1",
		"page_state": "home",
		"navigation_sequence": "click first post card in #post-list -> wait content:replace",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": [REF_F66, REF_F29, "astro.config.mjs:containers"],
	},
	{
		"scenario_id": "G09:D1:0002",
		"dimension": "D1",
		"shard": "S1",
		"page_state": "home",
		"navigation_sequence": "set data-theme=dark -> navigate to /posts/markdown-tutorial/",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "dark",
		"stable_refs": [REF_F66, "src/layouts/Layout.astro:theme-init"],
	},
	{
		"scenario_id": "G09:D1:0003",
		"dimension": "D1",
		"shard": "S1",
		"page_state": "home",
		"navigation_sequence": "mobile: tap nav link to post",
		"viewport": "390x844",
		"browser_capability": "chromium-mobile-swup",
		"config_theme": "light/default",
		"stable_refs": [REF_F29, "astro.config.mjs:213-215"],
	},
	{
		"scenario_id": "G09:D1:0004",
		"dimension": "D1",
		"shard": "S1",
		"page_state": "post",
		"navigation_sequence": "dark theme: post->post without html data-theme flash to light",
		"viewport": "390x844",
		"browser_capability": "chromium-mobile-swup",
		"config_theme": "dark",
		"stable_refs": ["src/styles/main.css", REF_F66],
	},
	{
		"scenario_id": "G09:D1:0005",
		"dimension": "D1",
		"shard": "S1",
		"page_state": "post",
		"navigation_sequence": "post A -> post B via in-content link",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["#left-sidebar-dynamic container", REF_F29],
	},
	{
		"scenario_id": "G09:D1:0006",
		"dimension": "D1",
		"shard": "S1",
		"page_state": "home",
		"navigation_sequence": "home -> /archive/ or posts index",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["#wallpaper-wrapper persistence", "src/layouts/MainGridLayout.astro"],
	},
	{
		"scenario_id": "G09:D1:0007",
		"dimension": "D1",
		"shard": "S1",
		"page_state": "any",
		"navigation_sequence": "forward nav: #progress-bar same element id before/after",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/styles/transition.css:100-117", "src/utils/swup-transitions.ts:26-58"],
	},
	{
		"scenario_id": "G09:D1:0008",
		"dimension": "D1",
		"shard": "S1",
		"page_state": "n/a",
		"navigation_sequence": "static: music sidebar / MusicManager absent at B (authorized REMOVE F-63)",
		"viewport": "n/a",
		"browser_capability": "static-source",
		"config_theme": "n/a",
		"stable_refs": ["F-63 REMOVE", "EV-WP02 feature matrix", REF_G08_EXCL],
	},
	# --- D2 Entry/exit (S2) ---
	{
		"scenario_id": "G09:D2:0001",
		"dimension": "D2",
		"shard": "S2",
		"page_state": "home",
		"navigation_sequence": "forward nav toggles html.is-changing during swup visit",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/styles/transition.css:31-35", "transition-swup theme false"],
	},
	{
		"scenario_id": "G09:D2:0002",
		"dimension": "D2",
		"shard": "S2",
		"page_state": "home",
		"navigation_sequence": "entering: .transition-main reaches opacity>=0.99 transform translateY(0)",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/styles/transition.css:44-47"],
	},
	{
		"scenario_id": "G09:D2:0003",
		"dimension": "D2",
		"shard": "S2",
		"page_state": "home",
		"navigation_sequence": "leaving mobile: .transition-leaving translateY near -2rem at peak",
		"viewport": "390x844",
		"browser_capability": "chromium-mobile-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/styles/transition.css:50-53"],
	},
	{
		"scenario_id": "G09:D2:0004",
		"dimension": "D2",
		"shard": "S2",
		"page_state": "home",
		"navigation_sequence": "computed transition-duration on .transition-main 110-140ms",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/styles/transition.css:11-14"],
	},
	{
		"scenario_id": "G09:D2:0005",
		"dimension": "D2",
		"shard": "S2",
		"page_state": "home",
		"navigation_sequence": "progress-bar WAAPI: start duration 7600-8400ms; finish 450-550ms",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/utils/swup-transitions.ts:32-57"],
	},
	{
		"scenario_id": "G09:D2:0006",
		"dimension": "D2",
		"shard": "S2",
		"page_state": "post-first-load",
		"navigation_sequence": "cold load post: .onload-animation ends opacity 1 within 200ms of idle",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop",
		"config_theme": "light/default",
		"stable_refs": ["src/styles/transition.css:84-87"],
	},
	# --- D3 FLIP (S2) ---
	{
		"scenario_id": "G09:D3:0001",
		"dimension": "D3",
		"shard": "S2",
		"page_state": "home",
		"navigation_sequence": "home->post: content-panel FLIP invert transform non-none during visit:start",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/utils/swup-transitions.ts:136-210", "Firefly 5de25c40 equivalent block"],
	},
	{
		"scenario_id": "G09:D3:0002",
		"dimension": "D3",
		"shard": "S2",
		"page_state": "post",
		"navigation_sequence": "post->post: no FLIP when is-home unchanged",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/utils/swup-transitions.ts:157-164"],
	},
	{
		"scenario_id": "G09:D3:0003",
		"dimension": "D3",
		"shard": "S2",
		"page_state": "home",
		"navigation_sequence": "mobile home->post: scroll reset deferred (no instant scrollTo 0 at visit:start)",
		"viewport": "390x844",
		"browser_capability": "chromium-mobile-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/utils/swup-transitions.ts:145-155"],
	},
	{
		"scenario_id": "G09:D3:0004",
		"dimension": "D3",
		"shard": "S2",
		"page_state": "home",
		"navigation_sequence": "after visit:end content-panel transform matrix identity (±0.02)",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/utils/swup-transitions.ts:292-301"],
	},
	# --- D4 History/scroll (S3) ---
	{
		"scenario_id": "G09:D4:0001",
		"dimension": "D4",
		"shard": "S3",
		"page_state": "home",
		"navigation_sequence": "forward then history.back() restores prior pathname",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["astro.config.mjs:229 animateHistoryBrowsing false"],
	},
	{
		"scenario_id": "G09:D4:0002",
		"dimension": "D4",
		"shard": "S3",
		"page_state": "post",
		"navigation_sequence": "scroll deep -> nav away -> back: scrollY within 80px of prior",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["swup cache + browser history"],
	},
	{
		"scenario_id": "G09:D4:0003",
		"dimension": "D4",
		"shard": "S3",
		"page_state": "post-with-heading",
		"navigation_sequence": "click in-page #anchor: native handling (skipPopState true)",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["astro.config.mjs:230-233"],
	},
	{
		"scenario_id": "G09:D4:0004",
		"dimension": "D4",
		"shard": "S3",
		"page_state": "post scrolled",
		"navigation_sequence": "forward to new post: scrollY near 0 after transition (desktop)",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/utils/swup-transitions.ts:145-155 desktop branch"],
	},
	{
		"scenario_id": "G09:D4:0005",
		"dimension": "D4",
		"shard": "S3",
		"page_state": "home",
		"navigation_sequence": "mobile back restores URL",
		"viewport": "390x844",
		"browser_capability": "chromium-mobile-swup",
		"config_theme": "light/default",
		"stable_refs": ["G09:D4:0001"],
	},
	{
		"scenario_id": "G09:D4:0006",
		"dimension": "D4",
		"shard": "S3",
		"page_state": "post",
		"navigation_sequence": "mobile scroll restoration after back",
		"viewport": "390x844",
		"browser_capability": "chromium-mobile-swup",
		"config_theme": "light/default",
		"stable_refs": ["G09:D4:0002"],
	},
	{
		"scenario_id": "G09:D4:0007",
		"dimension": "D4",
		"shard": "S3",
		"page_state": "home",
		"navigation_sequence": "back then forward lands on second page URL",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["history stack"],
	},
	{
		"scenario_id": "G09:D4:0008",
		"dimension": "D4",
		"shard": "S3",
		"page_state": "post",
		"navigation_sequence": "same-page pathname link: no is-page-transitioning class",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["src/utils/swup-transitions.ts:83-86"],
	},
	# --- D5 Reduced motion / fallback (S4) ---
	{
		"scenario_id": "G09:D5:0001",
		"dimension": "D5",
		"shard": "S4",
		"page_state": "home",
		"navigation_sequence": "prefers-reduced-motion: floating panel show delay 0ms",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-reduced-motion",
		"config_theme": "light/default",
		"stable_refs": ["src/utils/floating-panel-utils.ts:102"],
	},
	{
		"scenario_id": "G09:D5:0002",
		"dimension": "D5",
		"shard": "S4",
		"page_state": "home",
		"navigation_sequence": "reduced-motion: after nav main text opacity 1 readability",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-reduced-motion",
		"config_theme": "light/default",
		"stable_refs": ["src/components/features/Accessibility.spec.ts:196", "TC:0061"],
	},
	{
		"scenario_id": "G09:D5:0003",
		"dimension": "D5",
		"shard": "S4",
		"page_state": "n/a",
		"navigation_sequence": "static: no document.startViewTransition / View Transition API at B",
		"viewport": "n/a",
		"browser_capability": "static-source-dist",
		"config_theme": "n/a",
		"stable_refs": ["PR #113 OPEN at cutoff", "B uses @swup/astro"],
	},
	{
		"scenario_id": "G09:D5:0004",
		"dimension": "D5",
		"shard": "S4",
		"page_state": "home",
		"navigation_sequence": "swup theme:false uses transition-swup-fade classes not view-transition",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["astro.config.mjs:205", "src/styles/transition.css:56-63"],
	},
	# --- D6 Focus / keyboard (S4) ---
	{
		"scenario_id": "G09:D6:0001",
		"dimension": "D6",
		"shard": "S4",
		"page_state": "home",
		"navigation_sequence": "after nav Tab reaches focusable element in main within 5 tabs",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["astro.config.mjs:223 accessibility true"],
	},
	{
		"scenario_id": "G09:D6:0002",
		"dimension": "D6",
		"shard": "S4",
		"page_state": "home",
		"navigation_sequence": "keyboard activate post link triggers swup navigation",
		"viewport": "1280x720",
		"browser_capability": "chromium-desktop-swup",
		"config_theme": "light/default",
		"stable_refs": ["swup link selector default"],
	},
	{
		"scenario_id": "G09:D6:0003",
		"dimension": "D6",
		"shard": "S4",
		"page_state": "n/a",
		"navigation_sequence": "static: swup accessibility plugin enabled in astro config",
		"viewport": "n/a",
		"browser_capability": "static-source",
		"config_theme": "n/a",
		"stable_refs": ["astro.config.mjs:223"],
	},
	{
		"scenario_id": "G09:D6:0004",
		"dimension": "D6",
		"shard": "S4",
		"page_state": "post",
		"navigation_sequence": "mobile: pagination or nav control operable after transition",
		"viewport": "390x844",
		"browser_capability": "chromium-mobile-swup",
		"config_theme": "light/default",
		"stable_refs": ["G09:D6:0001"],
	},
]

EXPECTED: dict = {
	"version": "1.0.0",
	"baseline_firefly_sha": FIREFLY_SHA,
	"candidate_sha": BASELINE_B,
	"notes": "Tolerances derived from pinned Firefly/Suntory source at admission; PR #113 supplies expectation text only (OPEN at cutoff, not inspected).",
	"scenarios": {},
}

PROBE = {
	"G09:D1:0001": {
		"probe": "dom_node_persist",
		"selectors": ["#navbar-wrapper", "#left-sidebar-dynamic"],
		"tolerance": {"same_element_id": True},
		"sources": [
			{"commit": FIREFLY_SHA, "path": "astro.config.mjs", "line_range": "209-216"},
			{"commit": BASELINE_B, "path": "astro.config.mjs", "line_range": "209-216"},
		],
	},
	"G09:D1:0002": {
		"probe": "theme_persist",
		"tolerance": {"data_theme_unchanged": True, "no_flash_ms": 100},
		"sources": [{"commit": BASELINE_B, "path": "src/layouts/Layout.astro", "line_range": "1-120"}],
	},
	"G09:D1:0003": {
		"probe": "dom_node_persist",
		"selectors": ["#navbar-wrapper"],
		"tolerance": {"same_element_id": True},
		"sources": [{"commit": BASELINE_B, "path": "astro.config.mjs", "line_range": "213-215"}],
	},
	"G09:D1:0004": {
		"probe": "theme_persist",
		"tolerance": {"data_theme_unchanged": True},
		"sources": [{"commit": BASELINE_B, "path": "src/utils/setting-utils.ts", "line_range": "1-80"}],
	},
	"G09:D1:0005": {
		"probe": "dom_node_persist",
		"selectors": ["#left-sidebar-dynamic"],
		"tolerance": {"same_element_id": True},
		"sources": [{"commit": BASELINE_B, "path": "astro.config.mjs", "line_range": "213-214"}],
	},
	"G09:D1:0006": {
		"probe": "dom_node_persist",
		"selectors": ["#wallpaper-wrapper"],
		"tolerance": {"same_element_id": True},
		"sources": [{"commit": BASELINE_B, "path": "src/layouts/MainGridLayout.astro", "line_range": "100-140"}],
	},
	"G09:D1:0007": {
		"probe": "dom_node_persist",
		"selectors": ["#progress-bar"],
		"tolerance": {"same_element_id": True},
		"sources": [{"commit": BASELINE_B, "path": "src/styles/transition.css", "line_range": "100-117"}],
	},
	"G09:D1:0008": {
		"probe": "static_absence",
		"patterns": ["MusicManager", "music-sidebar"],
		"tolerance": {"count_zero_at_B": True},
		"disposition": "NOT_APPLICABLE",
		"sources": [
			{"commit": BASELINE_B, "path": "src/config", "line_range": "n/a"},
			{"evidence_id": "EV-WP02-MOTION-0030"},
		],
	},
	"G09:D2:0001": {
		"probe": "class_sequence",
		"classes": ["is-changing"],
		"tolerance": {"seen_during_nav": True},
		"sources": [{"commit": BASELINE_B, "path": "src/styles/transition.css", "line_range": "31-35"}],
	},
	"G09:D2:0002": {
		"probe": "style_end_state",
		"selector": ".transition-main",
		"tolerance": {"opacity_min": 0.99, "translate_y_px_max": 4},
		"sources": [{"commit": BASELINE_B, "path": "src/styles/transition.css", "line_range": "44-47"}],
	},
	"G09:D2:0003": {
		"probe": "style_peak_state",
		"selector": ".transition-leaving",
		"tolerance": {"translate_y_rem_min": -2.5, "translate_y_rem_max": -1.5},
		"sources": [{"commit": BASELINE_B, "path": "src/styles/transition.css", "line_range": "50-53"}],
	},
	"G09:D2:0004": {
		"probe": "computed_duration_ms",
		"selector": ".transition-main",
		"tolerance": {"min_ms": 110, "max_ms": 140},
		"sources": [{"commit": BASELINE_B, "path": "src/styles/transition.css", "line_range": "11-14"}],
	},
	"G09:D2:0005": {
		"probe": "waapi_duration",
		"selector": "#progress-bar",
		"tolerance": {"start_ms": [7600, 8400], "finish_ms": [450, 550]},
		"sources": [{"commit": BASELINE_B, "path": "src/utils/swup-transitions.ts", "line_range": "32-57"}],
	},
	"G09:D2:0006": {
		"probe": "onload_opacity",
		"selector": ".onload-animation",
		"tolerance": {"opacity_within_ms": 200},
		"sources": [{"commit": BASELINE_B, "path": "src/styles/transition.css", "line_range": "84-87"}],
	},
	"G09:D3:0001": {
		"probe": "flip_invert",
		"selector": "#post-list-container, .content-panel",
		"tolerance": {"invert_seen": True},
		"equivalence": {"compare_firefly": True, "both_must_flip": True},
		"sources": [{"commit": BASELINE_B, "path": "src/utils/swup-transitions.ts", "line_range": "136-210"}],
	},
	"G09:D3:0002": {
		"probe": "flip_absent",
		"tolerance": {"invert_seen": False},
		"sources": [{"commit": BASELINE_B, "path": "src/utils/swup-transitions.ts", "line_range": "157-164"}],
	},
	"G09:D3:0003": {
		"probe": "mobile_no_instant_scroll",
		"tolerance": {"instant_scroll_at_visit_start": False},
		"sources": [{"commit": BASELINE_B, "path": "src/utils/swup-transitions.ts", "line_range": "145-155"}],
	},
	"G09:D3:0004": {
		"probe": "transform_identity",
		"selector": ".content-panel",
		"tolerance": {"matrix_delta_max": 0.02},
		"sources": [{"commit": BASELINE_B, "path": "src/utils/swup-transitions.ts", "line_range": "292-301"}],
	},
	"G09:D4:0001": {
		"probe": "history_pathname",
		"tolerance": {"pathname_match_after_back": True},
		"sources": [{"commit": BASELINE_B, "path": "astro.config.mjs", "line_range": "229-229"}],
	},
	"G09:D4:0002": {
		"probe": "scroll_restore",
		"tolerance": {"scroll_y_delta_px_max": 80},
		"sources": [{"commit": BASELINE_B, "path": "astro.config.mjs", "line_range": "217-218"}],
	},
	"G09:D4:0003": {
		"probe": "anchor_native",
		"tolerance": {"hash_applied": True, "swup_skipped": True},
		"sources": [{"commit": BASELINE_B, "path": "astro.config.mjs", "line_range": "230-233"}],
	},
	"G09:D4:0004": {
		"probe": "scroll_top_after_nav",
		"tolerance": {"scroll_y_max": 40},
		"sources": [{"commit": BASELINE_B, "path": "src/utils/swup-transitions.ts", "line_range": "145-155"}],
	},
	"G09:D4:0005": {"probe": "history_pathname", "tolerance": {"pathname_match_after_back": True}, "sources": []},
	"G09:D4:0006": {"probe": "scroll_restore", "tolerance": {"scroll_y_delta_px_max": 120}, "sources": []},
	"G09:D4:0007": {
		"probe": "history_forward",
		"tolerance": {"pathname_match_after_forward": True},
		"sources": [],
	},
	"G09:D4:0008": {
		"probe": "no_transition_class",
		"class": "is-page-transitioning",
		"tolerance": {"absent_after_same_page_click": True},
		"sources": [{"commit": BASELINE_B, "path": "src/utils/swup-transitions.ts", "line_range": "83-86"}],
	},
	"G09:D5:0001": {
		"probe": "reduced_motion_delay",
		"tolerance": {"panel_delay_ms_max": 0},
		"sources": [{"commit": BASELINE_B, "path": "src/utils/floating-panel-utils.ts", "line_range": "95-110"}],
	},
	"G09:D5:0002": {
		"probe": "readability_opacity",
		"selector": "#swup-container",
		"tolerance": {"opacity_min": 0.95},
		"sources": [{"commit": BASELINE_B, "path": "src/components/features/Accessibility.spec.ts", "line_range": "196-210"}],
	},
	"G09:D5:0003": {
		"probe": "static_absence",
		"patterns": ["startViewTransition", "view-transition", "@view-transition"],
		"tolerance": {"count_zero_src_and_dist": True},
		"disposition": "NOT_APPLICABLE",
		"sources": [{"commit": BASELINE_B, "path": "astro.config.mjs", "line_range": "204-234"}],
	},
	"G09:D5:0004": {
		"probe": "class_sequence",
		"classes": ["transition-swup-fade"],
		"tolerance": {"present_on_container": True},
		"sources": [{"commit": BASELINE_B, "path": "src/styles/transition.css", "line_range": "56-63"}],
	},
	"G09:D6:0001": {
		"probe": "focus_tab_order",
		"tolerance": {"focusable_within_n_tabs": 5},
		"sources": [{"commit": BASELINE_B, "path": "astro.config.mjs", "line_range": "223-223"}],
	},
	"G09:D6:0002": {
		"probe": "keyboard_nav",
		"tolerance": {"pathname_changes": True},
		"sources": [],
	},
	"G09:D6:0003": {
		"probe": "static_presence",
		"patterns": ["accessibility: true"],
		"tolerance": {"match_in_astro_config": True},
		"sources": [{"commit": BASELINE_B, "path": "astro.config.mjs", "line_range": "223-223"}],
	},
	"G09:D6:0004": {
		"probe": "control_clickable",
		"selector": "#navbar-wrapper a",
		"tolerance": {"click_changes_path": True},
		"sources": [],
	},
}


def main() -> int:
	os.makedirs(os.path.dirname(FROZEN_REGISTER), exist_ok=True)
	os.makedirs(os.path.dirname(SHARD_CONTRACT), exist_ok=True)
	with open(FROZEN_REGISTER, "w", encoding="utf-8") as f:
		for row in SCENARIOS:
			f.write(json.dumps(row, ensure_ascii=False) + "\n")

	for row in SCENARIOS:
		sid = row["scenario_id"]
		exp = EXPECTED["scenarios"][sid] = {
			"dimension": row["dimension"],
			"navigation_sequence": row["navigation_sequence"],
			"viewport": row["viewport"],
			"browser_capability": row["browser_capability"],
			"config_theme": row["config_theme"],
			"stable_refs": row["stable_refs"],
			**PROBE[sid],
		}

	json.dump(EXPECTED, open(FROZEN_EXPECTED, "w"), indent=2, ensure_ascii=False)

	exclusions = [
		{
			"scenario_id": "G08:*",
			"reason": "Non-motion criteria owned by REA-WP-08 / REA-G08; cross-reference only via new G09 IDs",
			"owner_wp": "REA-WP-08",
		},
		{
			"scenario_id": "PR-113-implementation",
			"reason": "PR #113 OPEN at cutoff; post-cutoff implementation routed to WP-10 register, not inspected for matrix",
			"owner_wp": "REA-WP-10",
		},
	]
	with open(FROZEN_EXCLUSIONS, "w", encoding="utf-8") as f:
		for row in exclusions:
			f.write(json.dumps(row, ensure_ascii=False) + "\n")

	by_shard: dict[str, list[str]] = {"S1": [], "S2": [], "S3": [], "S4": []}
	for row in SCENARIOS:
		by_shard[row["shard"]].append(row["scenario_id"])

	contract = {
		"audit_wp": "REA-WP-09",
		"audit_gate": "REA-G09",
		"shards": {
			"S1": {"dimensions": ["D1"], "expected_scenario_ids": by_shard["S1"]},
			"S2": {"dimensions": ["D2", "D3"], "expected_scenario_ids": by_shard["S2"]},
			"S3": {"dimensions": ["D4"], "expected_scenario_ids": by_shard["S3"]},
			"S4": {"dimensions": ["D5", "D6"], "expected_scenario_ids": by_shard["S4"]},
		},
		"total_scenarios": len(SCENARIOS),
	}
	json.dump(contract, open(SHARD_CONTRACT, "w"), indent=2)

	print(f"wrote {len(SCENARIOS)} scenarios to {WP09_ROOT}/scenarios/")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())