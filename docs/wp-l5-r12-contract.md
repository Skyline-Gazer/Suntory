# WP-L5-R12 — Noindex visibility amendment (D-2)

## 0. Identity

| Field | Value |
| --- | --- |
| Work package | `WP-L5-R12` |
| Gate | `GATE-L5-R12` |
| Review | `REV-L5-R12` |
| Repository | `Skyline-Gazer/Suntory` |
| Base | `dev` `c8c1c2170a89032491fcc078a90ac9af7609af0d` |
| Owner authority | Decision D-2, 2026-12-13 |
| Supersedes | The `noindex` interpretation of acceptance case 3 in the L5-WP-11A record |

## 1. Normative statement (Owner, verbatim intent)

- `draft`: no production HTML route or public discovery.
- `unlisted`: direct HTML access remains available, but excluded from public listings, search and discovery.
- `noindex`: direct HTML access **and ordinary on-site listings remain available**, while excluded from indexing and designated export surfaces.

Noindex alone must not remove an otherwise eligible post from the homepage, pagination, archive, categories, tags or series.

Noindex posts are excluded from: sitemap; RSS and Atom; LLM exports; per-page Markdown mirrors; Pagefind; `allPostMeta.json`.

Required robots metadata is preserved. When flags coexist, the most restrictive relevant behavior applies per surface.

This decision supersedes the conflicting `noindex` interpretation of L5-WP-11A acceptance case 3. The amendment is recorded **without rewriting historical contract or acceptance bytes**.

## 2. Required outcomes

1. **Amendment record.** `docs/wp-l5-r12-noindex-amendment.md` states the normative distinction above, names the superseded 11A case-3 reading explicitly, and is additive: no historical contract, receipt or acceptance file is edited.
2. **One predicate.** Every surface derives `noindex` handling from the existing canonical visibility predicates (`isPubliclyListed`, `getExportPosts`, `publicPosts`). No surface re-implements a filter and no second visibility model is introduced.
3. **On-site listings retain noindex.** A `noindex` post appears in the homepage list, pagination, `/archive/`, `/categories/`, `/tags/` and `/series/` where it is otherwise eligible.
4. **Exports exclude noindex.** A `noindex` post is absent from `sitemap-*.xml`, `rss.xml`/`<locale>/rss.xml`, `atom.xml`/`<locale>/atom.xml`, `llms.txt`/`llms-full.txt` and their locale surfaces, `/posts/<slug>.md`, the Pagefind index, and `api/allPostMeta.json`.
5. **Robots metadata preserved.** A `noindex` page carries `meta[name=robots]` with `noindex` in its content.
6. **Flag coexistence.** `draft` + `noindex` → no route, no listing, no export. `unlisted` + `noindex` → route exists, absent from listings **and** exports, robots `noindex` present.
7. **Machine-verifiable conformance.** A test asserts outcomes 3–6 with positive **and** negative controls: for every excluded surface the control must show the same surface *does* contain an eligible post, so an assertion cannot pass because the surface is empty or broken.

## 3. Write scope

Allowed:

- `docs/wp-l5-r12-noindex-amendment.md` (new)
- one new conformance test file under `scripts/` or `src/components/features/`, plus its CI wiring in `.github/workflows/build.yml`
- `src/**` predicates **only** where outcome 2–6 fails at the base and the fix is a filter correction

Forbidden:

- any historical contract, receipt or acceptance file, including `docs/wp-l5-r11*` and every `docs/wp-l5-r*-contract*.md`
- `package.json` dependency or version changes, `pnpm-lock.yaml`
- reintroducing legacy `private` or encryption behavior
- a second visibility implementation

## 4. TDD

Behaviour-changing corrections require genuine RED→GREEN: reproduce the failing predicate before changing it, and classify `DEMONSTRATED_TDD` / `RETROSPECTIVE_REGRESSION` / `NOT_VERIFIED_ORDER` honestly. Where the base already conforms, the conformance test is the deliverable and its negative controls must be shown to fire.

## 5. Acceptance

PASS only when: the amendment record exists and is additive; all seven outcomes are evidenced with logs; the conformance test runs in CI and its negative controls fire; no forbidden path changed; regressions green (`astro check`, `type-check`, `biome ci ./src`, `test:security`, `check:links`, `build`, `playwright`); and no unexecuted mandatory predicate remains.
