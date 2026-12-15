# WP-L5-DEP-COMPAT — contract, revision 3

**Status: `REVISION_REQUIRED` — awaiting Project Owner approval of this revision. Not in force.**

Approval binds this file's digest. Editing any byte, including this line, produces a different
document that has not been approved. Activation is recorded separately, exactly as
`docs/contract-activation-2026-12-14.md` did for the R8 v1.4 and R9 v1.2 amendments. Revisions 1 and 2 are superseded by this file and are not in force; both remain on disk unmodified as
reviewed historical material. Revision 1: `dispatch/wp-l5-dep-compat-contract-proposal.md`, sha256
`b8cc7b2432df18c778bf359c4b00cab052907e124f7deaad86caacced3798472`. Revision 2:
`dispatch/wp-l5-dep-compat-contract-v2.md`, sha256
`dd3c7d0279264f50b41f56d96607edb60b0fccc56ac3b1a0677b4eaf5f1d00ef`. Revision 3 changes exactly three
clauses and no predicate in substance; the delta is recorded in
`dispatch/wp-l5-dep-compat-contract-v3-delta.md`.

| Item | Value |
|---|---|
| Work package | `WP-L5-DEP-COMPAT` |
| Acceptance gate | `GATE-L5-DEP-COMPAT` |
| Independent review | `REV-L5-DEP-COMPAT` |
| Mapping | 1:1:1 — one work package, one gate, one review. No additional WP, gate, or integration gate. |
| Origin | Owner decision "R9 Remediation, Storage Containment and Dependency Compatibility", §6 (2026-12-14) |
| Revision authority | Owner decision "WP-L5-DEP-COMPAT Contract Review", disposition `REVISION_REQUIRED` (2026-12-14) |
| Implementation baseline | commit `7f0c05b142bed4d1f81ee13397d99885981bfbe3`, tree `e179712adafa26f922f32389d0afdabdb10ca073` |
| Baseline rule | The baseline above is recorded at revision time. The Contractor re-verifies `canonical/dev` and records the actual implementation baseline at dispatch; if `dev` has moved, the new commit and tree are recorded and this clause's predicates are evaluated against that recorded baseline, not against `7f0c05b1`. |

## 1. The defect this contract exists to correct

The shipped theme declares an **exact** `astro` pin and **caret** ranges on the Astro integrations
that peer-depend on it. A fresh consumer therefore resolves an integration that requires a newer
`astro` than the package pins, and a newer `@astrojs/markdown-satteri` than the package declares.

Measured, not inferred. Declarations at `dev` `7f0c05b1`:

```json
"astro": "7.4.14",
"@astrojs/mdx": "^8.1.6",
"@astrojs/markdown-satteri": "^0.4.10",
"@astrojs/markdown-remark": "^7.3.10",
"@astrojs/svelte": "9.1.6",
"svelte": "^5.59.1"
```

`peerDependencies` is **not** empty. It declares six entries: `astro` `7.4.14` (exact),
`@astrojs/svelte` `9.1.6` (exact), `svelte` `^5.59.1`, and `sharp` `^0.35.6`,
`@astrojs/check` `^0.9.12`, `typescript` `^6.0.3`, the last three marked `optional: true` in
`peerDependenciesMeta`. `scripts/check-package-boundary.mjs` `assertPeerClassification` enforces
exactly that shape, so the peers are load-bearing and any correction must keep that assertion
satisfied. Revision 2 of this contract stated that the field was empty; that was wrong, and it is
corrected here.

What a clean npm consumer resolved from the packed tarball:

| Package | Resolved | Requires |
|---|---|---|
| `astro` | `7.4.14` | — |
| `@astrojs/mdx` | `8.2.0` | `astro ^7.5.0`, `@astrojs/markdown-satteri ^0.5.0`, `@astrojs/markdown-remark ^7.3.0` |
| `@astrojs/markdown-satteri` | `0.4.10` | — |

