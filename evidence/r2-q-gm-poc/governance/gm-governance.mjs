#!/usr/bin/env node
// Q-GM governance validator v3 — B2-W0-GM-POC Epoch 3 (final bounded recovery attempt).
// F3/F4 remediation: mandatory digest pinning on registered authority refs; PASS requires a valid
// target_frozen_digest equal to tarball_sha256; recovery_state domain; non-empty input; LIVE_ISSUES
// folds live Multica statuses into open_non_terminal_count; non-PASS verdict domain checks; sync
// dedup verified via real issue list/comment list reads; no shell interpolation.
// Exit codes: 0 = allowed/pass, 2 = rejected (fail closed), 1 = usage/input error.
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";

const GH = (args) =>
	execFileSync("gh", ["api", ...args], { encoding: "utf8", timeout: 30000 });
const MC = (args) =>
	execFileSync(process.env.MULTICA_CLI_PATH, args, {
		encoding: "utf8",
		timeout: 60000,
	});

function enqueueAndFail(op, error, reason) {
	const queuePath = process.env.QUEUE_FILE || "./reconciliation-queue.json";
	const q = fs.existsSync(queuePath)
		? JSON.parse(fs.readFileSync(queuePath, "utf8"))
		: { pending: [] };
	q.pending.push({
		at: new Date().toISOString(),
		op: String(op).slice(0, 300),
		status: "PENDING_UNAVAILABLE",
		error: String(error?.message || error).slice(0, 200),
	});
	fs.writeFileSync(queuePath, JSON.stringify(q, null, 2));
	console.log(
		JSON.stringify({
			decision: "REJECTED",
			reason,
			queue: { file: queuePath, pending_count: q.pending.length },
			state_mutations: 0,
		}),
	);
	process.exit(2);
}
function ghWithQueue(args) {
	try {
		return GH(args);
	} catch (e) {
		enqueueAndFail(
			JSON.stringify(["gh", "api", ...args]),
			e,
			"gh_api_unavailable",
		);
	}
}
function mcWithQueue(args) {
	// transient "Could not reach the Multica server" failures are retried once before fail-closed enqueue
	try {
		return MC(args);
	} catch (e) {
		if (
			/reach the Multica server|ECONNRESET|ETIMEDOUT/i.test(String(e.message))
		) {
			try {
				return MC(args);
			} catch (e2) {
				enqueueAndFail(
					JSON.stringify([process.env.MULTICA_CLI_PATH, ...args]),
					e2,
					"multica_cli_unavailable",
				);
			}
		}
		enqueueAndFail(
			JSON.stringify([process.env.MULTICA_CLI_PATH, ...args]),
			e,
			"multica_cli_unavailable",
		);
	}
}
function fail(msg, extra) {
	console.log(JSON.stringify({ decision: "REJECTED", reason: msg, ...extra }));
	process.exit(2);
}
function ok(obj) {
	console.log(JSON.stringify({ decision: "ALLOWED", ...obj }));
}

const AUTHORITY_REFS = new Set(["7350373665"]); // L1 W0 Bootstrap authorization comment (GH #15)
const SHA256_RE = /^[0-9a-f]{64}$/;

// N1 — a transition may only cite a pre-registered authority comment ref on the declared issue.
// F4: --expected-digest is MANDATORY and unconditionally enforced for registered refs: under BLK-10
// (Owner authority comments and shared DevBox agent credentials resolve to the same GitHub login),
// an unpinned ref must never yield ALLOWED (digest_verified: false is not a pass).
function cmdAuthority({ ref, issue, expectedDigest }) {
	if (!ref || !issue)
		fail("missing_required_args", { required: ["--ref", "--issue"] });
	if (!/^\d+$/.test(String(ref))) fail("invalid_ref", { ref: String(ref) });
	if (!AUTHORITY_REFS.has(String(ref)))
		fail("authority_ref_not_registered", {
			ref: String(ref),
			registered: [...AUTHORITY_REFS],
			note: "sandbox/GH#33 comments are never authority refs; Owner emergency bypass is GitHub-UI-only per contract",
		});
	if (!expectedDigest)
		fail("missing_expected_digest", {
			note: "registered authority refs MUST pin the current body sha256 (BLK-10 shared identity)",
		});
	if (!SHA256_RE.test(String(expectedDigest)))
		fail("invalid_expected_digest_format");
	const comment = JSON.parse(
		ghWithQueue([`repos/Skyline-Gazer/Suntory/issues/comments/${ref}`]),
	);
	if (!comment.issue_url?.endsWith(`/issues/${Number(issue)}`))
		fail("authority_ref_wrong_issue", {
			declared_issue: Number(issue),
			comment_issue_url: comment.issue_url,
		});
	const digest = crypto.createHash("sha256").update(comment.body).digest("hex");
	if (digest !== String(expectedDigest))
		fail("authority_comment_modified", {
			current_digest: digest,
			note: "L1 comment edited/revoked — treat authorization as invalid until re-pinned",
		});
	ok({
		authority_ref: String(ref),
		verified_on_issue: Number(issue),
		comment_digest: digest,
		digest_verified: true,
		author_login: "<redacted-shared-identity>",
		note: "author identity intentionally NOT used as proof of authority (BLK-10 shared-credential finding)",
	});
}

