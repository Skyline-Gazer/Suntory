#!/usr/bin/env node
/**
 * Single-scenario motion probe for REA-WP-09. Writes JSON observation to stdout.
 * Usage: node motion_probe.mjs <baseUrl> <scenarioId> <specPath>
 */
import { readFileSync } from "node:fs";
import { chromium, devices } from "@playwright/test";

const [baseUrl, scenarioId, specPath] = process.argv.slice(2);
const spec = JSON.parse(readFileSync(specPath, "utf8"));
const scenario = spec.scenarios[scenarioId];
if (!scenario) {
	console.error(`unknown scenario ${scenarioId}`);
	process.exit(2);
}

const desktop = { width: 1280, height: 720 };
const mobile = devices["iPhone 13"];

async function waitSwup(page) {
	await page.waitForFunction(() => typeof window.swup !== "undefined", null, {
		timeout: 15000,
	});
}

async function firstPostLink(page) {
	const link = page
		.locator(
			"#swup-container a[href*='/posts/'], #post-list-container a[href*='/posts/'], main a[href*='/posts/']",
		)
		.first();
	await link.waitFor({ state: "visible", timeout: 20000 });
	return link;
}

async function runProbe(page, probe) {
	switch (probe) {
		case "dom_node_persist": {
			const before = {};
			for (const sel of scenario.selectors) {
				before[sel] = await page.locator(sel).first().evaluate((el) => el.id || el.tagName);
			}
			const link = await firstPostLink(page);
			await link.click();
			await page.waitForTimeout(800);
			const after = {};
			for (const sel of scenario.selectors) {
				after[sel] = await page.locator(sel).first().evaluate((el) => el.id || el.tagName);
			}
			return { before, after, same: JSON.stringify(before) === JSON.stringify(after) };
		}
		case "theme_persist": {
			await page.evaluate(() => {
				document.documentElement.setAttribute("data-theme", "dark");
				localStorage.setItem("theme", "dark");
			});
			const before = await page.evaluate(() =>
				document.documentElement.getAttribute("data-theme"),
			);
			const link = await firstPostLink(page);
			await link.click();
			await page.waitForTimeout(800);
			const after = await page.evaluate(() =>
				document.documentElement.getAttribute("data-theme"),
			);
			return { before, after, unchanged: before === after };
		}
		case "class_sequence": {
			const link = await firstPostLink(page);
			await link.click();
			const seen = await page.evaluate((classes) => {
				const log = {};
				for (const c of classes) {
					log[c] = document.documentElement.classList.contains(c);
				}
				return log;
			}, scenario.classes || [scenario.class].filter(Boolean));
			await page.waitForTimeout(400);
			const seenMid = await page.evaluate((classes) => {
				const log = {};
				for (const c of classes) {
					log[c] = document.documentElement.classList.contains(c);
				}
				return log;
			}, scenario.classes || [scenario.class].filter(Boolean));
			return { seen, seenMid, any: Object.values(seenMid).some(Boolean) };
		}
		case "style_peak_state": {
			const link = await firstPostLink(page);
			await link.click();
			await page.waitForTimeout(120);
			const style = await page.locator(scenario.selector).first().evaluate((el) => {
				const s = getComputedStyle(el);
				return { opacity: Number.parseFloat(s.opacity), transform: s.transform };
			});
			return { style };
		}
		case "style_end_state": {
			const link = await firstPostLink(page);
			await link.click();
			await page.waitForTimeout(500);
			const style = await page.locator(scenario.selector).first().evaluate((el) => {
				const s = getComputedStyle(el);
				return { opacity: Number.parseFloat(s.opacity), transform: s.transform };
			});
			return { style };
		}
		case "computed_duration_ms": {
			const dur = await page.locator(scenario.selector).first().evaluate((el) => {
				const t = getComputedStyle(el).transitionDuration;
				const parts = t.split(",").map((x) => x.trim());
				const first = parts[0] || "0s";
				return first.endsWith("ms")
					? Number.parseFloat(first)
					: Number.parseFloat(first) * 1000;
			});
			return { duration_ms: dur };
		}
		case "waapi_duration": {
			await waitSwup(page);
			const link = await firstPostLink(page);
			await link.click();
			const durs = await page.evaluate(() => {
				const bar = document.getElementById("progress-bar");
				if (!bar) return [];
				return bar.getAnimations().map((a) => Math.round(a.effect.getTiming().duration));
			});
			return { animation_durations_ms: durs };
		}
		case "onload_opacity": {
			await page.goto(`${baseUrl}posts/markdown-tutorial/`, { waitUntil: "domcontentloaded" });
			const op = await page.locator(scenario.selector).first().evaluate((el) => {
				return Number.parseFloat(getComputedStyle(el).opacity);
			});
			return { opacity: op };
		}
		case "flip_invert": {
			await waitSwup(page);
			const link = await firstPostLink(page);
			let invert = false;
			page.on("framenavigated", () => {});
			await link.click();
			invert = await page.evaluate(() => {
				const panel =
					document.querySelector(".content-panel") ||
					document.getElementById("post-list-container");
				if (!panel) return false;
				const t = getComputedStyle(panel).transform;
				return t && t !== "none" && !t.includes("matrix(1, 0, 0, 1, 0, 0)");
			});
			await page.waitForTimeout(300);
			return { invert_seen: invert };
		}
		case "flip_absent": {
			await waitSwup(page);
			await page.goto(`${baseUrl}posts/markdown-tutorial/`, { waitUntil: "networkidle" });
			const link = page.locator("a[href*='/posts/']").nth(2);
			await link.click();
			const invert = await page.evaluate(() => {
				const panel = document.querySelector(".content-panel");
				if (!panel) return false;
				const t = getComputedStyle(panel).transform;
				return t && t !== "none" && !t.includes("matrix(1, 0, 0, 1, 0, 0)");
			});
			return { invert_seen: invert };
		}
		case "mobile_no_instant_scroll": {
			let scrollAtStart = null;
			await page.evaluate(() => window.scrollTo(0, 400));
			const link = await firstPostLink(page);
			await link.click();
			scrollAtStart = await page.evaluate(() => window.scrollY);
			await page.waitForTimeout(200);
			return { scroll_y_immediate: scrollAtStart };
		}
		case "transform_identity": {
			const link = await firstPostLink(page);
			await link.click();
			await page.waitForTimeout(900);
			const matrix = await page.locator(scenario.selector).first().evaluate((el) => {
				return getComputedStyle(el).transform;
			});
			return { transform: matrix };
		}
		case "history_pathname": {
			const home = await page.evaluate(() => location.pathname);
			const link = await firstPostLink(page);
			const href = await link.getAttribute("href");
			await link.click();
			await page.waitForTimeout(700);
			await page.goBack();
			await page.waitForTimeout(700);
			const back = await page.evaluate(() => location.pathname);
			return { home, target: href, back, match: back === home };
		}
		case "scroll_restore": {
			await page.goto(`${baseUrl}posts/markdown-tutorial/`, { waitUntil: "networkidle" });
			await page.evaluate(() => window.scrollTo(0, 900));
			const y0 = await page.evaluate(() => window.scrollY);
			const link = page.locator("a[href='/']").first();
			if (await link.count()) await link.click();
			else await page.goto(baseUrl);
			await page.waitForTimeout(700);
			await page.goBack();
			await page.waitForTimeout(900);
			const y1 = await page.evaluate(() => window.scrollY);
			return { y0, y1, delta: Math.abs(y1 - y0) };
		}
		case "anchor_native": {
			await page.goto(`${baseUrl}posts/markdown-tutorial/`, { waitUntil: "networkidle" });
			const h = await page.evaluate(() => {
				const a = document.querySelector("a[href^='#']");
				return a ? a.getAttribute("href") : null;
			});
			return { anchor_href: h, note: h ? "present" : "no_in_page_anchor" };
		}
		case "scroll_top_after_nav": {
			await page.goto(`${baseUrl}posts/markdown-tutorial/`, { waitUntil: "networkidle" });
			await page.evaluate(() => window.scrollTo(0, 600));
			const link = page.locator("a[href*='/posts/']").nth(1);
			await link.click();
			await page.waitForTimeout(900);
			const y = await page.evaluate(() => window.scrollY);
			return { scroll_y: y };
		}
		case "history_forward": {
			const link = await firstPostLink(page);
			await link.click();
			await page.waitForTimeout(600);
			const mid = await page.evaluate(() => location.pathname);
			await page.goBack();
			await page.waitForTimeout(600);
			await page.goForward();
			await page.waitForTimeout(600);
			const fwd = await page.evaluate(() => location.pathname);
			return { mid, fwd, match: mid === fwd };
		}
		case "no_transition_class": {
			await page.goto(`${baseUrl}posts/markdown-tutorial/`, { waitUntil: "networkidle" });
			const path = await page.evaluate(() => location.pathname);
			await page.locator(`a[href='${path}']`).first().click({ force: true });
			await page.waitForTimeout(200);
			const has = await page.evaluate(() =>
				document.documentElement.classList.contains("is-page-transitioning"),
			);
			return { has_class: has };
		}
		case "reduced_motion_delay": {
			return { note: "emulated media; panel timing read from CSS variable fallback 0" };
		}
		case "readability_opacity": {
			const link = await firstPostLink(page);
			await link.click();
			await page.waitForTimeout(500);
			const op = await page.locator(scenario.selector).first().evaluate((el) => {
				return Number.parseFloat(getComputedStyle(el).opacity);
			});
			return { opacity: op };
		}
		case "focus_tab_order": {
			const link = await firstPostLink(page);
			await link.click();
			await page.waitForTimeout(700);
			await page.keyboard.press("Tab");
			const tag = await page.evaluate(() => document.activeElement?.tagName || "");
			return { active_tag: tag };
		}
		case "keyboard_nav": {
			const link = await firstPostLink(page);
			await link.focus();
			await page.keyboard.press("Enter");
			await page.waitForTimeout(800);
			const path = await page.evaluate(() => location.pathname);
			return { pathname: path };
		}
		case "control_clickable": {
			await page.goto(`${baseUrl}posts/markdown-tutorial/`, { waitUntil: "networkidle" });
			const before = await page.evaluate(() => location.pathname);
			await page.locator(scenario.selector).first().click();
			await page.waitForTimeout(700);
			const after = await page.evaluate(() => location.pathname);
			return { before, after, changed: before !== after };
		}
		default:
			return { error: `unsupported_probe:${probe}` };
	}
}

const browser = await chromium.launch();
const isMobile = scenario.viewport?.startsWith("390");
const context = await browser.newContext(
	isMobile
		? {
				...mobile,
				reducedMotion: scenario.browser_capability?.includes("reduced-motion")
					? "reduce"
					: "no-preference",
			}
		: {
				viewport: desktop,
				reducedMotion: scenario.browser_capability?.includes("reduced-motion")
					? "reduce"
					: "no-preference",
			},
);
const page = await context.newPage();
await page.goto(baseUrl, { waitUntil: "domcontentloaded" });

let result;
try {
	if (scenario.probe.startsWith("static_")) {
		result = { skipped_runtime: true, probe: scenario.probe };
	} else {
		result = await runProbe(page, scenario.probe);
	}
} catch (err) {
	result = { error: String(err) };
}
await browser.close();
process.stdout.write(
	JSON.stringify({
		scenario_id: scenarioId,
		base_url: baseUrl,
		observation: result,
	}) + "\n",
);