Note the divergence the defect turns on: the repository's own `pnpm-lock.yaml` resolves `@astrojs/mdx`
to `8.1.6`, which is why the repository's own install looks clean. The declared range `^8.1.6` admits
`8.2.0`, and a fresh consumer with no lockfile takes it. That divergence is why Outcome 1 requires the
whole admitted range rather than today's resolution.

The contradiction is therefore **inside the package's own manifest**, not merely between the package
and a consumer: the package tells a consumer to install `astro 7.4.14` while its own dependency range
admits an integration that peer-requires `astro ^7.5.0`.

**Two** peer requirements are unsatisfied, not one: `astro` and `@astrojs/markdown-satteri`. `npm ls
--all` exits 1 with `invalid: astro@7.4.14`. `@astrojs/mdx@8.1.6` would have been satisfied by the
current pins (`astro ^7.2.10`, `@astrojs/markdown-satteri ^0.4.0`); the caret range floated past it.

The builds succeed today, so this is **not** a `WP-L5-R9` predicate failure and must not be
retroactively classified as one. It is a defect in the released artifact: a consumer resolves a
combination the package does not support, and the gap widens with each `@astrojs/mdx` minor.

**Registry snapshot** observed while drafting, 2026-12-14: `astro` `7.5.0`, `7.5.1`;
`@astrojs/markdown-satteri` `0.5.0`. This is a point-in-time observation of one registry, recorded so
the Contractor's own observation can be compared against it. Per §3.3 it is **not** evidence about
any version not listed, and not evidence about any future resolution.

## 2. Scope

Bring the theme's dependency declarations into internal consistency so that every version combination
the manifest permits is one the package supports, and prove it from a packed artifact in clean npm and
pnpm consumers under strict peer enforcement.

Two implementation families exist. The Contractor must evaluate both on evidence before selecting one.
The contract does not prescribe which:

- **Family A — compatible pinning without upgrading the existing Astro baseline.** Keep
  `astro 7.4.14` and constrain the integrations to versions that declare compatibility with it (for
  example an exact or bounded `@astrojs/mdx`).
- **Family B — coordinated dependency upgrade.** Raise `astro` and the affected integrations
  (`@astrojs/mdx`, `@astrojs/markdown-satteri`, and any other declaration whose peer requirement moves)
  together, and verify the product still builds and renders identically.

Selection is made on actual compatibility evidence, regression results, dependency stability and
implementation scope — not on preference. Where both satisfy every predicate, prefer the one with the
smaller product-behaviour surface and state why.

Neither family may resolve only one of the two reported peer constraints. **The defect is not resolved
if `astro` or `@astrojs/markdown-satteri` remains incompatible.**

## 3. Declared compatibility — what "supported" means here

Three different things must be kept distinct throughout the work and in every report:

1. **Versions actually resolved during verification** — what a clean consumer installed at the
   candidate, as recorded from the package managers' own output.
2. **The complete ranges declared by the shipped manifest** — every version the declaration admits,
   including versions that today's resolution does not select.
3. **Versions not yet published** — outside the manifest's evidence. They are not tested, not proven,
   and may not be described as supported.

### 3.1 The manifest may not admit what the package does not support

A successful current resolution is **not** sufficient evidence that every version admitted by an
open-ended declaration is compatible. For each declaration whose resolved version participates in a
peer relationship, the candidate must satisfy one of:

- **(i) Exact pin.** The declaration names one version. Preferred during Pre-Alpha.
- **(ii) Bounded range with a stated invariant.** The declaration admits a range, and the contract
  requires an explicit, verifiable compatibility invariant: a written statement of which versions are
  supported and why, plus evidence that the whole admitted range satisfies it — either by exhaustive
  resolution of the range, or by a bound justified from the dependency's own published peer
  declarations.

