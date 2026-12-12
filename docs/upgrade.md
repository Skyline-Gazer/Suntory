# Upgrade and rollback

User-owned trees are never modified by the theme package:

- `content/**`, `suntory.config.yaml`, `data/**`, `public/**`, `astro.config.mjs`, `src/content.config.ts`

Upgrade: install a newer `suntory-theme` tarball version. Rollback: reinstall the previous tarball. Compare user-tree hashes before and after; they must remain identical.

## Removed configuration keys (OUT-0488)

Remove `legacyComments` from `suntory.config.yaml`. The theme discards its value and emits a warning.

Unknown keys in `suntory.config.yaml` fail the build. Recognized removed keys emit `[CONFIG_REMOVED_KEY]` warnings with a migration hint and do not affect runtime.

## Importing Firefly or Hugo content

Move articles into `content/posts/` and keep each leaf bundle’s media next to
its `index.md`. Copy standalone pages into `content/pages/`. Convert
frontmatter before building.

| Source | Suntory field or action |
|---|---|
| Firefly `title`, `published`, `updated`, `draft`, `tags` | Keep these fields. |
| Hugo `date`, `lastmod` | Copy the original publication date to `published` and the revision date to `updated`. |
| Existing permalink or slug | Set `slug` explicitly when preserving the path under `/posts/`. Keep redirects at the site or hosting layer for other former paths. |
| Feed identity | Give each published post a stable `id` in its locale. Keep it when the slug or filename changes. |
| Legacy `password`, `passwordHint`, `encrypted` | Keep protected articles outside the published content tree until you decide how to migrate them. The build rejects these keys. |

Check a published article, its feed entry, and its media URLs after
conversion. For a site mounted at `/blog/`, an article with slug `hello`
renders at `/blog/posts/hello/`.
