# Publication redactions and exclusions

This archive preserves sanitized evidence copies and their original provenance manifests.

- Product source archives and dependency trees are omitted under the archive policy. They remain reproducible from the named commits or recorded immutable hashes.
- Local absolute paths in `task-4.2/playwright.sanitized.json`, `task-5.2/npm-ls-all.sanitized.json`, and `task-5.3/remaining-suites/pnpm-store-path.stdout` are replaced with stable placeholders.
- Original manifests such as `task-5.2/original-evidence-sha256.txt` and `task-5.3/i4e-final/original-manifest.sha256` are retained as immutable references to the full local evidence bundles. They are not claimed to verify the reduced publication copy.
- The root `manifest.sha256` verifies every file published in this archive directory.
- Test fixture literals such as Windows-style paths are not local private paths.
