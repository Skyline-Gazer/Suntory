// Bounded candidate qualification. No extra daily workflow or consumer install.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { parse } from "yaml";

const read = (path) =>
	readFileSync(resolve(import.meta.dirname, "..", path), "utf8");
const build = "scripts/build-theme-package.mjs";
const examples = "src/content/posts/code-examples.md";
const guides = [
	"README.md",
	"README.en.md",
	"CONTRIBUTING.md",
	"docs/README.ja.md",
	"docs/README.ko.md",
	"docs/README.zh-TW.md",
	"docs/architecture.md",
	"docs/ci.md",
	"docs/code-groups.md",
	"docs/consumer-install.md",
	examples,
];
const workflow = (name) => parse(read(`.github/workflows/${name}.yml`)).jobs;
const inputs = {
	runtime: process.versions.node,
	engines: Object.fromEntries(
		["package.json", "starter/package.json"].map((path) => [
			path,
			JSON.parse(read(path)).engines?.node,
		]),
	),
	guides: Object.fromEntries(guides.map((path) => [path, read(path)])),
	targets: Array.from(
		read(build).matchAll(/^\s*target:\s*"([^"]+)"/gm),
		(match) => match[1],
	),
	jobs: {
		"build.yml": workflow("build"),
		"deploy.yml": { build: workflow("deploy").build },
		"asset-provenance.yml": workflow("asset-provenance"),
		"qualification.yml": workflow("qualification"),
	},
};

function assertRuntimePolicy({ runtime, engines, guides, targets, jobs }) {
	const failures = [];
	if (!/^24\.\d+\.\d+$/.test(runtime)) failures.push(`runtime ${runtime}`);
	for (const path of ["package.json", "starter/package.json"])
		if (engines[path] !== ">=24.0.0") failures.push(path);
	if (targets.length !== 2 || targets.some((target) => target !== "node24"))
		failures.push(build);
	for (const [path, text] of Object.entries(guides)) {
		const setup = text.match(/Node\.js 24\.x(?!\]).*/g) ?? [];
		const requirements = text.match(/Node(?:\.js)?\s*(?:>=|≥)?\s*\d+/gi) ?? [];
		if (
			!requirements.length ||
			requirements.some((label) => !/\s24$/.test(label)) ||
			setup.length < (path === examples ? 2 : 1) ||
			setup.some((line) => !/\b24\.0\.0\b/.test(line)) ||
			/badge\/node\.js-(?!24\.x-)/i.test(text)
		)
			failures.push(path);
	}
	for (const [path, workflowJobs] of Object.entries(jobs)) {
		for (const job of Object.values(workflowJobs)) {
			if (job.uses?.startsWith("./.github/workflows/")) {
				const callee = job.uses
					.replace("./.github/workflows/", "")
					.replace(/\.yml$/, "");
				const calleeJobs = workflow(callee);
				for (const calleeJob of Object.values(calleeJobs)) {
					const versions = (calleeJob.steps ?? [])
						.filter((step) => step.uses?.startsWith("actions/setup-node@"))
						.map((step) => step.with?.["node-version"]);
					if (versions.length !== 1 || String(versions[0]) !== "24") {
						failures.push(`${path}:${callee}`);
					}
				}
				continue;
			}
			const versions = job.steps
				?.filter((step) => step.uses?.startsWith("actions/setup-node@"))
				.map((step) => step.with?.["node-version"]);
			if (!versions?.length) continue;
			const matrix = job.strategy?.matrix;
			const valid =
				path === "build.yml"
					? /^\$\{\{\s*matrix\.node\s*\}\}$/.test(versions[0]) &&
						matrix?.node?.length === 1 &&
						String(matrix.node[0]) === "24" &&
						!matrix.include
					: String(versions[0]) === "24";
			if (versions.length !== 1 || !valid) failures.push(path);
		}
	}
	assert.deepEqual(
		failures,
		[],
		`Node runtime policy drift in ${failures.join(", ")}`,
	);
}

test("Node 24 qualification matches manifests, build, guides and CI", () =>
	assertRuntimePolicy(inputs));

test("isolated policy violations name their source", () => {
	assertRuntimePolicy(inputs);
	// A lower-bound engine permits Node 25, but CI only qualifies Node 24.
	const cases = [
		[
			examples,
			(x) =>
				(x.guides[examples] = x.guides[examples].replace("24.0.0", "24.9.0")),
		],
		[
			examples,
			(x) =>
				(x.guides[examples] = x.guides[examples].replace(
					/^.*Node\.js 24\.x.*$/m,
					"",
				)),
		],
		["starter/package.json", (x) => delete x.engines["starter/package.json"]],
		[
			"starter/package.json",
			(x) => (x.engines["starter/package.json"] = ">=24.1.0"),
		],
		["package.json", (x) => (x.engines["package.json"] = ">=24.0.0 <25")],
		[
			"docs/README.ja.md",
			(x) => (x.guides["docs/README.ja.md"] += " Node.js ≥ 22"),
		],
		[build, (x) => (x.targets[1] = "node22")],
		[
			"build.yml",
			(x) => x.jobs["build.yml"].check.strategy.matrix.node.push(22),
		],
		...["22.23.4", "23.99.0", "25.0.0"].map((version) => [
			`runtime ${version}`,
			(x) => (x.runtime = version),
		]),
	];
	for (const [surface, mutate] of cases) {
		const bad = structuredClone(inputs);
		mutate(bad);
		assert.throws(
			() => assertRuntimePolicy(bad),
			(error) => error.actual?.length === 1 && error.actual[0] === surface,
		);
	}
});
