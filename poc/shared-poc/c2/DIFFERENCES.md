# C2 successor deliberate differences from C1 successor

C2 (`0.0.0-poc.4`) is derived only from C1 (`0.0.0-poc.3`) plus this overlay. It is used only for
upgrade/rollback (SP-08) and never replaces C1. It is not a security fix or a product change.

| Area | C1 `0.0.0-poc.3` | C2 `0.0.0-poc.4` | Purpose |
|---|---|---|---|
| Version | `0.0.0-poc.3` | `0.0.0-poc.4` | Distinct immutable artifact |
| Feed limit key | `feeds.limit` | `feeds.maxItems` (default 20); `feeds.limit` remains a deprecated alias with a warning | Deliberate additive interface difference; user config from C1 keeps working |
| Public projection | `feeds.limit` | `feeds.maxItems` | Routes consume the new name |
| Content/schema/routes | unchanged | unchanged | Upgrade must not rewrite user content/config/assets |
| Removed-key policy | strict unknown keys fail | strict unknown keys fail; only `feeds.limit` is a known deprecated compatible alias | No silent fallback |

Overlay files: `package.json`, `index.d.ts`, `src/config.js`, `src/config.d.ts`, `src/respond.js`.
Everything else is byte-identical to C1. `scripts/build-c4.sh` copies C1 and overlays only these files.

The C1 consumer config (`feeds.limit: 20`) builds unchanged under C2 with a deprecation warning; rollback
to C1 also builds unchanged. The upgrade test asserts content, configuration, assets and overrides are
unchanged; only `package.json`/lockfiles change.
