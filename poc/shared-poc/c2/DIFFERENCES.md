# Q-PKG C2 successor deliberate differences from Q-PKG C1 successor

Q-PKG C2 (`0.0.0-poc.6`) is derived only from Q-PKG C1 (`0.0.0-poc.5`) plus this overlay.
It is used only for upgrade/rollback (SP-08) and never replaces Q-PKG C1. It is not a security
fix or a product change.

| Area | Q-PKG C1 `0.0.0-poc.5` | Q-PKG C2 `0.0.0-poc.6` | Purpose |
|---|---|---|---|
| Version | `0.0.0-poc.5` | `0.0.0-poc.6` | Distinct immutable artifact |
| Feed limit key | `feeds.limit` | `feeds.maxItems` (default 20); `feeds.limit` remains a deprecated alias with a warning | Deliberate additive interface difference; user config from C1 keeps working |
| Public projection | `feeds.limit` | `feeds.maxItems` | Routes consume the new name |
| Content/schema/routes | unchanged | unchanged | Upgrade must not rewrite user content/config/assets |
| Removed-key policy | strict unknown keys fail; removed keys fail naming every key; `legacyComments` (ignored), `pageSize` (`archive.pageSize`), and `feedLimit` (`feeds.limit`) warn | strict unknown keys fail; removed keys fail naming every key; `legacyComments` (ignored), `pageSize` (`archive.pageSize`), `feedLimit` (`feeds.maxItems`), and `feeds.limit` (`feeds.maxItems`) warn | No silent fallback |

Overlay files (exactly four): `package.json`, `src/config.js`, `src/config.d.ts`, `src/respond.js`. Everything else is byte-identical to Q-PKG C1. `scripts/build-qpkg-c2.sh`
copies Q-PKG C1 and overlays only these files; `scripts/verify-qpkg-c2.sh` proves the packed
file difference is exactly this list.

The C1 consumer config (`feeds.limit: 20`) builds unchanged under Q-PKG C2 with a deprecation
warning; rollback to Q-PKG C1 also builds unchanged. The upgrade test asserts content,
configuration, assets and overrides are unchanged; only `package.json`/lockfiles change.
