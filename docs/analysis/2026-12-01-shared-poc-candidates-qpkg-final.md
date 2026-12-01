# Q-PKG Final Qualification Correction (2026-12-01)

- **Status: CANDIDATE_ARTIFACTS_CLOSEOUT_REVIEW_READY**
- Branch: `research/shared-poc-candidates`
- Reviewed prior HEAD: `4cfb9773c79357fb7d6d3cfc0ecfe9186c917f53`
- Correction source commit: `8c593235df6ea3fa20c339c99901943fed59fb27`
- Product baseline: `9df2a1a2ebe895c277ea267434476acff7758fd6`
- Frozen research: `2d3be761df75c10dbc72c2dbb0c8573941d47c70`
- Binding review: Issue #15 `7301838135`
- Q-FIXTURE: **ACCEPTED/FROZEN** at `0e108359228e834b7d15c85ad58161da1c86f6dd`
- Owner authorization: `7298974845`; OD-E `7298788701`

> Disposable candidate qualification only. No formal SP gate, AUTH-05/06/07 execution, SEC closure,
> product merge, publish, SPEC freeze or Gate B. Q-SP and AUTH-08 remain independent.

---

## 1. D2/D3/D6/D7/D8 corrections

Full table: `docs/evidence/2026-12-01-shared-poc-candidates/closeout/qpkg-final-corrections.tsv`.

| Item | Residual | Correction | Result |
|---|---|---|---|
| D2 content boundary | Legacy checks only in posts; pages could carry legacy body/metadata; validator and loader roots could diverge; lexical containment followed symlinks | Shared legacy detector applied to posts and pages at build and render; consumer passes effective `site.content.posts/pages` to loaders; realpath containment and symlink-root rejection; custom-root negatives | RESOLVED |
| D3 secret evidence | Env test scanned only the variable name; grep errors hidden | Unique synthetic value sentinel scanned in `dist`; positive detection control; grep rc 1 vs >1 distinguished; no secret in diagnostics/projection | RESOLVED |
| D6 harness integrity | Lock accepted empty/omitted records; grep nonzero treated as absence; installed inventory only expected files | Exact nonempty six-artifact lock with safe basenames and 64-hex hashes; grep rc handling; successful nonempty expected and actual inventories; cd/find/hash producer failures propagate; exact installed inventory and byte parity including extras; user hash generation checked before upgrade/rollback; 14 negative self-tests | RESOLVED |
| D7 date validation | `Date.UTC` normalized invalid calendar dates | Strict calendar/leap-year/time validation; invalid month/day and explicit invalid timestamps rejected; DST cases added; injected instant and exclusive next-local-day expiry retained | RESOLVED |
| D8 overlay integrity | Obsolete route overlays; provenance listed five files while packed differences were unproven | Obsolete overlay routes removed; overlay reduced to four changed files; build/verify prove identical packed inventory and exact changed set; installed C2/rollback contents match locked tarballs | RESOLVED |

No stale-output cleanliness is claimed after a failed build. No decrypt, downgrade, full migration
tooling or attachment-policy expansion was added.

---

## 2. Artifact freeze and Q-PKG provenance

Historical `poc.1`–`poc.4` are preserved byte-for-byte. Q-PKG successors are `poc.5` (C1) and
`poc.6` (C2); the `poc.N` suffix is a package version, not the AUTH-06 C3 experiment.

| Artifact | SHA-256 | Bytes | Source SHA | Role |
|---|---|---:|---|---|
| `poc.1` | `b4389b4f6968dce41160699435dca31b02cf2d76215a09a9a12b57a727afcc22` | 11062 | `a4cabba1` | historical C1 |
| `poc.2` | `8fbe7bf879bc16739b35a109186803029a483fab3284d5435ea81269a3d26484` | 11084 | `a4cabba1` | historical C2 |
| `poc.3` | `6f43d3e9702f72bf3871b6930ad14a2d68edc6cddf8b7a0d4a2da39927e24445` | 16914 | `c2d8bc36` | retained history |
| `poc.4` | `fe601eeaa9c3b38a5e0fa46eaff64a531c6a6bf750ae99b63cfc06edb450147d` | 18130 | `c2d8bc36` | retained history |
| `poc.5` | `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2` | 17827 | `8c59323` | **Q-PKG C1 successor** |
| `poc.6` | `8ad22bc68619eb711fdd3243d5391d3ada1857dcf7b29423b998ba6b3470ad38` | 17970 | `8c59323` | **Q-PKG C2 successor** |

