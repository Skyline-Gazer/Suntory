# Project record templates (review draft)

Use existing GitHub Issue/Project/PR and delivery evidence where possible. These are compact field sets, not mandatory extra files, tasks, dashboards or new services. For Tier 1 lightweight WPs, concise native Issue/PR comments carrying actor, role, verification timestamp, immutable Git contract SHA/path, exact candidate SHA and evidence URLs satisfy receipt requirements without separate YAML files. Preserve prior receipts by append-only practice (GitHub comments are editable, so never use an unpinned Issue body as the frozen SPEC/AC).

## Project Progress Report
- Snapshot UTC/SGT and actual source/readback times; last-known data labelled.
- Released packages N; accepted among N by the applicable acceptance receipt; report pending closeout separately from `DONE`, with `BLOCKED` or `HOLD` recorded as a closeout condition without removing the accepted WP from the count; released but without an acceptance receipt (including a WP placed on `HOLD` after release); released `CANCELLED` / `SUPERSEDED` separately; unreleased work separately, including pre-release `HOLD`, with unreleased cancellations reported separately. Define denominator consistently, avoid duplicate statuses and unsupported completion percentages.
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
WP-ID and stable Issue/Project (if applicable)/task/PR IDs; accepted SHA/digest or actual `CANCELLED`/`SUPERSEDED` disposition; G5a pre-transition (`CL-01..04`, `CL-06`, pre-transition sanity, Owner HOLD recheck — never requiring terminal `DONE` beforehand) vs G5b actual terminal readback (`CL-05`, applicable configured objects only — optional unconfigured Project fields do not block DoD); durable recovery/evidence, writer/lock readback, resources kept/released; per-ref authorization, exact tip, archive protection/reachability and actual result if applicable; before/after statuses, pre-write re-read / post-write readback and residual TOCTOU / `pending_reconciliation` notes if any; verifier/role/timestamp; dependency readiness evaluation (any subsequent downstream Run is recorded separately and never required before upstream DoD); remaining debt/owner/impact. Never prefill `PASS` or close a package from PR merge alone.
