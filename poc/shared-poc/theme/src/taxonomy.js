// Taxonomy identity is the term id; label and slug are per-locale presentation.
export function termFor(config, termId, locale) {
  const term = config.taxonomies.tags[termId];
  if (!term) {
    throw new Error(`[TAXONOMY_UNKNOWN_TERM] term=${termId} expected=registered tag term fix=add the term to taxonomies.tags in suntory.config.yaml`);
  }
  const fallback = config.locales.default;
  return {
    id: termId,
    slug: term.slug[locale] ?? term.slug[fallback] ?? termId,
    label: term.label[locale] ?? term.label[fallback] ?? termId,
  };
}

export function termIdsOf(entry) {
  return [...new Set(entry.data.tags ?? [])];
}
