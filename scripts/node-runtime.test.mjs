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
const localCalls = new Set([
	"asset-provenance.yml",
	"qualification.yml",
	"biome.yml",
]);
const targetCheck = `set -euo pipefail
expected=$GITHUB_SHA
if [[ "$GITHUB_EVENT_NAME" == workflow_dispatch ]]; then
  expected=$DISPATCH_SHA
  [[ "$REQUESTED" == "$expected" ]]
else
  [[ -z "$REQUESTED" || "$REQUESTED" == "$expected" ]]
fi
[[ "$expected" =~ ^[0-9a-f]{40}$ && "$(git rev-parse HEAD)" == "$expected" ]]
git log -1 --format='commit=%H parents=%P tree=%T'`;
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
		if (!Object.keys(workflowJobs).length) failures.push(path);
		for (const [jobId, job] of Object.entries(workflowJobs)) {
			if (job.uses) {
				const name = /^\.\/\.github\/workflows\/([a-z-]+\.yml)$/.exec(
					job.uses,
				)?.[1];
				if (
					path !== "build.yml" ||
					!localCalls.has(name) ||
					job.steps ||
					!jobs[name]
				)
					failures.push(path);
				continue;
			}
			if (!Array.isArray(job.steps)) {
				failures.push(path);
				continue;
			}
			if (path === "biome.yml") {
				const commands = job.steps
					.filter((step) => step.run?.trim() !== targetCheck)
					.filter((step) => step.run)
					.map((step) => step.run);
				const allowed = job.steps.every((step) =>
					step.run
						? step.run.trim() === targetCheck ||
							/^biome ci \.\/(src|scripts) --reporter=github$/.test(step.run)
						: /^(actions\/checkout|biomejs\/setup-biome)@[a-f0-9]{40}$/.test(
								step.uses,
							),
				);
				if (!allowed || commands.length !== 2 || new Set(commands).size !== 2)
					failures.push(path);
				continue;
			}
			const versions = job.steps
				.filter((step) => step.uses?.startsWith("actions/setup-node@"))
				.map((step) => step.with?.["node-version"]);
			const matrix = job.strategy?.matrix;
			const requiredContextJob =
				path === "build.yml" && ["check", "build"].includes(jobId);
			const valid = requiredContextJob
				? /^\$\{\{\s*matrix\.node\s*\}\}$/.test(versions[0]) &&
					matrix?.node?.length === 1 &&
					String(matrix.node[0]) === "24" &&
					!matrix.include
				: !matrix && String(versions[0]) === "24";
			if (versions.length !== 1 || !valid) failures.push(path);
		}
	}
	assert.deepEqual(
		failures,
		[],
		`Node runtime policy drift in ${failures.join(", ")}`,
	);
}

