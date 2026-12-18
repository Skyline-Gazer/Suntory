import assert from "node:assert/strict";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { inspect } from "node:util";
import {
	finalizeConsumerBuildRecord,
	isRetryableConsumerBuildFailure,
	runConsumerBuildWithRetry,
} from "./dep-compat-consumer.mjs";

test("finalizeConsumerBuildRecord rejects blocked capacity before status zero", () => {
	let err;
	try {
		finalizeConsumerBuildRecord({
			status: 0,
			blocked: true,
			outputInventory: [{ path: "index.html" }],
			stderr: "secret-runner-output",
		});
	} catch (caught) {
		err = caught;
	}
	assert.ok(err);
	assert.equal(err.message, "BLOCKED_CAPACITY");
	assert.doesNotMatch(inspect(err), /secret-runner-output/);
});

test("finalizeConsumerBuildRecord fails on partial output with non-zero exit", () => {
	let err;
	try {
		finalizeConsumerBuildRecord({
			status: 1,
			blocked: false,
			outputInventory: [{ path: "partial/index.html" }],
			stderr: "leaked-host-diagnostics-should-not-appear",
		});
	} catch (caught) {
		err = caught;
	}
	assert.ok(err);
	assert.match(String(err.message), /consumer build failed \(exit 1\)/);
	assert.doesNotMatch(String(err.message), /leaked-host/);
	assert.doesNotMatch(
		inspect(err),
		/leaked-host-diagnostics-should-not-appear/,
	);
});

test("isRetryableConsumerBuildFailure reads child stderr without surfacing it", () => {
	const record = {
		status: 1,
		stderr: "CannotFetchFontFile: remote timeout",
		stdout: "",
	};
	const error = new Error("consumer build failed (exit 1)");
	assert.equal(isRetryableConsumerBuildFailure(error, record), true);
	assert.equal(
		isRetryableConsumerBuildFailure(error, {
			status: 1,
			stderr: "compile error",
		}),
		false,
	);
});

test("runConsumerBuildWithRetry surfaces real partial npm build failure", (t) => {
	const site = mkdtempSync(
		join(process.env.TMPDIR || "/tmp", "dep-compat-partial-"),
	);
	t.after(() => rmSync(site, { recursive: true, force: true }));
	writeFileSync(
		join(site, "package.json"),
		`${JSON.stringify(
			{
				name: "partial-consumer-build",
				private: true,
				scripts: {
					build:
						"node -e \"require('fs').mkdirSync('dist',{recursive:true}); require('fs').writeFileSync('dist/index.html','partial'); process.exit(1)\"",
				},
			},
			null,
			2,
		)}\n`,
	);
	let err;
	try {
		runConsumerBuildWithRetry(site, "/", "npm", 1);
	} catch (caught) {
		err = caught;
	}
	assert.ok(err);
	assert.match(String(err.message), /consumer build failed \(exit 1\)/);
	assert.ok(readFileSync(join(site, "dist/index.html"), "utf8") === "partial");
});

test("runConsumerBuildWithRetry retries font failures recorded on the child process", (t) => {
	const site = mkdtempSync(
		join(process.env.TMPDIR || "/tmp", "dep-compat-font-"),
	);
	t.after(() => rmSync(site, { recursive: true, force: true }));
	mkdirSync(join(site, "scripts"), { recursive: true });
	writeFileSync(
		join(site, "scripts", "build-once-font-fail.mjs"),
		`import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const marker = join(".attempt");
let attempt = 0;
try { attempt = Number(readFileSync(marker, "utf8")); } catch {}
attempt += 1;
writeFileSync(marker, String(attempt));
mkdirSync("dist", { recursive: true });
writeFileSync(join("dist", "index.html"), "ok");
if (attempt === 1) {
  console.error("CannotFetchFontFile: timed out");
  process.exit(1);
}
`,
	);
	writeFileSync(
		join(site, "package.json"),
		`${JSON.stringify(
			{
				name: "font-retry-consumer",
				private: true,
				type: "module",
				scripts: { build: "node scripts/build-once-font-fail.mjs" },
			},
			null,
			2,
		)}\n`,
	);
	const record = runConsumerBuildWithRetry(site, "/", "npm", 4);
	assert.equal(record.status, 0);
	assert.equal(readFileSync(join(site, ".attempt"), "utf8"), "2");
});
