# B2-W6B-REGRESSION-GATES — Binding Regression Evidence (`poc.9` / `poc.10`)

## Executive Verdict

- **Overall Verdict**: **PASS** (42/42 assertions PASS, 0 FAIL)
- **Security Gate Verdict**: **`SP-12-SECURITY-ACCEPTED`**
- **Inherited PASS Policy**: **0 inherited PASS** from `poc.7`/`poc.8` — every binding gate was empirically re-executed in `/tmp` against the frozen installed tarballs.

## Frozen Artifact Provenance

- Source Qualification Commit: `origin/qualification/r2-qpkg-poc9@3214be0fcd7aa41e45fd066c8ee174c625e1d622`
- `suntory-theme-0.0.0-poc.9.tgz`: `896ed2d009e50f25c33ca9bdc7b755914387d0804d1331c17ac9912d93fd8410` (49225 bytes, 46 files)
- `suntory-theme-0.0.0-poc.10.tgz`: `ae88f8e804b39ca39f93473d1bfc8d49623f26ce7f7fbaeaf54da92d66c1288e` (49383 bytes, 46 files)
- Toolchain: Node `v24.22.3`, npm `11.19.1`, pnpm `11.28.2`, `astro@7.4.13`, `pagefind@1.6.0`

## Gate Summary by Sub-Plan

| Sub-Plan | Passed | Failed | Total | Status |
| :--- | ---: | ---: | ---: | :--- |
| SP-01 | 4 | 0 | 4 | PASS |
| SP-02 | 8 | 0 | 8 | PASS |
| SP-03 | 4 | 0 | 4 | PASS |
| SP-04 | 5 | 0 | 5 | PASS |
| SP-05 | 2 | 0 | 2 | PASS |
| SP-06 | 4 | 0 | 4 | PASS |
| SP-07 | 2 | 0 | 2 | PASS |
| SP-08 | 4 | 0 | 4 | PASS |
| SP-10 | 3 | 0 | 3 | PASS |
| SP-12 | 6 | 0 | 6 | PASS |

## Detailed Empirical Results

### SP-01

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP01-TARBALL-INTEGRITY` | **PASS** | Frozen poc.9 & poc.10 SHA256 and byte sizes match | poc9=49225B (896ed2d009e5), poc10=49383B (ae88f8e804b3) |
| `SP01-G-P11-40` | **PASS** | G-P11-40: 46 files, README.md present, 0 lifecycle scripts (poc.9 & poc.10) | poc9_files=46, poc10_files=46, readme=true, lifecycle_scripts=0 |
| `SP01-SEC-R11-12` | **PASS** | SEC-R11-12: private:true, no publishConfig, 0 new deps beyond yaml | private=true/true, publishConfig=absent, deps=[yaml] |
| `SP01-OUT-0398` | **PASS** | OUT-0398: Pagefind opt-in & zero burden when off | omitted_pf=false, false_pf=false, true_pf=true |

### SP-02

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP02-SCHEMA-STRICT` | **PASS** | postSchema rejects unknown frontmatter key | exit=1 |
| `SP02-OUT-0342-MISSING` | **PASS** | OUT-0342: missing explicit id: fails closed | exit=1, code=FEED_DECLARED_ID_MISSING |
| `SP02-OUT-0342-COLLISION` | **PASS** | OUT-0342: explicit id: collision fails closed | exit=1, code=FEED_URN_COLLISION |
| `SP02-ICR-OD-05-PUBLISH` | **PASS** | ICR-OD-05 Option A leaf-bundle publish + private/draft 0B | exit=0, pubPublished=true, privZeroBytes=true, draftZeroBytes=true |
| `SP02-OUT-0368-TRAVERSAL` | **PASS** | OUT-0368: attachment path traversal rejected fail-closed | exit=1, rejected=ATTACHMENT_TRAVERSAL |
| `SP02-OUT-0369-ESCAPE` | **PASS** | OUT-0369: absolute/escape attachment path rejected fail-closed | exit=1, rejected=ATTACHMENT_ABSOLUTE |
| `SP02-OUT-0371-SYMLINK` | **PASS** | OUT-0371: escaping symlink attachment rejected fail-closed | exit=1 |
| `SP02-OUT-0373-MISSING` | **PASS** | OUT-0373: missing attachment file rejected fail-closed | exit=1 |

### SP-03

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP03-I18N-ROUTING` | **PASS** | Default en unprefixed + ja prefixed routes | enUnprefixed=true, jaPrefixed=true |
| `SP03-HREFLANG` | **PASS** | Reciprocal hreflang (en, ja, x-default) on bilingual posts | enRecip=true, jaRecip=true |
| `SP03-OUT-0354-0496-COUNTS` | **PASS** | OUT-0354/0496: Pagefind en=10, ja=6, 16/18 indexed, 2 data-pagefind-ignore excluded | en=10, ja=6, indexed=16/18, ignored=2 (posts/noindex/index.html,posts/unlisted/index.html) |
| `SP03-CJK-PAGEFIND` | **PASS** | CJK Pagefind index emits ja fragments & en fragments | en_fragments=10, ja_fragments=6 |

### SP-04

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP04-OUT-0347-FREE-TAG` | **PASS** | OUT-0347: implicit free-tag fallback generates tag route | exit=0, tagPageExists=true |
| `SP04-OUT-0350-EMPTY-TAG` | **PASS** | OUT-0350: empty tag excluded from locale with 0 posts | en_ja_only_absent=true, ja_ja_only_present=true |
| `SP04-OUT-0348-COLLISION` | **PASS** | OUT-0348: taxonomy slug collision fails closed | exit=1 |
| `SP04-OUT-0349-0344-RESERVED` | **PASS** | OUT-0349/0344: reserved segment (incl. index-export.json) fails closed | exit=1, index-export.json rejected |
| `SP04-OUT-0349-RESERVED-TAG` | **PASS** | OUT-0349: reserved taxonomy term slug rejected fail-closed | exit=1 |

