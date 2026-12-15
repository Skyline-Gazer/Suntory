# WP-L5-ML1 contract delta v1.3 — the client-side call site and the metadata URL field (2026-12-13)

Amends `docs/wp-l5-ml1-contract.md` (`609329012e…`) with delta v1.1 (`2f752821…`) and delta v1.2
(`adf73997…`). Issued after `GATE-L5-ML1` round 6 returned `FAIL` on M2.

## 1. The finding

`GATE-L5-ML1` failed M2 at `97516d382`: the random-post widget in
`src/components/misc/RecommendedPost.astro` builds its links in the browser by string concatenation —
`var href = base + '/posts/' + post.id + '/';` (line 182 at the candidate) — so every recommendation
points at the unprefixed path. For a non-default-locale post that URL is not the post's canonical URL
and may not exist at all. GC confirmed the line in the candidate tree before accepting the finding.

The server-rendered related-post list in the same component is correct: it calls
`getPostUrl(post.id, locale, defaultLocale)`. The defect is the second, client-side path.

## 2. What M2 requires of a client-side call site

M2 says every call site's rendered href must match the single locale-aware builder. A call site that
runs in the browser cannot import the builder, so the URL must be computed **once**, by the builder,
and carried to the client as data. The client must not re-derive the rule.

Concretely: each entry in `allPostMeta.json` gains a `url` field whose value is exactly
`getPostUrl(post.id, <the post's locale>, defaultLocale)`. The random-post widget uses that field and
concatenates nothing.

## 3. §3 write scope, extended

Add to §3's allowlist:

- `src/pages/api/allPostMeta.json.ts` — **additive only**: each entry gains `url` as defined in §2.
  Every existing field keeps its name, type and value; the ordering is unchanged; the `noindex`
  exclusion and the visibility predicate are unchanged; nothing is removed.

Everything else stands. The change to `RecommendedPost.astro` is already inside §3.

## 4. Atomic requirement M2a (added; M2 stands as written)

- **M2a — no client-side URL construction.** In the changed surface, no browser-executed script builds
  a post URL from parts. Every post link in client-side code reads a URL that the single builder
  produced. Assert for one default-locale post and one non-default-locale post that
  `allPostMeta` entry `url` equals `getPostUrl(id, locale, defaultLocale)`, and that the anchor the
  widget creates on a non-default-locale page points at `/<locale>/posts/<slug>/`.

## 5. Re-evaluation

The round-6 gate verdict is superseded. At the corrected candidate: a fresh independent gate evaluates
M1–M10 plus M2a against the basis in delta v1.2 §2 as extended here, then its numbered review. No
other requirement changes.