An unbounded or caret range with neither (i) nor (ii) fails this clause. A finite registry snapshot, a
lockfile, or one successful installation is **not** proof of unrestricted future range compatibility
and may not be presented as such.

### 3.2 Prefer a small verified set

During Pre-Alpha, prefer a small, reproducible, verified dependency version set. Exact compatible pins
for the affected dependencies are acceptable and need no further justification. A broader supported
range requires the invariant in §3.1(ii) and is the exception, not the default.

### 3.3 No claim beyond the evidence

Do not claim that future unpublished versions have been tested or proven compatible. Do not describe a
range as supported on the strength of a snapshot, a lockfile, or a single install.

## 4. Required outcomes

All seven outcomes of revision 1 are retained. Each is restated with its mandatory predicates
numbered, so the Gate can evaluate them individually. Predicate identifiers are stable and are used by
§9 and by the Gate's verdict.

### Outcome 1 — Declared consistency

1.1 Every peer requirement of every declared dependency is satisfied by the version the manifest pins
or allows, **for every combination the manifest permits** — demonstrated by resolving the admitted
range, not only the version that happens to resolve today.

1.2 Each affected declaration satisfies §3.1 (exact pin, or bounded range with a stated invariant).

1.3 Both reported peer constraints — `astro` and `@astrojs/markdown-satteri` — are satisfied in the
selected implementation.

### Outcome 2 — Peer-clean consumers, npm and pnpm, under strict enforcement

2.1 From the packed tarball, in two isolated fresh consumer directories, `npm install <tarball>` and
`pnpm add <tarball>` succeed with **strict peer enforcement on**: `--strict-peer-deps` for npm,
`--strict-peer-dependencies` for pnpm. No `legacy-peer-deps`, no `--force`, no preinstall/postinstall
scripts, no consumer-specific patch.

2.2 Each strict install exits 0. A non-zero strict install does **not** evidence peer-cleanliness. If
its sole demonstrated cause is outside the theme's declaration graph, the run is recorded as a
classified, evidenced limitation and **escalated to the Owner**; the Gate may not waive it.

2.3 `npm ls --all` and `pnpm list --depth Infinity` each exit 0 with no `invalid`, `missing` or
`extraneous` peer diagnostic attributable to the theme's declarations. These commands are supporting
evidence, not the primary predicate: 2.1–2.2 are.

2.4 For **each** manager the following are preserved as raw evidence: the package manager's version
from `--version` run in the consumer directory; its effective configuration; the relevant environment
variables; the exact installation command and its exit status; the raw installation diagnostics
(stdout and stderr, not a summary); the complete resolved dependency graph; every peer-dependency
declaration together with the version actually resolved for it; and a machine-verifiable peer
compatibility result.

2.5 Dependency evidence is captured at a scope sufficient to identify **all** peer incompatibilities
attributable to the shipped theme. Any diagnostic in the tree that is not attributable to the theme is
explicitly classified and evidenced. Nothing is silently ignored.

2.6 Compatibility may not be manufactured: no configuration, resolver exception, dependency override,
warning suppression, forced installation, or consumer-side patch.

### Outcome 3 — Consumer builds

3.1 `astro build` succeeds at `/` and at `BASE_URL=/blog/` in both consumers, from the strict-enforced
install.

### Outcome 4 — MDX works, asserted on rendered output

4.1 A consumer page using MDX builds and produces the expected markup in `dist/`. The fixture
demonstrates all three of: frontmatter-dependent content actually rendered; an imported or otherwise
supported MDX component rendered; and a fenced code block rendered.

4.2 The assertion is on the rendered output, not on the build's exit code. A successful build without
verified rendered output is insufficient.

### Outcome 5 — Diagnostics that fail closed

5.1 A dependency-compatibility check exists that detects an unsatisfied peer requirement in the packed
artifact's resolution and fails.

