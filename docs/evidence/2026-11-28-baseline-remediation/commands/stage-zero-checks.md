# Stage 0 verification commands

Use the product worktree and declared toolchain. Ensure `.astro/types.d.ts` and `.astro/content.d.ts` are absent before the first command. The recorded run moved the old generated files into a temporary evidence directory and verified that both were freshly generated. The Astro commands and Node tests were run serially.

```bash
export ASTRO_TELEMETRY_DISABLED=1
pnpm type-check
pnpm exec astro check
node scripts/type-check.mjs

# Expected exit 1 for TS9013 from outside src/content.config.ts.
control=$(mktemp src/stage0-declaration-control.XXXXXX.ts)
trap 'rm -f "$control"' EXIT
printf 'export const stage0Control = { value: Math.random() };\n' > "$control"
node scripts/type-check.mjs
rm "$control"
trap - EXIT

node --test tests/style-regression-specs.test.mjs
timeout 20s pnpm exec playwright test --list --reporter=list

# Use the CI launcher's selector, arguments and shard split in discovery mode.
mapfile -t specs < <(node scripts/ci/list-style-regression-specs.mjs)
for shard in 1/4 2/4 3/4 4/4; do
  pnpm exec playwright test "${specs[@]}" "--shard=$shard" --list --reporter=list
done

pnpm exec playwright test tests/site/comments.spec.ts tests/site/waline.spec.ts tests/site/mdx.spec.ts tests/site/a11y.spec.ts tests/site/swup-navigation.spec.ts --list --reporter=list
pnpm exec playwright test tests/site/comments.spec.ts tests/site/waline.spec.ts --list --reporter=list
pnpm exec playwright test tests/site/comments.spec.ts --list --reporter=list
pnpm exec playwright test tests/site/swup-navigation.spec.ts --list --reporter=list
pnpm exec playwright test tests/site/visual.spec.ts --list --reporter=list
pnpm exec biome ci package.json playwright.config.ts
git diff --check
```

The unfiltered discovery log had a nonempty `Total:` line and contained no `.test.mjs` names or Node test reporter output. The matrix commands use `--list`, so no content overlays are necessary for this selection check.
