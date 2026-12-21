/**
 * Required producer inventory and reporting guards for #154.
 */

export const REQUIRED_CONTEXTS = [
  "quality",
  "Astro Check for Node.js 24",
  "Astro Build for Node.js 24",
];

export const INDEPENDENT_AUDIT_CONTEXT = "audit";

export function buildRoutingReceipt(scope) {
  return {
    scope_class: scope.scopeClass,
    target_sha: scope.targetSha,
    target_tree: scope.targetTree,
    event: scope.event,
    paths: scope.paths,
    work_counts: scope.workCounts,
    exclusions: scope.exclusions ?? [],
    producers: REQUIRED_CONTEXTS.map((name) => ({
      name,
      required: true,
      receipt: `${name}:PENDING`,
    })),
  };
}

function normalizeConclusion(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

export function validateProducerReport(report) {
  const errors = [];
  const seen = new Set();
  for (const producer of report.producers ?? []) {
    const key = `${producer.app ?? "15368"}:${producer.name}`;
    if (seen.has(key)) {
      errors.push({ code: "duplicate_producer", producer: key });
    }
    seen.add(key);
    const conclusion = normalizeConclusion(producer.conclusion);
    if (conclusion === "cancelled") {
      errors.push({ code: "cancellation", producer: key });
    }
    if (producer.required && conclusion === "skipped") {
      errors.push({ code: "skipped_dependency", producer: key });
    }
    if (producer.required && !producer.receipt) {
      errors.push({ code: "missing_receipt", producer: key });
    }
  }
  for (const name of REQUIRED_CONTEXTS) {
    const match = (report.producers ?? []).filter((p) => p.name === name);
    if (!match.length) {
      errors.push({ code: "missing_producer", producer: name });
    }
  }
  return errors;
}

export function assertSuccessfulTarget(target) {
  if (!target?.sha || !/^[0-9a-f]{40}$/.test(target.sha)) {
    throw new Error("invalid target sha");
  }
  if (!target.tree || !/^[0-9a-f]{40}$/.test(target.tree)) {
    throw new Error("invalid target tree");
  }
}
