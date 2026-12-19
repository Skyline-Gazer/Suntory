**Independent review (revision-3 SPEC only)**  
Scope: `/tmp/s154-audit-g23/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3/` (proposal, design, tasks, two spec deltas, four contract deltas). Compared to #154 active rewrite direction and bundled contract intent. No Gate verdict.

**Overall**  
The revision matches the rewrite strategy, acceptance scenarios, three app-15368 contexts, conservative routing, fail-closed reporting, RC via trusted `workflow_dispatch` and read-only `qualification.yml`, P-07 `OPEN_LIMITATION` and open `GATE-L5-DEP-COMPAT`, preserved `c3823960` / #175 `5.2 OPEN`, and activation and sequencing boundaries. Contract file SHA-256 for v3.1 matches its inline digest.

**Findings (block submission until fixed)**

1. **`design.md:36` vs docs and routine / R8 applicability**  
   Unconditional “Keep the mandatory packed step in Build” conflicts with inert-docs “no site” (`design.md:149`, `ci-qualification/spec.md:117`), routine one-build path (`design.md:150`, spec §Reusable product feedback), and prospective packed `NOT APPLICABLE` rules (`design.md:76`, `contracts/wp-l5-r8-contract-delta-v1.6.md`, `node-runtime-compatibility/spec.md` exclusion scenarios). Scope the packed step to applicable classes or state explicit routed non-execution with receipt, aligned with other NOT APPLICABLE assertions such as F-40.

2. **`design.md:89` vs `design.md:36` and `design.md:148` (provenance owner)**  
   Blocking evidence assigns “Require audit via `node scripts/check-asset-provenance.mjs`” in the same bullet as Check duties, while `design.md:36` requires `asset-provenance.yml` on PR and push and “Do not duplicate it inside Check,” and the outcome table (`design.md:148`) treats provenance as independent of Check. Reconcile so exactly one required producer owns provenance and untracked-PNG enforcement, with Check only consuming or gating on that result if needed.

**Non-blocking notes**
- `design.md:89` lumping quality, Check, security, and audit in one bullet makes producer boundaries easy to mis-implement. Split by producer before Apply.
- Outcome routing (`design.md:151`) places P-15 on package, mixed, and uncertain paths. That fits “applicable mandatory assertions including P-15” for routine when package scope is absent. Optional one-line cross-reference in the routine row would reduce misread.
- Revision-3 folder is the spec bundle only. Indexed manifest verification for publication (`tasks.md:1.1`) is a GC delivery step, not reviewed inside this tree.

**Submission**  
**Not APPROVE** until findings 1 and 2 are resolved in the approval bytes (design and any dependent spec lines). After that, resubmit for a quick re-review. No P-07 rerun required for design review.
