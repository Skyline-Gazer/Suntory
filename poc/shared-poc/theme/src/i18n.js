// Candidate locale layout: every locale is URL-prefixed (/en/..., /ja/...).
// ICR-OD-02 (locale layout) is OPEN; this is one unapproved candidate, recorded in the report.
export function localeFromId(id, { locales, defaultLocale }) {
  const first = id.split("/")[0];
  return locales.includes(first) && first !== defaultLocale ? first : defaultLocale;
}

export function stripLocale(id, { locales, defaultLocale }) {
  const first = id.split("/")[0];
  return locales.includes(first) && first !== defaultLocale ? id.slice(first.length + 1) : id;
}

export function translationKeyOf(entry, config) {
  return entry.data.translationKey || stripLocale(entry.id, config);
}

export function translationsOf(entry, entries, config) {
  const key = translationKeyOf(entry, config);
  return entries.filter((candidate) => translationKeyOf(candidate, config) === key);
}
