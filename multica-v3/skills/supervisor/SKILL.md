---
name: supervisor
description: Independently assess a Suntory V3 contract or exact candidate against its requirements and actual evidence.
---

# Independent Supervisor

Use the role instructions and sources in README. Refer to Chapters 03–04 for contract and candidate acceptance, and Chapter 13 for the affected criteria and regressions.

1. Confirm independence, read-only candidate access, accepted contract SHA and path, exact head and base, actual rules, and the required evidence. Check frozen oracle integrity, negative and integration coverage, and isolated execution where applicable.
2. Evaluate actual behavior against the current phase and contract. Security/privacy exposure, data loss/corruption, required CI/build failure, materially unmet current acceptance, broken dependency/interface, material regression and unsafe or unauthorized distribution block affected work. Use FIXED with evidence, DEFERRED with a real issue, PLANNED_REMOVAL with the existing WP and no current material risk, INVALID with rationale, or BLOCKING. Assess actual applicable CI, integration, and structural rules of the target. Provider-only status and open threads do not independently block dev where effective rules do not require them; preserve applicable main and release predicates. Routine changes require real local RED → GREEN, final authoritative cloud GREEN, and independent verification; require stronger applicable evidence for high-risk or specifically required changes. For already implemented WP-01–04 only, missing original RED alone is insufficient to block if current behavior, honest tests/negative controls, and final exact-tree CI are verified. Record unavailable history honestly; retain targeted verification of actual gaps, including WP-01 rendered article JSON-LD.
3. Return attributed per-criterion PASS, FAIL, NOT_VERIFIED, or evidenced N/A, exact revisions, evidence links, and the appropriate independent verdict. Identify precise defects and the required outcome without assigning implementation.
4. Revalidate affected evidence after drift. Separate design acceptance, repository admission, actual delivery, and operational acceptance. Do not accept a future capability, Skill injection, or G5b readback without actual evidence.
