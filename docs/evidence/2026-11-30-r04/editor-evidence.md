# R4 editor/tooling verification excerpts (collected 2026-11-30)

## Astro native JSON Schema generation (docs.astro.build/en/guides/content-collections/)
- "**Added in:** `astro@4.13.0` — Astro auto-generates JSON Schema files for collections… output to the `.astro/collections/` directory… `posts.schema.json`"
- Wiring documented: `$schema` field (JSON), `json.schemas` (JSON group), Red Hat YAML modeline `# yaml-language-server: $schema=…` and `yaml.schemas` setting (examples shown for `.yml`/JSON data files).
- Full page saved at local capture during research (docs page read 2026-11-30).

## Astro experimental contentIntellisense (docs.astro.build/en/reference/experimental-flags/content-intellisense/)
- Type boolean, **Default false**, **Added in astro@4.14.0**; "generates and adds JSON schemas to the `.astro` directory… used by the Astro language server to provide Intellisense inside content files (`.md`, `.mdx`, `.mdoc)"; requires Astro VS Code extension option `astro.content-intellisense`. Page read 2026-11-30: still listed under experimental flags.

## yaml-language-server markdown frontmatter (github.com/redhat-developer/yaml-language-server issue #710, closed 2022)
- Maintainer: "yaml is embedded to markdown… best that the language server/service handling the markdown should forward the requests to yaml-language-server. I am not sure if we need to implement any LSP features that we do not already have." Author: "I don't think anything needs to happen in `yaml-language-server` for this."
- Consequence: standalone .md frontmatter validation is not a documented vscode-yaml feature (README contains no frontmatter/markdown entry; checked main README 2026-11-30).

## Front Matter CMS (frontmatter.codes; baseline already ships `_frontmatter.json`)
- Docs: content types define fields; "the extension will validate your front matter against the content type schema" (frontmatter.schema.json settings file). v10.10.0 release notes (Apr 2026) list "front matter validation".
- Astro official docs have an integration guide: docs.astro.build/en/guides/cms/frontmatter-cms/.
- Schema source is FM-proprietary `frontMatter.taxonomy.contentTypes` (not JSON Schema Draft), maintained separately from the runtime schema.

## npm registry + release record (2026-11-30)
- `npm view astro dist-tags.latest` → 7.4.13; engines node >=22.23.4, vite ^8.3.8; time.modified 2026-11-19.
- GitHub tag `refs/tags/astro@7.4.13` = 49d7ab655036ed06ed66121eb43b13b31b580315 (git ls-remote github.com/withastro/astro).
