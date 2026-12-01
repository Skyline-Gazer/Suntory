# C2 deliberate differences from C1

C2 is a separately versioned immutable artifact used only for upgrade/rollback (SP-08).
It is not a security fix, a product change, or a replacement for C1.

| Area | C1 (`0.0.0-poc.1`) | C2 (`0.0.0-poc.2`) | Purpose |
|---|---|---|---|
| Config key `pageSize` | Accepted as a deprecated alias; warning `CONFIG_DEPRECATED_KEY` | Removed; build fails with `CONFIG_REMOVED_KEY` naming `pageSize` and `archivePageSize` | Exercises the removed-key migration diagnostic (SP-08 negative) |
| Config key `feedLimit` | Not accepted | New optional integer 1..100, default 20; caps RSS/Atom entries | Deliberate additive interface difference |
| Version | `0.0.0-poc.1` | `0.0.0-poc.2` | Distinct immutable artifact |
| Routes/content/schema | unchanged | unchanged | Upgrade must not rewrite user content/config |

Overlay files: `package.json`, `index.d.ts`, `src/config.js`, `src/routes/rss.js`, `src/routes/atom.js`.
Everything else is byte-identical to C1. `scripts/build-c2.sh` copies C1 and overlays only these files.
