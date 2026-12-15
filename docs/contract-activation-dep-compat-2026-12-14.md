# Contract activation record — WP-L5-DEP-COMPAT, Revision 3

Records the in-repository activation of the Owner-approved Revision 3 contract. This is not an acceptance verdict; no Gate PASS or implementation completion is claimed by this file alone.

| Item | Value |
|---|---|
| Owner decision | "WP-L5-DEP-COMPAT Revision 3" — Option 1, APPROVED SUBJECT TO IDENTITY AND DELTA VERIFICATION |
| Contract path | `docs/wp-l5-dep-compat-contract-v3.md` |
| Approved SHA-256 | `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64` |
| Approved length | 392 lines |
| Delta record (continuity) | `dispatch/wp-l5-dep-compat-contract-v3-delta.md` |
| Implementation baseline | commit `7f0c05b142bed4d1f81ee13397d99885981bfbe3`, tree `e179712adafa26f922f32389d0afdabdb10ca073` |
| Branch | `fix/wp-l5-dep-compat` |

## Byte identity

The committed contract file was copied from the approved dispatch bytes. After copying, SHA-256 was recomputed from `docs/wp-l5-dep-compat-contract-v3.md` on disk and matched the approved digest above. The header status line in the contract file is preserved verbatim from the approved bytes; this activation record carries the Owner's approval to implement against Revision 3.

## Owner P-17 enforcement duties (Phase 2)

The five duties recorded in `dispatch/wp-l5-dep-compat-activation-v3.md` §6 are binding on implementation and acceptance:

1. Complete enumeration of pre-existing overrides across applicable manifests, workspace configuration, lockfiles and package-manager configuration.
2. Per-entry classification supported by dependency-resolution evidence.
3. Evidence that retained overrides do not participate in `astro`, `@astrojs/mdx` or `@astrojs/markdown-satteri` peer resolution.
4. Evidence that this WP did not introduce, modify, replace, relocate or repurpose an override.
5. Evidence that compatibility does not depend on a pre-existing override.

Phase 1 static enumeration and Family A selection are in `dispatch/wp-l5-dep-compat-phase1-family-selection.md` on the continuity archive; Phase 2 installs and consumer graphs must complete duties 2–5.

## Phase status at repository activation

| Phase | Status at first commit of these docs |
|---|---|
| Phase 1 | Complete (Family A selected on evidence) |
| Phase 2 implementation | In progress on `fix/wp-l5-dep-compat` |

Capacity-gated install, pack, strict consumer, regression and merge evidence remain for Stage B after shared-machine admission.