5.2 The check fails closed on each of: an unsatisfied applicable peer constraint; missing or
unparseable compatibility evidence; prohibited resolver configuration (an override, resolution,
`pnpm.overrides`, `peerDependencyRules`, `legacy-peer-deps`, `strict-peer-dependencies=false`,
`--force`); and a failure to establish the invariant required by §3.1.

5.3 The check executes in the existing applicable CI workflow, through the existing
`run_package_tests` shape with an applicability guard. A change that removes, disables or breaks it
fails CI.

5.4 Negative controls demonstrate **actual detection**, not an assertion that the check is designed to
detect. After each negative control runs, the positive test environment is restored and its integrity
independently verified.

### Outcome 6 — No override, no suppression, no silent widening

6.1 The correction may not be reached by `overrides`, `resolutions`, `pnpm.overrides`,
`peerDependencyRules`, `.npmrc` `legacy-peer-deps` or `strict-peer-dependencies=false`, `--force`,
`--legacy-peer-deps`, or suppressing or filtering a peer warning.

6.2 The supported range may not be widened without evidence that the widened range is actually
supported (§3.1, §3.3).

6.3 Overrides, resolutions and suppressions **already present** in the tree at the recorded baseline
are pre-existing facts, not corrections made by this WP. Each must be enumerated with its file and
line, classified as pre-existing, and shown not to participate in any `astro`, `@astrojs/mdx` or
`@astrojs/markdown-satteri` peer resolution. A pre-existing entry that does participate in one of
those resolutions is a blocker and is escalated, not classified away. This WP may not add, rely on,
or remove such an entry. `pnpm-workspace.yaml` is outside the §5 write scope, so an override declared
there may be classified and reported but not changed; at the recorded baseline it declares
`overrides: katex: "^0.19.1"`, which `pnpm-lock.yaml` carries at line 184.

### Outcome 7 — No product regression

7.1 The existing suites stay green, and the R7, R8 and R9 behaviours are unchanged.

7.2 The applicable existing regression suites are reused, not replaced and not duplicated in a new
broad regression framework. At minimum: the package boundary and packed-artifact consumer tests; the
security and publication policy checks; root and non-root base-path builds; existing MDX and content
rendering coverage; and the other required CI suites.

7.3 If Family B is selected, the coordinated upgrade is demonstrated not to regress existing approved
product behaviour, by 7.1–7.2 executed at the candidate.

7.4 Any regression against a frozen existing requirement is resolved before acceptance. It may not be
carried as a limitation.

## 5. Write scope

Permitted: `package.json` (dependency, devDependency, peerDependency and `engines` declarations),
`pnpm-lock.yaml`, `scripts/` (the compatibility check, its fixtures and helpers),
`.github/workflows/build.yml` (additive test invocation only), and documentation under `docs/`
stating the supported version compatibility and its invariant where §3.1(ii) is used.

Forbidden: `src/**` product behaviour; suppressing or filtering a warning; adding an override or
resolution; changing the package version; `main`; `audit-and-analysis`; any other repository.

If the chosen implementation cannot meet Outcome 1 without a product change, **stop and report** —
that is a scope decision for the Owner, not a judgement call for the Contractor.

## 6. TDD, negative controls and evidence

RED where the behaviour is genuinely absent or wrong: the strict-install and peer-clean assertions must
fail at the recorded baseline, because the baseline genuinely resolves an unsatisfied peer. Show them
failing for the reason the correction fixes, and passing on the candidate. Do not manufacture RED for
already-correct behaviour.

Three negative controls, each demonstrated to fire:

- **NC-1** a deliberately incompatible dependency pair must fail the compatibility check;
- **NC-2** a manifest carrying an `overrides` or `resolutions` entry must be rejected by the check;
- **NC-3** a consumer tree with a suppressed peer diagnostic or weakened enforcement must be detected,
  not silently accepted.

After NC-1..NC-3 the positive environment is restored and its integrity independently verified
(Outcome 5.4).

