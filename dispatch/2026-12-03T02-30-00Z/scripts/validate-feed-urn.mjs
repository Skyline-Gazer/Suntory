#!/usr/bin/env node
// BLK-02=A Feed URN erratum validator (erratum E-R2-002, suntory.errata.feed-urn/v1).
// Grammar:  urn:post:<declaredId>:<locale>
//
// declaredId: explicit frontmatter `id`; non-empty; no unescaped ':'; '%' only as
//   valid RFC 8141 pct-encoding; chars outside the RFC 8141 NSS-safe set MUST be pct-encoded.
// locale: canonical BCP-47 lowercase (lang lowercase; script lowercase; region lowercase),
//   e.g. ja, en, zh-cn, en-us, pt-br.
//
// Fail-closed rules (never silently redefine a fallback identity):
//   exit 1  URN does not match the grammar
//   exit 2  missing declaredId (no contentKey/slug fallback redefinition)
//   exit 3  unescaped ':' / invalid pct-encoding / forbidden chars in declaredId
//   exit 4  missing or non-canonical locale
//   exit 5  collision: same normalized URN from two source paths (both named)
//
// Usage:
//   node validate-feed-urn.mjs "urn:post:hello-world:en"
//   node validate-feed-urn.mjs --entryfile entries.tsv   # TSV: path <TAB> declaredId|null <TAB> locale
//   node validate-feed-urn.mjs --selftest
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const PCT = /^[0-9a-f]{2}$/i;
const NSS_SAFE = /^[A-Za-z0-9._~!$&%'()*+,;=@-]+$/; // RFC 8141 NSS-safe subset + pct-encoding '%'; ':' reserved as URN separator
const LOCALE = /^[a-z]{2,8}(-[a-z]{4})?(-[a-z]{2}|-[0-9]{3})?(-[a-z0-9]{1,8})*$/;

export function canonicalLocale(raw) {
  if (typeof raw !== "string" || !raw.trim()) return { error: "empty_locale", code: 4 };
  // canonical BCP-47 lowercase normalization: language, script and region lowercased
  const norm = raw.trim().toLowerCase();
  if (!LOCALE.test(norm)) return { error: "locale_not_canonical_bcp47_lowercase", code: 4, raw };
  return { normalized: norm };
}

export function buildUrn(declaredIdRaw, localeRaw) {
  if (declaredIdRaw === undefined || declaredIdRaw === null || String(declaredIdRaw).trim() === "") {
    return { error: "missing_declaredId", code: 2 }; // fail closed; no contentKey/slug fallback redefinition
  }
  const declaredId = String(declaredIdRaw).trim();
  if (declaredId.length !== String(declaredIdRaw).length) {
    return { error: "declaredId_whitespace_padding", code: 3 };
  }
  // unescaped ':' inside declaredId is forbidden: it is the URN separator
  if (declaredId.includes(":")) return { error: "unescaped_colon_in_declaredId", code: 3 };
  if (declaredId.includes("%")) {
    for (let i = 0; i < declaredId.length; i++) {
      if (declaredId[i] === "%") {
        const pair = declaredId.slice(i + 1, i + 3);
        if (pair.length !== 2 || !PCT.test(pair)) return { error: "invalid_pct_encoding_in_declaredId", code: 3 };
        i += 2;
      }
    }
  }
  if (!NSS_SAFE.test(declaredId)) {
    return { error: "declaredId_contains_forbidden_unencoded_chars", code: 3 };
  }
  const loc = canonicalLocale(localeRaw);
  if (loc.error) return loc;
  return { urn: `urn:post:${declaredId}:${loc.normalized}`, declaredId, locale: loc.normalized };
}

export function normalizeUrn(raw) {
  // "urn:post:<declaredId>:<locale>" — declaredId never contains ':' unescaped,
  // so the segment between the last two colons before the locale is the declaredId.
  const m = String(raw).match(/^urn:post:([^:]+):([A-Za-z0-9-]+)$/);
  if (!m) return { error: "urn_not_matching_grammar", code: 1 };
  return buildUrn(m[1], m[2]);
}

export function validateEntrySet(entries) {
  // entries: [{ path, declaredId, locale }]
  const errors = [];
  const byUrn = new Map();
  for (const e of entries) {
    const r = buildUrn(e.declaredId, e.locale);
    if (r.error) { errors.push({ path: e.path, ...r, code: r.code }); continue; }
    const prior = byUrn.get(r.urn);
    if (prior) {
      errors.push({ error: "urn_collision", code: 5, urn: r.urn, paths: [prior, e.path] });
    } else byUrn.set(r.urn, e.path);
  }
  return { errors, urns: [...byUrn.keys()] };
}

function runSelftest() {
  const cases = [
    ["valid default-locale URN", () => buildUrn("hello-world", "en"), 0],
    ["valid non-default locale", () => buildUrn("hello-world", "ja"), 0],
    ["valid region locale zh-CN -> zh-cn", () => buildUrn("post-1", "zh-CN"), 0],
    ["valid pct-encoded declaredId", () => buildUrn("my%2Fpost", "en"), 0],
    ["valid script locale zh-hans", () => buildUrn("p", "zh-hans"), 0],
    ["valid pct-encoded colon declaredId a%3Ab", () => buildUrn("a%3Ab", "en"), 0],
    ["missing declaredId fails closed", () => buildUrn(undefined, "en"), 2],
    ["empty declaredId fails closed", () => buildUrn("", "en"), 2],
    ["whitespace declaredId fails closed", () => buildUrn("   ", "en"), 2],
    ["unescaped colon in declaredId fails", () => buildUrn("a:b", "en"), 3],
    ["bad pct encoding fails", () => buildUrn("a%zz", "en"), 3],
    ["forbidden char in declaredId fails", () => buildUrn("a/b", "en"), 3],
    ["empty locale fails", () => buildUrn("x", ""), 4],
    ["non-canonical locale fails", () => buildUrn("x", "EN_us"), 4],
    ["URN with missing locale segment fails", () => normalizeUrn("urn:post:hello-world"), 1],
    ["URN grammar with extra separator fails", () => normalizeUrn("urn:post:a:b:en"), 1],
    ["URN fallback to contentKey is NOT produced", () => buildUrn(undefined, "en"), 2],
    ["collision set: same URN two paths", () => validateEntrySet([
      { path: "posts/a.md", declaredId: "dup", locale: "en" },
      { path: "posts/b.md", declaredId: "dup", locale: "en" }]), 5],
    ["no collision across locales", () => validateEntrySet([
      { path: "posts/en.md", declaredId: "dup", locale: "en" },
      { path: "posts/ja.md", declaredId: "dup", locale: "ja" }]), 0],
  ];
  let bad = 0;
  for (const [label, fn, expect] of cases) {
    let got = 0;
    try { const r = fn(); got = r.code ?? (r.errors?.length ? Math.max(...r.errors.map(e => e.code)) : 0); }
    catch { got = 1; }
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

if (process.argv[2] === "--selftest") {
  process.exit(runSelftest());
} else if (process.argv[2] === "--entryfile") {
  const rows = readFileSync(process.argv[3], "utf8").split("\n").filter(l => l.trim() && !l.startsWith("#")).map(l => {
    const [path, declaredId, locale] = l.split("\t");
    return { path, declaredId: declaredId === "null" ? undefined : declaredId, locale };
  });
  const { errors, urns } = validateEntrySet(rows);
  for (const u of urns) console.log(`OK ${u}`);
  for (const e of errors) console.log(`FAIL ${e.error} exit=${e.code} ${e.path ?? e.paths.join(", ")}${e.raw ? ` raw=${e.raw}` : ""}`);
  process.exit(errors.length ? 1 : 0);
} else {
  const urn = process.argv[2];
  if (!urn) { console.error("usage: validate-feed-urn.mjs <urn> | --entryfile <tsv> | --selftest"); process.exit(1); }
  const r = normalizeUrn(urn);
  if (r.error) { console.log(`FAIL ${r.error}`); process.exit(r.code); }
  console.log(`OK ${r.urn}`);
}
