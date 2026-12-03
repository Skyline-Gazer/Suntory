#!/usr/bin/env node
// Q-GM governance validator v2 — B2-W0-GM-POC Epoch 2 (thin deterministic, on-demand; no daemon).
// F3/F4 remediation: allowlist evidence gate, Gate Verdict domain check, tarball_sha256 validation,
// nonzero exit on violations, real gh/Multica-failure enqueue (no synthetic flags), comment integrity
// check, real Multica dedup verification, no shell interpolation (execFileSync arg arrays).
// Exit codes: 0 = allowed/pass, 2 = rejected (fail closed), 1 = usage/input error. No state mutation on rejection.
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

// N3 — real gh failure -> durable local reconciliation queue entry, fail closed, no state mutation.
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
// Real Multica CLI failure -> same durable queue (C16).
function mcWithQueue(args) {
	try {
		return MC(args);
	} catch (e) {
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
const _AUTHORITY_ISSUE = 15;
const SHA256_RE = /^[0-9a-f]{64}$/;

// N1 — a transition may only cite a pre-registered authority comment ref on the declared issue,
// whose CURRENT body digest matches the pinned digest (edit/revocation detection, C24).
function cmdAuthority({ ref, issue, expectedDigest }) {
	if (!ref || !issue)
		fail("missing_required_args", { required: ["--ref", "--issue"] });
	if (!/^\d+$/.test(String(ref))) fail("invalid_ref", { ref: String(ref) });
	const comment = JSON.parse(
		ghWithQueue([`repos/Skyline-Gazer/Suntory/issues/comments/${ref}`]),
	);
	if (!comment.issue_url?.endsWith(`/issues/${Number(issue)}`))
		fail("authority_ref_wrong_issue", {
			declared_issue: Number(issue),
			comment_issue_url: comment.issue_url,
		});
	if (!AUTHORITY_REFS.has(String(ref)))
		fail("authority_ref_not_registered", {
			ref: String(ref),
			registered: [...AUTHORITY_REFS],
			note: "sandbox/GH#33 comments are never authority refs; Owner emergency bypass is GitHub-UI-only per contract",
		});
	const digest = crypto.createHash("sha256").update(comment.body).digest("hex");
	if (expectedDigest) {
		if (!SHA256_RE.test(String(expectedDigest)))
			fail("invalid_expected_digest_format");
		if (digest !== String(expectedDigest))
			fail("authority_comment_modified", {
				current_digest: digest,
				note: "L1 comment edited/revoked — treat authorization as invalid until re-pinned",
			});
	}
	ok({
		authority_ref: String(ref),
		verified_on_issue: Number(issue),
		comment_digest: digest,
		digest_verified: Boolean(expectedDigest),
		author_login: "<redacted-shared-identity>",
		note: "author identity intentionally NOT used as proof of authority (BLK-10 shared-credential finding)",
	});
}

// F3 — allowlist gate: PASS requires TERMINAL_COMPLETE AND evidence === 'ACCEPTED' AND digest match.
const GATE_VERDICTS = new Set(["PENDING", "PASS", "FAIL", "NOT_VERIFIED"]); // NOT_APPLICABLE pending Owner decision (F6)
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
			note: "NOT_APPLICABLE pending Owner ruling (review F6); BLOCKED_QUOTA prohibited inside Gate Verdict (Recovery State carries exhaustion)",
		});
	if (proposed === "PASS") {
		if (disposition !== "TERMINAL_COMPLETE")
			fail("pass_requires_terminal_complete", {
				disposition,
				forced: "NOT_VERIFIED",
			});
		if (evidence !== "ACCEPTED")
			fail("pass_requires_accepted_evidence", {
				evidence_acceptance: evidence ?? null,
				required: "ACCEPTED (allowlist)",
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
const EVIDENCE_STATES = new Set([
	"NOT_SUBMITTED",
	"UNDER_REVIEW",
	"ACCEPTED",
	"REJECTED",
	"UNAVAILABLE",
]);
const VERDICTS5 = new Set(["PENDING", "PASS", "FAIL", "NOT_VERIFIED"]);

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
		if (!sha || !SHA256_RE.test(String(sha)))
			v.push({ wp: r.wp_id, reason: "pass_missing_or_invalid_tarball_sha256" });
		else if (r.target_frozen_digest && sha !== r.target_frozen_digest)
			v.push({ wp: r.wp_id, reason: "candidate_digest_mismatch" });
	}
	return v;
}

// N2 — terminal-state reconciliation over the five orthogonal dimensions; violations exit nonzero.
function cmdReconcile({ state, expectedWps }) {
	if (!state) fail("missing_required_args", { required: ["--state"] });
	const recs = JSON.parse(fs.readFileSync(state, "utf8"));
	const violations = recs.flatMap(validateRecord);
	if (expectedWps) {
		// C20: a missing work package must NOT look complete.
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
		const out = [];
		for (const u of process.env.LIVE_ISSUES.split(",")) {
			out.push(
				JSON.parse(mcWithQueue(["issue", "get", u.trim(), "--output", "json"])),
			);
		}
		result.live_multica_issues = out.map((i) => ({
			identifier: i.identifier,
			status: i.status,
			uuid: i.id,
		}));
	}
	console.log(JSON.stringify(result));
	if (violations.length > 0) process.exit(2);
	process.exit(0);
}

// N2 replay — idempotent gh->Multica LINK upsert keyed on the numeric GitHub issue id; real CLI,
// no shell interpolation; duplicate absence verified by re-reading Multica state (C9/C15/C18).
function cmdSync({ ghIssue, multicaIssue }) {
	if (!/^\d+$/.test(String(ghIssue))) fail("invalid_gh_issue");
	if (!/^[\w-]+$/.test(String(multicaIssue))) fail("invalid_multica_issue");
	const remote = JSON.parse(
		ghWithQueue([`repos/Skyline-Gazer/Suntory/issues/${ghIssue}`]),
	);
	// C13: distinguish "key absent" from a real CLI failure — a real failure fails closed (enqueued).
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
	const expected = `Skyline-Gazer/Suntory#${remote.number} (gh_issue_id=${remote.id})`;
	const alreadyLinked = metadataBefore.includes(`gh_issue_id=${remote.id}`);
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
	// real dedup verification: re-read metadata and count gh_issue_id key occurrences
	const metadataAfter = mcWithQueue([
		"issue",
		"metadata",
		"list",
		String(multicaIssue),
	]);
	const ghKeyCount = (metadataAfter.match(/^gh_issue_id\b/gm) || []).length;
	const childCount = JSON.parse(
		mcWithQueue([
			"issue",
			"children",
			String(multicaIssue),
			"--output",
			"json",
		]),
	).length;
	console.log(
		JSON.stringify({
			op: "gh->multica link upsert replay",
			gh_issue: remote.number,
			gh_issue_id: remote.id,
			multica_issue: String(multicaIssue),
			created: alreadyLinked ? 0 : 1,
			updated: 1,
			verified: {
				gh_issue_id_key_occurrences: ghKeyCount,
				metadata_key_unique: ghKeyCount === 1,
				child_count: childCount,
			},
			duplicates_created: ghKeyCount === 1 ? 0 : -1, // -1 signals a real duplicate; verified live, not hardcoded
			idempotency_key: `gh_issue_id=${remote.id}`,
			note: "upserts the issue LINK (metadata), never creates Multica issues; residual: cross-issue uniqueness is not natively enforceable (C14), checked on the target issue here",
		}),
	);
	if (ghKeyCount !== 1) process.exit(2);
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
