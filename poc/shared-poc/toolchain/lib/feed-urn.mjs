// BLK-02=A uniform urn:post:<declaredId>:<locale> grammar (aligned with B2-W0-ERRATA).

const PCT = /^[0-9a-f]{2}$/i;
const NSS_SAFE = /^[A-Za-z0-9._~!$&%'()*+,;=@-]+$/;
const LOCALE = /^[a-z]{2,8}(-[a-z]{4})?(-[a-z]{2}|-[0-9]{3})?(-[a-z0-9]{1,8})*$/;

export function canonicalLocale(raw) {
  if (typeof raw !== "string" || !raw.trim()) return { error: "empty_locale", code: 4 };
  const norm = raw.trim().toLowerCase();
  if (!LOCALE.test(norm)) return { error: "locale_not_canonical_bcp47_lowercase", code: 4, raw };
  return { normalized: norm };
}

export function buildUrn(declaredIdRaw, localeRaw) {
  if (declaredIdRaw === undefined || declaredIdRaw === null || String(declaredIdRaw).trim() === "") {
    return { error: "missing_declaredId", code: 2 };
  }
  const declaredId = String(declaredIdRaw).trim();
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
  const m = String(raw).match(/^urn:post:([^:]+):([A-Za-z0-9-]+)$/);
  if (!m) return { error: "urn_not_matching_grammar", code: 1 };
  return buildUrn(m[1], m[2]);
}