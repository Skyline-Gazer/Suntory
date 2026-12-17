import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import {
	BOUND_FILES,
	canonicalJson,
	captureRevision,
	classifyApplicability,
	DEFAULT_L5_BASELINE,
	EXPECTED_SUMMARY,
	MANDATORY_ASSERTIONS,
	P15_SCHEMA,
	parseNodeTestEvents,
	STRICT_CONSUMER_ASSERTIONS,
	sha256,
	TEST_FILE,
	validateProof,
	verifyWorkflowWiring,
} from "./dep-compat-ci-proof.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOW = readFileSync(
	join(ROOT, ".github/workflows/build.yml"),
	"utf8",
);
const ALL = [...MANDATORY_ASSERTIONS, ...STRICT_CONSUMER_ASSERTIONS];
const ALL_NAMES = ALL.map((entry) => entry.name);
const NONCE = "0123456789abcdef0123456789abcdef";
const CONTEXT = "a".repeat(64);

function hex(value, length = 64) {
	return value.repeat(Math.ceil(length / value.length)).slice(0, length);
}

function git(cwd, args, { encoding = "utf8" } = {}) {
	return execFileSync("git", args, {
		cwd,
		encoding,
		env: {
			...process.env,
			GIT_AUTHOR_NAME: "P15 Test",
			GIT_AUTHOR_EMAIL: "p15@example.invalid",
			GIT_COMMITTER_NAME: "P15 Test",
			GIT_COMMITTER_EMAIL: "p15@example.invalid",
		},
	});
}

function initRepo(dir) {
	git(dir, ["init", "-q"]);
	git(dir, ["config", "user.name", "P15 Test"]);
	git(dir, ["config", "user.email", "p15@example.invalid"]);
}

function commitAll(dir, message) {
	git(dir, ["add", "-A"]);
	git(dir, ["commit", "-qm", message]);
	return git(dir, ["rev-parse", "HEAD"]).trim();
}

function cleanEnv(extra = {}) {
	const env = { ...process.env };
	for (const key of Object.keys(env)) {
		if (
			key.startsWith("GITHUB_") ||
			key === "CI" ||
			key === "NODE_TEST_CONTEXT" ||
			key === "DEP_COMPAT_P15_CONTEXT_SHA256"
		) {
			delete env[key];
		}
	}
	return { ...env, ...extra };
}

function eventLine(type, data) {
	return JSON.stringify({ type, context_sha256: CONTEXT, nonce: NONCE, data });
}

function validEvents() {
	const lines = [
		eventLine("p15:execution", {
			commit: "5".repeat(40),
			tree: "6".repeat(40),
		}),
	];
	for (const name of ALL_NAMES) {
		lines.push(
			eventLine("test:pass", {
				name,
				file: TEST_FILE,
				skip: false,
				todo: false,
			}),
		);
	}
	lines.push(eventLine("test:plan", { count: 24 }));
	lines.push(
		eventLine("test:summary", { success: true, counts: EXPECTED_SUMMARY }),
	);
	return `${lines.join("\n")}\n`;
}

