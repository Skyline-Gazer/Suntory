# Erratum E-R2-002 — Uniform Locale-qualified Feed URN (BLK-02=A)

- **Schema**: `suntory.errata.feed-urn/v1`
- **Version**: 1.0 (2026-12-03)
- **Authority**: GH #15 comment 7332868258 (C66, BLK-02=A accepted), executed under L1 W0 bootstrap GH #15 comment 7350373665
- **Supersedes**: `identity-model.tsv` `guid` row option-B form `urn:post:<declaredId|contentKey>` (blob 461b106b...@40b52ec3) and its locale-scoped ambiguity
- **Non-overwriting**: no frozen branch, fixture, or historical result is modified. This erratum is additive and versioned; superseded forms are retained as history.

## 1. Grammar

```
urn:post:<declaredId>:<locale>
```

`declaredId` is the explicit frontmatter `id`. `locale` is the canonical BCP-47
lowercase locale. The URN applies **uniformly to all locales including the
default locale** — no default-locale exception, no unqualified form.

## 2. declaredId rules (fail-closed)

1. **Missing declaredId fails closed** (exit 2, OUT-0342 family). An entry
   without explicit frontmatter `id` MUST NOT silently fall back to
   contentKey, slug, URL, or path identity. The fallback redefinition in the
   superseded `urn:post:<declaredId|contentKey>` form is retired. No fallback
   identity is redefined by this erratum.
2. **Unescaped `:` inside declaredId fails closed** (exit 3). `:` is the URN
   component separator; it MUST appear only as `%3A` inside declaredId.
3. `%` in declaredId is valid only as a complete RFC 8141 pct-encoding pair;
   other characters outside the RFC 8141 NSS-safe set
   (`A-Za-z0-9._~!$&'()*+,;=@-`) MUST be pct-encoded (exit 3).
4. declaredId is compared byte-exact after decoding; no case folding.

## 3. Locale rules

Canonical BCP-47 **lowercase** normalization: language lowercase, script
lowercase, region lowercase (e.g. `zh-CN` → `zh-cn`, `en-US` → `en-us`, `ja`
stays `ja`). The empty locale is invalid (exit 4). A non-canonical locale
string is invalid (exit 4); validators MUST NOT guess or coerce.

## 4. Encoding (RFC 8141)

The URN string is RFC 8141-conformant: the scheme is `urn`, NID `post`, NSS
`<declaredId>:<locale>`. Only declaredId and locale appear in the NSS; both
are validated fail-closed as above. There is no r-/q-/f-component in this
contract; validators reject URNs carrying them (grammar mismatch, exit 1).

## 5. Collision semantics

- Two entries with the same declaredId in the same locale → fatal
  (OUT-0342/OUT-0414 family), naming both source file paths (exit 5).
- Two entries whose normalized URNs collide (e.g. one declared `a` vs one
  declared `a` after normalization) → fatal, naming both paths (exit 5).
- Same declaredId across different locales is legal (locale-qualified
  identity); only real translation pairs join a translation cluster.

## 6. Rename / move invariance

The URN contains no path, slug, or URL component. File rename, file move,
and slug changes within a locale do not change the URN. Moving content
between locale roots changes the locale segment — that is an identity
migration: readers see a new GUID, the change MUST be recorded explicitly,
and no aliasing of the old URN is claimed.

## 7. Migration semantics

Migration is non-overwriting: see `qfixture-migration-mapping.tsv`
(E-R2-006). Frozen Q-FIXTURE data and historical Round 1 results are
retained unchanged; the uniform URN applies to candidate re-execution only.

## 8. Machine-readable validator

`scripts/validate-feed-urn.mjs` implements this erratum (exit codes 0/1/2/3/4/5
documented in-file). Its self-test (`--selftest`) covers every fail-closed
rule above and must exit 0. Toolchain consumers (B2-W0-TOOLCHAIN feed
assertion helper, B2-W1-TAX-ID-LEGACY identity generator) align to this
grammar per DAG prerequisite `non_blocking_schema_alignment`.
