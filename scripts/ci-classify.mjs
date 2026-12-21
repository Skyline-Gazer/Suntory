#!/usr/bin/env node
/**
 * Emit CI scope classification JSON for workflow steps (GITHUB_OUTPUT format optional).
 */
import { readFileSync, writeFileSync } from "node:fs";
import {
	formatGitHubOutputBlock,
	scopeToGitHubOutputLines,
} from "./lib/ci-classify-output.mjs";
import { resolveScopeFromGit } from "./lib/ci-scope.mjs";

const cwd = process.cwd();
const eventName = process.env.GITHUB_EVENT_NAME ?? "pull_request";
const eventPath = process.env.GITHUB_EVENT_PATH;
let payload = {};
if (eventPath) {
	payload = JSON.parse(readFileSync(eventPath, "utf8"));
}

const eventContext = {
	eventName,
	baseSha:
		process.env.CI_BASE_SHA ??
		payload.pull_request?.base?.sha ??
		payload.before,
	headSha:
		process.env.CI_HEAD_SHA ??
		payload.pull_request?.head?.sha ??
		process.env.GITHUB_SHA,
	mergeSha: process.env.CI_MERGE_SHA ?? payload.pull_request?.merge_commit_sha,
	beforeSha: process.env.CI_BEFORE_SHA ?? payload.before,
	afterSha: process.env.CI_AFTER_SHA ?? payload.after ?? process.env.GITHUB_SHA,
	releaseCandidate: process.env.CI_RELEASE_CANDIDATE === "1",
};

const scope = resolveScopeFromGit(cwd, eventContext);
const json = JSON.stringify(scope, null, 2);
process.stdout.write(`${json}\n`);

const outPath = process.env.GITHUB_OUTPUT;
if (outPath) {
	const lines = scopeToGitHubOutputLines(scope);
	writeFileSync(outPath, formatGitHubOutputBlock(lines), { flag: "a" });
}
