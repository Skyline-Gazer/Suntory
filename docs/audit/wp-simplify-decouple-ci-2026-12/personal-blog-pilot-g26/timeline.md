# Pilot timeline (local wall clock, Asia/Shanghai)

| Step | Approx duration | Notes |
|------|-----------------|-------|
| Routing verification | <1 min | magpie / cursor/composer-2.5 |
| Clone + checkout baseline | ~10s | b6eec480 |
| Theme pnpm install + npm pack | ~6s | tarball copied to raw/ |
| Starter copy + npm install tarball | ~40s | 609 packages |
| Config + article | <1 min | suntory.config.yaml + pilot-first-post.md |
| Dev server ready | 8s | port 4321 |
| Preview HTTP | <5s | home + post |
| Second edit (dev) | ~2s | HMR served new paragraph |
| Production build | ~13s | 21 pages |
| Reinstall + content hash check | ~3s | unchanged |

**Total interactive pilot** roughly 3–4 minutes excluding dependency download warmup.
