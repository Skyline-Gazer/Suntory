// Taxonomy identity is the term id; label and slug are per-locale presentation.
// RC-01: unregistered string tags resolve to a deterministic implicit term.
import { slugify } from "./slug.js";

export function implicitTerm(rawTag) {
  const trimmed = String(rawTag).trim();
  const id = slugify(trimmed);
  if (!id) {
    throw new Error(`[TAXONOMY_INVALID_TAG] tag=${String(rawTag)} expected=non-blank string fix=use tags: [term-id]`);
  }
  return { id, slug: id, label: trimmed };
}

function registeredTerm(config, termId) {
  const tags = config.taxonomies?.tags;
  if (!tags || !Object.prototype.hasOwnProperty.call(tags, termId)) return null;
  return tags[termId];
}

export function termFor(config, termId, locale) {
  const term = registeredTerm(config, termId);
  if (term) {
    const fallback = config.locales.default;
    return {
      id: termId,
      slug: term.slug?.[locale] ?? term.slug?.[fallback] ?? termId,
      label: term.label?.[locale] ?? term.label?.[fallback] ?? termId,
    };
  }
  if (typeof termId !== "string" || !termId.trim()) {
    throw new Error(`[TAXONOMY_INVALID_TAG] tag=${String(termId)} expected=non-blank string fix=use tags: [term-id]`);
  }
  return implicitTerm(termId);
}

export function termIdsOf(entry) {
  return [...new Set(entry.data.tags ?? [])];
}