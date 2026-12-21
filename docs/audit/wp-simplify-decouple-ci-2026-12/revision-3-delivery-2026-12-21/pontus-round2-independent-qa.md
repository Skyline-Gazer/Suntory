**Pontus — Independent QA round 2**  
Role: Independent Reviewer only. **Not** Gate Owner. **No** `GATE-SIMPLIFY-DECOUPLE-CI`. **No** OpenSpec task boxes checked by this signature. `pontus-independent-qa-findings-revision3.md` is GC-compiled and is **not** accepted as Pontus signature.

**Candidate binding**  
- Exact candidate: `c8f487af4bfd2123ed4333b359462fdbff3d3bbd`  
- Tree: `1c0ef00a26d8525ce65da192c4481e6b528a0b8b`  
- Baseline: `b6eec48002f4f186b0afa840c81d1a737a90c020`  
- Tip delta vs `8ac33475` is docs-only (activation records + contract copies; no CI/workflow change).

---

**Routing proof (this session)**

| Field | Required | Observed |
|---|---|---|
| `session_meta.model_provider` | `magpie` | `magpie` |
| `turn_context.model` | `cursor/composer-2.5` | `cursor/composer-2.5` |
| `token_usage_record.model` | `cursor/composer-2.5` | `cursor/composer-2.5` |
| Session | — | `01a29773-c5d1-70f2-ba50-deba4e7cfaa5` |
| Journal | — | `/home/ian/.codex/sessions/2026/12/21/rollout-2026-12-21T15-14-36-01a29773-c5d1-70f2-ba50-deba4e7cfaa5.jsonl` |
| Journal SHA-256 | — | `0ef41bc621668209514e7fff96bd4e727089872c5fec5afd2e6667d31506ccb4` |

Commands:

```bash
python3 - <<'PY'
import json
j='/home/ian/.codex/sessions/2026/12/21/rollout-2026-12-21T15-14-36-01a29773-c5d1-70f2-ba50-deba4e7cfaa5.jsonl'
for line in open(j):
    o=json.loads(line)
    if o.get('type')=='session_meta':
        print('session_meta.model_provider', o['payload'].get('model_provider'))
    if o.get('type')=='turn_context':
        print('turn_context.model', o['payload'].get('model'))
        break
PY
```
Observed:
```
session_meta.model_provider magpie
turn_context.model cursor/composer-2.5
```

```bash
sha256sum /home/ian/.codex/sessions/2026/12/21/rollout-2026-12-21T15-14-36-01a29773-c5d1-70f2-ba50-deba4e7cfaa5.jsonl
```
Observed: `0ef41bc621668209514e7fff96bd4e727089872c5fec5afd2e6667d31506ccb4`

---

**Primary evidence paths used**

