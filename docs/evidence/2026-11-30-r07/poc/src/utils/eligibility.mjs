/**
 * R7 PoC — three per-surface eligibility predicates (closeout correction D4).
 *
 * Pure JS so both the Astro endpoints (via llms-export.ts) and the Node
 * validator can import the SAME source of truth. A shared content model does
 * NOT mean all surfaces use one boolean predicate.
 *
 * IMPORTANT: these are PoC fixture semantics, not a product lifecycle ruling.
 * Final draft/scheduled/expired publication semantics belong to R1 + the
 * unified Contract; final locale URLs belong to R2.
 */
export function isEncrypted(data) {
  const hasPassword = data.password !== undefined && String(data.password).trim().length > 0;
  if (data.encrypted === true && !hasPassword) {
    throw new Error("Encrypted posts require a non-empty password");
  }
  return hasPassword;
}

const time = (v) => (v === undefined || v === null ? null : v instanceof Date ? v.getTime() : new Date(v).getTime());

/** HTML publication surface: a public page may exist for LLM-excluded content. */
export function publicationEligible(data, ctx) {
  const now = time(ctx.now);
  if (data.draft === true) return false;                    // PoC fixture assumption (R1 owns rule)
  if (time(data.publishedAt) !== null && time(data.publishedAt) > now) return false;
  if (time(data.expiredAt) !== null && time(data.expiredAt) <= now) return false;
  return true; // encrypted / noindex / unlisted / blocklist do NOT remove HTML pages
}

/** Search index surface (candidate; R2/R6 own the final rule). */
export function searchEligible(data, ctx) {
  if (!publicationEligible(data, ctx)) return false;
  if (data.noindex === true || data.unlisted === true) return false;
  if (isEncrypted(data)) return false;
  return true;
}

/** LLM export surface: the mandatory hard gate (no silent truncation, no leaks). */
export function llmExportEligible(data, ctx) {
  if (!publicationEligible(data, ctx)) return false;
  if (isEncrypted(data)) return false;
  if (data.unlisted === true || data.noindex === true) return false;
  const tags = ctx.excludeTags ?? [];
  if (tags.length && (data.tags ?? []).some((t) => tags.includes(t))) return false;
  const cats = ctx.excludeCategories ?? [];
  if (cats.length && data.category && cats.includes(data.category)) return false;
  return true;
}
