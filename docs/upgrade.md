# Upgrade and rollback

User-owned trees are never modified by the theme package:

- `content/**`, `suntory.config.yaml`, `data/**`, `public/**`, `astro.config.mjs`, `src/content.config.ts`

Upgrade: install a newer `suntory-theme` tarball version. Rollback: reinstall the previous tarball. Compare user-tree hashes before and after; they must remain identical.

## Removed configuration keys (OUT-0488)

Remove `legacyComments` from `suntory.config.yaml`. The theme discards its value and emits a warning.

Unknown keys in `suntory.config.yaml` fail the build. Recognized removed keys emit `[CONFIG_REMOVED_KEY]` warnings with a migration hint and do not affect runtime.