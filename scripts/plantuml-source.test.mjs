import assert from "node:assert/strict";
import { test } from "node:test";
import { plantumlConfig } from "@/config/plantumlConfig.ts";
import { buildUrl } from "@/plugins/plantuml-encoder.js";
import { rehypePlantuml } from "@/plugins/rehype-plantuml.mjs";
import { remarkPlantuml } from "@/plugins/remark-plantuml.js";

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
