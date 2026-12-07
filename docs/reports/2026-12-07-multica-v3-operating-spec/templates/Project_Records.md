# Project record templates (review draft)

Use existing GitHub Issue/Project/PR and delivery evidence where possible. These are compact field sets, not mandatory extra files, tasks, dashboards or new services.

## Project Progress Report
- Snapshot UTC/SGT and actual source/readback times; last-known data labelled.
- Released packages N; accepted among N (accepted pending closeout / Done); not accepted (active/review/blocked); cancelled separately; draft/held/unreleased separately. Define denominator consistently, avoid duplicate statuses and unsupported completion percentages.
- New accepted deliverables since prior report (WP, actual SHA/artifact, CI/QA/merge evidence).
- Critical dependency frontier; active WP, accountable Harness, actual run vs Issue status, PR/head/base, outstanding gates, next action.
- Material risks/issues/changes/resource pressure/config drift, impact and owner; only genuine Owner decisions.
- Cleanup/reconciliation debt and affected resource/dependency; actual disposition.
- Unknown availability/cost/ETA: NOT_VERIFIED, no invented values.

## Risk / incident record
RISK/INCIDENT ID; affected WP/revision and cause/event/impact; evidence and assumptions; likelihood/impact rationale where relevant; trigger; owner; containment/mitigation/contingency; residual risk; actual authority; next review event/status. Incident must record actual timeline and recovery verification.

## Change Request
CR-ID; affected contract and requirement/criterion IDs; current and proposed text/version; reason and evidence; options, scope/dependency/risk/budget impact; authority and actual decision; new frozen revision if approved; affected evidence invalidation/revalidation; disposition. Not a hidden scope expansion.

## Independent QA receipt
Actual reviewer identity/route, independence/qualification, timestamp; exact contract/source/fixture revision, candidate HEAD/base, actual CI and review evidence; each AC verdict, findings with ID/REQ/AC/source evidence and severity; residuals and applicability rationale; total ACCEPT/REJECT/BLOCKED/CHANGE_REQUIRED; revalidation scope. Contractor self-report does not qualify.

## Release / integration receipt
Release ID/type/target; approved scope, accepted WP revisions, excluded items, integrated SHA and artifact digests/provenance; REL-01..06 applicable actual evidence, risk/rollback/migration/docs, actual authority, actual merge/freeze/publish/deploy and smoke result. Distinguish candidate acceptance and release acceptance.

## Cleanup / reconciliation receipt
WP-ID and stable Issue/Project/task/PR IDs; accepted SHA/digest or actual cancellation; G5a precloseout / G5b actual terminal readback; CL-01..06; durable recovery/evidence, writer/lock readback, resources kept/released; per-ref authorization, exact tip, archive protection/reachability and actual result if applicable; before/after statuses and run IDs, dependency release evidence; remaining debt/owner/impact. Never prefill PASS or close a package from PR merge alone.