function sampleProof() {
	const files = {
		".github/workflows/build.yml": hex("1"),
		[TEST_FILE]: hex("2"),
	};
	const artifacts = {
		manifest_sha256: sha256(
			Object.entries(files)
				.sort(([a], [b]) => a.localeCompare(b))
				.map(([file, digest]) => `${file}\0${digest}\n`)
				.join(""),
		),
		files,
	};
	const identifiers = {
		repository: "example/bash",
		event_name: "pull_request",
		workflow: "Build and Check",
		workflow_ref: "example/bash/.github/workflows/build.yml@refs/pull/1/merge",
		workflow_sha: hex("3", 40),
		workflow_file_sha256: hex("4"),
		run_id: "123",
		run_number: "7",
		run_attempt: "1",
		job: "build",
		ref: "refs/pull/1/merge",
		base_ref: "dev",
		head_ref: "feature",
		pr_number: 1,
	};
	const revision = {
		checkout_kind: "pull_request_merge",
		merge_relation: "head_tree_shadow",
		candidate_scope: "pr_head",
		candidate_credit: true,
		checked_out_commit: hex("5", 40),
		checked_out_tree: hex("6", 40),
		checked_out_parents: [hex("7", 40), hex("8", 40)],
		checked_out_archive_sha256: hex("9"),
		head_commit: hex("8", 40),
		head_tree: hex("6", 40),
		head_archive_sha256: hex("a"),
		base_commit: hex("7", 40),
		base_ref: "dev",
		base_is_ancestor_of_head: true,
		merge_commit: hex("5", 40),
		head_tree_equals_checked_out_tree: true,
		execution_commit: hex("8", 40),
		execution_tree: hex("6", 40),
		execution_archive_sha256: hex("a"),
		run_at_pr_head: true,
	};
	const values = { CI: "true" };
	const environment = {
		node_version: process.version,
		npm_version: "test-npm-version",
		pnpm_version: "test-pnpm-version",
		values,
		sha256: sha256(canonicalJson(values)),
	};
	const inputs = {
		package_json_sha256: hex("b"),
		pnpm_lock_sha256: hex("c"),
		pnpm_workspace_sha256: hex("d"),
		installed_lock_sha256: hex("e"),
		modules_metadata_sha256: hex("f"),
	};
	const graph = {
		manager: "pnpm",
		command: "pnpm list --depth Infinity --json",
		exit_code: 0,
		raw_sha256: hex("1"),
		normalized_sha256: hex("2"),
		node_count: 44,
	};
	const consumers = {
		npm: {
			manager_version: environment.npm_version,
			tarball_sha256: hex("3"),
			tarball_bytes: 1234,
			lockfile: "package-lock.json",
			lockfile_sha256: hex("4"),
			lockfile_raw_sha256: hex("5"),
			graph_raw_sha256: hex("6"),
			graph_sha256: hex("7"),
			graph_node_count: 12,
		},
		pnpm: {
			manager_version: environment.pnpm_version,
			tarball_sha256: hex("8"),
			tarball_bytes: 1234,
			lockfile: "pnpm-lock.yaml",
			lockfile_sha256: hex("9"),
			lockfile_raw_sha256: hex("a"),
			graph_raw_sha256: hex("b"),
			graph_sha256: hex("c"),
			graph_node_count: 13,
		},
	};
	const execution = {
		package: "WP-L5-DEP-COMPAT",
		test_file: TEST_FILE,
		exit_code: 0,
		started_at: "2026-12-17T01:00:00.000Z",
		finished_at: "2026-12-17T01:01:00.000Z",
		events_sha256: hex("d"),
		source_commit: revision.execution_commit,
		source_tree: revision.execution_tree,
		summary: { ...EXPECTED_SUMMARY },
		plan_count: 24,
		mandatory: MANDATORY_ASSERTIONS.map((entry) => entry.id),
		strict_consumers: STRICT_CONSUMER_ASSERTIONS.map((entry) => entry.id),
		consumers,
	};
	const proof = {
		schema: P15_SCHEMA,
		predicate: "P-15",
		generated_at: "2026-12-17T01:02:03.000Z",
		outcome: "EXECUTED",
		applicability: {
			classification: "EXECUTION_REQUIRED",
			reason: "test file present",
			independently_verified: true,
		},
		identifiers,
		revision,
		environment,
		artifacts,
		inputs,
		graph,
		execution,
		binding: {
			nonce: NONCE,
			preflight_sha256: hex("e"),
			context_sha256: hex("f"),
		},
		external_evidence: {
			packed_matrix: "SEPARATE_REVIEW_REQUIRED",
			note: "separate",
		},
	};
	const expected = {
		applicability: {
			classification: "EXECUTION_REQUIRED",
			reason: "test file present",
		},
		identifiers: structuredClone(identifiers),
		revision: structuredClone(revision),
		environment: structuredClone(environment),
		artifacts: structuredClone(artifacts),
		inputs: structuredClone(inputs),
		graph: structuredClone(graph),
		binding: structuredClone(proof.binding),
		execution: structuredClone(execution),
		now_ms: Date.parse("2026-12-17T01:03:00.000Z"),
		max_age_ms: 10 * 60 * 1000,
	};
	return { proof, expected };
}

test("GREEN: current Build workflow preserves reviewed P-15 wiring", () => {
	const wired = verifyWorkflowWiring(WORKFLOW, {
		baseline: DEFAULT_L5_BASELINE,
	});
	assert.equal(wired.capture.id, "p15_context");
	assert.equal(wired.invocation.testFile, TEST_FILE);
	assert.ok(
		wired.steps.indexOf(wired.preflight) < wired.steps.indexOf(wired.capture),
	);
	assert.ok(
		wired.steps.indexOf(wired.capture) < wired.steps.indexOf(wired.frozen),
	);
});

