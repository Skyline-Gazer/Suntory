# WP-L5-R12 — Noindex visibility amendment (normative record)

This document is the additive amendment record for Owner decision **D-2** (2026-12-13).
It does not edit any historical contract, receipt, or acceptance file. The verbatim work-package
contract lives at [`wp-l5-r12-contract.md`](./wp-l5-r12-contract.md).

## Supersedes (explicit)

This decision supersedes the **`noindex` interpretation of acceptance case 3** in the
**L5-WP-11A** publication record — namely the reading that treated `noindex` like
`unlisted`/`draft` for **on-site listings** (zero leakage across `/archive/`, `/categories/`,
`/tags/`, `/series/`, homepage, and pagination). That reading appeared in implementation
readiness notes and downstream contracts (for example `docs/wp-l5-r7-contract.md` gap notes
and `docs/wp-l5-r8-contract.md` deferral text) and is **replaced** by D-2 below for listing
behavior only. Export and sitemap exclusion for `noindex` were already aligned and remain
unchanged.

## Normative distinction (D-2)

| Flag | Direct HTML route | On-site listings | Indexing & export surfaces |
| --- | --- | --- | --- |
| `draft` | No production route | Excluded | Excluded |
| `unlisted` | Yes | Excluded | Excluded |
| `noindex` | Yes | **Retained** (homepage, pagination, archive, categories, tags, series when otherwise eligible) | Excluded |

`noindex` alone must **not** remove an otherwise eligible post from ordinary on-site listings.

`noindex` posts are excluded from: sitemap; RSS and Atom (root and locale-scoped); LLM exports
(`llms.txt`, `llms-full.txt`, and locale surfaces); per-page Markdown mirrors (`/posts/<slug>.md`);
Pagefind; and `api/allPostMeta.json`.

Required `meta[name=robots]` with `noindex` is preserved on `noindex` pages. When flags coexist,
the most restrictive relevant behavior applies per surface:

- `draft` + `noindex` → no route, no listing, no export.
- `unlisted` + `noindex` → route exists; absent from listings **and** exports; robots `noindex`
  present.

## Implementation predicate (unchanged model)

Every surface continues to derive behavior from the canonical predicates in
`src/utils/content-utils.ts` (`isPubliclyListed` for listings), `src/utils/llms-exports.ts`
(`getExportPosts` for LLM mirrors and per-page `.md`), and `src/utils/feed-utils.ts`
(`publicPosts` for feeds). No second visibility model is introduced.

Machine verification: `src/components/features/NoindexAmendmentConformance.spec.ts` (outcomes
3–6, positive and negative controls).