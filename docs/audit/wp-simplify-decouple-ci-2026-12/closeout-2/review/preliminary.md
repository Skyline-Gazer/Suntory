# #154 Generation 8 pre-matrix independent QA

**Reviewer.** Averroes  
**Routing.** `group/free-deepseek` only. No routing failure occurred.  
**Scope.** Read-only pre-matrix QA. No repository edits, cleanup, tests, builds, I4E replay, implementation, or activation were performed.

## Reviewed identities

| Input | SHA-256 |
|---|---|
| Active DEP-COMPAT v3 contract | `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64` |
| OpenSpec `design.md` | `d7b03d806629e5ab4ebf233eafea46647ce77c8d38672f6380e01dcc35b3c324` |
| `/tmp/s154-final-contract/clarification.md` | `fda6e06097a9c580e36f3446e9af46212558de5184fb886bae55f01479afec04` |
| `/tmp/s154-final-contract/draft-wording.md` | `ad3c3ff4df4a3d76af63fc5daca924e97dd868b3990134f66724e273767c5963` |
| `/tmp/s154-final-contract/report.md` | `9381c116d75c2a041521bc6206c8365647c9fc7cc66051db1e5df8fef24eda58` |

The clarification bundle manifest verifies.

## P-06 wording assessment

Active DEP-COMPAT v3 §2.3 and P-06 at `docs/wp-l5-dep-compat-contract-v3.md:171-184,345-347` make `peer` a necessary element. They prohibit a theme-attributable `invalid`, `missing`, or `extraneous` **peer** diagnostic. P-08 applies only to diagnostics not attributable to the theme. The returned original v3.2 exception is not active and must not be revived.

OpenSpec `design.md:103` currently says `Reject theme invalid/missing/extraneous and classify every other diagnostic.` This is not an exact restatement of active v3. It omits both `peer` and `attributable to the theme's declarations`, while its broad rejection of every theme extraneous record is stricter than P-06. That broader sentence rejects the six observed records, but it conflates the P-06 and P-08 boundaries.

`clarification.md` §§1 and 3 correctly identifies the unresolved lexical question. It also preserves theme attribution and excludes P-08 as a route for the six records. However, retaining both readings does not establish whether the records trigger P-06. The statement that neither reading authorizes acceptance supplies a fail-closed hold, but it does not assign the class to a contract predicate. As normative text, that is ambiguous and longer than necessary. The ambiguity discussion belongs in rationale. The prospective rule should state the required disposition directly.

### Recommended minimum OpenSpec wording

For `openspec/changes/simplify-decouple-ci/design.md:103`, retain the active contract boundary and the fail-closed result without naming current packages or versions:

> Reject every `invalid`, `missing`, or `extraneous` peer diagnostic attributable to the theme's declarations (P-06). Explicitly classify and evidence only diagnostics not attributable to the theme (P-08). A root `extraneous` record hoisted from an optional dependency of a theme-declared transitive package remains theme-attributable. It may not be classified under P-08 and blocks acceptance when its P-06 classification is unresolved.

This wording is candidate-agnostic and preserves active P-06. If the Owner intends the class to fail P-06 expressly rather than block as unresolved, the operative rule requires a versioned contract delta with separate approval and activation. A minimal addition would define a consumer-root `extraneous` record as a P-06 peer diagnostic only when complete graph-path proof shows it was hoisted from an optional dependency of a package declared directly or transitively by the theme. Unknown or unproved status would remain fail closed. No waiver or `PASS_WITH_LIMITATIONS` route should be added.

## Exact P-06 and adjacent evidence gaps

1. The current captured graph is bound to `300b08f147da1848eef3e969a14713360a092f17`, not to a final post-matrix candidate. The six npm root `extraneous` records remain theme-attributable. The pnpm graph is clean. The route and R9 test changes do not remove those npm records because they do not alter the dependency graph.
2. `clarification.md` §4 requires raw graph and lockfile inputs plus a machine check recomputing exact names, versions, managers, root and nested paths, complete theme-graph paths, flags, peer status, optional and bundled metadata, nested-copy presence and range satisfaction, and absence of overrides or filtering. The §6 table is expressly illustrative and is not accepted candidate-bound proof.
3. The current P-07 evidence is partial. `/tmp/s154-final-contract/report.md:92` records a missing sanitized npm environment snapshot and no separate machine-verifiable pnpm peer-range result.
4. P-08 is partial. The six records cannot enter P-08. Independent review still needs the complete no-filter inventory confirming that no other non-theme diagnostics exist.
5. A fresh final-candidate strict npm and pnpm install plus graph run is required after the candidate is committed. A machine check must fail on an added, missing, renamed, version-changed, path-changed, or newly peer-flagged record.
6. P-13 through P-16 retain their separate evidence gaps. The captured evidence set does not contain the candidate-bound failing compatibility run, four distinct failure demonstrations, CI invocation and removal proof, or NC-1 through NC-3 with independent restoration. These gaps are adjacent to P-06 governance even though they are separate predicates.
7. The pnpm packed-consumer runtime failure remains a P-10 through P-12 blocker until the proposed route fix is actually packaged and the full matrix succeeds. It is not evidence that resolves the six npm root records.

## I4E reuse preconditions

The observed potential product change replaces the static `takumi-js/response` import in `src/pages/og/[...slug].ts` with the existing `requireFromTheme()` call inside `GET`. The R9 test change is test-only and checks generated starter OG PNGs at both bases for npm and pnpm. Neither path is part of attachment publication, but the route change modifies shipped product bytes and the packed artifact.

Full reuse of the historical I4E PASS is not available. I4E §6 A4 at `docs/wp-l5-i4e-contract.md:195` says historical PASS verdicts are not inherited, and `design.md:98` says never to apply a historical verdict to changed inputs. Limited evidence reuse is possible only under all of these preconditions:

1. The final commit and tree are fixed, and the complete candidate delta against `300b08f` contains only the stated OG route change and R9 test change. The additional dirty files currently present in the worktree must be excluded or separately included and assessed.
2. The diff proves no change to `src/lib/attachment-containment.ts`, `src/integration/attachment-publisher.ts`, locale or route helpers, configuration, manifests, lockfiles, dependencies, I4E tests, or I4E evidence.
3. Independent source analysis proves that the route change only changes how the existing `takumi-js/response` dependency is resolved inside `GET`. It must not alter attachment publication, locale selection, base-path semantics, or any I4E fixture input.
4. The new candidate has a fresh genuine pack and exact tarball identity. The historical `300b08f` tarball cannot stand in for changed packed bytes.
5. Every I4E predicate that consumes packed bytes, real build output, an installed consumer, or candidate-bound files has fresh current-candidate evidence. A green generic R9 starter-OG assertion does not cover the I4E fixture matrix, non-English default, nested attachments, collisions, or packed attachment outputs.
6. Pure I4E probes whose source, fixture, dependency, and input hashes are byte-identical may be reused only through an explicit candidate-rebinding map. Their historical verdict is not inherited. All prior `300b08f` evidence remains preserved unchanged.

Until these conditions and the final matrix are independently checked, the proposed route change is not sufficient to claim full I4E reuse. Fresh I4E-specific candidate-bound build or packed-consumer evidence remains the minimum safe route where equivalence cannot be proven for every affected predicate.
