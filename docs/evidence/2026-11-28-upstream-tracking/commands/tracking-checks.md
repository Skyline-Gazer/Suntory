# Tracking check commands

Run the Git checks from the Suntory worktree with the seven named remotes. `source` is a remote name and `branch` is its observed default branch, as listed in the register.

```sh
ref=refs/remotes/$source/$branch
git fetch --no-tags --no-recurse-submodules --no-write-fetch-head "$source" "refs/heads/$branch:$ref"
git ls-remote --exit-code --symref "$source" HEAD "refs/heads/$branch"
git rev-parse "$ref" "$ref^{tree}"
git ls-remote --heads origin 'refs/heads/upstream/*' refs/heads/main refs/heads/audit-and-analysis
git ls-tree -r --name-only "$ref"
git log --format= --name-only "$ref" --
git ls-tree -r --name-only "$ref" -- .github/workflows
```

Compare the symbolic HEAD target and both advertised SHAs against `git rev-parse`. Resolve the tree from the exact destination SHA when the branch is present. Inspect candidate license and workflow files with `git show "$ref:$path"`. Check the entire reachable media history before mirroring a source with unverified assets.

```sh
git rev-list --left-right --count refs/remotes/shirone/main...refs/remotes/origin/main
git diff --name-status refs/remotes/shirone/main refs/remotes/origin/main
pin=4291a59d63b3aa3e4b9a5e954c9b518598573724
git rev-list --left-right --count "$pin"...refs/remotes/shirones/main
git diff --exit-code "$pin" refs/remotes/shirones/main
git show "$pin:scripts/validate.mjs" | sha256sum
git show refs/remotes/shirones/main:scripts/validate.mjs | sha256sum
```

Read GitHub repository metadata with `gh api repos/markd3ng/Suntory`. Query `actions/permissions`, `actions/permissions/workflow`, `actions/secrets`, `actions/organization-secrets`, `actions/workflows`, `environments`, `deployments`, `hooks`, `pages`, and `rulesets` under that path. Retain only counts and status, never credentials or secret names. Use `gh project item-list 3 --owner markd3ng --limit 100 --format json` and select the one #15 URL. Vercel checks were `vercel teams ls --non-interactive` and `vercel project list --query suntory --scope <accessible-scope> --non-interactive --json`.

The F-96 probe extracted lines 633–697 of the validator at the observed SHA and ran that launcher and loop against a temporary single-page Astro fixture using the installed `node_modules`. The harness added an HTTP request and invoked the upstream cleanup in `finally`. Linux Node `v26.13.0`, pnpm `11.28.2`. Both runs used `CLAUDECODE=1`. The first run omitted `ASTRO_DEV_BACKGROUND`, verified the early-exit exception and HTTP 200 from the detached server, and stopped it with `pnpm exec astro dev stop`. The second set `ASTRO_DEV_BACKGROUND=0` and verified the readiness signal and fixture response. The listening port was confirmed free before starting.
