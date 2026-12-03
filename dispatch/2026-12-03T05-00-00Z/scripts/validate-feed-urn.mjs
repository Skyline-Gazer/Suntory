#!/usr/bin/env node
// BLK-02=A Feed URN erratum validator (erratum E-R2-002, suntory.errata.feed-urn/v1.1).
// Grammar:  urn:post:<declaredId>:<locale>
//
// Two strictness tiers:
//   buildUrn(declaredId, locale)  — RAW-INPUT normalization: accepts raw declaredId/locale,
//     validates, normalizes (pct-encoding uppercased, locale lowercased), emits the canonical URN.
//   validateUrn(urnString)        — STRICT emitted-URN validation: grammar, uppercase pct-encoding
//     only, canonical BCP-47 lowercase locale (no coercion), non-empty declaredId.
//
// Fail-closed exit codes (documented, deterministic):
//   1  URN does not match the grammar (strict validateUrn / CLI)
//   2  missing declaredId (no contentKey/slug fallback redefinition)
//   3  unescaped ':' / invalid pct-encoding / forbidden chars in declaredId
//   4  missing or non-canonical locale (strict: also uppercase locale in an emitted URN)
//   5  collision: same DECODED (declaredId, locale) identity from two source paths (both named)
//
// Collision keys are DECODED: "a%3Ab" and "a%3ab" decode to the same declaredId "a:b"
// and collide; "hello" and "%68ello" decode to the same "hello" and collide (RFC 8141
// pct-encoding must never be used to smuggle distinct identities).
//
// Usage:
//   node validate-feed-urn.mjs "urn:post:hello-world:en"
//   node validate-feed-urn.mjs --entryfile entries.tsv   # TSV: path <TAB> declaredId|null <TAB> locale
//   node validate-feed-urn.mjs --selftest
// Safe to import as an ES module (CLI dispatch runs only as the main module).
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const PCT_PAIR = /^[0-9A-Fa-f]{2}$/;
// RFC 8141 NSS-safe subset for declaredId ('%' legal only as valid pct-encoding; ':' reserved as URN separator)
const NSS_SAFE = /^[A-Za-z0-9._~!$&%'()*+,;=@-]+$/;
// canonical BCP-47 lowercase: language[2-8 alpha](script[4 alpha])?(region[2alpha|3digits])?(-ext…)? — lowercase only
const LOCALE = /^[a-z]{2,8}(-[a-z]{4})?(-[a-z]{2}|-[0-9]{3})?(-[a-z0-9]{1,8})*$/;

export function canonicalLocale(raw) {
  if (typeof raw !== "string" || !raw.trim()) return { error: "empty_locale", code: 4 };
  const norm = raw.trim().toLowerCase(); // canonical BCP-47 lowercase normalization
  if (!LOCALE.test(norm)) return { error: "locale_not_canonical_bcp47_lowercase", code: 4, raw };
  return { normalized: norm };
}

function decodePct(seg) {
  return seg.replace(/%([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}
function upperPct(seg) {
  return seg.replace(/%([0-9A-Fa-f]{2})/g, (_, h) => `%${h.toUpperCase()}`);
}

export function buildUrn(declaredIdRaw, localeRaw) {
  if (declaredIdRaw === undefined || declaredIdRaw === null || String(declaredIdRaw).trim() === "") {
    return { error: "missing_declaredId", code: 2 }; // fail closed; no contentKey/slug fallback redefinition
  }
  const declaredId = String(declaredIdRaw).trim();
  if (declaredId.length !== String(declaredIdRaw).length) {
    return { error: "declaredId_whitespace_padding", code: 3 };
  }
  if (declaredId.includes(":")) return { error: "unescaped_colon_in_declaredId", code: 3 };
  if (declaredId.includes("%")) {
    for (let i = 0; i < declaredId.length; i++) {
      if (declaredId[i] === "%") {
        const pair = declaredId.slice(i + 1, i + 3);
        if (pair.length !== 2 || !PCT_PAIR.test(pair)) return { error: "invalid_pct_encoding_in_declaredId", code: 3 };
        i += 2;
      }
    }
  }
  if (!NSS_SAFE.test(declaredId)) {
    return { error: "declaredId_contains_forbidden_unencoded_chars", code: 3 };
  }
  const loc = canonicalLocale(localeRaw);
  if (loc.error) return loc;
  const emittedId = upperPct(declaredId); // canonical RFC 8141 form: uppercase pct-encoding
  return {
    urn: `urn:post:${emittedId}:${loc.normalized}`,
    declaredId: emittedId,
    decodedDeclaredId: decodePct(emittedId),
    locale: loc.normalized,
  };
}

export function validateUrn(raw) {
  // STRICT: the URN string is an already-emitted identity.
  const m = String(raw).match(/^urn:post:([^:]+):([A-Za-z0-9-]+)$/);
  if (!m) return { error: "urn_not_matching_grammar", code: 1 };
  const [, seg, locale] = m;
  if (seg.includes("%")) {
    for (let i = 0; i < seg.length; i++) {
      if (seg[i] === "%") {
        const pair = seg.slice(i + 1, i + 3);
        if (pair.length !== 2 || !PCT_PAIR.test(pair)) {
          return { error: "invalid_pct_encoding_in_declaredId", code: 3 };
        }
        if (!/^[0-9A-F]{2}$/.test(pair)) {
          return { error: "pct_encoding_must_be_uppercase", code: 3 };
        }
        i += 2;
      }
    }
  }
  // UNCONDITIONAL: NSS-safe check applies even when pct-encodings are present —
  // a valid %XX must never bypass the forbidden-char check (/, space, ?, #, +, r-components…)
  if (!NSS_SAFE.test(seg)) {
    return { error: "declaredId_contains_forbidden_unencoded_chars", code: 3 };
  }
  // locale must already be canonical lowercase — no coercion on emitted URNs
  if (!LOCALE.test(locale)) {
    return { error: LOCALE.test(locale.toLowerCase()) ? "locale_not_canonical_lowercase" : "locale_not_canonical_bcp47_lowercase", code: 4, raw: locale };
  }
  return {
    urn: raw,
    declaredId: seg,
    decodedDeclaredId: decodePct(seg),
    locale,
  };
}

// Alias kept for API compatibility with the epoch-1 pack.
export const normalizeUrn = validateUrn;

export function validateEntrySet(entries) {
  // entries: [{ path, declaredId, locale }] — raw-input form; collisions are computed
  // on DECODED (declaredId, locale) keys so pct-encoding variants cannot bypass them.
  const errors = [];
  const byKey = new Map();
  for (const e of entries) {
    const r = buildUrn(e.declaredId, e.locale);
    if (r.error) { errors.push({ path: e.path, ...r, code: r.code }); continue; }
    const key = `${r.decodedDeclaredId}@${r.locale}`;
    const prior = byKey.get(key);
    if (prior) {
      errors.push({ error: "urn_collision", code: 5, urn: r.urn, priorUrn: prior.urn, paths: [prior.path, e.path] });
    } else byKey.set(key, { path: e.path, urn: r.urn });
  }
  return { errors, urns: [...byKey.values()].map((v) => v.urn) };
}

function runSelftest() {
  const cases = [
    ["valid default-locale URN (build)", () => buildUrn("hello-world", "en"), 0],
    ["valid non-default locale (build)", () => buildUrn("hello-world", "ja"), 0],
    ["raw uppercase locale zh-CN normalized zh-cn (build)", () => buildUrn("post-1", "zh-CN"), 0],
    ["valid pct-encoded declaredId (build)", () => buildUrn("my%2Fpost", "en"), 0],
    ["valid script locale zh-hans (build)", () => buildUrn("p", "zh-hans"), 0],
    ["raw lowercase pct a%3ab normalized to a%3AB (build)", () => buildUrn("a%3ab", "en"), 0],
    ["missing declaredId fails closed (build)", () => buildUrn(undefined, "en"), 2],
    ["empty declaredId fails closed (build)", () => buildUrn("", "en"), 2],
    ["whitespace declaredId fails closed (build)", () => buildUrn("   ", "en"), 2],
    ["unescaped colon in declaredId fails (build)", () => buildUrn("a:b", "en"), 3],
    ["bad pct encoding fails (build)", () => buildUrn("a%zz", "en"), 3],
    ["forbidden char in declaredId fails (build)", () => buildUrn("a/b", "en"), 3],
    ["empty locale fails (build)", () => buildUrn("x", ""), 4],
    ["non-canonical locale fails (build)", () => buildUrn("x", "EN_us"), 4],
    ["strict: valid emitted URN passes", () => validateUrn("urn:post:hello-world:en"), 0],
    ["strict: emitted uppercase locale rejected (no coercion)", () => validateUrn("urn:post:post-1:zh-CN"), 4],
    ["strict: lowercase pct rejected (must be uppercase)", () => validateUrn("urn:post:a%3ab:en"), 3],
    ["strict: uppercase pct passes", () => validateUrn("urn:post:a%3AB:en"), 0],
    ["strict: unencoded / with pct present rejected", () => validateUrn("urn:post:a/b%3Ac:en"), 3],
    ["strict: space bypass rejected", () => validateUrn("urn:post:foo bar%3A:en"), 3],
    ["strict: r-component ?+r=1 bypass rejected", () => validateUrn("urn:post:foo?+r=1%3A:en"), 3],
    ["strict: f-component #bar bypass rejected", () => validateUrn("urn:post:foo#bar%3A:en"), 3],
    ["strict: %zz invalid pct encoding", () => validateUrn("urn:post:a%zz:en"), 3],
    ["strict: missing locale segment fails", () => validateUrn("urn:post:hello-world"), 1],
    ["strict: extra separator fails", () => validateUrn("urn:post:a:b:en"), 1],
    ["strict: empty declaredId segment fails grammar", () => validateUrn("urn:post::en"), 1],
    ["no contentKey fallback identity is produced", () => buildUrn(undefined, "en"), 2],
    ["collision: pct-case variants a%3Ab vs a%3ab", () => validateEntrySet([
      { path: "posts/a.md", declaredId: "a%3Ab", locale: "en" },
      { path: "posts/b.md", declaredId: "a%3ab", locale: "en" }]), 5],
    ["collision: hello vs %68ello (decoded identical)", () => validateEntrySet([
      { path: "posts/c.md", declaredId: "hello", locale: "en" },
      { path: "posts/d.md", declaredId: "%68ello", locale: "en" }]), 5],
    ["collision: same declaredId same locale", () => validateEntrySet([
      { path: "posts/a.md", declaredId: "dup", locale: "en" },
      { path: "posts/b.md", declaredId: "dup", locale: "en" }]), 5],
    ["no collision across locales", () => validateEntrySet([
      { path: "posts/en.md", declaredId: "dup", locale: "en" },
      { path: "posts/ja.md", declaredId: "dup", locale: "ja" }]), 0],
    ["no collision when only one entry", () => validateEntrySet([
      { path: "posts/a.md", declaredId: "a%3Ab", locale: "en" }]), 0],
  ];
  let bad = 0;
  for (const [label, fn, expect] of cases) {
    let got = 0;
    try {
      const r = fn();
      got = r.code ?? (r.errors?.length ? Math.max(...r.errors.map((e) => e.code)) : 0);
    } catch {
      got = 1;
    }
    const ok = (expect === 0 && got === 0) || (expect !== 0 && got === expect);
    console.error(`${ok ? "OK  " : "FAIL"} ${label} (exit ${got})`);
    if (!ok) bad++;
  }
  // rename/move invariance: structural — no path/slug component participates in the URN
  const a = buildUrn("same-id", "en");
  const b = buildUrn("same-id", "en");
  const invariant = a.urn === b.urn && !a.urn.includes("posts/") && !a.urn.includes(".md");
  console.error(`${invariant ? "OK  " : "FAIL"} rename/move invariance (URN independent of path/slug)`);
  return bad === 0 && invariant ? 0 : 1;
}

function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === "--selftest") process.exit(runSelftest());
  if (argv[0] === "--entryfile") {
    if (!argv[1]) { console.error("usage: --entryfile <tsv>"); process.exit(2); }
    const rows = readFileSync(argv[1], "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#")).map((l) => {
      const [path, declaredId, locale] = l.split("\t");
      return { path, declaredId: declaredId === "null" ? undefined : declaredId, locale };
    });
    const { errors, urns } = validateEntrySet(rows);
    for (const u of urns) console.log(`OK ${u}`);
    let maxCode = 0;
    for (const e of errors) {
      maxCode = Math.max(maxCode, e.code);
      console.log(`FAIL ${e.error} exit=${e.code} ${e.path ?? e.paths.join(", ")}${e.raw ? ` raw=${e.raw}` : ""}`);
    }
    // documented exit-code semantics: exit carries the highest fail-closed code among errors
    process.exit(errors.length ? maxCode : 0);
  }
  const urn = argv[0];
  if (!urn) {
    console.error("usage: validate-feed-urn.mjs <urn> | --entryfile <tsv> | --selftest");
    process.exit(2);
  }
  const r = validateUrn(urn);
  if (r.error) { console.log(`FAIL ${r.error}`); process.exit(r.code); }
  console.log(`OK ${r.urn}`);
}

// ESM main-module guard: importing this module never triggers CLI dispatch.
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) main();