Provenance: `provenance/provenance-qpkg-c1.json`, `provenance-qpkg-c2.json` (source/tree/overlay
hashes, toolchain, manifest hash, packed files, `yaml@2.9.1`).

---

## 3. Exact packed and installed inventories

- Packed inventories: `closeout/packed-inventory-poc5.tsv`, `packed-inventory-poc6.tsv`.
- Installed inventories: `closeout/installed-inventory-qpkg-c1.tsv`, `installed-inventory-qpkg-c2.tsv`.
- The harness compares the full installed file inventory and every file hash against the tarball;
  unexpected extra files fail, missing entries fail, and extraction/inventory errors fail.
- npm and pnpm installed contents match the locked tarballs; `realpath` is outside the source tree.

---

## 4. Q-PKG C2 overlay diff

Q-PKG C2 is derived only from Q-PKG C1 plus the declared four-file overlay:

| File | Status |
|---|---|
| `package.json` | CHANGED (version/description) |
| `src/config.d.ts` | CHANGED (`feeds.maxItems`, `deprecations`) |
| `src/config.js` | CHANGED (`feeds.maxItems` + deprecated `feeds.limit` alias) |
| `src/respond.js` | CHANGED (`config.feeds.maxItems`) |

The packed file inventory is identical between Q-PKG C1 and C2; every other file is byte-identical.
Obsolete `src/routes/atom.js`/`src/routes/rss.js` overlays were removed. Evidence:
`closeout/overlay-diff-qpkg-c2.tsv`, `logs/qpkg-c2-file-inventory.diff`.

---

## 5. Verification results

| Gate | Result |
|---|---|
| Q-PKG C1 | **PASS (176 checks)** — `verification/qpkg-c1-assertions.tsv` |
| Q-PKG C2 | **PASS (62 checks)** — `verification/qpkg-c2-assertions.tsv` |
| Harness self-tests (14) | failure→1; missing/unreadable/grep error→3; missing/empty/omitted lock→1; extra installed entry→1; extraction failure→1; both inventories missing→1; missing vs empty→1; injected inventory failure→1; injected hash failure→1; installed hash producer failure→1 |
| npm packed consumer | exact tarball, no source substitution, exact inventory and byte parity |
| pnpm packed consumer | pnpm 10.34.9, no source substitution, path + content parity |
| Installed CLI | `0.0.0-poc.5`/`0.0.0-poc.6`; `validate --json` → `ok:true` |
| Upgrade/rollback | Q-PKG C1→C2 and C2→C1; user content/config/assets unchanged; only manifests/lockfiles change |
| Determinism | fixed build instant → byte-identical builds |
| Secret boundary | value sentinel absent from `dist`; positive control detects it; config error does not echo the value |
| Custom roots | valid custom-root build; legacy page/post fail closed; escaping and symlinked roots rejected |
| Dates | invalid calendar/leap-year/explicit timestamps rejected; DST cases pass; exclusive next-local-day expiry |

---

## 6. Readiness

`closeout/readiness.tsv`:

| Record | State |
|---|---|
| Q-FIXTURE | ACCEPTED/FROZEN at `0e108359` |
| Q-PKG C1 historical (`poc.1`/`poc.3`) | RETAINED HISTORY; not qualified downstream |
| Q-PKG C1 successor (`poc.5`) | READY (candidate artifact only); not SP-01 acceptance |
| Q-PKG C2 successor (`poc.6`) | READY for SP-08 only; does not block C1 experiments |
| Q-SP | NOT EXECUTED |
| SP-01..SP-12 | NOT EXECUTED |
| C3 | NOT EXECUTED; separate AUTH-06 experiment |
| SP-09 minimum navigation | Does not depend on C3 |
| AUTH-05 | Not executed; actual prerequisites remain |
| AUTH-07 | DEFERRED |
| AUTH-08 | Not present in candidate bytes |
| Gate B / SPEC / Release | NOT AUTHORIZED |

---

## 7. Remaining SP gaps (carried, not reopened)

Generated JSON Schema/editor schema, thin starter/init, robots.txt, dev preview, rename/move
continuity beyond slug edit, attachments/albums, incremental build/stale cleanup, Pagefind/client
router, and a11y/performance measurement remain SP gaps. ICR-OD-05/08/10 remain open. No Q-SP
execution or scanner integration is claimed.

---

## 8. Commit and stop

- Correction source commit: `8c593235df6ea3fa20c339c99901943fed59fb27`.
- Delivery commit and remote branch SHA: reported in the delivery reply after the push.
- Full changed-path inventory: `closeout/changed-paths.tsv`.
- **STOP at CANDIDATE_ARTIFACTS_CLOSEOUT_REVIEW_READY.**
