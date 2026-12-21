# Suntory #165 Personal Blog Pilot (g26)

Product-first local pilot against accepted dev baseline `b6eec48002f4f186b0afa840c81d1a737a90c020`.

**Verdict:** PASS_WITH_LIMITATIONS (not lifecycle acceptance; not Early Alpha launch).

## What ran
- Isolated theme clone: `/tmp/personal-blog-pilot-g26-theme` at `b6eec48002f4f186b0afa840c81d1a737a90c020`
- Packed `suntory-theme-6.17.0.tgz` (SHA-256 `5b44aefda773b91c8e447f38fa298994dee45d0e44292ecbfafa886f34563f6d`)
- Clean consumer site from `starter/`: `/tmp/personal-blog-pilot-g26-site`
- Installed tarball with **npm** from `registry.npmjs.org`
- Customized `suntory.config.yaml`, added `content/posts/pilot-first-post.md`
- `npm run dev` + HTTP check home and post URLs
- Second in-session edit + production `npm run build`
- Reinstalled tarball; user config/content SHA-256 unchanged

## Routing (Singer)
Required **magpie / cursor/composer-2.5** — verified in `raw/singer-routing-and-final.jsonl`.

## Binding guard (disclosed)
`verify-workspace-binding.mjs` returned `WORKTREE_PATH_NOT_ALLOWED` on the `/tmp` clone. Expected for isolated pilot; **not** treated as a product defect.

## Machine-readable
- `pilot-result.json`
- `timeline.md`, `commands.md`, `raw/*` logs
- `SHA256SUMS`
## Product fix follow-up (Singer)

- Branch: `feat/starter-consumer-new-post`
- Worktree: `/tmp/suntory-wt-p165-new-post`
- Candidate commit: `8fca88cdfac8bf3eb7c89481984b06c7743650f4`
- Change: `starter/scripts/new-post.mjs` + shared `scripts/lib/new-post-run.mjs`; docs `consumer-install.md`, `starter/README.md`, `content-guide.md`
- Tests: `pnpm test:starter-new-post`, `pnpm test:security`, `starter` `npm run build` (packed 6.17.0.tgz)
- Not merged to `dev`; not pushed
