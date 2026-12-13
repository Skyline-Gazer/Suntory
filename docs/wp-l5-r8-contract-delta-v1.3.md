# WP-L5-R8 contract delta v1.3 — llms canonical assertion (2026-12-13)

Amends `docs/wp-l5-r8-contract.md` (frozen, `f9c5fb16…`; deltas v1.1, v1.2 applied).
This delta does not rewrite any historical contract or acceptance bytes; it adds a
clarification and a test correction.

## 1. Defect

After the R7 and R8 integrations, `dev` at `2b0b1cb5` fails CI:

- Run `49074198271` ("Build and Check"), job `150954364593` ("Astro Build for Node.js 22").
- Step "Test multilingual feeds and sitemap from the packed theme".
- `not ok 3 - R8.3 HTML, feeds, sitemap and llms agree on canonical URLs and translations`.
- `error: 'llms.txt'`, at `scripts/r8-publication.test.mjs:86`:
  `assert.ok(read(file).includes(canonical), file)` for `file = "llms.txt"`.

The assertion requires the **root** `llms.txt` to contain the canonical URL of a post
whose canonical locale is not the default locale.

## 2. Why the assertion is wrong

R7's frozen contract (`docs/wp-l5-r7-contract.md`, `aeaeb107…`), outcome 4.3:

> Locale-scoped equivalents exist for `llms.txt` and `llms-full.txt`: for each locale in
> the site's supported locale set, `/<locale>/llms.txt` and `/<locale>/llms-full.txt` are
> emitted, contain exactly the eligible posts whose `lang` is that locale, and are
> byte-identical to the root surface when the supported set is a single locale and all
> posts share it (**root remains the default-locale surface**).

So root `llms.txt` is, by frozen contract, the default-locale surface. A non-default-locale
post's canonical URL belongs in `/<locale>/llms.txt`, not in the root file. R8.3 passed
before the R7 integration only because the pre-R7 root surface listed every post.

The R8 contract's outcome 3 already says "the canonical URL on an HTML page equals the URL
emitted for the same post in feeds, sitemap and the R7 `llms` exports". For a non-default
post, the R7 surface that emits it is `/<locale>/llms.txt`.

## 3. Amendment

Outcome 3's `llms` clause is clarified to read:

> For a post whose canonical locale is the default locale, the canonical URL must appear in
> the root `llms.txt` and `llms-full.txt`. For a post whose canonical locale is any other
> supported locale, the canonical URL must appear in that locale's `/<locale>/llms.txt` and
> `/<locale>/llms-full.txt`. The root surfaces remain the default-locale surfaces (R7
> contract 4.3). No surface may be required to carry another locale's canonical URL.

## 4. Correction required

`scripts/r8-publication.test.mjs` R8.3 must select the llms surface by the post's canonical
locale: root for the default locale, `/<locale>/llms.txt` and `/<locale>/llms-full.txt`
otherwise. The feeds and sitemap assertions already select by locale and are unchanged.

## 5. Scope

Changed paths, exactly two:

- `scripts/r8-publication.test.mjs`
- `docs/wp-l5-r8-contract-delta-v1.3.md` (this file)

No product code may change. `src/utils/llms-exports.ts`, the R7 llms routes, `package.json`
and `pnpm-lock.yaml` stay untouched.

## 6. Acceptance condition

With the corrected assertion, the packed-theme R8.3 test passes at the candidate **and** at
the candidate merged onto `dev` `2b0b1cb5`, on Node 22 and Node 24. All other R8 outcomes
remain as accepted in round 2. The defect must be demonstrated RED first: the corrected
assertion run against the uncorrected candidate must fail for the same reason it now
passes (wrong-surface selection), and pass once corrected.
