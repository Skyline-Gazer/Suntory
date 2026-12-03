# Erratum E-R2-002 — Uniform Locale-qualified Feed URN (BLK-02=A)

- **Schema**: `suntory.errata.feed-urn/v1.1`
- **Version**: 1.1 (2026-12-03, Epoch 2 rework of the Frozen Contract Pack; supersedes v1.0 of `attempt/b2-w0-errata/e1764728000-0076a2d5`, preserved read-only)
- **Authority**: GH #15 comment 7332868258 (C66, BLK-02=A accepted), executed under L1 W0 bootstrap GH #15 comment 7350373665
- **Supersedes**: `identity-model.tsv` `guid` row option-B form `urn:post:<declaredId|contentKey>` (blob 461b106b...@40b52ec3) and its locale-scoped ambiguity; v1.0 of this erratum (pct-encoding strictness and invariance clauses completed in v1.1)
- **Non-overwriting**: no frozen branch, fixture, or historical result is modified. This erratum is additive and versioned; superseded forms are retained as history.

## 1. Grammar

```
urn:post:<declaredId>:<locale>
```

`declaredId` is the explicit frontmatter `id`. `locale` is the canonical BCP-47
lowercase locale of the entry's content locale. The URN applies **uniformly to
all locales including the default locale** — no default-locale exception, no
unqualified form. Scope: collection feed entries only (RSS item GUID, Atom
entry id); non-feed surfaces (diagnostics fixtures, symlinked/README files)
have no URN expectation.

## 2. declaredId rules (fail-closed)

1. **Missing declaredId fails closed** (exit 2, OUT-0342 family). An entry
   without explicit frontmatter `id` MUST NOT silently fall back to
   contentKey, slug, URL, or path identity. The fallback redefinition in the
   superseded `urn:post:<declaredId|contentKey>` form (poc.5
   `identity.js:52` at `921d3ec1`) is retired. No fallback identity is
   redefined by this erratum. Adjudication for the frozen Q-FIXTURE sites
   exercising the legacy fallback: `qfixture-migration-mapping.tsv`
   MIG-005/MIG-006.
2. **Unescaped `:` inside declaredId fails closed** (exit 3). `:` is the URN
   component separator; it MUST appear only pct-encoded inside declaredId.
3. `%` in declaredId is valid only as a complete RFC 8141 pct-encoding pair;
   other characters outside the RFC 8141 NSS-safe set
   (`A-Za-z0-9._~!$&'()*+,;=@-`) MUST be pct-encoded (exit 3).
4. **Canonical emitted form**: pct-encoding hex digits MUST be UPPERCASE
   (RFC 8141 canonical form). Raw input with lowercase hex is normalized to
   uppercase by the raw-input builder; the strict emitted-URN validator
   rejects lowercase pct-encoding (exit 3).
5. **Identity comparison is byte-exact AFTER pct-decoding**: the collision
   key is the decoded `(declaredId, canonical locale)` pair. Percent-encoding
   must never be used to smuggle distinct identities: `a%3Ab` and `a%3ab`
   decode to the same declaredId and collide; `hello` and `%68ello` decode to
   the same declaredId and collide. declaredId itself is compared
   byte-exact after decoding; no case folding.

## 3. Locale rules

Canonical BCP-47 **lowercase** normalization: language lowercase, script
lowercase, region lowercase (e.g. `zh-CN` → `zh-cn`, `en-US` → `en-us`, `ja`
stays `ja`). Raw-input builders normalize (then emit) the lowercase form;
the strict emitted-URN validator REJECTS any non-canonical locale — including
an uppercase locale such as `zh-CN` in an already-emitted URN — without
coercion (exit 4). The empty locale is invalid (exit 4).

## 4. Encoding (RFC 8141)

The URN string is RFC 8141-conformant: the scheme is `urn`, NID `post`, NSS
`<declaredId>:<locale>`. Only declaredId and locale appear in the NSS; both
are validated fail-closed as above. There is no r-/q-/f-component in this
contract; validators reject URNs carrying them (grammar mismatch, exit 1).

## 5. Collision semantics

- Two entries with the same declaredId in the same locale → fatal
  (OUT-0342/OUT-0414 family), naming both source file paths (exit 5).
- Two entries whose DECODED identity keys collide (same decoded declaredId
  and normalized locale, including pct-encoding variants per §2.5) → fatal,
  naming both paths (exit 5).
- Same declaredId across different locales is legal (locale-qualified
  identity); only real translation pairs join a translation cluster.

## 6. Rename / move / configuration invariance

The URN contains no path, slug, URL, domain, or site component:

- **Rename/move**: file rename, file move, and slug changes within a locale
  do not change the URN (OUT-0412/OUT-0421 continuity preserved).
- **defaultLocale reconfiguration**: the locale segment is the entry's
  actual content locale, not the site's default-locale setting. Changing
  `locales.default` in site configuration does not change any entry's URN;
  no qualified/unqualified switchover occurs.
- **Site / domain / base-URL change**: moving the site to another domain,
  changing `site` or `base` configuration does not change any URN (legacy
  URL-GUID continuity OUT-0389 resolves to the URN, independent of URL).
- Moving content between locale roots changes the locale segment — that is
  an identity migration: readers see a new GUID, the change MUST be recorded
  explicitly, and no aliasing of the old URN is claimed.

## 7. Migration semantics

Migration is non-overwriting: see `qfixture-migration-mapping.tsv`
(E-R2-006, rules MIG-001..MIG-009). Frozen Q-FIXTURE data and historical
Round 1 results are retained unchanged; the uniform URN applies to candidate
re-execution only. The mapping explicitly adjudicates the 4 frozen positive
Q-FIXTURE sites that carry posts without frontmatter `id`
(`base-blog`/`multi-en-ja`/`multi-default-ja` `content/en/posts/feed-fallback.md`,
`trans-v3/content/posts/epsilon.md`): candidate builds of those sites EXPECT
the fail-closed diagnostic (exit 2), so W1/W4 expectation tables derive from
the mapping, never from the frozen outcome rows.

## 8. Machine-readable validator

`scripts/validate-feed-urn.mjs` implements this erratum with two strictness
tiers — `buildUrn` (raw-input normalization) and `validateUrn` (strict
emitted-URN validation) — and deterministic exit codes 0/1/2/3/4/5 (in-file;
`--entryfile` exits with the highest fail-closed code among its errors).
Its self-test (`--selftest`, 28 cases) covers every fail-closed rule above,
including pct-encoding collisions, and must exit 0. The module is import-safe
(main-module guard) for toolchain reuse by B2-W0-TOOLCHAIN and
B2-W1-TAX-ID-LEGACY per DAG prerequisite `non_blocking_schema_alignment`.