Evidence required: the exact commands and outputs for both package managers including the strict
flags; both resolved graphs with counts and digests; the peer declarations and resolved versions for
both reported constraints; the peer diagnostics at baseline and at the candidate; the tarball listing
and digest; the build outputs for both base paths in both managers; the MDX render assertions; CI run
links; and the regression set.

### Machine rules

Every Suntory worktree shares one dependency tree through `node_modules -> ../mizuchi/node_modules`.

- Inside any Suntory worktree: never `npm install`, `npm ci`, `pnpm install`, `pnpm add`,
  `pnpm run <script>`, `pnpm <script>`, or `playwright test`. pnpm's verify-before-run relinks the
  shared tree; Playwright's webServer invokes pnpm.
- Inside a throwaway consumer directory the harness creates, the strict installs of Outcome 2 are the
  predicate and are required. A consumer's `node_modules` is never the shared one.
- `npm pack --ignore-scripts` is packaging and is allowed.
- `TMPDIR` points inside the Contractor's own workspace, never `/tmp`.
- Before reporting, at every depth,
  `find /home/ian/orca/workspaces/Suntory/mizuchi/node_modules -type l -lname '*<worktree>*'`
  must print nothing.

## 7. Capacity containment

Every real installation, build and regression execution is subject to the existing DevBox Capacity
Admission and storage containment requirements. This WP does not authorise additional storage
reclamation, shared-cache deletion, storage threshold reduction, installation-safeguard bypass,
infrastructure expenditure, or a paid service or model fallback. Use isolated task-local scratch space
and sequential execution where necessary. Insufficient capacity results in `BLOCKED_CAPACITY`, not an
installation bypass. Static investigation and contract preparation may continue without bypassing
these constraints.

## 8. R9 isolation and integration

8.1 This WP is independent of R9. It does not modify R9 historical revisions or replay product inputs,
change R9 frozen acceptance predicates, or replace R9 receipts or evidence. DEP-COMPAT artifacts are
never substituted for R9 candidate artifacts.

8.2 Static preparation may proceed independently of R9.

8.3 The implementation baseline commit and tree are recorded at dispatch (§0 table).

8.4 Where the R9 and DEP-COMPAT changes intersect, integration verification is performed on the actual
combined candidate before final Pre-Alpha closeout, reusing the existing acceptance structure. **No new
integration gate is created.** Existing R9 acceptance evidence is not assumed applicable to a
materially changed product tree without determining and verifying the affected predicates. If a
predicate affected by the combination is covered by neither acceptance, that is escalated to the
Owner.

## 9. Mandatory acceptance predicate inventory

Every predicate below is mandatory. A verdict of PASS requires each one evidenced, from logs, at the
recorded candidate. No predicate may be waived, and `PASS_WITH_LIMITATIONS` may not be used to carry
any of them except 2.2, whose escalation route is the Owner's and not the Gate's.

