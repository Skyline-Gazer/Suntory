import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const [base, sid, register, sourceSha] = process.argv.slice(2);
const scenario = readFileSync(register, "utf8").trim().split("\n")
	.map(JSON.parse).find((row) => row.scenario_id === sid);
const record = { scenario_id: sid, source_commit: sourceSha, browser: null, fixture: scenario, base, samples: [] };

function install({ selector, theme, native }) {
	localStorage.setItem("theme", theme);
	const api = document.startViewTransition;
	const trace = { frames: [], events: [], animations: [], mutations: [], armed: false, nativeAvailable: !!api, nativeCalls: 0 };
	window.motionAudit = trace;
	if (native === "unsupported") {
		Object.defineProperty(document, "startViewTransition", { value: undefined, configurable: true });
	} else if (api) {
		document.startViewTransition = function (...args) {
			trace.nativeCalls++;
			return api.apply(this, args);
		};
	}
	const focus = (element) => element ? { tag: element.tagName, id: element.id, href: element.getAttribute("href"),
		label: element.getAttribute("aria-label"), region: element.closest("main,nav,header,aside,footer")?.tagName } : null;
	trace.focus = () => focus(document.activeElement);
	const event = (name, fields = {}) => trace.events.push({
		name, t: performance.now(), path: location.pathname, hash: location.hash, scrollY, focus: trace.focus(),
		classes: document.documentElement?.className, ...fields,
	});
	trace.event = event;
	const ids = new WeakMap();
	let nextId = 0;
	const id = (element) => {
		if (!element) return null;
		if (!ids.has(element)) ids.set(element, ++nextId);
		return ids.get(element);
	};
	const tracked = [".transition-main", ".transition-leaving", ".content-panel", "#progress-bar", ...(selector ? [selector] : [])];
	const animationRecords = new WeakMap();
	function style(element) {
		const s = getComputedStyle(element);
		const r = element.getBoundingClientRect();
		const animations = element.getAnimations().map((animation) => {
			if (!animationRecords.has(animation)) {
				const effect = animation.effect;
				const timing = effect.getTiming();
				const data = { id: trace.animations.length, target: id(element), type: animation.constructor.name,
					name: animation.transitionProperty || animation.animationName || null, timing,
					keyframes: effect.getKeyframes(), outcome: "active", first: performance.now() };
				trace.animations.push(data);
				animationRecords.set(animation, data);
				animation.finished.then(() => { data.outcome = "finished"; data.last = performance.now(); },
					() => { data.outcome = "canceled"; data.last = performance.now(); });
			}
			return { id: animationRecords.get(animation).id, startTime: animation.startTime, currentTime: animation.currentTime };
		});
		return { id: id(element), x: r.x, y: r.y, width: r.width, height: r.height, opacity: +s.opacity,
			transform: s.transform, display: s.display, visibility: s.visibility,
			transition: [s.transitionProperty, s.transitionDuration, s.transitionTimingFunction], animations };
	}
	const sample = () => ({
		t: performance.now(), path: location.pathname, hash: location.hash, scrollY, focus: trace.focus(),
		theme: [document.documentElement.getAttribute("data-theme"), document.documentElement.classList.contains("dark"),
			getComputedStyle(document.documentElement).colorScheme],
		classes: document.documentElement.className, scrollLocked: document.body?.classList.contains("menu-open"),
		styles: Object.fromEntries([...new Set(tracked)].map((key) => {
			const node = document.querySelector(key);
			return [key, node ? style(node) : null];
		})),
	});
	trace.sample = sample;
	trace.arm = () => {
		trace.frames = [];
		trace.events = [];
		trace.origin = selector ? document.querySelector(selector) : null;
		trace.before = sample();
		trace.armed = true;
	};
	trace.identity = () => {
		const current = selector ? document.querySelector(selector) : null;
		return { before: id(trace.origin), after: id(current), survived: !!trace.origin && trace.origin === current,
			connected: trace.origin?.isConnected ?? null };
	};
	new MutationObserver((mutations) => {
		if (!trace.armed) return;
		for (const mutation of mutations) {
			if (mutation.type === "attributes") {
				if (mutation.target === document.documentElement && mutation.attributeName === "data-theme") {
					trace.mutations.push({ t: performance.now(), attribute: "data-theme", old: mutation.oldValue,
						value: mutation.target.getAttribute("data-theme") });
				}
				if (mutation.target.id === "nav-menu-panel" && mutation.attributeName === "class" &&
					!mutation.oldValue?.includes("float-panel-closed") && mutation.target.classList.contains("float-panel-closed")) {
					event("panel:closed");
				}
				continue;
			}
			if (!selector || !trace.origin) continue;
			const matches = (node) => node instanceof Element && (node.matches(selector) ? node : node.querySelector(selector));
			for (const [kind, nodes] of [["removed", mutation.removedNodes], ["added", mutation.addedNodes]]) {
				for (const node of nodes) {
					const trackedNode = matches(node);
					if (trackedNode) trace.mutations.push({ t: performance.now(), kind, identity: id(trackedNode) });
				}
			}
		}
	}).observe(document, { subtree: true, childList: true, attributes: true, attributeOldValue: true,
		attributeFilter: selector === "#nav-menu-panel" ? ["data-theme", "class"] : ["data-theme"] });
	for (const name of ["popstate", "hashchange", "focusin", "transitionrun", "transitionend", "transitioncancel", "animationstart", "animationend"]) {
		window.addEventListener(name, (e) => {
			if (trace.armed || name.startsWith("animation")) event(name, { target: id(e.target),
				property: e.propertyName || e.animationName, elapsed: e.elapsedTime });
		}, true);
	}
	const frame = () => {
		if (document.documentElement && (trace.armed || performance.now() < 400)) {
			if (trace.frames.length < 240) trace.frames.push(sample());
		}
		requestAnimationFrame(frame);
	};
	requestAnimationFrame(frame);
}