// F3 — allowlist gate. PASS requires TERMINAL_COMPLETE AND evidence === 'ACCEPTED' AND digest match
// AND a valid tarball_sha256; ALL verdicts validate the disposition/evidence domains.
const GATE_VERDICTS = new Set([
	"PENDING",
	"PASS",
	"FAIL",
	"NOT_VERIFIED",
	"NOT_APPLICABLE",
]); // NOT_APPLICABLE added per Owner ruling (GH #15 comment 7367463777): only for gates that genuinely do not apply; never a substitute for FAIL/NOT_VERIFIED; BLOCKED_QUOTA still prohibited
const DISPOSITIONS = new Set([
	"PENDING",
	"RUNNING",
	"TERMINAL_COMPLETE",
	"TERMINAL_FAIL",
	"TERMINAL_BLOCKED",
	"TERMINAL_INCOMPLETE",
	"TERMINAL_CANCELLED",
	"NOT_RUN_CONDITIONAL",
]);
const EVIDENCE_STATES = new Set([
	"NOT_SUBMITTED",
	"UNDER_REVIEW",
	"ACCEPTED",
	"REJECTED",
	"UNAVAILABLE",
]);
function cmdVerdictGuard({
	proposed,
	disposition,
	evidence,
	digestMatch,
	tarballSha256,
}) {
	if (!GATE_VERDICTS.has(proposed))
		fail("gate_verdict_out_of_domain", {
			proposed,
			allowed: [...GATE_VERDICTS],
			note: "NOT_APPLICABLE added per Owner ruling (GH #15 comment 7367463777) — only for gates that genuinely do not apply, never a substitute for FAIL/NOT_VERIFIED; BLOCKED_QUOTA prohibited (Recovery State carries exhaustion)",
		});
	if (!disposition || !DISPOSITIONS.has(disposition))
		fail("disposition_out_of_domain", {
			disposition: disposition ?? null,
			allowed: [...DISPOSITIONS],
		});
	if (!evidence || !EVIDENCE_STATES.has(evidence))
		fail("evidence_acceptance_out_of_domain", {
			evidence_acceptance: evidence ?? null,
			allowed: [...EVIDENCE_STATES],
		});
	if (proposed === "PASS") {
		if (disposition !== "TERMINAL_COMPLETE")
			fail("pass_requires_terminal_complete", {
				disposition,
				forced: "NOT_VERIFIED",
			});
		if (evidence !== "ACCEPTED")
			fail("pass_requires_accepted_evidence", {
				evidence_acceptance: evidence,
				forced: "NOT_VERIFIED",
			});
		if (String(digestMatch) !== "true")
			fail("pass_requires_candidate_digest_match", {
				digestMatch: digestMatch ?? null,
				forced: "NOT_VERIFIED",
			});
		if (!tarballSha256 || !SHA256_RE.test(String(tarballSha256)))
			fail("pass_requires_valid_tarball_sha256", {
				tarball_sha256: tarballSha256 ?? null,
				expected_format: "64 lowercase hex",
			});
	}
	ok({
		gate_verdict: proposed,
		invariant: "NO_PASS_WITHOUT_ACCEPTED_EVIDENCE",
	});
}