| ID | Predicate | Source | Evidence that must exist |
|---|---|---|---|
| P-01 | Every permitted combination's peer requirements are satisfied, resolved over the admitted range | 1.1 | resolution run over the admitted range; per-version peer check |
| P-02 | Each affected declaration is an exact pin or a bounded range with a stated invariant | 1.2, §3.1 | manifest diff; the written invariant where used |
| P-03 | Both `astro` and `@astrojs/markdown-satteri` peers satisfied | 1.3 | peer declarations and resolved versions for both |
| P-04 | Strict npm install from the packed tarball exits 0 | 2.1, 2.2 | command line with `--strict-peer-deps`, exit status, raw output |
| P-05 | Strict pnpm install from the packed tarball exits 0 | 2.1, 2.2 | command line with `--strict-peer-dependencies`, exit status, raw output |
| P-06 | No theme-attributable `invalid`/`missing`/`extraneous` peer diagnostic | 2.3 | `npm ls --all`, `pnpm list --depth Infinity`, both exits |
| P-07 | Full per-manager evidence set captured | 2.4 | PM version, effective config, env, command, exit, raw diagnostics, graph, peer decls + resolved versions, machine-verifiable result |
| P-08 | Non-theme diagnostics classified and evidenced | 2.5 | classification table |
| P-09 | No manufacturing of compatibility | 2.6, 6.1 | manifest/lockfile/workflow scan, reported contents |
| P-10 | `astro build` succeeds at `/` in both consumers | 3.1 | build command, exit, output inventory |
| P-11 | `astro build` succeeds at `BASE_URL=/blog/` in both consumers | 3.1 | build command, exit, output inventory |
| P-12 | MDX fixture renders frontmatter, component and fenced block | 4.1, 4.2 | rendered markup assertions from `dist/` |
| P-13 | Compatibility check exists and fails on an unsatisfied peer | 5.1 | check source, failing run |
| P-14 | Check fails closed on each of the four conditions | 5.2 | four demonstrated failures |
| P-15 | Check runs in existing CI and removal fails CI | 5.3 | workflow diff, CI run showing the check |
| P-16 | Three negative controls fire, environment restored and verified | 5.4, §6 | NC-1..NC-3 outputs; restoration verification |
| P-17 | No override, resolution, suppression or forced install is introduced by this WP or relied on to reach compatibility; every pre-existing one is enumerated, classified, and shown not to participate in an astro/mdx/satteri peer resolution | 6.1, 6.3 | full enumeration with file and line; per-entry classification; scan proving no new entry was added |
| P-18 | No unjustified range widening | 6.2, §3.1, §3.3 | declaration diff and its justification |
| P-19 | Existing suites green; R7/R8/R9 behaviours unchanged | 7.1 | regression run set |
| P-20 | Applicable existing suites reused, no new broad framework | 7.2 | suite list; diff showing reuse |
| P-21 | Family B (if selected) shown not to regress approved behaviour | 7.3 | regression run set at candidate |
| P-22 | No regression against a frozen requirement carried as a limitation | 7.4 | gate statement; regression set |
| P-23 | Write scope respected | §5 | `git diff --name-status` at the candidate |
| P-24 | Baseline recorded and re-verified at dispatch | §0, 8.3 | `git rev-parse` of the recorded baseline |
| P-25 | R9 evidence untouched; no substitution | 8.1 | R9 receipt digests unchanged; no DEP artifact in R9 evidence |
| P-26 | Capacity rules respected; peak free space recorded | §7 | `df -h /` readings before/after each install and build |

## 10. Gate criteria

An independent Gate Owner re-executes, at the exact candidate SHA, both strict consumer installs for
both package managers; verifies from the packed artifact that both resolutions are peer-clean and that
both reported peer constraints are satisfied; resolves the admitted range required by P-01; searches
the manifest, lockfile, workflow and any `.npmrc` for an override or suppression and reports exactly
what it found; verifies the MDX render from `dist/`; demonstrates the compatibility check firing on an
injected incompatibility and the other fail-closed conditions; confirms the three negative controls
fired and the environment was restored; checks scope against §5; and returns one verdict with
per-predicate evidence from §9 and no unexecuted mandatory predicate.

## 11. Acceptance

PASS only with P-01..P-26 each evidenced from logs, both package managers exercised under strict
enforcement, the three negative controls demonstrated to fire, no override or suppression present
anywhere in the manifest, lockfile or workflow, regressions green, and no unexecuted mandatory
predicate.

`REV-L5-DEP-COMPAT` independently reviews the Gate's verdict and evidence. A Gate conclusion that
`REV-L5-DEP-COMPAT` does not support leaves this work package open.

## 12. Release relationship

Verified unresolved dependency incompatibility blocks final Pre-Alpha release readiness. Resolving this
work package does not by itself authorise a merge to `main`, a version bump, a publication or a
deployment; those remain separate Owner decisions.