test("RED/GREEN: workflow mutations fail with intended diagnostics", () => {
	const prHeadSwitch =
		'          if [[ "${DEP_COMPAT_P15_RUN_AT_PR_HEAD:-0}" == "1" ]]; then\n' +
		"            trap restore_p15_checkout EXIT\n" +
		'            git switch --detach "$DEP_COMPAT_P15_EXECUTION_COMMIT"\n' +
		"            DEP_COMPAT_P15_SWITCHED=1\n" +
		"          fi\n";
	const cases = [
		[
			"trusted target binding replaced",
			WORKFLOW.replaceAll(
				"ref: ${{ needs.scope.outputs.target_sha }}",
				"ref: ${{ github.event.pull_request.head.sha }}",
			),
			"P15_TARGET_BINDING_MISSING",
		],
		[
			"Build always condition removed",
			WORKFLOW.replace(
				"    needs: [ scope, audit, qualification, quality_release ]\n    if: always()\n",
				"    needs: [ scope, audit, qualification, quality_release ]\n",
			),
			"P15_BUILD_JOB_BYPASSED",
		],
		[
			"required Build dependency removed",
			WORKFLOW.replace(
				"    needs: [ scope, audit, qualification, quality_release ]\n",
				"    needs: [ scope, audit ]\n",
			),
			"P15_REQUIRED_CHECK_MISSING",
		],
		[
			"mandatory prerequisite step removed",
			WORKFLOW.replace(
				/ {6}- name: Verify mandatory prerequisites\n[\s\S]*?(?=\n {6}- name: Setup Node\.js\n)/g,
				"",
			),
			"P15_REQUIRED_CHECK_MISSING",
		],
		[
			"mandatory prerequisite assertion bypassed",
			WORKFLOW.replaceAll(
				'          [[ "$AUDIT_RESULT" == "success" ]]\n',
				"          true\n",
			),
			"P15_REQUIRED_CHECK_BYPASSED",
		],
		[
			"scope binding removed",
			WORKFLOW.replace(
				"          P15_SCOPE: ${{ needs.scope.outputs.scope }}\n",
				"          P15_SCOPE: docs\n",
			),
			"P15_SCOPE_BINDING_MISSING",
		],
		[
			"preflight removed",
			WORKFLOW.replace(
				/ {6}- name: Verify DEP-COMPAT CI wiring and P-15 context\n(?: {8}[^\n]*\n)*? {8}run: node scripts\/dep-compat-ci-proof\.mjs preflight\n/,
				"",
			),
			"P15_PREFLIGHT_MISSING",
		],
		[
			"capture removed",
			WORKFLOW.replace(
				/ {6}- name: Capture DEP-COMPAT P-15 execution context\n(?: {8}[^\n]*\n)*? {8}run: node scripts\/dep-compat-ci-proof\.mjs capture\n/,
				"",
			),
			"P15_CAPTURE_MISSING",
		],
		[
			"context output binding removed",
			WORKFLOW.replace(
				"DEP_COMPAT_P15_CONTEXT_SHA256: ${{ steps.p15_context.outputs.context_sha256 }}",
				'DEP_COMPAT_P15_CONTEXT_SHA256: ""',
			),
			"P15_CONTEXT_BINDING_MISSING",
		],
		[
			"invocation removed",
			WORKFLOW.replace(
				"            run_package_tests WP-L5-DEP-COMPAT scripts/wp-l5-dep-compat.test.mjs \\\n              package.json pnpm-lock.yaml scripts/check-dep-peer-compat.mjs \\\n              scripts/lib/dep-compat-consumer.mjs scripts/fixtures/wp-l5-dep-compat/\n",
				"",
			),
			"P15_INVOCATION_MISSING",
		],
		[
			"guard function removed",
			WORKFLOW.replace(
				/ {10}run_package_tests\(\) \{\n[\s\S]*?\n {10}\}\n/,
				"",
			),
			"P15_GUARD_MISSING",
		],
		[
			"applicability guard removed",
			WORKFLOW.replace(
				/ {12}if \[\[ ! -f "\$test_file" \]\]; then\n[\s\S]*? {12}fi\n/,
				"",
			),
			"P15_GUARD_MISSING",
		],
		[
			"guard bypassed",
			WORKFLOW.replace(
				'--test-reporter-destination="$events_file" "$test_file" || rc=$?',
				'--test-reporter-destination="$events_file" "$test_file" || true',
			),
			"P15_GUARD_BYPASSED",
		],
		[
			"finalizer removed",
			WORKFLOW.replace(
				"\n          node scripts/dep-compat-ci-proof.mjs finalize",
				"",
			),
			"P15_VERIFIER_MISSING",
		],
		[
			"head switch removed",
			WORKFLOW.replace(
				'            git switch --detach "$DEP_COMPAT_P15_EXECUTION_COMMIT"\n',
				"",
			),
			"P15_INVOCATION_BYPASSED",
		],
		[
			"head switch moved after invocation",
			WORKFLOW.replace(prHeadSwitch, "").replace(
				"          restore_p15_checkout\n          trap - EXIT\n",
				`${prHeadSwitch}\n          restore_p15_checkout\n          trap - EXIT\n`,
			),
			"P15_INVOCATION_BYPASSED",
		],
		[
			"clean tree check removed",
			WORKFLOW.replace(
				/ {10}if \[\[ -n "\$\(git status --porcelain --untracked-files=no\)" \]\]; then\n[\s\S]*? {10}fi\n/,
				"",
			),
			"P15_CLEAN_TREE_CHECK_MISSING",
		],
		[
			"frozen step changed before pinned blocks",
			WORKFLOW.replace(
				'          git cat-file -e "${L5_BASELINE}^{commit}"\n',
				'          echo "unreviewed prefix"\n          git cat-file -e "${L5_BASELINE}^{commit}"\n',
			),
			"P15_FROZEN_STEP_BYPASSED",
		],
		[
			"frozen step changed after pinned blocks",
			WORKFLOW.replace(
				"          node scripts/dep-compat-ci-proof.mjs finalize\n",
				'          node scripts/dep-compat-ci-proof.mjs finalize\n          echo "unreviewed suffix"\n',
			),
			"P15_FROZEN_STEP_BYPASSED",
		],
		[
			"frozen step shell changed",
			WORKFLOW.replace(
				'        shell: bash\n        run: |\n          git cat-file -e "${L5_BASELINE}^{commit}"\n',
				'        shell: sh\n        run: |\n          git cat-file -e "${L5_BASELINE}^{commit}"\n',
			),
			"P15_FROZEN_STEP_BYPASSED",
		],
	];
	for (const [label, workflow, code] of cases) {
		assert.throws(
			() => verifyWorkflowWiring(workflow, { baseline: DEFAULT_L5_BASELINE }),
			(error) => error.code === code,
			`${label} must fail with ${code}`,
		);
	}
});

