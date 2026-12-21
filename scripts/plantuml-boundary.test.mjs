import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { plantumlConfig } from "@/config/plantumlConfig.ts";
import { buildUrl } from "@/plugins/plantuml-encoder.js";
import { rehypePlantuml } from "@/plugins/rehype-plantuml.mjs";
import { remarkPlantuml } from "@/plugins/remark-plantuml.js";

const repoRoot = path.resolve(import.meta.dirname, "..");
const distRoot = path.join(repoRoot, "dist");
const sourceOnly = process.env.PLANTUML_SOURCE_ONLY === "1";

const shouldSkipBuilt = sourceOnly;
const builtTest = shouldSkipBuilt ? test.skip : test;

function walkFiles(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const full = path.join(dir, entry.name);
		if (entry.isSymbolicLink()) return [];
		return entry.isDirectory() ? walkFiles(full) : [full];
	});
}

function makePlantumlTree() {
	return {
		type: "root",
		children: [
			{
				type: "code",
				lang: "plantuml",
				value: "@startuml\nAlice -> Bob: Hello\n@enduml",
			},
		],
	};
}

function runRemarkPlantuml(options) {
	const transformer = remarkPlantuml(options);
	const tree = makePlantumlTree();
	transformer(tree);
	return tree;
}

test("F-40 default config is disabled with empty server", () => {
	assert.equal(plantumlConfig.enable, false);
	assert.equal(plantumlConfig.server, "");
});

test("F-40 disabled mode leaves plantuml fenced code blocks untouched", () => {
	assert.deepEqual(runRemarkPlantuml(undefined), makePlantumlTree());
	assert.deepEqual(
		runRemarkPlantuml({ enable: false, server: "" }),
		makePlantumlTree(),
	);
});

test("F-40 rejects any remote PlantUML service URL with PLANTUML_EXTERNAL_SERVICE_FORBIDDEN", () => {
	const remoteUrls = [
		"https://www.plantuml.com/plantuml",
		"http://www.plantuml.com/plantuml",
		"https://example.com/plantuml",
		"http://localhost:8080/plantuml",
		"//www.plantuml.com/plantuml",
		"  HTTPS://WWW.PLANTUML.COM/plantuml  ",
		"http:www.plantuml.com/plantuml",
	];

	for (const server of remoteUrls) {
		assert.throws(
			() => runRemarkPlantuml({ enable: true, server }),
			/PLANTUML_EXTERNAL_SERVICE_FORBIDDEN/,
			`expected PLANTUML_EXTERNAL_SERVICE_FORBIDDEN for server: ${server}`,
		);
	}
});

test("external renderer configuration is rejected without echoing endpoint data", () => {
	const endpoints = [
		"https://example.invalid/render?token=REDACTION_MARKER",
		"ftp:example.invalid/render",
		String.raw`\\example.invalid/render`,
		"ht\ttps://example.invalid/render",
	];
	for (const server of endpoints) {
		for (const action of [
			() => remarkPlantuml({ enable: false, server }),
			() => remarkPlantuml({ enable: true, server }),
			() => buildUrl(server, "example"),
		]) {
			assert.throws(action, (error) => {
				assert.equal(error.code, "PLANTUML_EXTERNAL_SERVICE_FORBIDDEN");
				assert.doesNotMatch(error.message, /example\.invalid|REDACTION_MARKER/);
				return true;
			});
		}
	}
});

test("F-40 enabled without local renderer fails closed with PLANTUML_LOCAL_RENDERER_UNAVAILABLE", () => {
	for (const options of [
		{ enable: true, server: "" },
		{ enable: true, server: "   " },
		{ enable: true },
	]) {
		assert.throws(
			() => runRemarkPlantuml(options),
			/PLANTUML_LOCAL_RENDERER_UNAVAILABLE/,
			`expected PLANTUML_LOCAL_RENDERER_UNAVAILABLE for options: ${JSON.stringify(options)}`,
		);
	}
});

test("F-40 rehypePlantuml stays no-op when disabled and fails closed on plantuml-container nodes", () => {
	const cleanTree = {
		type: "root",
		children: [{ type: "element", tagName: "p", properties: {}, children: [] }],
	};
	const original = structuredClone(cleanTree);
	rehypePlantuml()(cleanTree);
	assert.deepEqual(cleanTree, original);

	const remoteTree = {
		type: "root",
		children: [
			{
				type: "element",
				tagName: "div",
				properties: {
					className: ["plantuml-container"],
					"data-plantuml-light": "https://www.plantuml.com/plantuml/svg/abc",
				},
				children: [],
			},
		],
	};
	assert.throws(
		() => rehypePlantuml()(remoteTree),
		/PLANTUML_EXTERNAL_SERVICE_FORBIDDEN/,
	);

	const localTree = {
		type: "root",
		children: [
			{
				type: "element",
				tagName: "div",
				properties: {
					className: ["plantuml-container"],
					"data-plantuml-light": "/local/svg/abc",
				},
				children: [],
			},
		],
	};
	assert.throws(
		() => rehypePlantuml()(localTree),
		/PLANTUML_LOCAL_RENDERER_UNAVAILABLE/,
	);
});

builtTest(
	"F-40 built dist/ emits zero plantuml.com URLs, zero .plantuml-container DOM, zero theme-switch scripts, and highlights plantuml via Expressive Code",
	() => {
		assert.equal(
			existsSync(distRoot),
			true,
			"dist/ directory must exist; run `pnpm build` before verifying built output",
		);

		const siteRoot = existsSync(path.join(distRoot, "client"))
			? path.join(distRoot, "client")
			: distRoot;

		const textExtensions = new Set([
			".html",
			".js",
			".mjs",
			".cjs",
			".css",
			".xml",
			".json",
			".txt",
			".svg",
		]);
		const matches = [];
		for (const file of walkFiles(distRoot)) {
			if (!textExtensions.has(path.extname(file).toLowerCase())) {
				continue;
			}
			const content = readFileSync(file, "utf8");
			if (/plantuml\.com/i.test(content)) {
				matches.push(path.relative(repoRoot, file));
			}
		}
		assert.deepEqual(
			matches,
			[],
			`expected 0 plantuml.com URLs in dist/, found in: ${matches.join(", ")}`,
		);

		const postHtmlPath = path.join(
			siteRoot,
			"posts",
			"markdown-plantuml",
			"index.html",
		);
		assert.equal(
			existsSync(postHtmlPath),
			true,
			`expected built post at ${path.relative(repoRoot, postHtmlPath)}`,
		);

		const postHtml = readFileSync(postHtmlPath, "utf8");
		assert.equal(
			/plantuml-container|plantuml-diagram-container|plantuml-image|data-plantuml-/i.test(
				postHtml,
			),
			false,
			"expected 0 PlantUML container/image DOM markers when PlantUML is disabled",
		);
		assert.equal(
			/plantumlThemeInit|plantuml-theme-switch/i.test(postHtml),
			false,
			"expected 0 plantuml-theme-switch inline scripts when PlantUML is disabled",
		);
		const block = postHtml.match(
			/<pre data-language="plantuml">([\s\S]*?)<\/pre>/,
		)?.[1];
		assert.ok(block?.includes("@startuml"), "missing PlantUML source");
		const tokenColors = new Set(
			Array.from(
				block.matchAll(/<span style="--0:([^;"]+)/g),
				([, color]) => color,
			),
		);
		assert.ok(
			tokenColors.size > 1,
			"PlantUML source uses the plain-text fallback",
		);
	},
);
