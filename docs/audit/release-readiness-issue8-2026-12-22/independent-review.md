**Independent Reviewer — Issue #8 / Draft PR #193**  
**Candidate:** `39ced4b3af1af27aa109247f7dc4dfaa123d383a` · **Tree:** `6e04a27f1f4b6a80f1970699d6d728fd6313a737`  
**Role:** Independent Reviewer only (not Gate Owner / not Euclid)

---

**Release readiness verdict: FAIL**

**RELEASE READY — AWAITING OWNER AUTHORIZATION** is **not** supportable on this candidate while mandatory hosted qualification on the bound SHA/tree is incomplete. Option A engineering in the diff is materially strong, but release readiness here requires hosted proof on exactly this identity, not partial passes plus local/script confidence.

---

**Scope reviewed (read-only)**

- `origin/dev...39ced4b` (31 files): Option A boundaries, safe-path canonicalization, starter distribution, release-readiness JSON, #21 matrix/docs, pnpm consumer fixes, `qualification.yml` wiring  
- `docs/release-readiness.md`, `docs/consumer-install.md`, `docs/asset-provenance.md`  
- `scripts/check-package-boundary.mjs`, `check-starter-distribution.mjs`, `release-readiness.mjs`, `release-compatibility-matrix.test.mjs`, consumer/R9 tests  
- `.github/workflows/qualification.yml`, `build.yml`, P-15 wiring (`ci-p15-verify.mjs` passes locally)

---

**Issue reconciliation**

| Issue | Assessment |
| --- | --- |
| **#8 Option A** | **Substantively met in tree:** tarball/starter allowlists on artifact inventories (`FORBIDDEN_PUBLISH_PREFIXES`, closed `STARTER_DISTRIBUTION_INVENTORY`), deterministic `check:release-readiness`, hosted early qualification step for safe-path/starter/readiness. Source vs consumer split documented. |
| **#6** | **Correctly not “fixed” via filtering:** docs state git/source archives stay full engineering distributions; provenance gates packed **forward** artifacts only. **Owner acceptance** still required for npm publication given historical exposure—policy gate, not a regression in this diff. |
| **#21** | **Implemented:** `starter` has `scripts.check` = `astro check`, `@astrojs/check` + `typescript` devDeps, `tsconfig.json`, `engines.node` parity, matrix in `consumer-install.md`; `test:release-compatibility-matrix` enforces internal/doc parity. **Hosted run of that test on this SHA is not established** if qualification never reached the final subpath/`build:package` step. |
| **#22–#24** | No standalone contract text in-repo beyond `release-readiness.md` prerequisites; treated as external Owner/release gates (#23 aligns with open DEP-COMPAT). |

---

**Explicit criteria (engineering)**

- **Option A allowlists:** Tarball audit rejects governance paths; starter closed inventory + forbidden prefixes—wired to tests and `check:release-readiness`.  
- **Safe-path parity:** Single canonical `src/lib/safe-path.canonical.mjs` synced to `starter/scripts/lib/safe-path.mjs`; TS wrapper + quarantine fixtures updated.  
- **Starter check path (#21):** Enforced in `auditStarterDistribution` and starter `package.json`.  
- **Compatibility matrix:** Machine + doc parity tests present; qualification runs them **after** `pnpm build:package` in the last step (not in the early “Option A” step—step title overstates early coverage).  
- **Package eligibility:** Starter `private`, no install scripts, pinned consumer deps documented.  
- **Asset provenance:** Theme ledger unchanged in scope; starter binary guard + “Starter distribution” ledger section added.  
- **Consumer install (R9):** `SUNTORY_R9_CONSUMER_E2E` npm/pnpm clean install+build tests exist and are invoked from qualification; **hosted completion on this SHA reported UNVERIFIED** (run `50958690645` cancelled, no runner progress).

---

**Hosted run `50958690645` (per your briefing + workflow shape)**

- **Reported PASS (consistent with workflow):** scope, Astro Check, quality, asset provenance; early qualification slice (safe-path, starter distribution, `check:release-readiness`).  
- **Not supportable as PASS on candidate:** full **Package and release qualification** job—mandatory **R9** consumer E2E (`pnpm test:package-boundary` with `SUNTORY_R9_CONSUMER_E2E=1`), **DEP-COMPAT** E2E, and late **release-compatibility-matrix** / subpath probe—because the job did not finish. Under R9/R8 contract discipline, mandatory predicates without a successful run on the bound SHA remain **UNVERIFIED**, not waived by partial green checks elsewhere.

---

**P-07 / GATE-L5-DEP-COMPAT**

- Candidate and `docs/release-readiness.md` correctly record **`P-07` = `OPEN_LIMITATION`** and **`GATE-L5-DEP-COMPAT` = open**, with **no PASS/waiver** claimed.  
- That is honest and appropriate for the diff; it is still an **open release prerequisite** if #8/#23 tie publication to DEP-COMPAT closure. It does not substitute for the **R9 UNVERIFIED** blocker but adds a second gate Owner must address (or explicitly accept) before authorization.

---

**Blockers (only material ones)**

1. **Incomplete hosted qualification on `39ced4b` / `6e04a27`** — R9 consumer install/upgrade evidence **UNVERIFIED** after cancellation of run `50958690645`; cannot claim release-ready on this identity.  
2. **Same run** — likely **UNVERIFIED** for late qualification steps (`test:release-compatibility-matrix`, DEP-COMPAT E2E, subpath/R8 slice) unless a separate successful attempt on the same SHA is cited.  
3. **`GATE-L5-DEP-COMPAT` / P-07 remain open** with no waiver—blocks unconditional release readiness until Owner policy says otherwise.  
4. **#6 historical source exposure** — documented; blocks **npm publish authorization** until Owner accepts the stated limitation (not an implementation defect in Option A).

---

**Non-blockers / observations**

- P-15 wiring verification passes for current workflow YAML.  
- Early qualification step name implies “compatibility” but does not run `test:release-compatibility-matrix` until the final step—documentation/naming only.  
- This review did **not** re-execute full R9 installs locally (sandbox); assessment is diff + contract + reported CI state.

---

**Disposition**

- **Fail** release readiness for **RELEASE READY — AWAITING OWNER AUTHORIZATION** today.  
- **Remain blocked** until a **complete** qualification workflow succeeds on **`39ced4b3` / `6e04a27`** (or a new immutable candidate is nominated and re-qualified), and Owner disposition is recorded for **#6** and **DEP-COMPAT** open limitations.  
- **Not** a Gate verdict; Euclid remains sole Gate Owner for `GATE-L5-*`.

**Suggested next step:** Re-dispatch release-candidate qualification on `39ced4b3` (or superseding SHA) and attach a green **qualify** job including R9 + DEP-COMPAT + compatibility-matrix steps before re-asking for Owner authorization on #8.