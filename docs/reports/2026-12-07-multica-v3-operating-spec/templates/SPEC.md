# WP-<stable-id> — <observable deliverable>

> TEMPLATE ONLY / NOT_RELEASED. Pre-freeze normative contract draft ONLY. Replace placeholders with authorized facts before freezing. Do NOT insert post-freeze runtime readbacks, assignment receipts, or contract review receipts into this file (those belong in external append-only release/dispatch records pinning this file's immutable Git SHA). See ../03_SPEC_and_Work_Package.md and ../04_ATDD_and_Quality_Gates.md.

## Identity and authority
- WP ID:
- Contract version:
- Delivery tier (`Tier 1` lightweight default / `Tier 2` formal, with risk rationale):
- Source product requirements / approved decisions (exact revision and IDs):
- GitHub Issue / project binding:
- Applicable repository AGENTS.md, quality and safety policy revisions:
- Scope authority / designated coordinator:
- Candidate delivery type (PR, artifact, document, etc.) / target:
- Release authority and any merge/freeze/publish/cleanup restrictions:

The external append-only release/dispatch receipt outside this file pins this file's immutable contract revision and acceptance source; do not include a self-referential commit SHA or post-freeze runtime fields.

## Objective
State externally observable result; non-goals.

## Inputs and baseline
- Repository and exact source/base SHA:
- Approved fixture and toolchain/environment:
- Hard dependencies (normative WP ID, required acceptance condition, interface/artifact constraints — do NOT record observed runtime accepted revision/digest here; record actual accepted revision/digest in the external `DOR-03` release receipt):
- Soft dependencies and permitted isolation:
- Consumer/interface constraints:

## Scope / ownership
Allowed repositories, write paths, generated files/tests/docs, public interfaces, planned contractor eligibility/constraints (do NOT record runtime assigned Harness/Agent ID here — record actual assignment in the external release/dispatch receipt); shared-write and semantic dependency disposition; explicit exclusions. Any additional scope requires applicable authorization.

## Requirements
| REQ-ID | Normative requirement (MUST/MUST NOT) | Source | AC-ID(s) |
| --- | --- | --- | --- |
| REQ-001 | <observable required behavior> | <approved source> | AC-001 |

Record applicable nonfunctional requirements, thresholds and measurement method, compatibility, safety, negative/boundary behavior. Mark SHOULD/MAY and examples separately. No inferred thresholds.

## Deliverables
Exact artifact/PR/target, expected evidence and any paired documentation or consumer validation. No premature freeze/release.

## Acceptance
Reference the pinned ACCEPTANCE.yaml or equivalent immutable definitions. Define applicable existing CI, independent QA, bot review closure, actual delivery, integrated-result and closeout requirements. Mandatory tests cannot be weakened by contractor. No unresolved requirement without verifiable criterion.

## Resource and authority envelope
Approved cost/entitlements and host/resource constraints, privileges, task ownership, required deadline if approved. Internal PLAN, model choice and number of subagents remain contractor discretion within boundaries. Additional spend or cross-boundary action needs actual authority.

## Risk, exception, change
Material risks/triggers, recovery/retention, known exceptions and CR route. Stop only affected scope for real ambiguity, missing dependency, loss of ownership, security or authority.

## External DoR & release receipt pointer (recorded OUTSIDE this frozen file)
Do NOT mutate this frozen contract to add post-freeze evidence. Record `DOR-01..07` verdicts, independent contract adequacy review receipt, exact release authority, Owner HOLD verification, live dependency/ownership/run readbacks, actual assigned Harness/Agent ID, and launch receipt in an external append-only release/dispatch record referencing this file's immutable Git SHA and path. `DRAFT` / `CONTRACT_READY` / `RELEASE_READY` must not be conflated. Unknown is `NOT_VERIFIED`; no release if any mandatory item is missing. No ordinary implementation PLAN approval gate.