### SP-05

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP05-OUT-0389-0408-0409` | **PASS** | RSS/Atom emit urn:post:<id>:<locale> & exclude non-feed entries | urnOk=true, excludesNonFeed=true |
| `SP05-OUT-0414-COLLISION` | **PASS** | OUT-0414: feed URN collision fails closed in build and CLI | buildExit=1, cliExit=2 |

### SP-06

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP06-LLMS-TXT` | **PASS** | llms.txt & llms-full.txt generated for en & ja, exclude non-public | enLen=423/471, jaLen=306/202 |
| `SP06-MD-MIRROR-STRIP` | **PASS** | Markdown mirror strips directives while keeping inner prose & fenced code | stripped=true |
| `SP06-OG-JSONLD` | **PASS** | OG/JSON-LD emitted on public posts, JSON-LD suppressed on noindex/unlisted | pubJsonLd=true, noindexSuppressed=true, unlistedSuppressed=true |
| `SP06-INDEX-EXPORT` | **PASS** | /index-export.json & /ja/index-export.json emit public entries only | enItems=3, jaItems=2 |

### SP-07

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP07-DETERMINISM` | **PASS** | Clean 2-run build determinism (L1/L2/L3 0 byte diffs on poc.9.tgz) | files=37, byteDiffs=0 |
| `SP07-ICR-OD-08-WARM-CACHE` | **PASS** | ICR-OD-08=C warm cache parity (unchanged & mutated, 0 stale bugs) | dataStorePresent=true, warmUnchangedDiffs=0, warmMutatedDiffs=0 |

### SP-08

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP08-UPGRADE-ROLLBACK-NPM` | **PASS** | npm: poc.9 -> poc.10 -> poc.9 byte-identical dist/ & user content | upVer=0.0.0-poc.10, upWarn=true, rbVer=0.0.0-poc.9, distDiffs=0, userDiffs=0/0 |
| `SP08-UPGRADE-ROLLBACK-PNPM` | **PASS** | pnpm: poc.9 -> poc.10 -> poc.9 byte-identical dist/ & user content | upVer=0.0.0-poc.10, upWarn=true, rbVer=0.0.0-poc.9, distDiffs=0, userDiffs=0/0 |
| `SP08-G-P11-42-POC9` | **PASS** | G-P11-42 / OUT-0488: removed keys fail closed naming exact keys on poc9 | exit=1, namesBothKeys=true |
| `SP08-G-P11-42-POC10` | **PASS** | G-P11-42 / OUT-0488: removed keys fail closed naming exact keys on poc10 | exit=1, namesBothKeys=true |

### SP-10

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP10-QSP-V7-ZERO-LEAK` | **PASS** | Q-SP v7 0-leak scan across all built surfaces (Pagefind on & off) | pfOnLeaks=0, pfOffLeaks=0, pfOffAbsent=true |
| `SP10-OUT-0361-LEGACY` | **PASS** | OUT-0361: legacy encrypted frontmatter & body fail closed | fmExit=1, bodyExit=1 |
| `SP10-OUT-0387-DEV-PRIVATE` | **PASS** | OUT-0387: devPrivatePreview prod build emits 0 private posts/leaks | prodExit=0, privateRouteEmitted=false, canaryHits=0 |

### SP-12

| Assertion ID | Status | Requirement | Observed Evidence |
| :--- | :--- | :--- | :--- |
| `SP12-OUT-0431-DEPRECATED` | **PASS** | OUT-0431: deprecated keys emit WARN and do not fail build | exit=0, warnsAll=true |
| `SP12-OUT-0439-CLI` | **PASS** | OUT-0439: suntory-theme validate succeeds with Astro-derived schema | syncExit=0, validateExit=0 |
| `SP12-OUT-0387-DEFAULT-OFF` | **PASS** | OUT-0387: devPrivatePreview defaults false and prod projection is always false | {"defaultFlag":false,"prodDefault":false,"prodForced":false} |
| `SP12-OUT-0488-REDACT` | **PASS** | OUT-0488: removed key fails closed naming key with value redacted | exit=1, keyNamed=true, secretRedacted=true |
| `SP12-RH-33-CLIENT-IMPORT` | **PASS** | RH-33: client import of suntory-theme/config rejected on installed poc.9.tgz | exit=1, rejected=true |
| `SP-12-SECURITY-ACCEPTED` | **PASS** | Explicit SP-12-SECURITY-ACCEPTED gate verdict | SP-12-SECURITY-ACCEPTED |

## Security Sign-Off

All SP-10 (Q-SP v7 0-leak across built text surfaces with Pagefind enabled and disabled, `OUT-0361` legacy quarantine, `OUT-0387` `devPrivatePreview` prod fail-closed) and SP-12 (`OUT-0431` deprecated key warnings, `OUT-0439` Astro-derived schema CLI validation, `OUT-0387` default-off enforcement, strict `OUT-0488` removed-key diagnostics with value redaction, and `RH-33` Vite client-import rejection of `suntory-theme/config` on installed `poc.9.tgz`) checks passed empirically.

Verdict: **`SP-12-SECURITY-ACCEPTED`**
