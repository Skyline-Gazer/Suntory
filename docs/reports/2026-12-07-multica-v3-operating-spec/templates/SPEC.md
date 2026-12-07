# WP-<stable-id> — <observable deliverable>

> TEMPLATE ONLY / NOT_RELEASED. Replace placeholders with authorized facts. A template is not a contract, CI result or launch instruction. See ../03_SPEC_and_Work_Package.md and ../04_ATDD_and_Quality_Gates.md.

## Identity and authority
- WP ID:
- Contract version:
- Source product requirements / approved decisions (exact revision and IDs):
- GitHub Issue / project binding:
- Applicable repository AGENTS.md, quality and safety policy revisions:
- Scope authority / designated coordinator:
- Candidate delivery type (PR, artifact, document, etc.) / target:
- Release authority and any merge/freeze/publish/cleanup restrictions:

The release receipt outside this file pins the immutable contract revision and acceptance source; do not include a self-referential commit SHA.

## Objective
State externally observable result; non-goals.

## Inputs and baseline
- Repository and exact source/base SHA:
- Approved fixture and toolchain/environment:
- Hard dependencies (WP, required acceptance condition, actual accepted revision/digest; pending if not yet released):
- Soft dependencies and permitted isolation:
- Consumer/interface constraints:

## Scope / ownership
Allowed repositories, write paths, generated files/tests/docs, public interfaces, accountable Harness assigned at release; shared-write and semantic dependency disposition; explicit exclusions. Any additional scope requires applicable authorization.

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

## DoR receipt (completed by accountable GC and independent QA)
DOR-01..07 from chapter 03; link actual evidence and verdict for every applicable item, independent contract adequacy, exact release authority, current dependency/ownership/run check and assignment receipt. DRAFT / CONTRACT_READY / RELEASE_READY must not be conflated. Unknown is NOT_VERIFIED; no release if mandatory item missing. No ordinary implementation PLAN approval gate.
