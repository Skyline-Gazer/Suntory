import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

class MouseEventPolyfill extends Event {
	constructor(type, init = {}) {
		super(type, init);
		this.clientX = init.clientX ?? 0;
		this.clientY = init.clientY ?? 0;
	}
}
const MouseEventCtor = globalThis.MouseEvent ?? MouseEventPolyfill;

const repoRoot = path.resolve(import.meta.dirname, "..");
const scriptPath = path.join(
	repoRoot,
	"src",
	"plugins",
	"diagram-panzoom-script.js",
);

function makeDomHarness() {
	const listenerCounts = new Map();
	const track = (target, type) => {
		const key = `${target === window ? "window" : "container"}:${type}`;
		listenerCounts.set(key, (listenerCounts.get(key) ?? 0) + 1);
	};

	const svg = {
		style: { transform: "", transformOrigin: "" },
		classList: { contains: () => false },
		closest: () => null,
		getBoundingClientRect: () => ({
			left: 0,
			top: 0,
			width: 100,
			height: 100,
		}),
	};

	const eventHandlers = new Map();

	const registerListener = (target, type, handler, options) => {
		track(target, type);
		const list = eventHandlers.get(type) ?? [];
		list.push(handler);
		eventHandlers.set(type, list);
		if (options?.signal) {
			options.signal.addEventListener("abort", () => {
				const key = `container:${type}`;
				listenerCounts.set(key, (listenerCounts.get(key) ?? 1) - 1);
				const cur = eventHandlers.get(type) ?? [];
				const idx = cur.indexOf(handler);
				if (idx >= 0) cur.splice(idx, 1);
			});
		}
	};

	const container = {
		dataset: {},
		style: {},
		classList: { contains: () => false },
		closest: () => null,
		querySelector: (sel) => {
			if (sel === ".diagram-controls") return null;
			if (sel.includes("svg")) return svg;
			return svg;
		},
		querySelectorAll: (sel) => {
			if (sel.includes("svg")) return [svg];
			return [];
		},
		appendChild: () => {},
		setPointerCapture: () => {},
		releasePointerCapture: () => {},
		addEventListener(type, handler, options) {
			registerListener(container, type, handler, options);
		},
		dispatchEvent: (event) => {
			const bridged = {
				...event,
				target: container,
				currentTarget: container,
				preventDefault: () => event.preventDefault?.(),
				stopPropagation: () => event.stopPropagation?.(),
			};
			for (const handler of eventHandlers.get(event.type) ?? []) {
				handler(bridged);
			}
			return true;
		},
	};

	const document = {
		documentElement: { classList: { contains: () => false } },
		querySelectorAll: () => [container],
		addEventListener: (type) => track(document, type),
		removeEventListener: () => {},
		readyState: "complete",
		body: { appendChild: () => {} },
		createElement(tag) {
			const el = {
				tagName: tag.toUpperCase(),
				className: "",
				textContent: "",
				title: "",
				type: "button",
				style: {},
				children: [],
				closest: (sel) =>
					sel === ".diagram-controls" && el.className === "diagram-controls"
						? el
						: null,
				appendChild(child) {
					el.children.push(child);
				},
				addEventListener(type, handler, options) {
					registerListener(container, type, handler, options);
				},
			};
			return el;
		},
	};

	const window = {
		_diagramPanZoomInit: undefined,
		addEventListener: (type) => track(window, type),
		document,
		AbortController,
		MouseEvent: MouseEventCtor,
	};

	runInNewContext(readFileSync(scriptPath, "utf8"), {
		window,
		document,
		AbortController,
		MouseEvent: MouseEventCtor,
		console,
	});

	return { window, container, listenerCounts, svg };
}

function dblclickScaleStep(container, svg) {
	const readScale = () => {
		const match = /scale\(([^)]+)\)/.exec(svg.style.transform || "");
		return match ? Number.parseFloat(match[1]) : 1;
	};
	const before = readScale();
	container.dispatchEvent(
		new MouseEventCtor("dblclick", { bubbles: true, clientX: 50, clientY: 50 }),
	);
	return readScale() - before;
}

test("C4: reinit leaves one dblclick listener effective", () => {
	const { window, container, listenerCounts, svg } = makeDomHarness();
	const reinit = window._diagramPanZoomReinit;
	assert.equal(typeof reinit, "function");

	reinit(container);
	reinit(container);

	const dblListeners = listenerCounts.get("container:dblclick") ?? 0;
	assert.equal(dblListeners, 1);

	const delta = dblclickScaleStep(container, svg);
	assert.ok(delta > 0.1);
});

test("C4 negative: duplicate dblclick listeners cancel zoom (no abort)", () => {
	const handlers = new Map();
	const container = {
		addEventListener(type, handler) {
			const list = handlers.get(type) ?? [];
			list.push(handler);
			handlers.set(type, list);
		},
		dispatchEvent(event) {
			for (const handler of handlers.get(event.type) ?? []) {
				handler(event);
			}
			return true;
		},
	};
	const svg = { style: { transform: "" } };

	let scale = 1;
	const handlerA = () => {
		scale = 1.44;
		svg.style.transform = `scale(${scale})`;
	};
	const handlerB = () => {
		if (scale !== 1) scale = 1;
		svg.style.transform = `scale(${scale})`;
	};
	container.addEventListener("dblclick", handlerA);
	container.addEventListener("dblclick", handlerB);

	const delta = dblclickScaleStep(container, svg);
	assert.equal(delta, 0);
});