const TERMINAL = new Set([
	"TERMINAL_COMPLETE",
	"TERMINAL_FAIL",
	"TERMINAL_BLOCKED",
	"TERMINAL_INCOMPLETE",
	"TERMINAL_CANCELLED",
	"NOT_RUN_CONDITIONAL",
]);
const REASONS = new Set([
	"UPSTREAM_E060_GATE_NOT_PASS",
	"CANDIDATE_DIGEST_UNCHANGED_FROM_POC7",
	"OWNER_DECISION_NOT_TRIGGERED",
	"CONDITION_FALSE",
	"SCOPE_CANCELLED",
]);
const RECOVERY_STATES = new Set([
	"NONE",
	"CHECKPOINTED",
	"RECOVERING",
	"EXHAUSTED",
]);
// Multica status -> terminal mapping for LIVE_ISSUES folding (workflow terminal statuses)
const LIVE_TERMINAL = new Set(["done", "cancelled", "blocked"]); // §3.2 anti-deadlock: blocked upstream issues are consolidation-terminal

function validateRecord(r) {
	const v = [];
	if (!TERMINAL.has(r.execution_disposition))
		v.push({
			wp: r.wp_id,
			reason: "non_terminal_disposition",
			disposition: r.execution_disposition,
		});
	if (
		r.execution_disposition === "NOT_RUN_CONDITIONAL" &&
		!REASONS.has(r.not_run_reason_code)
	)
		v.push({
			wp: r.wp_id,
			reason: "missing_or_invalid_not_run_reason_code",
			code: r.not_run_reason_code ?? null,
		});
	if (!EVIDENCE_STATES.has(r.evidence_acceptance))
		v.push({
			wp: r.wp_id,
			reason: "evidence_acceptance_out_of_domain",
			value: r.evidence_acceptance ?? null,
		});
	if (!VERDICTS5.has(r.product_gate_verdict))
		v.push({
			wp: r.wp_id,
			reason: "gate_verdict_out_of_domain",
			value: r.product_gate_verdict ?? null,
		});
	if (!RECOVERY_STATES.has(r.recovery_state))
		v.push({
			wp: r.wp_id,
			reason: "recovery_state_out_of_domain",
			value: r.recovery_state ?? null,
		});
	if (
		r.execution_disposition === "TERMINAL_BLOCKED" &&
		r.recovery_state !== "EXHAUSTED"
	)
		v.push({
			wp: r.wp_id,
			reason: "terminal_blocked_requires_exhausted_recovery",
			value: r.recovery_state ?? null,
		});
	if (r.product_gate_verdict === "PASS") {
		if (
			r.execution_disposition !== "TERMINAL_COMPLETE" ||
			r.evidence_acceptance !== "ACCEPTED"
		)
			v.push({
				wp: r.wp_id,
				reason: "pass_without_accepted_evidence",
				correction: "NOT_VERIFIED",
			});
		const sha = r.candidate_identity?.tarball_sha256;
		const frozen = r.target_frozen_digest;
		// F3: PASS REQUIRES a valid target_frozen_digest that EQUALS tarball_sha256 — omission is a violation
		if (!sha || !SHA256_RE.test(String(sha)))
			v.push({ wp: r.wp_id, reason: "pass_missing_or_invalid_tarball_sha256" });
		else if (!frozen || !SHA256_RE.test(String(frozen)))
			v.push({
				wp: r.wp_id,
				reason: "pass_missing_or_invalid_target_frozen_digest",
				correction: "NOT_VERIFIED",
			});
		else if (sha !== frozen)
			v.push({ wp: r.wp_id, reason: "candidate_digest_mismatch" });
	}
	return v;
}
const VERDICTS5 = new Set([
	"PENDING",
	"PASS",
	"FAIL",
	"NOT_VERIFIED",
	"NOT_APPLICABLE",
]);

