# McClintock · assessment before final positive QA

## Prospective P-15 prerequisite assessment

**Status: implementation evidence is substantial, but the activation boundary is not yet complete.**

The existing `P-15` finding remains **FAIL** for `03ed25f0`, and Task 5.2 remains **OPEN**. This assessment supplies no activation, acceptance, cutover or lifecycle credit. The authorized implementation is a prospective correction on successor `9504182b`.

### Verified candidate and controls

- Exact amendment digest verified. `p15-03ed/p15-delta.md` is `372f986617253a4d4990a468e152c3edbbf80dad828950feb36d6d760f3c4eab`.
- Active basis remains DEP-COMPAT v3 at `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64` with activation record `975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8`. No P-15 activation record exists.
- Assigned worktree is clean at candidate `9504182b9da48af1dc2c553d15bc5cde9aef4677`, tree `1a26702669da7ea427a3d9c11d9a1e0131318104`, with parent `03ed25f0d1d728abcc95a7a42796adc02ae2e185`.
- The execution-ready binding supports the isolated assignment and Node 24 environment, but its recorded WP head is still `03ed25f0`. It does not itself bind `9504182b`.
- Positive CI run `49956288143`, PR #169, succeeded on exact head tree `1a267026…`. The PR merge `5c66a481c1911d9c629cbc82b0299e1bd7542db6` has the same tree and parents `b6eec480…` and `9504182b…`, so candidate credit is valid for the PR-head tree-shadow case.
- The actual DEP-COMPAT process exited 0 with 11 planned and passing assertions, including nine mandatory assertions and strict npm and pnpm consumers. The retained proof is `proof.json` SHA-256 `1b058c1b19bbd49068058acff2062e01794dd1206f4278e3a47c08e1e2bc9dfc`. Its retrieval bundle decodes from 25 sequential log chunks and matches `proof.json.gz` SHA-256 `1618907deae7e4be001eeb9c9852b88e96e6916038d33060acc0005f61e3e172`.
- Every one of the 18 artifact hashes in the proof matches the exact Git tree. The replacement preflight/verifier binds run, attempt, job, workflow, checked-out tree, execution commit/tree, Node and manager versions, inputs, environment and proof nonce.
- Three candidate-derived negative controls failed with their intended diagnostics. Bypass `c5984c7c…` failed with `P15_GUARD_BYPASSED`. Invocation removal `fe2962f9…` failed with `P15_INVOCATION_MISSING`. Guard removal `4bd58fa5…` failed with `P15_GUARD_MISSING`. Each is a direct child of `9504182b`.

### Fresh graph scope

No cross-graph qualification credit is supportable.

- The prior `gen8-03ed-final2` eight-cell, 105-check matrix remains bound only to its captured npm lock `c06edaa0…`, npm graph `146727e5…`, pnpm lock `ac3e33a5…` and pnpm graph `70370aba…`.
- Fresh CI proof graphs are different. npm uses lock `6cd69b2c…` and graph `9b815fc0…`, with `sanitize-html@2.19.0`, `launder@1.7.3` and `sax@1.8.1` replacing older resolved versions. pnpm uses lock `ed3a0b01…` and graph `ed049560…`, with changed Babel and `sax` versions.
- Therefore `equivalence.json` cannot support its “unchanged manager graphs” premise. It may support tarball identity, but not graph equality or inherited packed-consumer results.
- The positive CI proof directly binds both fresh graphs to actual strict npm and pnpm executions. That evidence supports only the predicates those executions actually exercise. It is not a new eight-cell matrix and provides no `en`/`zh-cn` matrix result or integrated-revision credit.

### Remaining activation boundary

The implementation appears mechanically aligned with the prospective P-15 obligations, subject to completion of independent QA. Activation still requires this exact tuple to be bound by an Owner-approved activation record:

- Base contract `docs/wp-l5-dep-compat-contract-v3.md` at `d271e92d…` and existing activation at `975c311e…`.
- Prospective amendment `p15-03ed/p15-delta.md` at `372f9866…`.
- Candidate commit `9504182b…`, tree `1a267026…`, and the five authoritative file digests. These are workflow `1c9959a8…`, verifier `680e6db5…`, verifier tests `78176394…`, reporter `6cd7e86c…` and compatibility test `77222d75…`.
- Positive run `49956288143`, job `153980169047`, merge identity `5c66a481…`, proof `1b058c1b…` and retrieval bundle `1618907d…`.
- Negative control commits and failed runs `49956526620`, `49956546447` and `49956563756`.
- Fresh graph bindings for npm and pnpm above. Any broader qualification claim must either match these graphs or remain unclaimed.
- Independent operation QA and implementation review of these exact bytes, followed by a new activation-record file and digest. That record is currently absent, and the final implementation evidence is not yet consolidated into the published `p15-03ed` manifest.

### Limitations

The verifier and workflow are candidate-controlled. They cannot prevent coordinated replacement of both policy and verifier. The `L5_BASELINE` value `4b951937…` is an ancestor commit, but its runtime trust comes from review and protected integration, not from the candidate supplying it. Future policy changes must trigger fresh independent review rather than inherit this proof.

Separate integrated-revision evidence remains absent and future. It cannot be supplied before authorized integration, so State-2 readiness and final acceptance remain out of scope.

**Gate Owner conclusion:** no activation or prospective P-15 PASS is issued. The minimum remaining step, if independent QA accepts these exact bytes without change, is an Owner-approved activation record binding the tuple above. Any byte change requires renewed independent review and a new candidate identity.
