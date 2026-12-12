# Upgrade and rollback

User-owned trees are never modified by the theme package:

- `content/**`, `suntory.config.yaml`, `data/**`, `public/**`, `astro.config.mjs`, `src/content.config.ts`

Upgrade: install a newer `suntory-theme` tarball version. Rollback: reinstall the previous tarball. Compare user-tree hashes before and after; they must remain identical.

## Removed configuration keys (OUT-0488)

Delete `devPrivatePreview`. It triggers a removal warning and has no effect. Use `draft: true` in article frontmatter for development preview.

Remove `legacyComments` from `suntory.config.yaml`. The theme discards its value and emits a warning.

Unknown keys in `suntory.config.yaml` fail the build. Recognized removed keys emit `[CONFIG_REMOVED_KEY]` warnings with a migration hint and do not affect runtime.

## Importing Firefly or Hugo content

Move articles into `content/posts/` as `.md` or `.mdx` files (the loader’s
glob is case-sensitive). Leaf bundles use only `index.md` or `index.mdx` as
their entry; other files in the tree are not articles on their own. Keep each
bundle’s media next to its index file. Attachment URLs follow the article
route, including nested paths and explicit slugs. Language tags add no path
prefix. Copy standalone pages into `content/pages/`. Convert frontmatter
before building.

| Source | Suntory field or action |
|---|---|
| Firefly `title`, `published`, `updated`, `draft`, `tags` | Keep these fields. |
| Hugo `date`, `lastmod` | Copy the original publication date to `published` and the revision date to `updated`. |
| Existing permalink or slug | Set `slug` explicitly when preserving the path under `/posts/`. Keep redirects at the site or hosting layer for other former paths. |
| Feed identity | Give each published post a stable `id` in its locale. Keep it when the slug or filename changes. |
| Legacy `private` | Any value stops the build. Manually remove `private: false`. For all other values replace the field with `draft: true` to prevent publication. |
| Legacy `password`, `passwordHint`, `encrypted` | Keep protected articles outside the published content tree until you decide how to migrate them. The build rejects these keys. |

Check a published article, its feed entry, and its media URLs after
conversion. For a site mounted at `/blog/`, an article with slug `hello`
renders at `/blog/posts/hello/`.
