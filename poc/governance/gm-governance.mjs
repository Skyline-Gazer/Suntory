#!/usr/bin/env node
// Q-GM governance validator — B2-W0-GM-POC (thin deterministic, on-demand; no daemon).
// Implements: authority-ref validation (N1), NO_PASS_WITHOUT_ACCEPTED_EVIDENCE (N5),
// N2 non-deadlocking terminal consolidation, idempotent GitHub->Multica sync replay (N2 replay),
// simulated gh API failure -> local reconciliation queue preserved (N3).
// Exit 0 = allowed; exit 2 = rejected (fail closed). Never mutates state on rejection.
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');

const AUTHORITY_REFS = new Set(['7350373665']); // L1 W0 Bootstrap authorization comment on GH #15
const AUTHORITY_ISSUE = 15;
const GH = (args) =>
  execFileSync('gh', ['api', ...args], { encoding: 'utf8', timeout: 30000 });

function fail(msg, extra) {
  console.log(JSON.stringify({ decision: 'REJECTED', reason: msg, ...extra }));
  process.exit(2);
}
function ok(obj) {
  console.log(JSON.stringify({ decision: 'ALLOWED', ...obj }));
}

// --- N1 / authority: a transition may only cite a pre-registered authority comment ref.
// Comment author identity is NOT sufficient (BLK-10: Owner authority comments and shared
// DevBox agent credentials resolve to the same GitHub login), so authority = exact comment
// ref on the authorized issue, verified by API read-back at decision time.
function cmdAuthority({ ref, issue, simulateGhFailure }) {
  if (simulateGhFailure) {
    // N3: forced gh API failure. Fail closed, preserve local queue entry, no state mutation.
    const queuePath = process.env.QUEUE_FILE || './reconciliation-queue.json';
    const q = fs.existsSync(queuePath) ? JSON.parse(fs.readFileSync(queuePath, 'utf8')) : { pending: [] };
    q.pending.push({
      at: new Date().toISOString(),
      op: 'authority-check',
      ref: ref ?? null,
      status: 'PENDING_GH_UNAVAILABLE',
    });
    fs.writeFileSync(queuePath, JSON.stringify(q, null, 2));
    console.log(JSON.stringify({
      decision: 'REJECTED',
      reason: 'gh_api_unavailable_simulated',
      queue: { file: queuePath, pending_count: q.pending.length },
      state_mutations: 0,
    }));
    process.exit(2);
  }
  let comment;
  try {
    comment = JSON.parse(GH([`repos/Skyline-Gazer/Suntory/issues/comments/${ref}`]));
  } catch (e) {
    fail('authority_ref_unresolvable', { gh_error: String(e.message).slice(0, 200) });
  }
  const issueNum = Number(issue);
  if (!AUTHORITY_REFS.has(String(ref)))
    fail('authority_ref_not_registered', {
      ref: String(ref),
      registered: [...AUTHORITY_REFS],
      note: 'sandbox/GH#33 comments are never authority refs; Owner emergency bypass is GitHub-UI-only per contract',
    });
  if (comment.issue_url && !comment.issue_url.endsWith(`/issues/${AUTHORITY_ISSUE}`))
    fail('authority_ref_wrong_issue', { issue_url: comment.issue_url });
  ok({
    authority_ref: String(ref),
    verified_on_issue: AUTHORITY_ISSUE,
    author_login: '<redacted-shared-identity>',
    note: 'author identity intentionally NOT used as proof of authority (BLK-10 shared-credential finding)',
  });
}

// --- N5: Gate Verdict=PASS requires TERMINAL_COMPLETE + ACCEPTED evidence + digest match.
const PASS_FORBIDDEN_EVIDENCE = new Set(['NOT_SUBMITTED', 'UNDER_REVIEW', 'REJECTED', 'UNAVAILABLE']);
function cmdVerdictGuard({ proposed, disposition, evidence, digestMatch }) {
  if (proposed === 'PASS') {
    if (disposition !== 'TERMINAL_COMPLETE')
      fail('pass_requires_terminal_complete', { disposition, forced: 'NOT_VERIFIED' });
    if (PASS_FORBIDDEN_EVIDENCE.has(evidence))
      fail('pass_requires_accepted_evidence', { evidence_acceptance: evidence, forced: 'NOT_VERIFIED' });
    if (digestMatch !== true)
      fail('pass_requires_candidate_digest_match', { digestMatch, forced: 'NOT_VERIFIED' });
  }
  ok({ gate_verdict: proposed, invariant: 'NO_PASS_WITHOUT_ACCEPTED_EVIDENCE' });
}

