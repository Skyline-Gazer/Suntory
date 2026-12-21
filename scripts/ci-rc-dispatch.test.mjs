import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";

test("RC workflow_dispatch calls biome and asset-provenance with scope target_sha", () => {
	const build = readFileSync(".github/workflows/build.yml", "utf8");
	const workflow = parse(build);
	assert.equal(
		workflow.on.workflow_dispatch.inputs.release_candidate.type,
		"boolean",
	);
	assert.ok(workflow.jobs.dispatch_biome?.uses?.endsWith("/biome.yml"));
	assert.ok(
		workflow.jobs.dispatch_asset_provenance?.uses?.endsWith(
			"/asset-provenance.yml",
		),
	);
	assert.match(
		build,
		/dispatch_biome:[\s\S]*?if:\s*github\.event_name == 'workflow_dispatch' && inputs\.release_candidate/,
	);
	assert.match(
		build,
		/target_sha:\s*\$\{\{\s*needs\.scope\.outputs\.target_sha\s*\}\}/,
	);
	assert.match(
		build,
		/dispatch_asset_provenance[\s\S]*?uses:\s*\.\/\.github\/workflows\/asset-provenance\.yml/,
	);
	assert.match(
		build,
		/needs:\s*\[scope, qualification, dispatch_biome, dispatch_asset_provenance\]/,
	);
});

test("RC workflow_dispatch binds check to scope target_sha with RC-only identity verification", () => {
	const build = readFileSync(".github/workflows/build.yml", "utf8");
	const workflow = parse(build);
	const needs = workflow.jobs.check.needs;
	assert.ok(
		needs === "scope" ||
			(Array.isArray(needs) && needs.length === 1 && needs[0] === "scope"),
	);
	assert.equal(workflow.jobs.check.if, undefined);
	assert.match(workflow.jobs.check.name, /^Astro Check for Node\.js/);
	assert.match(
		build,
		/check:[\s\S]*?ref:\s*\$\{\{\s*needs\.scope\.outputs\.target_sha\s*\}\}/,
	);
	assert.match(
		build,
		/check:[\s\S]*?if:\s*github\.event_name == 'workflow_dispatch' && inputs\.release_candidate[\s\S]*?check target mismatch/,
	);
});

test("build.yml classify step uses pipefail so classifier failures fail the scope job", () => {
	const build = readFileSync(".github/workflows/build.yml", "utf8");
	assert.match(
		build,
		/Classify change scope[\s\S]*?set -o pipefail[\s\S]*?ci-classify\.mjs \| tee scope\.json/,
	);
});

test("biome and asset-provenance workflow_call require target_sha", () => {
	for (const name of ["biome", "asset-provenance"]) {
		const workflow = parse(
			readFileSync(`.github/workflows/${name}.yml`, "utf8"),
		);
		const inputs = workflow.on.workflow_call.inputs;
		assert.equal(inputs.target_sha.required, true);
		assert.equal(inputs.target_sha.type, "string");
		const job = workflow.jobs[Object.keys(workflow.jobs)[0]];
		const checkout = job.steps.find((s) =>
			s.name?.toLowerCase().includes("checkout"),
		);
		assert.match(checkout.with.ref, /\$\{\{\s*inputs\.target_sha/);
	}
});

test("negative: routine PR build graph must not require dispatch-only callees", () => {
	const build = readFileSync(".github/workflows/build.yml", "utf8");
	assert.doesNotMatch(
		build,
		/dispatch_biome:[\s\S]*?if:\s*needs\.scope\.outputs\.qualification_required/,
	);
	assert.doesNotMatch(
		build,
		/uses:\s*\.\/\.github\/workflows\/biome\.yml[\s\S]*?pull_request/,
	);
});

test("build job does not depend on check for routine/docs paths", () => {
	const build = readFileSync(".github/workflows/build.yml", "utf8");
	const workflow = parse(build);
	const needs = workflow.jobs.build.needs;
	const list = Array.isArray(needs) ? needs : [needs];
	assert.deepEqual(list, [
		"scope",
		"qualification",
		"dispatch_biome",
		"dispatch_asset_provenance",
	]);
	assert.doesNotMatch(build, /needs\.check\.result/);
});