async function visit(page, url, action) {
	if (action === "keyboard") {
		const links = await page.locator("main a[href]").all();
		for (const link of links) {
			if (await link.getAttribute("href") !== url || !(await link.isVisible())) continue;
			await link.focus();
			await page.keyboard.press("Enter");
			return "product-link:Enter";
		}
		throw new Error("Visible product link for the frozen target was absent");
	}
	// Exercise Swup's regular link event with the same local fixture in each product.
	await page.evaluate((href) => {
		const fixture = document.createElement("a");
		fixture.href = href;
		fixture.dataset.wp09Fixture = "true";
		document.body.append(fixture);
		fixture.click();
	}, url);
	return "fixture-link:click";
}

async function capture(browser) {
	const viewport = { width: scenario.viewport[0], height: scenario.viewport[1] };
	const context = await browser.newContext({ viewport, isMobile: viewport.width === 390,
		hasTouch: viewport.width === 390, colorScheme: scenario.config_theme,
		reducedMotion: scenario.reduced_motion ? "reduce" : "no-preference" });
	await context.route("**/*", (route) => {
		const url = new URL(route.request().url());
		return url.origin === new URL(base).origin || ["data:", "blob:"].includes(url.protocol) ? route.continue() : route.abort();
	});
	const page = await context.newPage();
	page.setDefaultTimeout(3500);
	await page.addInitScript(install, { selector: scenario.selector, theme: scenario.config_theme, native: scenario.native_view_transition });
	try {
		await page.goto(new URL(scenario.start, base).href, { waitUntil: "domcontentloaded" });
		await page.waitForFunction(() => window.swup?.hooks);
		const action = scenario.navigation_sequence;
		const steps = [];
		if (action !== "load") {
			await page.waitForFunction(() => !document.documentElement.hasAttribute("data-layout-init"));
			await page.evaluate(async () => {
				await document.fonts.ready;
				await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
				const trace = window.motionAudit;
				for (const name of ["link:click", "visit:start", "animation:out:start", "animation:out:end",
					"content:replace", "page:view", "animation:in:start", "animation:in:end", "visit:end"]) {
					window.swup.hooks.on(name, () => {
						trace.event(name);
						if (name === "visit:start" || name === "visit:end") trace.frames.push(trace.sample());
					});
				}
			});
			if (["restore", "from_scroll"].includes(action)) {
				await page.evaluate(() => scrollTo({ top: Math.min(600, document.documentElement.scrollHeight - innerHeight), behavior: "instant" }));
				await page.waitForTimeout(150);
			}
			await page.evaluate(() => window.motionAudit.arm());
			if (action === "panel") {
				await page.locator("#nav-menu-switch").click();
				await page.waitForFunction(() => document.body.classList.contains("menu-open"));
				await page.evaluate(() => window.motionAudit.event("panel:open"));
				await page.locator("#nav-menu-panel .mobile-menu-close").click();
			} else {
				steps.push(await visit(page, scenario.target, action));
				if (action === "anchor") {
					await page.waitForFunction((target) => location.hash === target, scenario.target);
				} else if (action !== "same_page") {
					await page.waitForFunction((target) => location.pathname === target &&
						window.motionAudit.events.some((event) => event.name === "visit:end" && event.path === target), scenario.target);
				}
				if (["back", "restore", "forward"].includes(action)) {
					await page.evaluate(() => { window.motionAudit.event("history:back"); history.back(); });
					await page.waitForFunction((start) => location.pathname === start &&
						window.motionAudit.events.some((event) => event.name === "visit:end" && event.path === start), scenario.start);
					if (action === "forward") {
						await page.evaluate(() => { window.motionAudit.event("history:forward"); history.forward(); });
						await page.waitForFunction((target) => location.pathname === target &&
							window.motionAudit.events.filter((event) => event.name === "visit:end" && event.path === target).length === 2, scenario.target);
					}
				}
			}
		}
		await page.waitForTimeout(650);
		const tabs = [];
		const afterFocus = await page.evaluate(() => window.motionAudit.focus());
		if (action === "focus") {
			for (let i = 0; i < 5; i++) {
				await page.keyboard.press("Tab");
				tabs.push(await page.evaluate(() => window.motionAudit.focus()));
			}
		}
		return await page.evaluate(({ tabs, afterFocus, steps }) => {
			const trace = window.motionAudit;
			const end = trace.sample();
			const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
			return { steps, before: trace.before ?? trace.frames[0], end, frames: trace.frames,
				events: trace.events, mutations: trace.mutations, effects: trace.animations,
				identity: trace.identity(), afterFocus, tabs,
				anchorOffset: target?.getBoundingClientRect().top ?? null,
				nativeAvailable: trace.nativeAvailable, nativePresent: !!document.startViewTransition, nativeCalls: trace.nativeCalls,
				reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, fontStatus: document.fonts.status };
		}, { tabs, afterFocus, steps });
	} catch (error) {
		const partial = await page.evaluate(() => {
			const trace = window.motionAudit;
			return trace ? { frames: trace.frames, events: trace.events, mutations: trace.mutations, effects: trace.animations } : null;
		}).catch(() => null);
		return { error: String(error), partial };
	} finally {
		await context.close();
	}
}

const browser = await chromium.launch({ headless: true });
try {
	record.browser = browser.version();
	for (let sample = 0; sample < 2; sample++) record.samples.push(await capture(browser));
} finally {
	await browser.close();
}
console.log(JSON.stringify(record));