for (const job of Object.values(inputs.jobs["build.yml"])) {
	const name = /^\.\/\.github\/workflows\/([a-z-]+\.yml)$/.exec(job.uses)?.[1];
	if (localCalls.has(name) && !inputs.jobs[name])
		inputs.jobs[name] = workflow(name.slice(0, -4));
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
		[
			"build.yml",
			(x) => {
				const setup = x.jobs["build.yml"].scope.steps.find(
					(step) => step.with?.["node-version"] === 24,
				);
				setup.with["node-version"] = 22;
			},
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

test("runtime policy follows only bounded local workflow calls", () => {
	const x = structuredClone(inputs);
	x.jobs["build.yml"].audit = {
		uses: "./.github/workflows/asset-provenance.yml",
	};
	assertRuntimePolicy(x);
	for (const uses of [
		"./.github/workflows/missing.yml",
		"other/project/job@main",
		"./.github/workflows/build.yml",
	]) {
		const bad = structuredClone(x);
		bad.jobs["build.yml"].audit.uses = uses;
		assert.throws(() => assertRuntimePolicy(bad), /policy drift/);
	}
	for (const version of [undefined, 22]) {
		const bad = structuredClone(x);
		const steps = bad.jobs["asset-provenance.yml"].audit.steps;
		const setup = steps.find((s) => s.with?.["node-version"]);
		setup.with["node-version"] = version;
		assert.throws(() => assertRuntimePolicy(bad), /policy drift/);
	}
});

test("only native Biome commands are exempt from project Node setup", () => {
	const x = structuredClone(inputs);
	x.jobs["build.yml"].qualityCall = { uses: "./.github/workflows/biome.yml" };
	x.jobs["biome.yml"] = workflow("biome");
	assertRuntimePolicy(x);
	for (const steps of [
		[],
		[{ uses: "actions/setup-node@v7", with: { "node-version": 22 } }],
		[{ run: "biome ci ./src && node foo" }],
	]) {
		const bad = structuredClone(x);
		bad.jobs["biome.yml"].quality.steps = steps;
		assert.throws(() => assertRuntimePolicy(bad), /policy drift/);
	}
});

test("removed callee setup and matrix inclusions fail closed", () => {
	const x = structuredClone(inputs);
	x.jobs["build.yml"].audit = {
		uses: "./.github/workflows/asset-provenance.yml",
	};
	const audit = x.jobs["asset-provenance.yml"].audit;
	const count = audit.steps.length;
	audit.steps = audit.steps.filter((step) => !step.with?.["node-version"]);
	assert.equal(audit.steps.length, count - 1);
	assert.throws(() => assertRuntimePolicy(x), /policy drift/);
	const y = structuredClone(inputs);
	y.jobs["build.yml"].check.strategy.matrix.include = [{ node: 22 }];
	assert.throws(() => assertRuntimePolicy(y), /policy drift/);
	const z = structuredClone(inputs);
	z.jobs["asset-provenance.yml"].audit.strategy = {
		matrix: { node: [22, 24] },
	};
	assert.throws(() => assertRuntimePolicy(z), /policy drift/);
});

const expression = (body) => `\${{ ${body} }}`;
for (const [name, id] of [
	["biome", "quality"],
	["asset-provenance", "audit"],
]) {
	test(`${name} preserves direct checks and verifies the exact called target`, () => {
		const wf = parse(read(`.github/workflows/${name}.yml`));
		assert.deepEqual(wf.on.workflow_call?.inputs, {
			target_sha: { required: true, type: "string" },
		});
		assert.deepEqual(wf.permissions, { contents: "read" });
		assert.deepEqual(Object.keys(wf.on).sort(), [
			"pull_request",
			"push",
			"workflow_call",
		]);
		for (const event of ["pull_request", "push"])
			assert.deepEqual(wf.on[event], { branches: ["main", "dev"] });
		const [checkout, verify] = wf.jobs[id].steps;
		assert.equal(
			checkout.with.ref,
			expression("inputs.target_sha || github.sha"),
		);
		assert.equal(checkout.with["persist-credentials"], false);
		assert.deepEqual(verify.env, {
			REQUESTED: expression("inputs.target_sha"),
			DISPATCH_SHA: expression("github.event.inputs.target_sha"),
		});
		assert.equal(verify.run.trim(), targetCheck);
		assert.equal(verify.shell, "bash");
		assert.equal(wf.jobs[id].if, undefined);
		assert.equal(wf.jobs[id]["continue-on-error"], undefined);
		assert.equal(verify.if, undefined);
		assert.equal(verify["continue-on-error"], undefined);
	});
}

test("production renders the fingerprint instant even when caches are restored", () => {
	const steps = workflow("build").build.steps;
	const fingerprint = steps.find((step) => step.id === "fingerprint");
	const production = steps.find((step) => step.name === "Run Production Build");
	assert.ok(steps.indexOf(fingerprint) < steps.indexOf(production));
	assert.match(fingerprint.run, /buildInstant: instant/);
	assert.match(fingerprint.run, /effective_build_instant=' \+ instant/);
	assert.match(fingerprint.run, /decision=rebuild/);
	assert.equal(
		production.env.SUNTORY_BUILD_INSTANT,
		expression("steps.fingerprint.outputs.effective_build_instant"),
	);
	assert.equal(production.if, "needs.scope.outputs.scope != 'docs'");
	assert.match(production.run, /^pnpm build$/m);
});
