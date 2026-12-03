// BLK-02=A uniform urn:post:<declaredId>:<locale> grammar.

const PCT = /^[0-9a-f]{2}$/i;
const NSS_SAFE = /^[A-Za-z0-9._~!$&%'()*+,;=@-]+$/;
const LOCALE = /^[a-z]{2,8}(-[a-z]{4})?(-[a-z]{2}|-[0-9]{3})?(-[a-z0-9]{1,8})*$/;

export function canonicalLocale(raw) {
  if (typeof raw !== "string" || !raw.trim()) return { error: "empty_locale", code: 4 };
  const norm = raw.trim().toLowerCase();
  if (!LOCALE.test(norm)) return { error: "locale_not_canonical_bcp47_lowercase", code: 4, raw };
  return { normalized: norm };
}

/** Decode percent-sequences to canonical bytes string for collision detection. */
export function decodePctNormalized(declaredId) {
  let out = "";
  for (let i = 0; i < declaredId.length; i++) {
    if (declaredId[i] === "%" && i + 2 < declaredId.length) {
      const pair = declaredId.slice(i + 1, i + 3);
      if (PCT.test(pair)) {
        out += String.fromCharCode(Number.parseInt(pair, 16));
        i += 2;
        continue;
      }
    }
    out += declaredId[i];
  }
  return out;
}

export function normalizeDeclaredId(declaredIdRaw) {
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
  return { declaredId, decoded: decodePctNormalized(declaredId) };
}

export function buildUrn(declaredIdRaw, localeRaw) {
  const id = normalizeDeclaredId(declaredIdRaw);
  if (id.error) return id;
  const loc = canonicalLocale(localeRaw);
  if (loc.error) return loc;
  return { urn: `urn:post:${id.declaredId}:${loc.normalized}`, declaredId: id.declaredId, locale: loc.normalized };
}

export function normalizeUrn(raw) {
  const m = String(raw).match(/^urn:post:([^:]+):([a-z0-9-]+)$/i);
  if (!m) return { error: "urn_not_matching_grammar", code: 1 };
  return buildUrn(m[1], m[2]);
}

export function validateEntrySet(entries) {
  const errors = [];
  const byDecoded = new Map();
  for (const e of entries) {
    const r = buildUrn(e.declaredId, e.locale);
    if (r.error) {
      errors.push({ path: e.path, ...r, code: r.code });
      continue;
    }
    const id = normalizeDeclaredId(e.declaredId);
    const key = `${id.decoded}:${r.locale}`;
    const prior = byDecoded.get(key);
    if (prior) errors.push({ error: "urn_collision", code: 5, urn: r.urn, paths: [prior, e.path] });
    else byDecoded.set(key, e.path);
  }
  return { errors, urns: [...byDecoded.keys()] };
}