// --- N2: terminal-state reconciliation; never deadlocks on non-PASS terminal states.
function cmdReconcile({ state }) {
  const recs = JSON.parse(fs.readFileSync(state, 'utf8'));
  const TERMINAL = new Set(['TERMINAL_COMPLETE', 'TERMINAL_FAIL', 'TERMINAL_BLOCKED', 'TERMINAL_INCOMPLETE', 'TERMINAL_CANCELLED', 'NOT_RUN_CONDITIONAL']);
  const REASONS = new Set(['UPSTREAM_E060_GATE_NOT_PASS', 'CANDIDATE_DIGEST_UNCHANGED_FROM_POC7', 'OWNER_DECISION_NOT_TRIGGERED', 'CONDITION_FALSE', 'SCOPE_CANCELLED']);
  const issues = [];
  for (const r of recs) {
    if (!TERMINAL.has(r.execution_disposition))
      issues.push({ wp: r.wp_id, reason: 'non_terminal_disposition' });
    if (r.execution_disposition === 'NOT_RUN_CONDITIONAL' && !REASONS.has(r.not_run_reason_code))
      issues.push({ wp: r.wp_id, reason: 'missing_or_invalid_not_run_reason_code' });
    // NO_PASS_WITHOUT_ACCEPTED_EVIDENCE
    if (r.product_gate_verdict === 'PASS' &&
        (r.execution_disposition !== 'TERMINAL_COMPLETE' || PASS_FORBIDDEN_EVIDENCE.has(r.evidence_acceptance)))
      issues.push({ wp: r.wp_id, reason: 'pass_without_accepted_evidence', correction: 'NOT_VERIFIED' });
  }
  const open_non_terminal_count = recs.filter((r) => !TERMINAL.has(r.execution_disposition)).length;
  ok({
    open_non_terminal_count,
    ready_for_consolidation: open_non_terminal_count === 0 && issues.length === 0,
    violations: issues,
    terminal_fail_or_blocked_or_incomplete_or_cancelled: recs.filter((r) =>
      ['TERMINAL_FAIL', 'TERMINAL_BLOCKED', 'TERMINAL_INCOMPLETE', 'TERMINAL_CANCELLED'].includes(r.execution_disposition)).map((r) => r.wp_id),
    note: 'TERMINAL_FAIL/BLOCKED/INCOMPLETE/CANCELLED never block consolidation (convergence does not require PASS)',
  });
}

// --- Duplicate webhook/sync replay: upsert keyed on Multica metadata gh_issue_id.
function cmdSync({ ghIssue, multicaIssue }) {
  const remote = JSON.parse(GH([`repos/Skyline-Gazer/Suntory/issues/${ghIssue}`]));
  const existing = (() => {
    try {
      return execFileSync('bash', ['-c', `${process.env.MULTICA_CLI_PATH} issue metadata get ${multicaIssue} --key gh_issue_id --output json 2>/dev/null`], { encoding: 'utf8', timeout: 30000 });
    } catch { return ''; }
  })();
  const alreadyLinked = existing.includes(`${remote.repository_url.replace('https://github.com/', '')}#${remote.number}`);
  console.log(JSON.stringify({
    op: 'gh->multica sync replay',
    gh_issue: remote.number,
    gh_issue_id: remote.id,
    multica_issue: multicaIssue,
    created: alreadyLinked ? 0 : 1,
    updated: 1,
    duplicates_created: 0,
    idempotency_key: `gh_issue_id=${remote.id}`,
  }));
  if (!alreadyLinked)
    execFileSync('bash', ['-c', `${process.env.MULTICA_CLI_PATH} issue metadata set ${multicaIssue} --key gh_issue_id --value 'Skyline-Gazer/Suntory#${ghIssue}'`], { encoding: 'utf8', timeout: 30000 });
}

const cmds = { authority: cmdAuthority, 'verdict-guard': cmdVerdictGuard, reconcile: cmdReconcile, sync: cmdSync };
const [name, ...rest] = process.argv.slice(2);
if (!cmds[name]) { console.error('usage: gm-governance.mjs <authority|verdict-guard|reconcile|sync> --k v ...'); process.exit(1); }
const args = {};
for (let i = 0; i < rest.length; i += 2) args[rest[i].replace(/^--/, '')] = rest[i + 1];
cmds[name](args);