- `/tmp/suntory-s154-r3/openspec/changes/simplify-decouple-ci/tasks.md`
- `/tmp/suntory-s154-r3/openspec/changes/simplify-decouple-ci/design.md` (incl. §Revision 3, “Require red routing…”, rollback rehearsal)
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/raw/run-50744678927.{json,log}`
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/raw/run-50744792168.{json,log}`
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/raw/job-156587765772.log`
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/raw/job-156588123381.log`
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/task-2.1-red-green-receipt.md`
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/raw/task-2.1-red-green-events.jsonl`
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/contract-activation-prospective.json`
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/perf-qualification-r3b.json`
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/rollback-result.json`
- `/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/pontus-round1-independent-qa.md` (historical round 1 only)

**Exact-tip hosted runs (success)**

```bash
python3 -c "import json; [print(r, json.load(open(f'/tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/revision-3-delivery-2026-12-21/raw/run-{r}.json'))['headSha'], json.load(open(...))['conclusion'])"  # abbreviated
```
Observed:
```
50744678927 headSha c8f487af4bfd2123ed4333b359462fdbff3d3bbd conclusion success
50744792168 headSha c8f487af4bfd2123ed4333b359462fdbff3d3bbd conclusion success
```

Run `50744792168` includes independent `dispatch_biome` and `dispatch_asset_provenance` (success), full qualification job `156588123381`, and Build with production build + Playwright on `release_candidate` scope for `c8f487af`. Run `50744678927` is PR-shaped (`event: pull_request` in scope log); qualification `156587765772` and Build succeeded on merged test commit at `c8f487af` / tree `1c0ef00`.

**Preserved limitations (unchanged)**  
`P-07` → `OPEN_LIMITATION`; `GATE-L5-DEP-COMPAT` → open; no DEP P-01..P-26 PASS; docs **77s / 60s** → `PERFORMANCE_MISS`; routine **179s / 180s** → within target; rollback **no full product build in detached worktree** (`rollback-result.json`).

---

**Task 2.1 receipt honesty**

Receipt and raw JSONL agree. First `ci-routing.test.mjs` run (`2026-12-21T02:42:26Z`) shows **pass** on  
`duplicate producer, missing receipt, cancellation and skipped dependency fail reporting` while **fail** on union and unknown (and later Git-history / P-15 reds elsewhere).

```text
✔ duplicate producer, missing receipt, cancellation and skipped dependency fail reporting
✖ Git union retains obligations from parent-edge comparisons
✖ unknown target blocks classification
```

**Disposition under approved wording**  
Task **2.1** text requires Singer to **first demonstrate failing** tests for **each** listed area, including missing receipt, cancellation, skipped dependency, and duplicate producer. Design also says **“Require red routing and reporting tests before wiring.”**  
There is **no** historical RED for those four as separate failing cases and **no** failing combined assertion. Receipt does **not** fabricate a RED. That is **honest** but **incomplete** vs literal task/design red-first requirement.

**Independent QA judgment**  
- **Blocks checking task 2.1** if Gate applies literal “demonstrates failing …” per named row.  
- **Does not** imply receipt fraud; it is an **evidence gap**, not a greenwash.

---

**Task 5.1 rollback / detached worktree**

Design rollback clause asks for isolated restoration, **file hash** comparison, **required producers**, and failure controls; it does **not** require a full product build inside the detached worktree if scope restoration and binding controls are otherwise proved. `rollback-result.json` states scoped tree = baseline, `qualification.yml` absent on baseline, node runtime 2/2 pass (main `node_modules` symlink), explicit **limitation** on no product build in rollback worktree.

**Independent QA judgment**  
Absent full product build in the detached rollback worktree is **not**, by itself, a Pontus **Gate blocker** for task **5.1** evidence under the design, given tree match, disclosed limitation, and routine/docs probes + exact-tip Build elsewhere on the lineage. **Euclid** may still weigh it for integration/switch authority. Live integration/switch and **actual push** were correctly **not** exercised (LOCKED).

---

**Ten-task disposition**

| Task | Evidence summary | May check box? |
|---|---|---|
| **1.1** | R3 OpenSpec + activations on tip; `README.md` bundle **OPEN**; no `SHA256SUMS` in bundle dir; consolidated audit index closure not independently verified | **No** |
| **1.2** | Baseline `b6eec480`, prospective activations on `c8f487af`, digests `matches_approved_bytes: true` in `contract-activation-prospective.json`; exact-tip hosted success; `retroactive_credit: false` preserved | **Partial only** — **No** full check until **1.1** / activation sequencing accepted by Gate |
| **2.1** | Red→green for Git history, union, unknown, target (+ P-15 reds in receipt); **no** RED for four reporting scenarios | **No** (literal wording) |
| **2.2** | Exact-tip PR + RC success; scope/routing receipts; Node 24; RC independent scans; unit suite green at tip (`node --test scripts/ci-routing.test.mjs` → 1 pass) | **Yes** for orchestration/reporting evidence **if** Gate accepts **2.1** deferral or splits “wiring” from “red-first” |
| **3.1** | Reused valid probe `50734668648` / `91249d17` — 0 site builds, 0 browser, skip Build install; **77s `PERFORMANCE_MISS`** | **Yes** with **mandatory PERFORMANCE_MISS** footnote |
| **3.2** | Reused `50734782282` — 1 production build, 1 Playwright; **179s**; plus exact-tip Build on `c8f487af` | **Yes** |
| **4.1** | `qualification.yml` on both exact-tip runs; RC `workflow_dispatch`, no publication implied in design | **Yes** |
| **4.2** | Hosted qualification success; P-15 on Build; **GATE-L5-DEP-COMPAT** open; **P-07** `OPEN_LIMITATION`; no all-P PASS; dual-base matrix not re-certified beyond receipts | **No** |
| **5.1** | Negative/invalid probes preserved; rollback tree match + limitation; perf MISS on docs; integration/switch not done | **No** (docs MISS + open **4.2** + incomplete **2.1**) |
| **5.2** | This report is independent QA input only | **No** — **Euclid only** |

---

**Precise blockers (for Gate / GC)**

1. **Task 2.1** — no demonstrated failing tests for missing receipt, cancellation, skipped dependency, duplicate producer (combined assertion already green on first run).  
2. **Task 4.2** — DEP compat gate and **P-07** remain open; do not claim DEP P-01..P-26 PASS.  
3. **Task 1.1** — audit bundle/index housekeeping (`README` OPEN, missing `SHA256SUMS`, index closure).  
4. **Task 3.1 / 5.1** — docs **`PERFORMANCE_MISS`** (77s vs 60s) unless Owner deviation recorded.  
5. **Task 5.2** — no valid PASS until **Euclid** issues gate verdict on fresh isolated session.

**Not listed as Pontus blockers**  
Rollback worktree without full product build (disclosed, design-consistent for scoped restoration).  
Prior GC-compiled `pontus-independent-qa-findings-revision3.md` (superseded for signature purposes by this round-2 review).

---

**Overall independent QA verdict**  
**CONDITIONAL — evidence materially improved on exact candidate `c8f487af` (both exact-tip hosted runs **success**, prospective activation digests aligned, routine path and qualification wired, task **2.1** receipt honest but **red-first incomplete** for four reporting scenarios). **Authorize checking** (by Gate/GC, not Pontus) for **2.2**, **3.2**, **4.1**, and **3.1** only with **`PERFORMANCE_MISS`**. **Do not check** **2.1**, **4.2**, **5.1**, **5.2** under current boundaries without Euclid/Owner resolution on **2.1** reds, DEP gate, docs timing, and audit authority closure.