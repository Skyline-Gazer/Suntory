# WP-L5-PKG / GATE-L5-PKG archive (2026-12-12)

## Purpose

This directory is an **immutable archive copy** on branch `audit-and-analysis` of the frozen packaging acceptance contract, Owner approval record, dispatch record, contractor and gate receipts, and text-only predicate evidence for work package `WP-L5-PKG` and gate `GATE-L5-PKG`. It does **not** constitute a new gate, revised verdict, or merge authorization.

Owner authorization to archive these artifacts under the centralized policy is recorded in `contract/wp-l5-pkg-owner-approval-2026-12-12.md`.

## Identity

| Item | Value |
| --- | --- |
| Frozen contract sha256 | `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418` |
| Owner approval sha256 | `e234726bbdd28048b49fa8636e2a3fa06920c49792a80a0817291286053cab10` |
| Baseline commit | `9c37b6258ca350638e06474e722e28f36b4157af` (tree `f48fefab99fc55d182f12afed500eda28428445d`) |
| Candidate commit | `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91` (tree `8f2cd208fe7dc60654cc6ee61c403b023862a6de`, branch `l5-pkg`, [PR #127](https://github.com/Skyline-Gazer/Suntory/pull/127)) |
| Packaged artifact | `suntory-theme-6.17.0.tgz` sha256 `5f6eb8b7171addf63bca02d9f39ea02db0b15f316eb156146793fbc7a1881528` (301 members) |
| Contractor receipt sha256 | `92069741df0b2cda2ef297ded2a0583ebee24b34a899148db3bbc2b61096cdc1` |
| Gate receipt sha256 | `807f1c51501f14646cce39c9339dd2e2304312947b454be0497fa867a0ffa2b5` |
| Gate verdict | **PASS** (predicates P-01 through P-14) |

### Archive tag for candidate reachability

Tag `archive/wp-l5-pkg/tip-2026-12-12` annotates commit `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91`. The candidate is **not** an ancestor of the pinned product `dev` tip at archive time, so `docs/_meta/tools/verify_index.py` requires an `archive/*` tag to prove implementation reachability for manifest `refs.implementation`.

### Tarball not archived

The `suntory-theme-6.17.0.tgz` bytes are **not** committed here (reproducible via `npm pack` at the candidate commit; `node_modules`, `dist`, and tarballs are prohibited archive payloads). The digest above is recorded in this README, both receipts, and `docs/_meta/manifest.json`.

### Merge authority

The recorded gate verdict is **PASS**, but that does **not** confer merge authority. [PR #127](https://github.com/Skyline-Gazer/Suntory/pull/127) remains on **HOLD** pending the Owner's integration decision and independent review disposition. Manifest status `IN_PROGRESS` is deliberate.

## Independent review verification (2026-12-12)

Independent review verification is archived under `verification/` (verbatim copies; JSON and markdown may contain local absolute paths as part of their original evidence bytes — not credentials).

On 2026-12-12, **42** inline bot findings (CodeRabbit 18, Sourcery 17, Devin 7; 0 human) were triaged and collapsed to **35** disposition rows in `verification/wp-l5-pkg-independent-review-verification-2026-12-12.json`. **Two** findings were **confirmed blocking** at candidate `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91`, reproduced independently from the candidate tree:

1. **Public bundle symlink / realpath containment (E5):** a public bundle symlink whose realpath resolves to a protected bundle inside the content root is still planned and copied to public output (`posts/public-post/leak.png` → `private-post/secret.png`).
2. **Nested bundle recursion (E5 / E3–E4):** the bundle walk recurses into a nested directory that is itself a bundle and plans a protected child bundle's files under the public parent id (`posts/parent/child/secret.pdf`).

These violate retained contract **E5** (realpath/symlink containment — "must hold when the walker runs from the package") and the **E3/E4** eligibility boundary. Gate predicate **P-12** did not include these cases: its fixture set covered symlink escape outside the content root, missing attachments, gallery, and password negatives. The existing packaged suite even asserts that certain cross-bundle symlinks *inside* the content root plan cleanly.

The gate receipt's recorded **PASS remains recorded** as historical evidence. It does **not** establish E5 compliance and does **not** confer merge authority. [PR #127](https://github.com/Skyline-Gazer/Suntory/pull/127) stays on **HOLD** pending bounded remediation and independent revalidation of P-12 at a **new candidate** under the same `GATE-L5-PKG` (a new candidate is a new acceptance object).


## Layout

| Path | Contents |
| --- | --- |
| `contract/` | Frozen CBE contract (`.md` + `.json`) and Owner approval |
| `dispatch/` | Dispatch record for the packaging WP |
| `receipts/` | Contractor and gate JSON receipts (verbatim bytes) and human summaries |
| `evidence/` | Predicate logs and helper scripts; see `evidence/README.md` |

## SHA-256 of archived files

| Path | SHA-256 |
| --- | --- |
| `docs/audit/wp-l5-pkg-2026-12/README.md` | `6d9b3003a1afb541500d3824dc6a33db3fcf4dca3dea6deab072606d8ab5326d` |
| `docs/audit/wp-l5-pkg-2026-12/contract/wp-l5-pkg-cbe-contract.json` | `0230e645f1cce8ed1b77d4862f5f1fdd100a3aae67ce3dcbab7bc62d6f5cc5e3` |
| `docs/audit/wp-l5-pkg-2026-12/contract/wp-l5-pkg-cbe-contract.md` | `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418` |
| `docs/audit/wp-l5-pkg-2026-12/contract/wp-l5-pkg-owner-approval-2026-12-12.md` | `e234726bbdd28048b49fa8636e2a3fa06920c49792a80a0817291286053cab10` |
| `docs/audit/wp-l5-pkg-2026-12/dispatch/wp-l5-pkg-dispatch-2026-12-12.md` | `0758b162ac7536a52ed2e4775c85dacb78d64510ddf105d4cc5698f87c514b4c` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/adapter-build.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/adapter-build.log` | `90263f0b58b256a179dfa4c2bae6da406f39c7971a53ed86cda14c868c449023` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/adapter-install.log` | `7552c2f5605a9da8f13041051b39ffdf8bac28aca98b94fecd3577a5d6c1a5ed` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/artifacts.log` | `c2cb14dde79198bf97c31e9577ad8b539b751f97690d42fb134df2208e886cbf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/artifacts.py` | `27f7aa09e069dd50c0d8d67d9e0ec29dfb8a739f624f151941bba11f98917334` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/astro-config-backup.mjs` | `79a6941317848a874a6909e3e3383fe41b73a9875fd1a6be5433aaae6446bae7` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/biome.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/biome.log` | `43d7643a9af8be5a095695d5c9470809a6df4badb391c457ebc3ea6476ea34ed` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/boundary.log` | `0b0513b95b4b2292b0dd6c771c80153864f020f9dc3576992f977ffa493687ce` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/browser-search-final.log` | `338fd5526732be5cbf792bccef957331f30bb7a934f60b1e28700d6db59fad7b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/budget-manifest.json` | `27a9091487e6ee860dad01b59d223b38bc2f7ee2651b4c5437f389cf6138fa4f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/check.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/check.log` | `eb2d76d38ea3a15a210c5efb5499d07ed25d1a444efe4639e75fb21b4c04b39c` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/cli-export.log` | `fdfc822a8183b56ddfee91d57efd92ab13d2f7a7476e3f0e32ee6dd2a7941247` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/code-groups.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/code-groups.log` | `c07a44a05e2af471d7d6e736cb2151dc1be699d4a5f879976c4500911e5dda2d` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/config-tdd.log` | `398af866a41bf314e6b1b3c195e5f9f6180db97c6c094bc44867d00ee810af6c` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/config-tdd.mjs` | `e14cb1ccefb766b733fce8ebe2a1eacc2bf2057a7492bafe99056d24df6e10cb` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/containment-schema.sh` | `2bb51d8ce59cdad88bf5753f221c42a3904123ccd311a6781c0065960f14a7d7` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/content-root-allowed.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/content-root-allowed.log` | `57e1e08187bd57f695d6d06d07fa1f1a0cfb1b4abab27cdee55ac1e5a68d9771` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/content-root-missing.exit` | `4355a46b19d348dc2f57c046f8ef63d4538ebb936000f3c9ee954a27460dd865` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/content-root-missing.log` | `91c7343eb0a08b51e1748d9b0dc7ab9ee558c261882870e1eaa4c92c055dc2cb` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/content-root.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/content-root.sh` | `a0b717be77167ff3eaf9fe93a30e3c1bb8b589940ca45b9f21e7760e82687fe5` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/controls.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/controls.log` | `c0ab18cc09da7955098a193050b0d506cf5624482dfe8c0ccdad766db905dc21` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/controls.py` | `2bb1c8cc960d5fe15f64e0a3d65aa967a803b491498f0c10a901d543a38f23eb` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/frozen-workflow.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/frozen-workflow.log` | `1baac52ecf3343b2ec67f8b7b3c58673081283353689666462d534e96b163969` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/frozen-workflow.sh` | `2fa15f3d1f60b55069182abb468dded93c109f16a634cb7e27ab38cec4fcbb60` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/harness.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/identity-controls.log` | `0d239b72e36ed0fed56c9cca1a45f544b882d41bda8e5ccc9b02fc91138a269f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/identity-controls.py` | `d9207e50014f545b4c66f3f46130cf1578462f861a07a383ac51c8fea9ff812b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/install-build.exit` | `61cdc694dfd7bd07d645e36723eb46d82c3b0b767b01502ee87769a3d04a7ac3` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/link-fixtures.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/link-fixtures.log` | `de408ecb7dc868bb3a5814af51c681d14966a3b25ae378992c33d9b9269bf861` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/links.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/links.log` | `c9f59ad14749baa2d1b5826ab33047c4e67ef5398e36b0c835bab8f286488f4d` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/lock-audit.log` | `515b754334c61151056cc510ad1e49523a3cd2856df005c695b2c694d88f5a4c` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/lock-audit.mjs` | `ceee3cfe6d84e1e6b31c62fb31bf1db83d6272e4006abd8b2c4633b23ca8fcdf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/metadata-export.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/metadata-images.log` | `567a305af73654b7d9da22335230d732ad94bb4501af2d6f4e2058d91eca4d52` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/npm-upgrade.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/npm-upgrade.log` | `db674eca0a2a0b0a423baf17d1912adcd0ed4c1fd0d3958d3b8d9008fa053ed0` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/npm-user-tree-previous.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/npm-user-tree-previous.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/npm-user-tree-rollback.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/npm-user-tree-rollback.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/npm-user-tree-upgrade.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/npm-user-tree-upgrade.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/npm.log` | `03799d78f77c4eb09b083470bb33b15eb8f547631e2cf1d831adbcd71ce18252` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/optional-check.exit` | `4355a46b19d348dc2f57c046f8ef63d4538ebb936000f3c9ee954a27460dd865` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/optional-check.log` | `e13336eed240d7023227f7fd63ed13e3f9694543c21dd96c0866f0437d5dad55` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pack.json` | `22610f4b66cc44570fb6df6a9ac325b4ce74f4cd606616b220061f72bafa9632` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pack.log` | `b573163d74f6cdb97dbf736af536037e41e5829118e2f1992d56df9858a481ad` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-attachment-collision.log` | `e489da1ea150917b088a5471d8f9ef25637bddb66866e5e2e329ebcdcbcd7483` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-attachment-escape.exit` | `4355a46b19d348dc2f57c046f8ef63d4538ebb936000f3c9ee954a27460dd865` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-attachment-escape.log` | `b4b0619003ff4e7e607b9cee414f36771fc037f73b1b21d6d7bcfd21c23cb230` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-attachment-missing.log` | `f557e153b05af690b0c37913f0ed67631eb8ddb8cf120f9d5eb068cff95d6794` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-config-missing.log` | `650a6865ef7c8079730cf6c7a5ffb36762f4c259c847d6975aec1ff091763008` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-config-removed.log` | `7accf816a219d816097081be0b7621f9aaa8d325c4e38d5b68782d452a374509` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-config-unknown.log` | `941ae1468f1eef003622b41efbd23700c7baafb1375005ac956504592fdc7e3e` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-declared-id-missing.log` | `0dd4d8768d9a7bfec222b4a99dbec75d1a908c2419a21236287e63cc1c2b633f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-duplicate-feed-id.log` | `0a2fdddec201f040e03f86df219b401115ea71b000375476b3e95a51f587f9e8` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-duplicate-route.log` | `7bfbe3ed3d6fd741f0bbe6f5a512a8d8daae60531ce277cb08fcf174f3864258` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-gallery.log` | `60f2c378521fa276a45122bd7c92c4b743a1dfb7ac669b9514b513451ef9c92f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-legacy-password.log` | `748ba5d354011caa86c8782480f7297e26ae4048903d592a1de75c7c7b2a493d` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-positive.log` | `4f361a52fe387f2f362a4ab7ef7eb6690b123ef88c4ea4f1d6d0c468e6f16de7` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-schema-missing.exit` | `4355a46b19d348dc2f57c046f8ef63d4538ebb936000f3c9ee954a27460dd865` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-schema-missing.log` | `b561099f8f112b23de61ac940f51d3e519ffef23da38fc7624f6039e09e5d482` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/packed-unknown-frontmatter.log` | `bb5ab6446599cecc420e43c1d5253416c964001bc926f7742e92bd1264cbd8b5` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pnpm-upgrade.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pnpm-upgrade.log` | `01ca26c6e24d1eae298255bdc38b8dcd77f9fbaa617587116531eba533e82396` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pnpm-user-tree-previous.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pnpm-user-tree-previous.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pnpm-user-tree-rollback.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pnpm-user-tree-rollback.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pnpm-user-tree-upgrade.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pnpm-user-tree-upgrade.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/pnpm.log` | `96acf8a476e259799384e249310497112c9b3965877c83475b7de8cc856d3e08` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/preview-stop.log` | `e28da0b1b7bbce6566c193bbb8cfaa5ad9182588fe7b55e883004ff7dd53a4d2` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/previous-pack.json` | `35dcf2c9ee5dd2dacfc962d2901094c9db370d98826732f27cc6485e694113b7` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/previous-pack.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/repo-build.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/repo-build.log` | `81f123a1abe232abf5734905fed4f4b81c44a90b06edb39df727d59bfe5858e0` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/reproducibility.log` | `7793dc01bd7c8c7ab4d5a065baf110c861991a526efed45ae82ae1135a88ea24` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/revision.txt` | `d956b5afc642208617c20419362328b2e8eb1d2f1168e61a2c539446d923bc9f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/schema-inventory.log` | `fea5ce8bd592f39e2dad9c53207b88c4c4f20a5189ca322f374e288ef9876c9f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/search-check.mjs` | `262946a2e365287ed3fc4864eded0964b58236cddfa2da0bbaaf23a85595c741` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/security.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/security.log` | `935e68237cd4822c5138bc895e27ba4393f580bcc83bb0911091e02a51c1eb01` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/sharp-tree.log` | `7c5a7ef204d6532816633df142f9c1e0ff41b5562bee9d87d487e740e8eafe3c` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/suntory.config.yaml` | `2b2fa1fc730d7cde96d8867e9dfd0bc30b0767620dcbc7fa1b6d0d788ac0a74b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/tarball.sha256` | `c96c69bc9467f8a827e8bfbb579955a95826bc3cc059539c28f6bd14e1d136a0` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/type-check.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/type-check.log` | `ca8f4ac3289d0dcb73cf6fb4ab668b1f4d0a8a60cebe23fdd87c996243cc91c8` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/typescript-tree.log` | `b48e6b93f21924189ff9c0b2e0df60f7391a4be873a93b1e11bc7d96760c06e1` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/upgrade.py` | `f83274d8367001ce30dd539c97dc8311e02a174c45fc6eb72726edbbd4695812` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/verify-staged.sh` | `683ffbde7672a3ef30750b1097227e2ddfb0cb0a639c5ca2b9472c61c62cfb9d` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/workspace-identity.log` | `5d5e7f7d72ae0a9dfe115c6665105a26f70220239275cefc7be24b62eb4efd32` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/worktree-install.log` | `7d1400256cd5f4d9e434ed1928ad441f66b90ff7be66f01a7babf510fc4bfb4c` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/contractor/write-receipt.py` | `214ce50ceddcec48efc99071bc53dc2c1fcdfe43425b8094a3adcd11d987ca15` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/adapter-build.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/adapter-build.log` | `be69a2788e07a64214c8cca21584a939c4868d55fe02fb8be08aad122cfb4631` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/adapter-install.log` | `be69a2788e07a64214c8cca21584a939c4868d55fe02fb8be08aad122cfb4631` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/artifacts.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/artifacts.log` | `afe16ef48ea4133dc50e3f6eaa2a2b8f561731491b4ed3b3bf810028277cdbc2` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/artifacts.py` | `27f7aa09e069dd50c0d8d67d9e0ec29dfb8a739f624f151941bba11f98917334` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/astro-config-backup.mjs` | `79a6941317848a874a6909e3e3383fe41b73a9875fd1a6be5433aaae6446bae7` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/biome.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/biome.log` | `369eeb6aaa0c3e7a604b4e7df6406086b15fd6f74fe39d815a423723fd21cd29` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/boundary.log` | `2535cb68b71afee51caf302a3609ae3900054c053ee3ce761ef3f85f39fe0539` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/browser-search-final.log` | `7a2d72e97bdf1a25beb32fd7bc795df0bc15561e1b73e79dca9fec6e94b8175b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/browser-search.exit` | `4355a46b19d348dc2f57c046f8ef63d4538ebb936000f3c9ee954a27460dd865` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/budget-manifest.json` | `b61f4a16cbb7d23ede2461dbc0bcc20b1fce9dddaa90b9c2f58598cc35978a45` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/check.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/check.log` | `e58bb300d73b43faff7e737ae042714975806535fe0bce338c16b0a30270e4dc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/cli-export.log` | `fdfc822a8183b56ddfee91d57efd92ab13d2f7a7476e3f0e32ee6dd2a7941247` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/code-groups.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/code-groups.log` | `1e1020e17db55a6b79e9d27d51934ffb52e5593eb0da204e978826b99eb599f4` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/config-tdd.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/config-tdd.log` | `398af866a41bf314e6b1b3c195e5f9f6180db97c6c094bc44867d00ee810af6c` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/config-tdd.mjs` | `e14cb1ccefb766b733fce8ebe2a1eacc2bf2057a7492bafe99056d24df6e10cb` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/containment-schema.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/containment-schema.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/containment-schema.sh` | `57eaef2a9a5b479f0bd402c7b396a49e4c88a93f4a2889b9dd3aabb99a1a5f99` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/content-root-allowed.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/content-root-allowed.log` | `45cf9db203bb731953736ea6862d8a40871e560df000cbdb39aa6ab256dd0753` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/content-root-missing.exit` | `4355a46b19d348dc2f57c046f8ef63d4538ebb936000f3c9ee954a27460dd865` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/content-root-missing.log` | `d0877b42ddc7ce4db667eb3b11399991d8e38162b41a410c0821a3c90ab499a9` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/content-root.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/content-root.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/content-root.sh` | `a0b717be77167ff3eaf9fe93a30e3c1bb8b589940ca45b9f21e7760e82687fe5` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/controls.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/controls.log` | `b6fbd448f0dbf38e02bc1b001c557a135ab0c7bafda77fe989a381fc39b6c215` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/controls.py` | `2bb1c8cc960d5fe15f64e0a3d65aa967a803b491498f0c10a901d543a38f23eb` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/frozen-workflow.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/frozen-workflow.log` | `7156dc63b83ead79f3659d8cf37ff2ad21c849f9f42c150f3f74f8124f689da0` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/frozen-workflow.sh` | `b193361819692d87e1007be0da86655dbf02871776ec6720f62cb0cdef311d97` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/identity-controls.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/identity-controls.log` | `0d239b72e36ed0fed56c9cca1a45f544b882d41bda8e5ccc9b02fc91138a269f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/identity-controls.py` | `d9207e50014f545b4c66f3f46130cf1578462f861a07a383ac51c8fea9ff812b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/link-fixtures.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/link-fixtures.log` | `6bcfc548060522e7a44c260cbb54c7bc37728c250137773cbbf79f79c8059e4b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/links.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/links.log` | `c9f59ad14749baa2d1b5826ab33047c4e67ef5398e36b0c835bab8f286488f4d` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/lock-audit.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/lock-audit.log` | `515b754334c61151056cc510ad1e49523a3cd2856df005c695b2c694d88f5a4c` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/lock-audit.mjs` | `ceee3cfe6d84e1e6b31c62fb31bf1db83d6272e4006abd8b2c4633b23ca8fcdf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/metadata-export.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/npm-upgrade.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/npm-upgrade.log` | `bab145e8c67f1f51ee9e38815c7cce070988925dfc550ea79fef2d63a00d6f5b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/npm-user-tree-previous.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/npm-user-tree-previous.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/npm-user-tree-rollback.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/npm-user-tree-rollback.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/npm-user-tree-upgrade.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/npm-user-tree-upgrade.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/npm.log` | `0a63f050bd34a71cf475552534f2398d8667e2b743f40eaf72366bf2e355b60b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/optional-check.exit` | `4355a46b19d348dc2f57c046f8ef63d4538ebb936000f3c9ee954a27460dd865` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/optional-check.log` | `ccdbe1d4d618c305e0ea10679159a85e9290314508a6d22bf80a14b05522952d` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pack.json` | `22610f4b66cc44570fb6df6a9ac325b4ce74f4cd606616b220061f72bafa9632` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pack.log` | `b573163d74f6cdb97dbf736af536037e41e5829118e2f1992d56df9858a481ad` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-attachment-collision.log` | `185e474ef75b904a5c41da0a1e820406c64ca4a82af3075be6e905cec8cb312f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-attachment-escape.exit` | `4355a46b19d348dc2f57c046f8ef63d4538ebb936000f3c9ee954a27460dd865` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-attachment-escape.log` | `6fb441ea0fe3889c977e42cd8df8eb7501be8d73357f454008eec1b3037f86c5` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-attachment-missing.log` | `8132760bd25c262a5a29286889ce831ed2d8d94f49b9c153e9a26411c3f543bf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-config-missing.log` | `5a2e7130b3407b27e1c690c02b8bf28dd0cc4af9adfb26522298217c096b4257` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-config-removed.log` | `af22305c59e5e9d7e0ca4f63a70857ee022ef526e37dc8e9f78cea6f556b7093` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-config-unknown.log` | `7992482f64e72c9a8ce253366305ed73fac350a2dd4194ff6bc5eb4b3ec2b8a0` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-declared-id-missing.log` | `c3680f0bc8ef2e65c7cfdd11420782a400fc3e94b030c54bb8ae4fd2625cd173` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-duplicate-feed-id.log` | `8644cae84194c6b66d38d5512961f7de005f44ff9e2089da9af65d9679f97566` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-duplicate-route.log` | `4c703edeac2a4742eb5a3620c723a027de6e4349f0d27a1ea27c5cd8b8ad94d8` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-gallery.log` | `af51a9d75d90ba5915069935e0bfa7f8f29c889d127eea1edcbee81225743cc1` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-legacy-password.log` | `e818fae8969db09ebf67c7fb92a3047c5826ac591ebf5255d9c0aba48bd0759b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-positive.log` | `4a4feb6758eb8b1ed4af875a57ee24db0f58b073a4ffa853f071c08def02b197` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-schema-missing.exit` | `4355a46b19d348dc2f57c046f8ef63d4538ebb936000f3c9ee954a27460dd865` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-schema-missing.log` | `dc362bcec627e1478eadc6917de53bb407311816b8cedac0af3813648d213452` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/packed-unknown-frontmatter.log` | `263e3698c06e5eef87d99e85a637411ce39b0cc4e7f34fc6a8f16581b5ab5d85` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pnpm-upgrade.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pnpm-upgrade.log` | `28cf56b5b0c1fe03d000cb85c2d68834c3f541c5dab2c6c999eb3801686b8b18` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pnpm-user-tree-previous.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pnpm-user-tree-previous.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pnpm-user-tree-rollback.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pnpm-user-tree-rollback.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pnpm-user-tree-upgrade.json` | `6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pnpm-user-tree-upgrade.status` | `cc6eb9b431c489f0ea2be663429294bdcec3e5552d64bbd42d5254179f7b2baf` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/pnpm.log` | `4dcd503d0f3fffe225372608edc6f1c2ef96b2045f65f3b2c834389449aaf870` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/repo-build.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/repo-build.log` | `07c4f0cf953a157f48c7eb6da41a72cf04950cc47167c1192ec8582641d7f568` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/repro-install.log` | `db33038036135e5dd5e81986ce63410c71282dbe50421d701f255e8cfafbfee2` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/repro-pack.log` | `ac844d21c913415919f8599ca7f65867742fb51a0f9590922160b1acf8ab7cfe` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/reproducibility.log` | `89de4e6fcdafab1b8da495a7d50e1001c5b6eb099b9bf0281284efb1c632ef57` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/revision.txt` | `d956b5afc642208617c20419362328b2e8eb1d2f1168e61a2c539446d923bc9f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/search-check.mjs` | `262946a2e365287ed3fc4864eded0964b58236cddfa2da0bbaaf23a85595c741` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/security.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/security.log` | `b1c15999a9f3025500358fdebe37441cfd127203b19abe893b5e428746a5af7f` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/sharp-tree.log` | `140c067e87436eab823c8b8b2564cfc95a2853272964fcdc77882c2b2beef3e7` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/suntory.config.yaml` | `2b2fa1fc730d7cde96d8867e9dfd0bc30b0767620dcbc7fa1b6d0d788ac0a74b` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/tarball.sha256` | `0bc10a46809bb3dd64f732ad8b0bb6dc5401055ef296325d422f7adc41357bbd` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/type-check.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/type-check.log` | `ca8f4ac3289d0dcb73cf6fb4ab668b1f4d0a8a60cebe23fdd87c996243cc91c8` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/typescript-tree.log` | `44226b0a5ba2ca36a574f46da1c7ef33a118f57b7c4b3810d38a8ad25d62501e` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/upgrade.py` | `f83274d8367001ce30dd539c97dc8311e02a174c45fc6eb72726edbbd4695812` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/verify-candidate.exit` | `9a271f2a916b0b6ee6cecb2426f0b3206ef074578be55d9bc94f6f3fe3ab86aa` |
| `docs/audit/wp-l5-pkg-2026-12/evidence/gate/verify-candidate.log` | `77e6b4e00d9b7d92cdc6a3eca872b186819410e160f4dee054b59f2e2c800023` |
| `docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-contractor-receipt-2026-12-12.json` | `92069741df0b2cda2ef297ded2a0583ebee24b34a899148db3bbc2b61096cdc1` |
| `docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-contractor-summary-2026-12-12.md` | `ef341a6eee31e6457eb1f5128c1e95d1e92818aae051154f6418a4979ae3a4dd` |
| `docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12.json` | `807f1c51501f14646cce39c9339dd2e2304312947b454be0497fa867a0ffa2b5` |
| `docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-summary-2026-12-12.md` | `c9b2784ce4dcc4b12ea985e1b58f7c6de8e87f071fa772821bbe5c9eb3045fe3` |
| `docs/audit/wp-l5-pkg-2026-12/verification/wp-l5-pkg-independent-review-verification-2026-12-12.json` | `7c1f9874cdac94a460bae0d09b9be7105508b3c8428a56e0b18078e5ed0a9e45` |
| `docs/audit/wp-l5-pkg-2026-12/verification/wp-l5-pkg-independent-review-verification-2026-12-12.md` | `81b62d20df2d737c99a0eb53e536c1820923fc0ccb38c1bfad86af7fa58f0079` |
