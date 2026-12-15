**REVISION_REQUIRED**

- `wp-l5-r8-contract-delta-v1.6.md:3,15` does not expressly lift R8 delta v1.2 §2’s additive-only workflow restriction or authorize replacing only the superseded `R8_COMPARE` invocation and its redundant rebuild. The existing restriction still forbids that replacement, so the proposed one-build path cannot be implemented as written.
- `wp-l5-r9-contract-delta-v1.3.md` and `wp-l5-dep-compat-contract-delta-v3.1.md` otherwise align with revision 2 and the active contract chain.

**Binding**
- Revision 2 design: `1952c6efddd1dbc30d0831d3bff72b49ba32fc90d8585e7a58694676abf4ac2a`.
- Current drafts: R8 v1.6 `586cd61745a45b05fe34c3318861f04469ed1acfb70a590e41940bed0c36cd6c`; R9 v1.3 `8af9b4e6faaf2d77b40ae6ac06c416b333b6ca382584cac5acc43b51a2b1d34c`; DEP-COMPAT v3.1 `d7a793ed98c8528dcac73e54f3af14cdd5b919fdbf3c47a5d2153e054b17dd80`.
- The cited immediate-predecessor digests match: R8 v1.5 `301a35…`, R9 v1.2 `232bba…`, DEP-COMPAT v3 `d271e9…`. R8 also relies on R8 v1.4 and delta v1.2, and R9 on the base contract and v1.1, so activation must bind those additional exact bytes.

**Scope**
Read-only review of the three drafts against revision 2, activation records, and governing clauses. No activation, implementation, protection operation, dispatch, or gate verdict.
