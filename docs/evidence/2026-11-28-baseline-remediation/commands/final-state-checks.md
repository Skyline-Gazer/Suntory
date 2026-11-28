# Final-state checks on `main`

Tree: `/home/ian/.omp/wt/verify-main`, detached at `11b78c149c8677d3b83ca0658edae8ffd440d2e1`.
Environment: Linux x64, Node v26.13.0 (`/tmp/audit-tools/node-v26.13.0-linux-x64/bin`), pnpm 11.28.2, `CI=1`, `ASTRO_TELEMETRY_DISABLED=1`. `pnpm install --frozen-lockfile --offline`.

```bash
git -C /home/ian/.omp/wt/verify-main checkout --detach 11b78c149c8677d3b83ca0658edae8ffd440d2e1
pnpm exec astro check                      > /tmp/post-astro2.log 2>&1
node --test tests/*.test.mjs               > /tmp/post-node2.log  2>&1
pnpm type-check                            > /tmp/post-tsc2.log  2>&1
./node_modules/.bin/biome ci ./src         > /tmp/post-biome2.log 2>&1
```

Retained output: `logs/post-merge-astro-check.log`, `logs/post-merge-node-tests.log`, `logs/post-merge-type-check.log`. The Biome log is 434 KB of per-file findings and is not retained; its exit status and warning set are recorded in `metrics/final-state-checks.tsv`.

## Per-PR gate readback

```bash
for n in 16 17 18 19 20 21 22 23 24; do
  gh pr checks $n --repo markd3ng/Suntory
  gh api graphql -F n=$n -F query=@/tmp/qg.graphql \
    -q '.data.repository.pullRequest | {state, headRefOid, merge: .mergeCommit.oid,
        unresolved: [.reviewThreads.nodes[] | select(.isResolved == false)] | length}'
done
```

Query used (`/tmp/qg.graphql`): `pullRequest(number:$n){ state headRefOid mergeCommit{oid} reviewThreads(first:100){nodes{isResolved}} reviews(last:20){nodes{author{login} state commit{oid}}} }`.

## Verdict provenance

The eight verdict tables in `verdicts/` are the retained per-finding re-read records for baseline `bda2de2fc413135b749e02c1848c23955ec2bddb`. The 126 register rows in the report derive from them; `VerifyB1/B2` cover Issue #10, `VerifyC1/C2` Issue #11, `VerifyD` Issue #12, `VerifyE1/E2` Issue #13, `VerifyF` Issue #14. Stage 0 (Issue #9 fixes) was validated before the batch round and is recorded in the parent `README.md`.
