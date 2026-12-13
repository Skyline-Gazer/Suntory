import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const repoRoot = path.resolve(import.meta.dirname, "..");
const searchPagePath = path.join(repoRoot, "src", "pages", "search.astro");
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;

function extractInlineLoaderSource(astroSource) {
	const match = astroSource.match(
		/<script is:inline[\s\S]*?>([\s\S]*?)<\/script>/,
	);
	assert.ok(match, "search.astro inline loader script not found");
	return match[1];
}

class CustomEventPolyfill {
	constructor(type) {
		this.type = type;
	}
}
const CustomEventCtor = globalThis.CustomEvent ?? CustomEventPolyfill;

async function stubFetch() {
	return { ok: true, status: 200 };
}

function transformLoaderSource(source) {
	return source.replace(/\bimport\s*\(/g, "importScript(");
}

async function executeSearchLoader(source, { window, scriptUrl, importFn }) {
	const run = new AsyncFunction(
		"window",
		"document",
		"scriptUrl",
		"fetch",
		"CustomEvent",
		"importScript",
		transformLoaderSource(source),
	);
	await run(
		window,
		window.document,
		scriptUrl,
		stubFetch,
		CustomEventCtor,
		importFn,
	);
}

async function runLoaderScript({ scriptUrl, precreateNavLoader }) {
	const window = {
		pagefind: undefined,
		__loadPagefind: undefined,
		__pagefindLoading: undefined,
		document: {
			events: [],
			dispatchEvent(ev) {
				this.events.push(ev);
			},
		},
	};
	let imports = 0;
	const customImport = async (url) => {
		imports += 1;
		return {
			options: async () => {},
			search: async () => ({ results: [] }),
			_url: url,
		};
	};

	if (precreateNavLoader) {
		let navPending;
		window.__loadPagefind = () => {
			if (!navPending) {
				navPending = customImport(scriptUrl).then((pf) => {
					window.pagefind = pf;
					return pf;
				});
			}
			return navPending;
		};
	}

	const source = extractInlineLoaderSource(
		readFileSync(searchPagePath, "utf8"),
	);
	await executeSearchLoader(source, {
		window,
		scriptUrl,
		importFn: customImport,
	});

	return { window, imports };
}

test("C1 structural: uses navbar loader when __loadPagefind already exists", async () => {
	const { window, imports } = await runLoaderScript({
		scriptUrl: "/pagefind/pagefind.js",
		precreateNavLoader: true,
	});

	assert.equal(imports, 1);
	assert.ok(window.pagefind);
	assert.equal(window.document.events.length, 0);
});

test("C1 structural: defines shared loader and deduplicates pending import", async () => {
	const scriptUrl = "/pagefind/pagefind.js";
	const window = {
		pagefind: undefined,
		__loadPagefind: undefined,
		__pagefindLoading: undefined,
		document: {
			events: [],
			dispatchEvent(ev) {
				this.events.push(ev);
			},
		},
	};
	let imports = 0;
	const source = extractInlineLoaderSource(
		readFileSync(searchPagePath, "utf8"),
	);
	await executeSearchLoader(source, {
		window,
		scriptUrl,
		importFn: async (url) => {
			imports += 1;
			await new Promise((r) => setTimeout(r, 10));
			return {
				options: async () => {},
				search: async () => ({ results: [] }),
				_url: url,
			};
		},
	});

	assert.equal(typeof window.__loadPagefind, "function");
	if (window.__pagefindLoading) {
		await window.__pagefindLoading;
	}
	assert.equal(imports, 1);
	const first = window.__loadPagefind();
	const second = window.__loadPagefind();
	assert.strictEqual(first, second);
	await first;
	assert.equal(imports, 1);
	assert.equal(window.document.events.length, 1);
});

test("C1 negative: parallel slow imports without shared pending start twice", async () => {
	let imports = 0;
	const slowImport = async () => {
		imports += 1;
		await new Promise((r) => setTimeout(r, 15));
		return { options: async () => {} };
	};
	await Promise.all([slowImport(), slowImport()]);
	assert.equal(imports, 2);
});
