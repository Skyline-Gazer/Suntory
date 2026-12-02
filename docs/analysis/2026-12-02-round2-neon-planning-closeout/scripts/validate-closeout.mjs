#!/usr/bin/env node
/**
 * B2-P1-A Deterministic Offline Closeout Validation Suite
 *
 * Scope: OFFLINE_DETERMINISTIC_PLANNING_VALIDATION_ONLY
 *   - Verifies DAG acyclicity, referential integrity, edge semantics, non-circular
 *     authorization levels, W0 qualification gating, N2 non-deadlocking terminal
 *     consolidation, N3 candidate-digest invalidation, worktree/file ownership
 *     disjointness, N7 fenced recovery & stale-writer rejection, Owner Decision
 *     traceability, N5 review independence, N6 cost-semantics hygiene, and
 *     preservation of original 57ad83fd artifacts.
 *   - Does NOT execute live W0 sandbox runs, mutate Multica/GitHub state, or
 *     claim live runtime qualification evidence.
 *
 * Usage (from repository root):
 *   node docs/analysis/2026-12-02-round2-neon-planning-closeout/scripts/validate-closeout.mjs
 *   node docs/analysis/2026-12-02-round2-neon-planning-closeout/scripts/validate-closeout.mjs --write-json
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLOSEOUT_DIR = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(CLOSEOUT_DIR, "../../..");
const ORIG_DIR = path.join(REPO_ROOT, "docs/analysis/2026-12-02-round2-neon-planning");

const DAG_PATH = path.join(CLOSEOUT_DIR, "02-corrected-execution-dag.json");
const CHECKPOINT_EXAMPLE_PATH = path.join(CLOSEOUT_DIR, "05-checkpoint-contract-v2.example.json");
const TSV_DISPOSITION_PATH = path.join(CLOSEOUT_DIR, "01-n1-n7-disposition-matrix.tsv");

const writeJson = process.argv.includes("--write-json");

const dag = JSON.parse(fs.readFileSync(DAG_PATH, "utf8"));
const checkpointExample = JSON.parse(fs.readFileSync(CHECKPOINT_EXAMPLE_PATH, "utf8"));

const results = [];

function runCheck(id, title, fn) {
  const assertions = [];
  const assert = (cond, detail) => {
    if (!cond) {
      throw new Error(`Assertion failed: ${detail}`);
    }
    assertions.push(detail);
  };
  try {
    const metrics = fn(assert) || {};
    results.push({
      id,
      title,
      status: "PASS",
      assertion_count: assertions.length,
      assertions,
      metrics,
    });
  } catch (err) {
    results.push({
      id,
      title,
      status: "FAIL",
      assertion_count: assertions.length,
      error: err instanceof Error ? err.message : String(err),
      assertions,
    });
  }
}

// Helper: Kahn's topological sort over arbitrary nodeIds + edgeList
function kahnSort(nodeIds, edgeList) {
  const indeg = new Map();
  const adj = new Map();
  for (const id of nodeIds) {
    indeg.set(id, 0);
    adj.set(id, []);
  }
  for (const e of edgeList) {
    if (!adj.has(e.from) || !indeg.has(e.to)) {
      return { acyclic: false, error: `dangling_edge:${e.from}->${e.to}`, order: [] };
    }
    adj.get(e.from).push(e.to);
    indeg.set(e.to, indeg.get(e.to) + 1);
  }
  const queue = [];
  for (const [id, d] of indeg.entries()) {
    if (d === 0) queue.push(id);
  }
  const order = [];
  while (queue.length > 0) {
    const cur = queue.shift();
    order.push(cur);
    for (const nxt of adj.get(cur)) {
      indeg.set(nxt, indeg.get(nxt) - 1);
      if (indeg.get(nxt) === 0) queue.push(nxt);
    }
  }
  return {
    acyclic: order.length === nodeIds.length,
    order,
    remaining_cycle_nodes: [...indeg.entries()].filter(([, d]) => d > 0).map(([id]) => id),
  };
}

// Helper: glob/prefix overlap check for owned_paths
function normalizeGlob(p) {
  return p.replace(/\/+$/, "");
}
function pathsOverlap(aRaw, bRaw) {
  const a = normalizeGlob(aRaw);
  const b = normalizeGlob(bRaw);
  if (a === b) return true;
  const aIsGlob = a.endsWith("/**");
  const bIsGlob = b.endsWith("/**");
  const aBase = aIsGlob ? a.slice(0, -3) : a;
  const bBase = bIsGlob ? b.slice(0, -3) : b;
  if (aIsGlob && (b === aBase || b.startsWith(`${aBase}/`))) return true;
  if (bIsGlob && (a === bBase || a.startsWith(`${bBase}/`))) return true;
  return false;
}

// Helper: secret & local-path scanner for checkpoints (N7)
function validateCheckpointHygiene(cp) {
  const reasons = [];
  if (cp.schema_version !== "suntory.checkpoint/v2") {
    reasons.push("INVALID_SCHEMA_VERSION");
  }
  if (!cp.fencing || typeof cp.fencing.fence_epoch !== "number" || cp.fencing.fence_epoch < 1) {
    reasons.push("MISSING_FENCE_EPOCH");
  }
  if (!cp.fencing || !cp.fencing.lease_id || !cp.fencing.attempt_branch?.startsWith("attempt/")) {
    reasons.push("INVALID_ATTEMPT_BRANCH_OR_LEASE");
  }
  const serialized = JSON.stringify(cp);
  const forbiddenPatterns = [
    { name: "GITHUB_TOKEN", re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{12,}\b/ },
    { name: "GENERIC_SECRET_KEY", re: /\bsk-[A-Za-z0-9_-]{12,}\b/ },
    { name: "BEARER_TOKEN", re: /Bearer\s+[A-Za-z0-9._-]{12,}/i },
    { name: "PRIVATE_KEY_HEADER", re: /BEGIN [A-Z ]*PRIVATE KEY/ },
    { name: "LOCAL_ABSOLUTE_PATH", re: /(?:\/home\/|\/Users\/|C:\\Users\\|file:\/\/)/ },
  ];
  for (const pat of forbiddenPatterns) {
    if (pat.re.test(serialized)) {
      reasons.push(`FORBIDDEN_CONTENT:${pat.name}`);
    }
  }
  return { valid: reasons.length === 0, reasons };
}

const wpMap = new Map(dag.work_packages.map((w) => [w.id, w]));
const gateMap = new Map(dag.external_gates.map((g) => [g.id, g]));
const allNodeIds = [...dag.external_gates.map((g) => g.id), ...dag.work_packages.map((w) => w.id)];
const allNodeSet = new Set(allNodeIds);

// =============================================================================
// V1: DAG acyclicity and referential integrity
// =============================================================================
runCheck("V1_DAG_ACYCLICITY_AND_INTEGRITY", "DAG acyclicity, referential integrity, and bi-directional edge sync", (assert) => {
  assert(dag.schema_version === "suntory.b2-p1a.execution-dag/v2", "schema_version == suntory.b2-p1a.execution-dag/v2");
  assert(allNodeIds.length === allNodeSet.size, `all ${allNodeIds.length} node IDs globally unique`);

  const topo = kahnSort(allNodeIds, dag.edges);
  assert(topo.acyclic, `Kahn topological sort acyclic across ${allNodeIds.length} nodes and ${dag.edges.length} edges`);

  // Negative test: synthetic cycle MUST be caught
  const cycleTest = kahnSort(allNodeIds, [
    ...dag.edges,
    { from: "B2-W2-CANDIDATE-INTEGRATE", to: "B2-W0-ERRATA", type: "hard", reason: "synthetic cycle" },
  ]);
  assert(!cycleTest.acyclic, "negative test: synthetic cycle B2-W2-CANDIDATE-INTEGRATE -> B2-W0-ERRATA detected");

  // Negative test: dangling reference MUST be caught
  const dangleTest = kahnSort(allNodeIds, [
    ...dag.edges,
    { from: "B2-W0-ERRATA", to: "NON_EXISTENT_NODE", type: "hard", reason: "synthetic dangle" },
  ]);
  assert(!dangleTest.acyclic && String(dangleTest.error).startsWith("dangling_edge:"), "negative test: dangling edge endpoint rejected");

  // Bi-directional sync between edges[] and work_packages[].prerequisites[]
  for (const e of dag.edges) {
    assert(allNodeSet.has(e.from) && allNodeSet.has(e.to), `edge ${e.from} -> ${e.to} endpoints exist`);
    if (wpMap.has(e.to)) {
      const dst = wpMap.get(e.to);
      const match = dst.prerequisites.find((p) => p.target === e.from && p.type === e.type);
      assert(Boolean(match), `WP ${e.to} prerequisites mirrors edge from ${e.from} (${e.type})`);
    }
  }
  for (const wp of dag.work_packages) {
    const requiredFields = [
      "id",
      "wave",
      "track",
      "authorization_level",
      "acceptance_type",
      "review_tier",
      "canonical_branch",
      "attempt_branch_pattern",
      "owned_paths",
      "owner_decision_refs",
      "engineering_objective",
      "github_issue_and_authority_refs",
      "input_baseline_sha",
      "prerequisites",
      "allowed_modification_scope",
      "forbidden_modification_scope",
      "expected_artifacts",
      "acceptance_criteria",
      "negative_tests",
      "evidence_requirements",
      "recommended_executor_capability",
      "independent_reviewer_requirements",
      "recovery_checkpoint_requirements",
    ];
    for (const f of requiredFields) {
      const val = wp[f];
      const ok = Array.isArray(val) ? val.length > 0 : typeof val === "string" && val.trim().length > 0;
      assert(ok, `WP ${wp.id} has non-empty required field ${f}`);
    }
    for (const p of wp.prerequisites) {
      assert(allNodeSet.has(p.target), `WP ${wp.id} prerequisite target ${p.target} exists`);
      const edgeMatch = dag.edges.find((e) => e.from === p.target && e.to === wp.id && e.type === p.type);
      assert(Boolean(edgeMatch), `WP ${wp.id} prerequisite ${p.target} mirrored in top-level edges[]`);
    }
  }

  // Wave membership parity
  const waveMemberCount = new Map();
  for (const w of dag.waves) {
    for (const wpId of w.work_packages) {
      assert(wpMap.has(wpId), `wave ${w.wave} member ${wpId} exists`);
      assert(wpMap.get(wpId).wave === w.wave, `WP ${wpId} wave matches wave list ${w.wave}`);
      waveMemberCount.set(wpId, (waveMemberCount.get(wpId) || 0) + 1);
    }
  }
  assert(waveMemberCount.size === dag.work_packages.length, "every WP assigned to exactly one wave");

  // Critical path connectivity
  const edgeSet = new Set(dag.edges.map((e) => `${e.from}->${e.to}`));
  for (const cp of dag.critical_paths) {
    for (let i = 0; i < cp.nodes.length; i++) {
      assert(allNodeSet.has(cp.nodes[i]), `critical path ${cp.id} node ${cp.nodes[i]} exists`);
      if (i > 0) {
        assert(
          edgeSet.has(`${cp.nodes[i - 1]}->${cp.nodes[i]}`),
          `critical path ${cp.id} connected edge ${cp.nodes[i - 1]} -> ${cp.nodes[i]}`
        );
      }
    }
  }

  return {
    work_packages: dag.work_packages.length,
    external_gates: dag.external_gates.length,
    total_nodes: allNodeIds.length,
    edges: dag.edges.length,
    waves: dag.waves.length,
    critical_paths: dag.critical_paths.length,
  };
});

// =============================================================================
// V2: Hard, conditional, and informational dependency semantics
// =============================================================================
runCheck("V2_EDGE_SEMANTICS", "Hard, conditional, and informational edge semantics & zero global Canary barrier", (assert) => {
  const validTypes = new Set(["hard", "conditional", "informational"]);
  const counts = { hard: 0, conditional: 0, informational: 0 };
  for (const e of dag.edges) {
    assert(validTypes.has(e.type), `edge ${e.from}->${e.to} valid type ${e.type}`);
    assert(typeof e.predicate === "string" && e.predicate.trim().length > 0, `edge ${e.from}->${e.to} has explicit predicate`);
    assert(typeof e.reason === "string" && e.reason.trim().length > 0, `edge ${e.from}->${e.to} has explicit reason`);
    counts[e.type]++;
  }
  assert(counts.hard > 0 && counts.conditional > 0 && counts.informational > 0, "all 3 edge types actively modeled");

  // Zero global SP-01 Canary edges to SP-02..12 or C3-ROUTERS
  const sp01Outgoing = dag.edges.filter((e) => e.from === "B2-W4-SP01").map((e) => e.to);
  assert(
    sp01Outgoing.length === 1 && sp01Outgoing[0] === "B2-W7-CONSOLIDATE",
    `zero global SP-01 Canary barrier (SP-01 outgoing = [${sp01Outgoing.join(", ")}])`
  );

  // Operational evaluator verifying informational edges NEVER block while hard edges strictly block
  function evaluateNodeReady(targetId, stateByNode) {
    const incoming = dag.edges.filter((e) => e.to === targetId);
    for (const e of incoming) {
      if (e.type === "informational") continue; // strictly non-blocking
      const st = stateByNode[e.from];
      if (e.type === "hard") {
        if (!st || !st.satisfied) return { ready: false, blocked_by: e.from };
      }
      if (e.type === "conditional") {
        if (!st) return { ready: false, blocked_by: e.from };
        if (st.condition_false) return { ready: false, resolved_disposition: "NOT_RUN_CONDITIONAL" };
        if (!st.satisfied) return { ready: false, blocked_by: e.from };
      }
    }
    return { ready: true };
  }

  // Informational test: B2-W0-TOOLCHAIN ready when L1 satisfied even if B2-W0-ERRATA is still PENDING
  const tcReady = evaluateNodeReady("B2-W0-TOOLCHAIN", {
    "GATE-AUTH-L1-W0-SANDBOX": { satisfied: true },
    "B2-W0-ERRATA": { satisfied: false },
  });
  assert(tcReady.ready === true, "informational edge B2-W0-ERRATA -> B2-W0-TOOLCHAIN does NOT block W0 toolchain");

  // Hard edge negative test: B2-W1-CONFIG-DIAG-SEC blocked when L2 unsatisfied
  const w1Blocked = evaluateNodeReady("B2-W1-CONFIG-DIAG-SEC", {
    "GATE-AUTH-L2-W1-ENGINEERING-RELEASE": { satisfied: false },
    "B2-W0-ERRATA": { satisfied: true },
  });
  assert(w1Blocked.ready === false && w1Blocked.blocked_by === "GATE-AUTH-L2-W1-ENGINEERING-RELEASE", "hard edge strictly blocks W1 without L2 release");

  // Conditional edge false branch: B2-W5-SP07-INCR resolves NOT_RUN_CONDITIONAL when SP-07-BASE fails E060
  const incrNotRun = evaluateNodeReady("B2-W5-SP07-INCR", {
    "B2-W4-SP07-BASE": { satisfied: false, condition_false: true },
  });
  assert(incrNotRun.resolved_disposition === "NOT_RUN_CONDITIONAL", "conditional edge resolves NOT_RUN_CONDITIONAL when trigger condition is false");

  return { edge_type_counts: counts };
});

// =============================================================================
// V3: W0 release prerequisites and non-circular authorization boundaries (N1 + N4)
// =============================================================================
runCheck("V3_AUTH_LEVELS_AND_W0_GATES", "N1 W0 qualification gating & N4 non-circular authorization ladder", (assert) => {
  const rank = { L0: 0, L1: 1, L2: 2, L3: 3, L4: 4, L5: 5 };

  // Helper to get authorization level rank of any node
  const nodeLevel = (id) => {
    if (gateMap.has(id)) return gateMap.get(id).authorization_level;
    if (wpMap.has(id)) return wpMap.get(id).authorization_level;
    throw new Error(`Unknown node ${id}`);
  };

  // N4: NO gate or WP at level Lk may depend via hard/conditional edge on a node at strictly higher level L>k
  // AND NO external gate GATE-AUTH-Lk may depend on any WP unlocked by level Lk (zero circularity!)
  const authGatesToCheck = [
    "GATE-AUTH-L0-PLAN-CORRECTION",
    "GATE-AUTH-L1-W0-SANDBOX",
    "GATE-AUTH-L2-W1-ENGINEERING-RELEASE",
    "GATE-AUTH-L3-POC7-DIGEST-FREEZE",
  ];
  for (const gid of authGatesToCheck) {
    const gRank = rank[nodeLevel(gid)];
    const incoming = dag.edges.filter((e) => e.to === gid);
    for (const e of incoming) {
      const srcRank = rank[nodeLevel(e.from)];
      assert(
        srcRank < gRank,
        `non-circular auth gate ${gid} (${nodeLevel(gid)}) depends strictly on lower level ${e.from} (${nodeLevel(e.from)})`
      );
    }
  }

  // Negative test: circular L1 -> W0 -> L1 dependency MUST fail monotonicity check
  const w0AuthRank = rank[nodeLevel("B2-W0-GM-POC")];
  const l1AuthRank = rank[nodeLevel("GATE-AUTH-L1-W0-SANDBOX")];
  assert(!(w0AuthRank < l1AuthRank), "negative test: requiring W0 output (L1) prior to GATE-AUTH-L1-W0-SANDBOX (L1) is rejected as circular");

  // N1: Verify B2-W0-ERRATA, B2-W0-GM-POC, and B2-W0-FAULT-POC ALL have hard outgoing edges to L2 release gate
  for (const w0QualId of ["B2-W0-ERRATA", "B2-W0-GM-POC", "B2-W0-FAULT-POC"]) {
    const edge = dag.edges.find(
      (e) => e.from === w0QualId && e.to === "GATE-AUTH-L2-W1-ENGINEERING-RELEASE" && e.type === "hard"
    );
    assert(Boolean(edge), `N1: ${w0QualId} has explicit hard outgoing edge to GATE-AUTH-L2-W1-ENGINEERING-RELEASE`);
  }

  // Verify ZERO orphan W0 nodes (every W0 WP has >=1 downstream edge)
  const w0Nodes = dag.waves.find((w) => w.wave === "W0").work_packages;
  for (const w0Id of w0Nodes) {
    const outs = dag.edges.filter((e) => e.from === w0Id);
    assert(outs.length > 0, `W0 node ${w0Id} has ${outs.length} downstream dependent edge(s) (non-orphan)`);
  }

  // Verify B2-W0-TOOLCHAIN hard-gates W3, L3 freeze, and all 13 W4 tasks
  const w4Nodes = dag.waves.find((w) => w.wave === "W4").work_packages;
  for (const dstId of ["B2-W3-QPKG-QUAL", "GATE-AUTH-L3-POC7-DIGEST-FREEZE", ...w4Nodes]) {
    const tcEdge = dag.edges.find((e) => e.from === "B2-W0-TOOLCHAIN" && e.to === dstId && e.type === "hard");
    assert(Boolean(tcEdge), `B2-W0-TOOLCHAIN hard-gates ${dstId}`);
  }

  // Verify all 13 W4 tasks hard-gated by GATE-AUTH-L3-POC7-DIGEST-FREEZE
  for (const w4Id of w4Nodes) {
    const l3Edge = dag.edges.find((e) => e.from === "GATE-AUTH-L3-POC7-DIGEST-FREEZE" && e.to === w4Id && e.type === "hard");
    assert(Boolean(l3Edge), `GATE-AUTH-L3-POC7-DIGEST-FREEZE hard-gates ${w4Id}`);
  }

  // Verify L5 post-PoC items strictly LOCKED
  const l5 = dag.authorization_levels.find((l) => l.level === "L5");
  assert(l5 && l5.status === "PERMANENTLY_LOCKED_OUTSIDE_ROUND_2", "Level L5 explicitly permanently locked outside Round 2");
  for (const locked of ["SPEC_FREEZE", "GATE_B", "PLAN", "AUTH_07", "GENERAL_IMPLEMENTATION", "MAIN_DEV_MERGE", "RELEASE"]) {
    assert(l5.locked_items.includes(locked), `L5 locked item ${locked} explicitly enforced`);
  }

  return { verified_auth_levels: dag.authorization_levels.length, w0_nodes_with_dependents: w0Nodes.length };
});

// =============================================================================
// V4: Terminal-state convergence under negative outcomes (N2)
// =============================================================================
runCheck("V4_TERMINAL_CONSOLIDATION_CONVERGENCE", "N2 non-deadlocking terminal consolidation & anti-inflation verdict invariants", (assert) => {
  const TERMINAL_SET = new Set(dag.state_model.terminal_execution_dispositions);
  const VALID_NOT_RUN = new Set(dag.state_model.not_run_reason_codes);

  function validateRecordInvariant(rec, targetFrozenDigest) {
    if (rec.execution_disposition === "NOT_RUN_CONDITIONAL") {
      if (!VALID_NOT_RUN.has(rec.not_run_reason_code)) {
        return { valid: false, error: "MISSING_OR_INVALID_NOT_RUN_REASON_CODE" };
      }
    }
    // Hard anti-inflation rule: PASS impossible unless TERMINAL_COMPLETE + ACCEPTED + matching digest
    if (rec.product_gate_verdict === "PASS") {
      if (
        rec.execution_disposition !== "TERMINAL_COMPLETE" ||
        rec.evidence_acceptance !== "ACCEPTED" ||
        rec.candidate_digest !== targetFrozenDigest
      ) {
        return { valid: false, error: "MISSING_OR_UNACCEPTED_EVIDENCE_CANNOT_PASS" };
      }
    }
    return { valid: true };
  }

  function evaluateConsolidationAndFinal(recordsByWp, targetFrozenDigest) {
    const consolidateInputs = dag.edges.filter((e) => e.to === "B2-W7-CONSOLIDATE").map((e) => e.from);
    for (const id of consolidateInputs) {
      const rec = recordsByWp[id];
      if (!rec) return { consolidate_ready: false, final_accept_pass: false, reason: `MISSING_RECORD:${id}` };
      const inv = validateRecordInvariant(rec, targetFrozenDigest);
      if (!inv.valid) return { consolidate_ready: false, final_accept_pass: false, invariant_violation: inv.error };
      if (!TERMINAL_SET.has(rec.execution_disposition)) {
        return { consolidate_ready: false, final_accept_pass: false, waiting_on: id };
      }
    }
    // Consolidation converges! Now check strict Final Acceptance over required product gates
    const requiredGates = [
      "B2-W4-SP01",
      "B2-W4-SP02",
      "B2-W4-SP03",
      "B2-W4-SP04",
      "B2-W4-SP05",
      "B2-W4-SP06",
      "B2-W4-SP07-BASE",
      "B2-W4-SP08",
      "B2-W4-SP10",
      "B2-W4-SP11",
      "B2-W4-SP12",
      "B2-W6-SP09-FINAL",
      "B2-W6-SP11-BUDGET-GATE",
    ];
    const failingGates = [];
    for (const g of requiredGates) {
      const rec = recordsByWp[g];
      if (
        !rec ||
        rec.execution_disposition !== "TERMINAL_COMPLETE" ||
        rec.evidence_acceptance !== "ACCEPTED" ||
        rec.product_gate_verdict !== "PASS" ||
        rec.candidate_digest !== targetFrozenDigest
      ) {
        failingGates.push(g);
      }
    }
    return {
      consolidate_ready: true,
      final_accept_pass: failingGates.length === 0,
      failing_gates: failingGates,
    };
  }

  const POC7 = "sha256-poc7-frozen-demo";
  function makeAllPassScenario() {
    const map = {};
    const consInputs = dag.edges.filter((e) => e.to === "B2-W7-CONSOLIDATE").map((e) => e.from);
    for (const id of consInputs) {
      if (id.startsWith("B2-W6B-")) {
        map[id] = {
          execution_disposition: "NOT_RUN_CONDITIONAL",
          not_run_reason_code: "CANDIDATE_DIGEST_UNCHANGED_FROM_POC7",
          evidence_acceptance: "NOT_SUBMITTED",
          product_gate_verdict: "NOT_APPLICABLE",
          recovery_state: "NONE",
          candidate_digest: POC7,
        };
      } else {
        map[id] = {
          execution_disposition: "TERMINAL_COMPLETE",
          not_run_reason_code: null,
          evidence_acceptance: "ACCEPTED",
          product_gate_verdict: "PASS",
          recovery_state: "NONE",
          candidate_digest: POC7,
        };
      }
    }
    return map;
  }

  // Trace A: All PASS + W6B NOT_RUN_CONDITIONAL
  const resA = evaluateConsolidationAndFinal(makeAllPassScenario(), POC7);
  assert(resA.consolidate_ready && resA.final_accept_pass, "Trace A (all PASS, W6B NOT_RUN_CONDITIONAL): CONSOLIDATE & FINAL-ACCEPT converge PASS");

  // Trace B: TERMINAL_FAIL + evidence ACCEPTED + verdict FAIL
  const scB = makeAllPassScenario();
  scB["B2-W4-SP05"] = {
    execution_disposition: "TERMINAL_FAIL",
    not_run_reason_code: null,
    evidence_acceptance: "ACCEPTED",
    product_gate_verdict: "FAIL",
    recovery_state: "NONE",
    candidate_digest: POC7,
  };
  const resB = evaluateConsolidationAndFinal(scB, POC7);
  assert(resB.consolidate_ready && !resB.final_accept_pass, "Trace B (TERMINAL_FAIL): CONSOLIDATE converges without deadlock; FINAL-ACCEPT blocked");

  // Trace C: TERMINAL_BLOCKED + Recovery EXHAUSTED + evidence UNAVAILABLE
  const scC = makeAllPassScenario();
  scC["B2-W4-SP10"] = {
    execution_disposition: "TERMINAL_BLOCKED",
    not_run_reason_code: null,
    evidence_acceptance: "UNAVAILABLE",
    product_gate_verdict: "NOT_VERIFIED",
    recovery_state: "EXHAUSTED",
    candidate_digest: POC7,
  };
  const resC = evaluateConsolidationAndFinal(scC, POC7);
  assert(resC.consolidate_ready && !resC.final_accept_pass, "Trace C (TERMINAL_BLOCKED + UNAVAILABLE): CONSOLIDATE converges; FINAL-ACCEPT blocked");

  // Trace D: TERMINAL_INCOMPLETE + evidence REJECTED
  const scD = makeAllPassScenario();
  scD["B2-W4-SP08"] = {
    execution_disposition: "TERMINAL_INCOMPLETE",
    not_run_reason_code: null,
    evidence_acceptance: "REJECTED",
    product_gate_verdict: "NOT_VERIFIED",
    recovery_state: "CHECKPOINTED",
    candidate_digest: POC7,
  };
  const resD = evaluateConsolidationAndFinal(scD, POC7);
  assert(resD.consolidate_ready && !resD.final_accept_pass, "Trace D (TERMINAL_INCOMPLETE + REJECTED): CONSOLIDATE converges; FINAL-ACCEPT blocked");

  // Trace E: TERMINAL_CANCELLED + evidence NOT_SUBMITTED + conditional SP07-INCR NOT_RUN_CONDITIONAL
  const scE = makeAllPassScenario();
  scE["B2-W4-SP07-BASE"] = {
    execution_disposition: "TERMINAL_CANCELLED",
    not_run_reason_code: null,
    evidence_acceptance: "NOT_SUBMITTED",
    product_gate_verdict: "NOT_VERIFIED",
    recovery_state: "NONE",
    candidate_digest: POC7,
  };
  scE["B2-W5-SP07-INCR"] = {
    execution_disposition: "NOT_RUN_CONDITIONAL",
    not_run_reason_code: "UPSTREAM_E060_GATE_NOT_PASS",
    evidence_acceptance: "NOT_SUBMITTED",
    product_gate_verdict: "NOT_APPLICABLE",
    recovery_state: "NONE",
    candidate_digest: POC7,
  };
  const resE = evaluateConsolidationAndFinal(scE, POC7);
  assert(resE.consolidate_ready && !resE.final_accept_pass, "Trace E (TERMINAL_CANCELLED + NOT_RUN_CONDITIONAL): CONSOLIDATE converges; FINAL-ACCEPT blocked");

  // Trace F: Illegal PASS with UNAVAILABLE evidence MUST trigger invariant violation
  const scF = makeAllPassScenario();
  scF["B2-W4-SP12"] = {
    execution_disposition: "TERMINAL_COMPLETE",
    not_run_reason_code: null,
    evidence_acceptance: "UNAVAILABLE",
    product_gate_verdict: "PASS",
    recovery_state: "NONE",
    candidate_digest: POC7,
  };
  const resF = evaluateConsolidationAndFinal(scF, POC7);
  assert(
    resF.invariant_violation === "MISSING_OR_UNACCEPTED_EVIDENCE_CANNOT_PASS",
    "Trace F (negative): UNAVAILABLE evidence marked PASS rejected by anti-inflation invariant"
  );

  // Trace G: Active RUNNING node (PENDING verdict, NOT_SUBMITTED evidence) MUST keep CONSOLIDATE waiting
  const scG = makeAllPassScenario();
  scG["B2-W4-SP03"] = {
    execution_disposition: "RUNNING",
    not_run_reason_code: null,
    evidence_acceptance: "NOT_SUBMITTED",
    product_gate_verdict: "PENDING",
    recovery_state: "NONE",
    candidate_digest: POC7,
  };
  const resG = evaluateConsolidationAndFinal(scG, POC7);
  assert(!resG.consolidate_ready && resG.waiting_on === "B2-W4-SP03", "Trace G: active RUNNING task keeps CONSOLIDATE waiting properly");

  return { traces_tested: 7 };
});

// =============================================================================
// V5: Candidate digest changes and regression invalidation (N3)
// =============================================================================
runCheck("V5_CANDIDATE_DIGEST_INVALIDATION", "N3 candidate digest change invalidation & zero PASS inheritance across artifacts", (assert) => {
  // Confirm conditional W6B chain exists in DAG
  const expectedChain = [
    ["GATE-OWNER-ICR-OD-10-RULING", "B2-W6B-ROUTER-INTEGRATE", "conditional"],
    ["B2-W6B-ROUTER-INTEGRATE", "B2-W6B-QPKG-QUAL", "conditional"],
    ["B2-W6B-QPKG-QUAL", "GATE-AUTH-L4-POC9-DIGEST-FREEZE", "conditional"],
    ["GATE-AUTH-L4-POC9-DIGEST-FREEZE", "B2-W6B-REGRESSION-GATES", "conditional"],
    ["B2-W6B-REGRESSION-GATES", "B2-W7-FINAL-ACCEPT", "conditional"],
  ];
  for (const [from, to, type] of expectedChain) {
    assert(
      Boolean(dag.edges.find((e) => e.from === from && e.to === to && e.type === type)),
      `W6B chain edge ${from} -> ${to} (${type}) present`
    );
  }

  // Simulate digest change poc.7 -> poc.9 invalidating ALL prior poc.7 PASS outcomes
  const POC7 = "sha256-poc7-frozen";
  const POC9 = "sha256-poc9-frozen";
  const bindingGates = [
    "SP-01",
    "SP-02",
    "SP-03",
    "SP-04",
    "SP-05",
    "SP-06",
    "SP-07-BASE",
    "SP-08",
    "SP-09-FINAL",
    "SP-10",
    "SP-11",
    "SP-12",
  ];

  function adjudicateFinalDigest(gateLedger, finalFrozenDigest) {
    const stale = [];
    for (const g of bindingGates) {
      const entry = gateLedger[g];
      if (!entry || entry.verdict !== "PASS" || entry.evidence_accepted !== true || entry.candidate_digest !== finalFrozenDigest) {
        stale.push({ gate: g, digest: entry?.candidate_digest ?? null });
      }
    }
    return {
      accepted: stale.length === 0,
      invalidated_or_missing: stale,
    };
  }

  // Case 1: All 12 gates passed on poc.7, then router adoption changes final digest to poc.9 -> ALL 12 invalidated!
  const poc7Ledger = Object.fromEntries(
    bindingGates.map((g) => [g, { verdict: "PASS", evidence_accepted: true, candidate_digest: POC7 }])
  );
  const afterDigestFlip = adjudicateFinalDigest(poc7Ledger, POC9);
  assert(
    !afterDigestFlip.accepted && afterDigestFlip.invalidated_or_missing.length === bindingGates.length,
    `digest flip poc.7 -> poc.9 invalidates all ${bindingGates.length}/${bindingGates.length} prior poc.7 PASS outcomes (zero inheritance)`
  );

  // Case 2: Mixed digest (11 re-run on poc.9 + 1 stale poc.7 SP-10) -> FAIL CLOSED
  const mixedLedger = Object.fromEntries(
    bindingGates.map((g) => [
      g,
      { verdict: "PASS", evidence_accepted: true, candidate_digest: g === "SP-10" ? POC7 : POC9 },
    ])
  );
  const mixedRes = adjudicateFinalDigest(mixedLedger, POC9);
  assert(
    !mixedRes.accepted && mixedRes.invalidated_or_missing.length === 1 && mixedRes.invalidated_or_missing[0].gate === "SP-10",
    "negative test: mixed-digest dossier (11 poc.9 + 1 stale poc.7) fails closed"
  );

  // Case 3: All 12 binding gates independently re-executed & accepted on frozen poc.9 -> ACCEPTED
  const poc9Ledger = Object.fromEntries(
    bindingGates.map((g) => [g, { verdict: "PASS", evidence_accepted: true, candidate_digest: POC9 }])
  );
  const fullPoc9 = adjudicateFinalDigest(poc9Ledger, POC9);
  assert(fullPoc9.accepted, "uniform single-digest poc.9 binding regression ledger accepted");

  // Confirm immutable poc.[1-6] tarballs protected in W2 & W6B forbidden scopes
  for (const id of ["B2-W2-CANDIDATE-INTEGRATE", "B2-W6B-ROUTER-INTEGRATE"]) {
    const forb = wpMap.get(id).forbidden_modification_scope.join(" ");
    assert(/poc\.\[1-[68]\]\.tgz/.test(forb), `${id} explicitly forbids modifying prior frozen candidate tarballs`);
  }

  return { binding_gates_checked: bindingGates.length, w6b_nodes: 3 };
});

// =============================================================================
// V6: Worktree and file ownership conflicts
// =============================================================================
runCheck("V6_WORKTREE_AND_OWNERSHIP_DISJOINTNESS", "Globally unique branches & zero concurrent owned_paths collisions", (assert) => {
  // 1. Unique canonical_branch and attempt_branch_pattern across all 36 WPs
  const branches = new Set();
  for (const wp of dag.work_packages) {
    assert(!branches.has(wp.canonical_branch), `canonical_branch ${wp.canonical_branch} unique (${wp.id})`);
    branches.add(wp.canonical_branch);
    assert(wp.attempt_branch_pattern.startsWith("attempt/"), `WP ${wp.id} uses isolated attempt/* branch pattern`);
  }

  // 2. Compute transitive ancestor reachability across hard + conditional edges
  const adj = new Map(allNodeIds.map((id) => [id, []]));
  for (const e of dag.edges) {
    if (e.type === "hard" || e.type === "conditional") {
      adj.get(e.from).push(e.to);
    }
  }
  const reachable = new Map();
  for (const start of allNodeIds) {
    const seen = new Set();
    const stack = [...adj.get(start)];
    while (stack.length > 0) {
      const cur = stack.pop();
      if (seen.has(cur)) continue;
      seen.add(cur);
      for (const nxt of adj.get(cur)) stack.push(nxt);
    }
    reachable.set(start, seen);
  }

  // 3. Check EVERY unordered pair of WPs that can execute concurrently (neither reaches the other)
  let concurrentPairsChecked = 0;
  function findOwnershipCollisions(wpList) {
    const collisions = [];
    for (let i = 0; i < wpList.length; i++) {
      for (let j = i + 1; j < wpList.length; j++) {
        const a = wpList[i];
        const b = wpList[j];
        const ordered = reachable.get(a.id)?.has(b.id) || reachable.get(b.id)?.has(a.id);
        if (ordered) continue;
        concurrentPairsChecked++;
        for (const pa of a.owned_paths) {
          for (const pb of b.owned_paths) {
            if (pathsOverlap(pa, pb)) {
              collisions.push(`${a.id}:${pa} <-> ${b.id}:${pb}`);
            }
          }
        }
      }
    }
    return collisions;
  }

  const realCollisions = findOwnershipCollisions(dag.work_packages);
  assert(realCollisions.length === 0, `zero owned_paths collisions across ${concurrentPairsChecked} concurrent WP pairs`);

  // 4. Verify no WP owned_paths touches main/dev product src/ or frozen tarballs
  for (const wp of dag.work_packages) {
    for (const p of wp.owned_paths) {
      assert(!p.startsWith("src/"), `${wp.id} owned_path ${p} does not touch monolith src/`);
      assert(!/poc\.[1-6]\.tgz/.test(p), `${wp.id} owned_path ${p} does not touch frozen poc.1..6 tarballs`);
    }
  }

  // 5. Negative test: injecting overlapping src/config.js into two concurrent W1 WPs MUST be caught
  const injectedWPs = dag.work_packages.map((w) =>
    w.id === "B2-W1-TAX-ID-LEGACY" ? { ...w, owned_paths: [...w.owned_paths, "poc/shared-poc/theme/src/config.js"] } : w
  );
  const negCollisions = findOwnershipCollisions(injectedWPs);
  assert(negCollisions.length > 0, "negative test: injected W1 file ownership collision on src/config.js detected");

  return { unique_branches: branches.size, concurrent_pairs_verified: concurrentPairsChecked };
});

// =============================================================================
// V7: Recovery stale-writer rejection contract (N7)
// =============================================================================
runCheck("V7_RECOVERY_FENCING_AND_STALE_WRITER", "N7 fenced recovery ownership, stale-writer rejection, exhaustion & secret hygiene", (assert) => {
  // 1. Validate committed example checkpoint JSON
  const exHygiene = validateCheckpointHygiene(checkpointExample);
  assert(exHygiene.valid, `05-checkpoint-contract-v2.example.json passes schema & secret-hygiene check (${exHygiene.reasons.join(",") || "OK"})`);

  // 2. Deterministic N7 Fenced Recovery & Single-Promoter Simulator
  const state = {
    wp_id: "B2-W4-SP04",
    active_fence_epoch: 1,
    active_lease_id: "lease-e1",
    active_attempt_branch: "attempt/b2-w4-sp04/e1-run1",
    superseded_epochs: [],
    preserved_attempt_refs: [],
    recovery_attempt_count: 0,
    max_recovery_attempts: 2,
    recovery_state: "NONE",
    execution_disposition: "RUNNING",
    product_gate_verdict: "PENDING",
    promoted_sha: null,
  };

  function initiateFencedRecovery(newRunShort, priorUnrecoveredLocalWork) {
    if (state.recovery_attempt_count >= state.max_recovery_attempts) {
      state.recovery_state = "EXHAUSTED";
      state.execution_disposition = "TERMINAL_BLOCKED";
      state.product_gate_verdict = "NOT_VERIFIED";
      return { action: "HALT_EXHAUSTED" };
    }
    state.superseded_epochs.push(state.active_fence_epoch);
    state.preserved_attempt_refs.push({
      epoch: state.active_fence_epoch,
      branch: state.active_attempt_branch,
      unrecovered_local_host_work: priorUnrecoveredLocalWork,
      deleted: false,
    });
    state.active_fence_epoch += 1;
    state.recovery_attempt_count += 1;
    state.active_lease_id = `lease-e${state.active_fence_epoch}`;
    state.active_attempt_branch = `attempt/b2-w4-sp04/e${state.active_fence_epoch}-${newRunShort}`;
    state.recovery_state = "RECOVERING";
    return { action: "DISPATCHED_FENCED_ATTEMPT", epoch: state.active_fence_epoch, lease_id: state.active_lease_id };
  }

  function attemptPromotion({ epoch, lease_id, attempt_branch, commit_sha, checkpoint, actor }) {
    if (actor !== "SINGLE_AUTHORIZED_PROMOTER") return { ok: false, code: "UNAUTHORIZED_PROMOTER" };
    if (state.superseded_epochs.includes(epoch) || epoch < state.active_fence_epoch) {
      return { ok: false, code: "STALE_EPOCH_REJECTED" };
    }
    if (lease_id !== state.active_lease_id) return { ok: false, code: "LEASE_MISMATCH_REJECTED" };
    if (attempt_branch !== state.active_attempt_branch) return { ok: false, code: "ATTEMPT_BRANCH_MISMATCH" };
    const hygiene = validateCheckpointHygiene(checkpoint);
    if (!hygiene.valid) return { ok: false, code: "CHECKPOINT_HYGIENE_REJECTED", reasons: hygiene.reasons };
    if (checkpoint.fencing.fence_epoch !== epoch || checkpoint.fencing.lease_id !== lease_id) {
      return { ok: false, code: "CHECKPOINT_FENCE_MISMATCH" };
    }
    state.promoted_sha = commit_sha;
    state.execution_disposition = "TERMINAL_COMPLETE";
    return { ok: true, code: "PROMOTED", sha: commit_sha };
  }

  function processComment({ epoch }) {
    if (epoch < state.active_fence_epoch || state.superseded_epochs.includes(epoch)) {
      return { accepted: false, code: "STALE_COMMENT_FENCED" };
    }
    return { accepted: true, code: "COMMENT_ACCEPTED" };
  }

  // Trigger fenced recovery #1 (network partition / unreachable old host with unpushed local edits)
  const r1 = initiateFencedRecovery("run2", true);
  assert(r1.action === "DISPATCHED_FENCED_ATTEMPT" && r1.epoch === 2, "fenced handoff increments epoch 1 -> 2");
  assert(
    state.preserved_attempt_refs.length === 1 &&
      state.preserved_attempt_refs[0].deleted === false &&
      state.preserved_attempt_refs[0].unrecovered_local_host_work === true,
    "prior attempt ref preserved read-only with unrecovered_local_host_work flagged (no forced cleanup)"
  );

  // Stale writer test 1: returning partitioned Epoch 1 writer attempts promotion
  const stalePromo = attemptPromotion({
    epoch: 1,
    lease_id: "lease-e1",
    attempt_branch: "attempt/b2-w4-sp04/e1-run1",
    commit_sha: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    checkpoint: checkpointExample,
    actor: "SINGLE_AUTHORIZED_PROMOTER",
  });
  assert(!stalePromo.ok && stalePromo.code === "STALE_EPOCH_REJECTED", "returning Epoch 1 writer rejected (STALE_EPOCH_REJECTED)");

  // Stale writer test 2: direct Executor bypass of Single Authorized Promoter
  const directPush = attemptPromotion({
    epoch: 2,
    lease_id: "lease-e2",
    attempt_branch: "attempt/b2-w4-sp04/e2-run2",
    commit_sha: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    checkpoint: checkpointExample,
    actor: "EXECUTOR_DIRECT",
  });
  assert(!directPush.ok && directPush.code === "UNAUTHORIZED_PROMOTER", "direct Executor canonical promotion rejected (UNAUTHORIZED_PROMOTER)");

  // Stale writer test 3: mismatched lease on active epoch
  const badLease = attemptPromotion({
    epoch: 2,
    lease_id: "lease-e1",
    attempt_branch: "attempt/b2-w4-sp04/e2-run2",
    commit_sha: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    checkpoint: checkpointExample,
    actor: "SINGLE_AUTHORIZED_PROMOTER",
  });
  assert(!badLease.ok && badLease.code === "LEASE_MISMATCH_REJECTED", "mismatched lease rejected (LEASE_MISMATCH_REJECTED)");

  // Stale comment test: returning Epoch 1 comment fenced out
  const staleCmt = processComment({ epoch: 1 });
  assert(!staleCmt.accepted && staleCmt.code === "STALE_COMMENT_FENCED", "returning Epoch 1 comment ignored (STALE_COMMENT_FENCED)");

  // Secret & local-path leak negative test
  const leakyCheckpoint = JSON.parse(JSON.stringify(checkpointExample));
  leakyCheckpoint.fencing.lease_id = "lease-e2";
  leakyCheckpoint.exact_next_safe_action = "use token ghp_1234567890abcdef123456 from /home/ian/secret";
  const leakPromo = attemptPromotion({
    epoch: 2,
    lease_id: "lease-e2",
    attempt_branch: "attempt/b2-w4-sp04/e2-run2",
    commit_sha: "cccccccccccccccccccccccccccccccccccccccc",
    checkpoint: leakyCheckpoint,
    actor: "SINGLE_AUTHORIZED_PROMOTER",
  });
  assert(!leakPromo.ok && leakPromo.code === "CHECKPOINT_HYGIENE_REJECTED", "checkpoint with synthetic secret & local path rejected");

  // Valid promotion on Epoch 2 by Single Authorized Promoter
  const validCheckpoint = JSON.parse(JSON.stringify(checkpointExample));
  validCheckpoint.fencing.fence_epoch = 2;
  validCheckpoint.fencing.lease_id = "lease-e2";
  validCheckpoint.fencing.attempt_branch = "attempt/b2-w4-sp04/e2-run2";
  const okPromo = attemptPromotion({
    epoch: 2,
    lease_id: "lease-e2",
    attempt_branch: "attempt/b2-w4-sp04/e2-run2",
    commit_sha: "dddddddddddddddddddddddddddddddddddddddd",
    checkpoint: validCheckpoint,
    actor: "SINGLE_AUTHORIZED_PROMOTER",
  });
  assert(okPromo.ok && okPromo.code === "PROMOTED", "valid Epoch 2 promotion via Single Authorized Promoter succeeds");

  // Bounded recovery exhaustion test (max_recovery_attempts=2 -> 3rd recovery halts EXHAUSTED)
  const r2 = initiateFencedRecovery("run3", false);
  assert(r2.action === "DISPATCHED_FENCED_ATTEMPT" && r2.epoch === 3, "second recovery dispatches Epoch 3 (attempt 2/2)");
  const r3 = initiateFencedRecovery("run4", false);
  assert(
    r3.action === "HALT_EXHAUSTED" &&
      state.recovery_state === "EXHAUSTED" &&
      state.execution_disposition === "TERMINAL_BLOCKED" &&
      state.product_gate_verdict === "NOT_VERIFIED",
    "exceeding max_recovery_attempts halts cleanly at Recovery State=EXHAUSTED, TERMINAL_BLOCKED, Gate Verdict=NOT_VERIFIED"
  );

  return { scenarios_verified: 8 };
});

// =============================================================================
// V8: Complete traceability from Owner Decisions to WPs & acceptance conditions
// =============================================================================
runCheck("V8_OWNER_DECISION_TRACEABILITY", "Complete bi-directional Owner Decision -> WP -> acceptance traceability", (assert) => {
  const expectedDecisions = [
    "ICR-OD-05",
    "ICR-OD-10",
    "Candidate_Remediation",
    "G-P11-42",
    "Performance_Budget",
    "ICR-OD-08",
    "BLK-01",
    "BLK-02",
    "BLK-06",
    "BLK-07",
    "BLK-08",
  ];
  for (const od of expectedDecisions) {
    const entry = dag.owner_decisions_snapshot[od];
    assert(Boolean(entry), `Owner Decision ${od} present in DAG snapshot`);
    assert(typeof entry.authority === "string" && entry.authority.includes("733"), `${od} cites exact GH #15 authority comment ID`);
    assert(Array.isArray(entry.mapped_wps) && entry.mapped_wps.length > 0, `${od} maps to >=1 WP (${entry.mapped_wps.length})`);
    assert(Array.isArray(entry.acceptance_conditions) && entry.acceptance_conditions.length > 0, `${od} specifies >=1 binding acceptance condition`);
    for (const wpId of entry.mapped_wps) {
      assert(wpMap.has(wpId), `${od} mapped WP ${wpId} exists in DAG`);
      assert(wpMap.get(wpId).owner_decision_refs.includes(od), `WP ${wpId} bi-directionally cites ${od} in owner_decision_refs`);
    }
  }
  // Also verify 01-n1-n7-disposition-matrix.tsv parses cleanly with all 12 rows (N1..N7 + BLK-01/02/06/07/08)
  const tsvLines = fs.readFileSync(TSV_DISPOSITION_PATH, "utf8").trim().split("\n");
  assert(tsvLines.length === 13, `01-n1-n7-disposition-matrix.tsv has 1 header + 12 rows (got ${tsvLines.length})`);
  const cols = tsvLines[0].split("\t").length;
  for (let i = 1; i < tsvLines.length; i++) {
    assert(tsvLines[i].split("\t").length === cols, `disposition TSV row ${i} has exact ${cols} tab-separated columns`);
  }
  return { owner_decisions_traced: expectedDecisions.length, disposition_tsv_rows: tsvLines.length - 1 };
});

// =============================================================================
// V9: Review independence contract verification (N5)
// =============================================================================
runCheck("V9_REVIEW_INDEPENDENCE_N5", "N5 effective model/provider, authorship & evidence-path independence checks", (assert) => {
  function checkReviewIndependence({ tier, author, reviewer, independent_evidence_path }) {
    if (author.agent_id === reviewer.agent_id || author.run_id === reviewer.run_id) {
      return { valid: false, code: "SELF_REVIEW_REJECTED" };
    }
    if (!independent_evidence_path) {
      return { valid: false, code: "NON_INDEPENDENT_EVIDENCE_PATH" };
    }
    if (
      tier === "TIER_2_CRITICAL" &&
      (author.provenance_confidence === "GATEWAY_ALIAS_UNVERIFIED" ||
        reviewer.provenance_confidence === "GATEWAY_ALIAS_UNVERIFIED")
    ) {
      return { valid: false, code: "REVIEW_INDEPENDENCE_UNVERIFIED_BLOCKED" };
    }
    if (
      author.effective_model_family === reviewer.effective_model_family ||
      author.effective_upstream_provider === reviewer.effective_upstream_provider
    ) {
      return { valid: false, code: "SAME_MODEL_OR_PROVIDER_REJECTED" };
    }
    return { valid: true, code: "INDEPENDENCE_VERIFIED" };
  }

  // Positive: Claude/DeepSeek authored, OMP/GLM reviewed in fresh scratch
  const ok1 = checkReviewIndependence({
    tier: "TIER_1_ROUTINE",
    author: { agent_id: "exec", run_id: "r1", harness: "claude", effective_model_family: "deepseek", effective_upstream_provider: "deepseek", provenance_confidence: "VERIFIED_TERMINAL_USAGE" },
    reviewer: { agent_id: "rev", run_id: "r2", harness: "omp", effective_model_family: "glm", effective_upstream_provider: "zhipu", provenance_confidence: "VERIFIED_TERMINAL_USAGE" },
    independent_evidence_path: true,
  });
  assert(ok1.valid, "valid Tier 1 cross-model/provider pair passes");

  // Negative 1: Different CLI harnesses (claude vs omp) masking SAME underlying model family (glm) -> REJECTED
  const theater = checkReviewIndependence({
    tier: "TIER_2_CRITICAL",
    author: { agent_id: "int", run_id: "r1", harness: "omp", effective_model_family: "glm", effective_upstream_provider: "zhipu", provenance_confidence: "VERIFIED_TERMINAL_USAGE" },
    reviewer: { agent_id: "rev", run_id: "r2", harness: "claude", effective_model_family: "glm", effective_upstream_provider: "zhipu", provenance_confidence: "VERIFIED_TERMINAL_USAGE" },
    independent_evidence_path: true,
  });
  assert(!theater.valid && theater.code === "SAME_MODEL_OR_PROVIDER_REJECTED", "negative test: harness-only theater (distinct harnesses, same GLM family) rejected");

  // Negative 2: Tier 2 Critical with unverified gateway alias -> FAIL CLOSED
  const unverified = checkReviewIndependence({
    tier: "TIER_2_CRITICAL",
    author: { agent_id: "exec", run_id: "r1", harness: "claude", effective_model_family: "deepseek", effective_upstream_provider: "deepseek", provenance_confidence: "GATEWAY_ALIAS_UNVERIFIED" },
    reviewer: { agent_id: "rev", run_id: "r2", harness: "omp", effective_model_family: "glm", effective_upstream_provider: "zhipu", provenance_confidence: "VERIFIED_TERMINAL_USAGE" },
    independent_evidence_path: true,
  });
  assert(!unverified.valid && unverified.code === "REVIEW_INDEPENDENCE_UNVERIFIED_BLOCKED", "negative test: Tier 2 Critical with GATEWAY_ALIAS_UNVERIFIED fails closed");

  // Negative 3: Non-independent evidence path (reusing author scratch) -> REJECTED
  const sharedScratch = checkReviewIndependence({
    tier: "TIER_1_ROUTINE",
    author: { agent_id: "exec", run_id: "r1", harness: "claude", effective_model_family: "deepseek", effective_upstream_provider: "deepseek", provenance_confidence: "VERIFIED_TERMINAL_USAGE" },
    reviewer: { agent_id: "rev", run_id: "r2", harness: "omp", effective_model_family: "glm", effective_upstream_provider: "zhipu", provenance_confidence: "VERIFIED_TERMINAL_USAGE" },
    independent_evidence_path: false,
  });
  assert(!sharedScratch.valid && sharedScratch.code === "NON_INDEPENDENT_EVIDENCE_PATH", "negative test: non-independent evidence path rejected");

  return { independence_cases_verified: 4 };
});

// =============================================================================
// V10: N6 Cost/Telemetry semantics & hygiene lint across closeout directory
// =============================================================================
runCheck("V10_COST_SEMANTICS_N6", "N6 cost-semantics compliance, zero local paths & zero side-effecting mentions", (assert) => {
  const files = fs
    .readdirSync(CLOSEOUT_DIR)
    .filter((f) => /\.(md|json|tsv)$/.test(f) && !f.startsWith("06-validation-results"))
    .sort();
  assert(files.length >= 6, `scanning ${files.length} closeout artifacts for N6 & hygiene invariants`);

  const badPatterns = [
    { name: "LOCAL_ABS_PATH", re: /(?:\/home\/|\/Users\/|file:\/\/)/ },
    { name: "SIDE_EFFECT_MENTION", re: /mention:\/\/(?:agent|member)\// },
    { name: "CONFLATED_ZERO_COST_FROM_TICKS", re: /cost_usd_ticks\s*=\s*0\s*[,;)]\s*(?:uncosted[^;\n]*;\s*)?zero added cost/i },
    { name: "MIXED_BLOCKED_QUOTA_IN_GATE_VERDICT", re: /Gate Verdict\s*=\s*BLOCKED_QUOTA/ },
  ];

  function lintText(text) {
    const hits = [];
    for (const bp of badPatterns) {
      if (bp.re.test(text)) hits.push(bp.name);
    }
    return hits;
  }

  for (const f of files) {
    const content = fs.readFileSync(path.join(CLOSEOUT_DIR, f), "utf8");
    const hits = lintText(content);
    assert(hits.length === 0, `${f} clean of N6/hygiene violations (${hits.join(",") || "OK"})`);
  }

  // Negative tests proving the N6 & hygiene linter catches violations
  assert(
    lintText("Free tier (cost_usd_ticks=0, uncosted_*); zero added cost").includes("CONFLATED_ZERO_COST_FROM_TICKS"),
    "negative test: conflated cost_usd_ticks=0 -> zero added cost caught by N6 linter"
  );
  assert(
    lintText("set Gate Verdict = BLOCKED_QUOTA").includes("MIXED_BLOCKED_QUOTA_IN_GATE_VERDICT"),
    "negative test: BLOCKED_QUOTA inside Gate Verdict caught by BLK-08/N2 linter"
  );
  assert(
    dag.cost_telemetry_semantics.unpriced_cost_ticks_rule.includes("COST_UNKNOWN"),
    "DAG explicitly defines unpriced cost_usd_ticks==0 as COST_UNKNOWN"
  );
  return { files_linted: files.length, negative_lint_tests: 2 };
});

// =============================================================================
// V11: Byte-for-byte preservation of original 57ad83fd planning artifacts
// =============================================================================
runCheck("V11_ORIGINAL_ARTIFACTS_INTACT", "Original 57ad83fd planning artifacts preserved byte-for-byte", (assert) => {
  const sumsPath = path.join(ORIG_DIR, "SHA256SUMS");
  assert(fs.existsSync(sumsPath), "original SHA256SUMS exists");
  const entries = fs
    .readFileSync(sumsPath, "utf8")
    .trim()
    .split("\n")
    .map((line) => {
      const m = line.match(/^([0-9a-f]{64})\s+(.+)$/);
      if (!m) throw new Error(`Malformed SHA256SUMS line: ${line}`);
      return { expected: m[1], rel: m[2] };
    });
  assert(entries.length === 15, `original SHA256SUMS covers 15 files (got ${entries.length})`);
  for (const { expected, rel } of entries) {
    const full = path.join(ORIG_DIR, rel);
    assert(fs.existsSync(full), `original file exists: ${rel}`);
    const actual = crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex");
    assert(actual === expected, `original file byte-identical: ${rel}`);
  }
  return { original_files_verified: entries.length };
});

const passed = results.filter((r) => r.status === "PASS").length;
const failed = results.filter((r) => r.status === "FAIL").length;
const totalAssertions = results.reduce((acc, r) => acc + r.assertion_count, 0);

const summary = {
  schema_version: "suntory.b2-p1a.validation-report/v1",
  validation_scope: "OFFLINE_DETERMINISTIC_PLANNING_VALIDATION_ONLY",
  live_w0_runtime_executed: false,
  node_version: process.version,
  overall_status: failed === 0 ? "PASS" : "FAIL",
  checks_total: results.length,
  checks_passed: passed,
  checks_failed: failed,
  assertions_passed: totalAssertions,
  results,
};

if (writeJson) {
  const outJsonPath = path.join(CLOSEOUT_DIR, "06-validation-results.json");
  fs.writeFileSync(outJsonPath, JSON.stringify(summary, null, 2) + "\n", "utf8");
}

for (const r of results) {
  const tag = r.status === "PASS" ? "PASS" : "FAIL";
  console.log(`[${tag}] ${r.id} (${r.assertion_count} assertions) — ${r.title}`);
  if (r.error) console.error(`       ERROR: ${r.error}`);
}
console.log(
  `\nSUMMARY: ${summary.overall_status} | ${passed}/${results.length} checks passed | ${totalAssertions} assertions | scope=${summary.validation_scope} | live_w0_runtime_executed=${summary.live_w0_runtime_executed}`
);

process.exit(failed === 0 ? 0 : 1);