test("GREEN: PR merge shadow executes at head, integrated merge has no candidate credit, local has none", (t) => {
	const dir = mkdtempSync(join(process.env.TMPDIR || "/tmp", "p15-rev-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	initRepo(dir);
	writeFileSync(join(dir, "base.txt"), "base\n");
	const base = commitAll(dir, "base");
	writeFileSync(join(dir, "feature.txt"), "feature\n");
	const head = commitAll(dir, "feature");
	const shadow = git(dir, [
		"commit-tree",
		`${head}^{tree}`,
		"-p",
		base,
		"-p",
		head,
		"-m",
		"shadow",
	]).trim();
	git(dir, ["switch", "--detach", "-q", shadow]);
	const shadowRevision = captureRevision(
		dir,
		{ GITHUB_EVENT_NAME: "pull_request", GITHUB_SHA: shadow },
		{ pull_request: { head: { sha: head }, base: { sha: base, ref: "dev" } } },
	);
	assert.equal(shadowRevision.merge_relation, "head_tree_shadow");
	assert.equal(shadowRevision.candidate_scope, "pr_head");
	assert.equal(shadowRevision.candidate_credit, true);
	assert.equal(shadowRevision.execution_commit, head);
	assert.equal(shadowRevision.run_at_pr_head, true);
	const archive = git(dir, ["archive", "--format=tar", shadow], {
		encoding: null,
	});
	assert.equal(shadowRevision.checked_out_archive_sha256, sha256(archive));

	writeFileSync(join(dir, "base.txt"), "new base\n");
	const newBase = commitAll(dir, "new base");
	const integrated = git(dir, [
		"commit-tree",
		`${newBase}^{tree}`,
		"-p",
		newBase,
		"-p",
		head,
		"-m",
		"merge",
	]).trim();
	git(dir, ["switch", "--detach", "-q", integrated]);
	const integratedRevision = captureRevision(
		dir,
		{ GITHUB_EVENT_NAME: "pull_request", GITHUB_SHA: integrated },
		{
			pull_request: { head: { sha: head }, base: { sha: newBase, ref: "dev" } },
		},
	);
	assert.equal(integratedRevision.merge_relation, "integrated_merge");
	assert.equal(integratedRevision.candidate_scope, "merge_integration");
	assert.equal(integratedRevision.candidate_credit, false);
	assert.equal(integratedRevision.execution_commit, integrated);
	assert.equal(integratedRevision.run_at_pr_head, false);

	const localRevision = captureRevision(dir, { GITHUB_SHA: integrated });
	assert.equal(localRevision.candidate_scope, "local");
	assert.equal(localRevision.candidate_credit, false);
});

test("GREEN/RED: workflow dispatch binds the immutable target separately from the trusted ref", (t) => {
	const dir = mkdtempSync(join(process.env.TMPDIR || "/tmp", "p15-dispatch-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	initRepo(dir);
	writeFileSync(join(dir, "base.txt"), "base\n");
	const dispatchRef = commitAll(dir, "trusted dispatch ref");
	writeFileSync(join(dir, "candidate.txt"), "candidate\n");
	const target = commitAll(dir, "release candidate");
	git(dir, ["switch", "--detach", "-q", target]);
	const revision = captureRevision(dir, {
		GITHUB_EVENT_NAME: "workflow_dispatch",
		GITHUB_SHA: dispatchRef,
		P15_TARGET_SHA: target,
	});
	assert.equal(revision.checkout_kind, "release_candidate");
	assert.equal(revision.candidate_scope, "release_candidate");
	assert.equal(revision.candidate_credit, true);
	assert.equal(revision.checked_out_commit, target);
	assert.equal(revision.dispatch_ref_commit, dispatchRef);
	assert.equal(revision.run_at_pr_head, false);
	assert.throws(
		() =>
			captureRevision(dir, {
				GITHUB_EVENT_NAME: "workflow_dispatch",
				GITHUB_SHA: dispatchRef,
			}),
		(error) => error.code === "P15_DISPATCH_IDENTITY_MISSING",
	);
	assert.throws(
		() =>
			captureRevision(dir, {
				GITHUB_EVENT_NAME: "workflow_dispatch",
				GITHUB_SHA: dispatchRef,
				P15_TARGET_SHA: dispatchRef,
			}),
		(error) => error.code === "P15_CHECKOUT_MISMATCH",
	);
});

test("GREEN: actual Node 24 reporter emits 24 exact passing events and rejects bad context binding", (t) => {
	const dir = mkdtempSync(join(process.env.TMPDIR || "/tmp", "p15-reporter-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	mkdirSync(join(dir, "scripts"), { recursive: true });
	writeFileSync(
		join(dir, TEST_FILE),
		`import test from "node:test";\nfor (const name of ${JSON.stringify(ALL_NAMES)}) test(name, () => {});\n`,
	);
	writeFileSync(
		join(dir, "context.json"),
		`${JSON.stringify({ schema: "suntory.dep-compat.p15-context.v1", nonce: NONCE })}\n`,
	);
	initRepo(dir);
	commitAll(dir, "fixture");
	const head = git(dir, ["rev-parse", "HEAD"]).trim();
	const tree = git(dir, ["rev-parse", "HEAD^{tree}"]).trim();
	const contextSha = sha256(readFileSync(join(dir, "context.json")));
	const reporter = join(ROOT, "scripts/dep-compat-ci-reporter.mjs");
	const events = join(dir, "events.ndjson");
	const runReporter = (sha) =>
		spawnSync(
			process.execPath,
			[
				"--test",
				"--test-isolation=none",
				"--test-reporter=spec",
				"--test-reporter-destination=stdout",
				`--test-reporter=${reporter}`,
				`--test-reporter-destination=${events}`,
				TEST_FILE,
			],
			{
				cwd: dir,
				encoding: "utf8",
				env: cleanEnv({
					TMPDIR: process.env.TMPDIR || "/tmp",
					DEP_COMPAT_P15_DIR: dir,
					DEP_COMPAT_P15_WORKSPACE: dir,
					DEP_COMPAT_P15_CONTEXT_SHA256: sha,
				}),
			},
		);
	const result = runReporter(contextSha);
	assert.equal(result.status, 0, result.stderr);
	const parsed = parseNodeTestEvents(readFileSync(events, "utf8"), {
		contextSha256: contextSha,
		nonce: NONCE,
		expectedFile: TEST_FILE,
		expectedCommit: head,
		expectedTree: tree,
	});
	assert.deepEqual(
		parsed.mandatory,
		MANDATORY_ASSERTIONS.map((entry) => entry.id),
	);
	assert.deepEqual(
		parsed.strictConsumers,
		STRICT_CONSUMER_ASSERTIONS.map((entry) => entry.id),
	);
	assert.deepEqual(parsed.summary, EXPECTED_SUMMARY);
	const bad = runReporter("f".repeat(64));
	assert.notEqual(bad.status, 0);
	assert.match(bad.stderr, /P15_REPORTER_CONTEXT_BINDING_INVALID/);
});

test("RED: invalid node:test result classes fail closed", () => {
	const lines = validEvents().trimEnd().split("\n");
	const mutateLine = (index, mutate) =>
		lines
			.map((line, i) =>
				i === index ? JSON.stringify(mutate(JSON.parse(line))) : line,
			)
			.join("\n");
	const cases = [
		["empty", "", "P15_RESULTS_EMPTY"],
		["malformed", "{not-json}\n", "P15_RESULTS_MALFORMED"],
		[
			"skipped",
			mutateLine(1, (e) => ({ ...e, data: { ...e.data, skip: true } })),
			"P15_RESULTS_NOT_GREEN",
		],
		[
			"todo",
			mutateLine(1, (e) => ({ ...e, data: { ...e.data, todo: true } })),
			"P15_RESULTS_NOT_GREEN",
		],
		[
			"failed",
			mutateLine(1, (e) => ({ ...e, type: "test:fail" })),
			"P15_RESULTS_NOT_GREEN",
		],
		["duplicate", [...lines, lines[0]].join("\n"), "P15_RESULTS_DUPLICATE"],
		[
			"wrong context",
			lines
				.map((line) =>
					JSON.stringify({
						...JSON.parse(line),
						context_sha256: "f".repeat(64),
					}),
				)
				.join("\n"),
			"P15_RESULTS_REPLAYED",
		],
		[
			"wrong file",
			mutateLine(1, (e) => ({
				...e,
				data: { ...e.data, file: "other.test.mjs" },
			})),
			"P15_RESULTS_FILE_MISMATCH",
		],
		[
			"missing assertion",
			lines.filter((line) => !line.includes(ALL_NAMES[0])).join("\n"),
			"P15_RESULTS_IDENTITY_MISMATCH",
		],
		[
			"summary counts",
			lines
				.map((line) => {
					const event = JSON.parse(line);
					if (event.type !== "test:summary") return line;
					event.data.counts.skipped = 1;
					return JSON.stringify(event);
				})
				.join("\n"),
			"P15_RESULTS_COUNTS",
		],
	];
	for (const [label, text, code] of cases) {
		assert.throws(
			() =>
				parseNodeTestEvents(text, {
					contextSha256: CONTEXT,
					nonce: NONCE,
					expectedFile: TEST_FILE,
				}),
			(error) => error.code === code,
			`${label} must fail with ${code}`,
		);
	}
});

test("GREEN/RED: proof validation rejects wrong tree, graph, artifact, attempt, replay and stale proof", () => {
	const valid = sampleProof();
	assert.equal(validateProof(valid.proof, valid.expected), valid.proof);
	const cases = [
		[
			"wrong tree",
			(p) => {
				p.revision.checked_out_tree = hex("f", 40);
			},
			"P15_TREE_MISMATCH",
		],
		[
			"wrong graph",
			(p) => {
				p.graph.normalized_sha256 = hex("f");
			},
			"P15_GRAPH_MISMATCH",
		],
		[
			"wrong artifact",
			(p) => {
				p.execution.consumers.npm.tarball_sha256 = hex("f");
			},
			"P15_ARTIFACT_MISMATCH",
		],
		[
			"wrong attempt",
			(p) => {
				p.identifiers.run_attempt = "2";
			},
			"P15_IDENTIFIER_MISMATCH",
		],
		[
			"replayed",
			(p) => {
				p.binding.nonce = "f".repeat(32);
			},
			"P15_REPLAYED_PROOF",
		],
		[
			"stale",
			(p) => {
				p.generated_at = "2026-12-16T23:00:00.000Z";
			},
			"P15_STALE_PROOF",
		],
	];
	for (const [label, mutate, code] of cases) {
		const next = structuredClone(valid);
		mutate(next.proof);
		assert.throws(
			() => validateProof(next.proof, next.expected),
			(error) => error.code === code,
			`${label} must fail with ${code}`,
		);
	}
});

test("GREEN: permitted NOT_APPLICABLE proof accepts missing qualification test and no execution", () => {
	const valid = sampleProof();
	const files = { ".github/workflows/build.yml": hex("1") };
	const artifacts = {
		manifest_sha256: sha256(
			`.github/workflows/build.yml\0${files[".github/workflows/build.yml"]}\n`,
		),
		files,
	};
	const proof = {
		...valid.proof,
		outcome: "NOT_APPLICABLE",
		applicability: {
			classification: "NOT_APPLICABLE",
			reason: "permitted",
			independently_verified: true,
		},
		artifacts,
		execution: null,
	};
	const expected = {
		...valid.expected,
		applicability: { classification: "NOT_APPLICABLE", reason: "permitted" },
		artifacts,
		execution: null,
	};
	assert.equal(validateProof(proof, expected), proof);
});

test("GREEN: trusted scope classification controls P-15 applicability", () => {
	assert.deepEqual(classifyApplicability(ROOT, { scope: "docs" }), {
		classification: "NOT_APPLICABLE",
		reason: "trusted ci-scope classified docs",
	});
	assert.deepEqual(classifyApplicability(ROOT, { scope: "routine" }), {
		classification: "NOT_APPLICABLE",
		reason: "trusted ci-scope classified routine",
	});
	assert.deepEqual(classifyApplicability(ROOT, { scope: "qualifying" }), {
		classification: "EXECUTION_REQUIRED",
		reason: "trusted ci-scope classified qualifying",
	});
	assert.equal(
		classifyApplicability(ROOT, {}).classification,
		"EXECUTION_REQUIRED",
	);
});

test("GREEN: actual preflight, capture, Node reporter and finalize smoke with sanitized retrieval bundle", (t) => {
	const temp = mkdtempSync(join(process.env.TMPDIR || "/tmp", "p15-smoke-"));
	t.after(() => rmSync(temp, { recursive: true, force: true }));
	const repo = join(temp, "repo");
	const proofDir = join(temp, "proof");
	const envFile = join(temp, "github-env");
	const outputFile = join(temp, "github-output");
	mkdirSync(repo, { recursive: true });
	for (const file of BOUND_FILES) {
		const destination = join(repo, file);
		mkdirSync(dirname(destination), { recursive: true });
		cpSync(join(ROOT, file), destination);
	}
	symlinkSync(join(ROOT, "node_modules"), join(repo, "node_modules"), "dir");
	writeFileSync(
		join(repo, TEST_FILE),
		`import test from "node:test";\nfor (const name of ${JSON.stringify(ALL_NAMES)}) test(name, () => {});\n`,
	);
	initRepo(repo);
	const head = commitAll(repo, "smoke fixture");
	const tree = git(repo, ["rev-parse", "HEAD^{tree}"]).trim();
	const proofScript = join(ROOT, "scripts/dep-compat-ci-proof.mjs");
	const reporter = join(ROOT, "scripts/dep-compat-ci-reporter.mjs");
	const baseEnv = cleanEnv({
		TMPDIR: temp,
		GITHUB_WORKSPACE: repo,
		GITHUB_SHA: head,
		DEP_COMPAT_P15_DIR: proofDir,
		L5_BASELINE: DEFAULT_L5_BASELINE,
		GITHUB_ENV: envFile,
	});
	const preflight = spawnSync(process.execPath, [proofScript, "preflight"], {
		cwd: repo,
		encoding: "utf8",
		env: baseEnv,
	});
	assert.equal(preflight.status, 0, preflight.stderr);
	const docsEnvFile = join(temp, "github-env-docs");
	const docsPreflight = spawnSync(
		process.execPath,
		[proofScript, "preflight"],
		{
			cwd: repo,
			encoding: "utf8",
			env: cleanEnv({
				TMPDIR: temp,
				GITHUB_WORKSPACE: repo,
				GITHUB_SHA: head,
				DEP_COMPAT_P15_DIR: join(temp, "proof-docs"),
				L5_BASELINE: DEFAULT_L5_BASELINE,
				P15_SCOPE: "docs",
				GITHUB_ENV: docsEnvFile,
			}),
		},
	);
	assert.equal(docsPreflight.status, 0, docsPreflight.stderr);
	assert.match(
		readFileSync(docsEnvFile, "utf8"),
		/^DEP_COMPAT_P15_CLASSIFICATION=NOT_APPLICABLE$/m,
	);
	const preflightEnv = Object.fromEntries(
		readFileSync(envFile, "utf8")
			.trim()
			.split("\n")
			.map((line) => {
				const index = line.indexOf("=");
				return [line.slice(0, index), line.slice(index + 1)];
			}),
	);
	const capture = spawnSync(process.execPath, [proofScript, "capture"], {
		cwd: repo,
		encoding: "utf8",
		env: { ...baseEnv, ...preflightEnv, GITHUB_OUTPUT: outputFile },
	});
	assert.equal(capture.status, 0, capture.stderr);
	const output = readFileSync(outputFile, "utf8");
	const contextSha = /^context_sha256=([0-9a-f]{64})$/m.exec(output)?.[1];
	assert.ok(contextSha, "capture must emit context_sha256 step output");
	const eventsFile = join(proofDir, "test-events.ndjson");
	const startedAt = new Date().toISOString();
	const run = spawnSync(
		process.execPath,
		[
			"--test",
			"--test-isolation=none",
			"--test-reporter=spec",
			"--test-reporter-destination=stdout",
			`--test-reporter=${reporter}`,
			`--test-reporter-destination=${eventsFile}`,
			TEST_FILE,
		],
		{
			cwd: repo,
			encoding: "utf8",
			env: cleanEnv({
				TMPDIR: temp,
				DEP_COMPAT_P15_DIR: proofDir,
				DEP_COMPAT_P15_WORKSPACE: repo,
				DEP_COMPAT_P15_CONTEXT_SHA256: contextSha,
			}),
		},
	);
	const finishedAt = new Date().toISOString();
	assert.equal(run.status, 0, run.stderr);
	writeFileSync(join(proofDir, "test-started-at"), `${startedAt}\n`);
	writeFileSync(join(proofDir, "test-finished-at"), `${finishedAt}\n`);
	writeFileSync(join(proofDir, "test-exit"), "0\n");
	const graphBytes = Buffer.from(
		JSON.stringify({
			dependencies: { "suntory-theme": { version: "6.17.0" } },
		}),
	);
	for (const manager of ["npm", "pnpm"]) {
		const tarball = Buffer.concat([
			Buffer.from([0x1f, 0x8b, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x03]),
			Buffer.from(`${manager}-fixture`),
		]);
		const lock = Buffer.from(`fixture-lockfile:${manager}\n`);
		writeFileSync(join(proofDir, `consumer-${manager}-tarball.tgz`), tarball);
		writeFileSync(join(proofDir, `consumer-${manager}-lock`), lock);
		writeFileSync(join(proofDir, `consumer-${manager}-graph.json`), graphBytes);
		const version = execFileSync(manager, ["--version"], {
			cwd: repo,
			encoding: "utf8",
		}).trim();
		writeFileSync(
			join(proofDir, `consumer-${manager}.json`),
			`${JSON.stringify(
				{
					schema: "suntory.dep-compat.p15-consumer.v1",
					manager,
					manager_version: version,
					repo_commit: head,
					repo_tree: tree,
					tarball_sha256: sha256(tarball),
					tarball_bytes: tarball.length,
					lockfile: manager === "npm" ? "package-lock.json" : "pnpm-lock.yaml",
					lockfile_raw_sha256: sha256(lock),
					lockfile_sha256: sha256(lock),
					graph_raw_sha256: sha256(graphBytes),
					graph_sha256: sha256(graphBytes),
					graph_node_count: 1,
				},
				null,
				2,
			)}\n`,
		);
	}
	const finalize = spawnSync(process.execPath, [proofScript, "finalize"], {
		cwd: repo,
		encoding: "utf8",
		env: {
			...baseEnv,
			...preflightEnv,
			DEP_COMPAT_P15_CONTEXT_SHA256: contextSha,
		},
	});
	assert.equal(finalize.status, 0, finalize.stderr);
	const lines = finalize.stdout.split("\n").filter(Boolean);
	const proofLine = lines.find((line) => line.startsWith("P15_PROOF_JSON "));
	assert.ok(proofLine, "finalize must emit compact proof JSON");
	const proof = JSON.parse(proofLine.slice("P15_PROOF_JSON ".length));
	assert.equal(proof.outcome, "EXECUTED");
	assert.deepEqual(proof.execution.summary, EXPECTED_SUMMARY);
	assert.equal(proof.execution.mandatory.length, 22);
	assert.equal(proof.execution.strict_consumers.length, 2);
	assert.equal(proof.revision.candidate_scope, "local");
	assert.equal(proof.revision.candidate_credit, false);
	assert.equal(
		proof.revision.checked_out_archive_sha256,
		sha256(git(repo, ["archive", "--format=tar", "HEAD"], { encoding: null })),
	);
	const bundleLine = lines.find((line) => line.startsWith("P15_PROOF_BUNDLE "));
	assert.ok(bundleLine, "finalize must emit bundle digest metadata");
	const bundleSha = /sha256=([0-9a-f]{64})/.exec(bundleLine)?.[1];
	const chunks = lines
		.filter((line) => line.startsWith("P15_PROOF_CHUNK "))
		.map((line) => line.split(" ")[2]);
	assert.ok(chunks.length > 0);
	const gzipBytes = Buffer.from(chunks.join(""), "base64");
	assert.equal(sha256(gzipBytes), bundleSha);
	const bundle = JSON.parse(gunzipSync(gzipBytes).toString("utf8"));
	assert.equal(bundle.proof.schema, P15_SCHEMA);
	for (const key of [
		"root_pnpm_lock",
		"root_graph",
		"consumer_npm_lock",
		"consumer_npm_graph",
		"consumer_pnpm_lock",
		"consumer_pnpm_graph",
	]) {
		assert.ok(bundle.files[key], `bundle missing ${key}`);
	}
	const bundleFiles = JSON.stringify(bundle.files);
	assert.ok(
		!bundleFiles.includes(repo) &&
			!bundleFiles.includes(ROOT) &&
			!bundleFiles.includes(temp),
	);
	for (const [file, code] of [
		["consumer-npm-tarball.tgz", "P15_ARTIFACT_MISMATCH"],
		["consumer-npm-lock", "P15_ARTIFACT_MISMATCH"],
		["consumer-npm-graph.json", "P15_GRAPH_MISMATCH"],
	]) {
		const path = join(proofDir, file);
		const original = readFileSync(path);
		writeFileSync(path, Buffer.concat([original, Buffer.from("tampered")]));
		const tampered = spawnSync(process.execPath, [proofScript, "finalize"], {
			cwd: repo,
			encoding: "utf8",
			env: {
				...baseEnv,
				...preflightEnv,
				DEP_COMPAT_P15_CONTEXT_SHA256: contextSha,
			},
		});
		writeFileSync(path, original);
		assert.equal(tampered.status, 1, `${file} tamper must fail closed`);
		assert.match(tampered.stderr, new RegExp(`${code}:`));
	}
});