function cmdReconcile({ state, expectedWps }) {
	if (!state) fail("missing_required_args", { required: ["--state"] });
	const raw = fs.readFileSync(state, "utf8");
	const recs = JSON.parse(raw);
	// F3: reject empty input — an empty state must never look consolidation-ready
	if (!Array.isArray(recs) || recs.length === 0)
		fail("empty_state_rejected", {
			note: "reconcile of an empty record set is fail-closed",
		});
	const violations = recs.flatMap(validateRecord);
	{
		const seen = new Set();
		for (const r of recs) {
			if (!r.wp_id)
				violations.push({ wp: null, reason: "record_missing_wp_id" });
			else if (seen.has(r.wp_id))
				violations.push({ wp: r.wp_id, reason: "duplicate_wp_id" });
			else seen.add(r.wp_id);
		}
	}
	if (!expectedWps || !String(expectedWps).trim())
		violations.push({
			wp: null,
			reason: "expected_wp_list_required",
			note: "a non-empty --expected-wps list is mandatory so incomplete state cannot look complete",
		});
	if (expectedWps) {
		const have = new Set(recs.map((r) => r.wp_id));
		for (const w of String(expectedWps).split(","))
			if (!have.has(w.trim()))
				violations.push({
					wp: w.trim(),
					reason: "expected_wp_missing_from_state",
				});
	}
	const open_non_terminal_count = recs.filter(
		(r) => !TERMINAL.has(r.execution_disposition),
	).length;
	const result = {
		open_non_terminal_count,
		ready_for_consolidation:
			open_non_terminal_count === 0 && violations.length === 0,
		violations,
		terminal_non_pass_set: recs
			.filter((r) =>
				[
					"TERMINAL_FAIL",
					"TERMINAL_BLOCKED",
					"TERMINAL_INCOMPLETE",
					"TERMINAL_CANCELLED",
					"NOT_RUN_CONDITIONAL",
				].includes(r.execution_disposition),
			)
			.map((r) => r.wp_id),
		note: "TERMINAL_FAIL/BLOCKED/INCOMPLETE/CANCELLED/NOT_RUN_CONDITIONAL never block consolidation (convergence does not require PASS)",
	};
	if (process.env.LIVE_ISSUES) {
		// F3: live Multica statuses fold into readiness BEFORE it is computed
		const out = [];
		let live_open = 0;
		for (const u of process.env.LIVE_ISSUES.split(",")) {
			const i = JSON.parse(
				mcWithQueue(["issue", "get", u.trim(), "--output", "json"]),
			);
			out.push({
				identifier: i.identifier,
				status: i.status,
				uuid: i.id,
				terminal: LIVE_TERMINAL.has(String(i.status)),
			});
			if (!LIVE_TERMINAL.has(String(i.status))) live_open += 1;
		}
		result.live_multica_issues = out;
		result.live_open_non_terminal_count = live_open;
		result.open_non_terminal_count_total = open_non_terminal_count + live_open;
		result.ready_for_consolidation =
			result.open_non_terminal_count_total === 0 && violations.length === 0;
	}
	console.log(JSON.stringify(result));
	if (violations.length > 0) process.exit(2);
	process.exit(0);
}

