# W3 Q-PKG Qualification Report (`poc.7` & `poc.8`)

- **Executed at (UTC)**: 2026-12-06T14:13:36.229Z
- **Result**: PASS (8/8 checks passed)
- **poc.7.tgz SHA-256**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` (49050 bytes, source `21626cc1631965b7fcefe85bfd6902ba2c1bfc7d`)
- **poc.8.tgz SHA-256**: `daf31914c4e5e6960a9f931b798d25ad9ab63486be3822a034c6670fa973b3d7` (49226 bytes, source `21626cc1631965b7fcefe85bfd6902ba2c1bfc7d`)
- **poc.5.tgz preserved**: `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2` (17827 bytes)
- **poc.6.tgz preserved**: `8ad22bc68619eb711fdd3243d5391d3ada1857dcf7b29423b998ba6b3470ad38` (17970 bytes)

## Qualification Checks

| Check | Status | Detail |
|---|---|---|
| `qpkg-tarball-hashes-and-provenance` | **PASS** | poc.7=361ea113b984 (49050B) poc.8=daf31914c4e5 (49226B) |
| `qpkg-npm-install-and-parity-poc7` | **PASS** | 46 files verified byte-identical; lockfile captured |
| `qpkg-npm-build-check-cli-and-surfaces-poc7` | **PASS** | 37 dist files verified |
| `qpkg-npm-upgrade-poc7-to-poc8-and-rollback` | **PASS** | poc.7 -> poc.8 -> poc.7 upgrade/rollback clean, user data preserved |
| `qpkg-npm-rh33-client-import-rejected` | **PASS** | client import of suntory-theme/config rejected with named RH-33 boundary error |
| `qpkg-pnpm-install-parity-build-upgrade-rollback` | **PASS** | npm/pnpm dist/ 100% byte-identical (37 files); upgrade/rollback PASS |
| `qpkg-negative-single-byte-tarball-tamper` | **PASS** | single-byte tarball tamper detected (digest mismatch) |
| `qpkg-negative-installed-parity-mismatch` | **PASS** | parity mismatch caught: sha256 mismatch on index.js |
