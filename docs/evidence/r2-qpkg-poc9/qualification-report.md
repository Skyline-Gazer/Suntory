# W6B Q-PKG Qualification Report (`poc.9` & `poc.10`, `ICR-OD-10 = D`)

- **Executed at (UTC)**: 2026-12-07T01:26:36.347Z
- **Result**: PASS (9/9 checks passed)
- **poc.9.tgz SHA-256**: `896ed2d009e50f25c33ca9bdc7b755914387d0804d1331c17ac9912d93fd8410` (49225 bytes, SRI `sha512-+18h16PyitnMHlcTV3QX15dH/KOMkSpEznmgKO6L+0py78WgWnkB3qGdh3fEnzoayUDAeyiZGh/8G6onCg0a8g==`)
- **poc.10.tgz SHA-256**: `ae88f8e804b39ca39f93473d1bfc8d49623f26ce7f7fbaeaf54da92d66c1288e` (49383 bytes, SRI `sha512-9dVxylUi6ofISJjMUOsOLF5Ekz4N+IY7RpP3PnjeCBf0kagNeRgO07lvcYgGhUBJm9CN+bjHuS7zLWIjxi4pOg==`)
- **poc.7.tgz preserved**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` (49050 bytes)
- **poc.8.tgz preserved**: `daf31914c4e5e6960a9f931b798d25ad9ab63486be3822a034c6670fa973b3d7` (49226 bytes)

## Qualification Checks

| Check | Status | Detail |
|---|---|---|
| `qpkg9-tarball-hashes-and-provenance` | **PASS** | poc.9=896ed2d009e5 (49225B) poc.10=ae88f8e804b3 (49383B) |
| `qpkg9-npm-install-and-parity-poc9` | **PASS** | 46 files verified byte-identical; lockfile captured |
| `qpkg9-npm-build-check-cli-css-vt-and-zero-router-js` | **PASS** | 37 dist files; 0 B router JS; CSS=293B raw / 152B gz |
| `qpkg9-astro-dev-build-parity-view-transition` | **PASS** | astro dev serves Base.astro @view-transition CSS (dev/build parity confirmed) |
| `qpkg9-npm-upgrade-poc9-to-poc10-and-rollback` | **PASS** | poc.9 -> poc.10 -> poc.9 clean; user data & dist/ byte-identical |
| `qpkg9-npm-rh33-client-import-rejected` | **PASS** | RH-33 client import rejected on installed poc.9 |
| `qpkg9-pnpm-install-parity-build-upgrade-rollback` | **PASS** | npm/pnpm dist/ 100% byte-identical (37 files); upgrade/rollback PASS |
| `qpkg9-negative-single-byte-tarball-tamper` | **PASS** | single-byte poc.9.tgz tamper detected |
| `qpkg9-negative-installed-parity-mismatch` | **PASS** | parity mismatch caught: sha256 mismatch on src/views/Base.astro |