// N2 replay — idempotent gh->Multica LINK upsert keyed on the numeric GitHub issue id; duplicate
// absence verified via REAL reads: metadata uniqueness + workspace issue list + comment-list count.
function cmdSync({ ghIssue, multicaIssue }) {
	if (!/^\d+$/.test(String(ghIssue))) fail("invalid_gh_issue");
	if (!/^[\w-]+$/.test(String(multicaIssue))) fail("invalid_multica_issue");
	const remote = JSON.parse(
		ghWithQueue([`repos/Skyline-Gazer/Suntory/issues/${ghIssue}`]),
	);
	let metadataBefore = "";
	try {
		metadataBefore = MC([
			"issue",
			"metadata",
			"get",
			String(multicaIssue),
			"--key",
			"gh_issue_id",
		]);
	} catch (e) {
		if (/not found|no value|is not set|no metadata/i.test(String(e.message)))
			metadataBefore = "";
		else
			enqueueAndFail(
				JSON.stringify([
					process.env.MULTICA_CLI_PATH,
					"issue",
					"metadata",
					"get",
					String(multicaIssue),
				]),
				e,
				"multica_cli_unavailable",
			);
	}
	// issue list JSON may be an array (old CLI) or {issues, total, ...} (current) — count either shape
	function numberCount(listJson) {
		if (Array.isArray(listJson)) return listJson.length;
		if (listJson && typeof listJson.total === "number") return listJson.total;
		return null;
	}
	// real duplicate baselines BEFORE the write
	const issueListBefore = JSON.parse(
		mcWithQueue(["issue", "list", "--output", "json"]),
	);
	const listCountBefore = numberCount(issueListBefore);
	const commentsBefore = mcWithQueue([
		"issue",
		"comment",
		"list",
		String(multicaIssue),
		"--roots-only",
		"--summary",
		"--compact",
		"--output",
		"json",
	]);
	const commentsCountBefore = JSON.parse(commentsBefore).length;
	const expected = `Skyline-Gazer/Suntory#${remote.number} (gh_issue_id=${remote.id})`;
	// S9: exact numeric comparison of the STORED id — substring/prefix matches must not count as linked
	const storedIdMatch = metadataBefore.match(/gh_issue_id=(\d+)/);
	const alreadyLinked =
		storedIdMatch !== null && Number(storedIdMatch[1]) === remote.id;
	if (!alreadyLinked) {
		mcWithQueue([
			"issue",
			"metadata",
			"set",
			String(multicaIssue),
			"--key",
			"gh_issue_id",
			"--value",
			expected,
		]);
	}
	const metadataAfter = mcWithQueue([
		"issue",
		"metadata",
		"list",
		String(multicaIssue),
	]);
	const ghKeyCount = (metadataAfter.match(/^gh_issue_id\b/gm) || []).length;
	// F4: children JSON is an object {stages, total, unstaged} — read .total
	const children = JSON.parse(
		mcWithQueue([
			"issue",
			"children",
			String(multicaIssue),
			"--output",
			"json",
		]),
	);
	const childCount = Number.isFinite(Number(children?.total))
		? Number(children?.total)
		: null;
	const issueListAfter = JSON.parse(
		mcWithQueue(["issue", "list", "--output", "json"]),
	);
	const listCountAfter = numberCount(issueListAfter);
	const commentsCountAfter = JSON.parse(
		mcWithQueue([
			"issue",
			"comment",
			"list",
			String(multicaIssue),
			"--roots-only",
			"--summary",
			"--compact",
			"--output",
			"json",
		]),
	).length;
	const noDuplicateIssues = listCountBefore === listCountAfter;
	const noDuplicateComments = commentsCountBefore === commentsCountAfter;
	console.log(
		JSON.stringify({
			op: "gh->multica link upsert replay",
			validator_version: "e3.1",
			gh_issue: remote.number,
			gh_issue_id: remote.id,
			multica_issue: String(multicaIssue),
			created: alreadyLinked ? 0 : 1,
			updated: alreadyLinked ? 0 : 1,
			verified: {
				gh_issue_id_key_occurrences: ghKeyCount,
				metadata_key_unique: ghKeyCount === 1,
				child_count: childCount,
				children_shape: Array.isArray(children) ? "array" : typeof children,
				issue_list_count_before: listCountBefore,
				issue_list_count_after: listCountAfter,
				comment_roots_before: commentsCountBefore,
				comment_roots_after: commentsCountAfter,
				no_duplicate_issues_created: noDuplicateIssues,
				no_duplicate_comments_created: noDuplicateComments,
			},
			duplicates_created:
				noDuplicateIssues && noDuplicateComments && ghKeyCount === 1 ? 0 : -1,
			idempotency_key: `gh_issue_id=${remote.id}`,
			note: "upserts the issue LINK (metadata), never creates Multica issues; residual: cross-issue metadata uniqueness is not natively enforceable (S14), checked on the target issue here",
		}),
	);
	if (ghKeyCount !== 1 || !noDuplicateIssues || !noDuplicateComments) {
		// S15: report accurately whether the metadata mutation already happened before this rejection
		console.error(
			JSON.stringify({
				decision: "REJECTED",
				reason: "post_set_verification_failed",
				state_mutations: alreadyLinked ? 0 : 1,
				note: "metadata write already applied; recovery must account for it",
			}),
		);
		process.exit(2);
	}
}

const cmds = {
	authority: cmdAuthority,
	"verdict-guard": cmdVerdictGuard,
	reconcile: cmdReconcile,
	sync: cmdSync,
};
const [name, ...rest] = process.argv.slice(2);
if (!cmds[name]) {
	console.error(
		"usage: gm-governance.mjs <authority|verdict-guard|reconcile|sync> --k v ...",
	);
	process.exit(1);
}
const args = {};
for (let i = 0; i < rest.length; i += 2) {
	if (!rest[i]?.startsWith("--")) {
		console.error("expected --key value pairs");
		process.exit(1);
	}
	args[rest[i].slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] =
		rest[i + 1];
}
cmds[name](args);
