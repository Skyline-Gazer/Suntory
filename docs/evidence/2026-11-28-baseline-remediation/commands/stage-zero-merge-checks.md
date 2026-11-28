# Stage 0 merge verification commands

The check IDs and SHAs below identify the two distinct workflow runs. GitHub retains the full logs under the corresponding run and job links. The evidence index reports observed outcomes and distinguishes test execution from discovery and conditional skips.

```sh
repo=markd3ng/Suntory
gh pr view 16 -R "$repo" --json state,mergedAt,mergeCommit,baseRefName,headRefOid,files,url
gh api "repos/$repo/git/commits/e2c893a51c12646be4012ddd1b78bfde1884a6c4" --jq '{sha,parents:[.parents[].sha],tree:.tree.sha}'
gh api "repos/$repo/git/commits/b102d8dbfd090492790768dabd9f4d11d354af74" --jq '{sha,tree:.tree.sha}'
gh run view 46117487167 -R "$repo" --json headSha,status,conclusion,jobs,url
gh run view 46118365681 -R "$repo" --json headSha,status,conclusion,jobs,url
gh api "repos/$repo/actions/jobs/140897151419/logs"
gh api "repos/$repo/actions/jobs/140897208286/logs"
gh api "repos/$repo/actions/jobs/140897208322/logs"
```

Use the main run's job IDs for additional browser and package logs. Browser totals use the Playwright result lines for each job. Matrix setup and test steps with `conclusion: skipped` do not count as run. Node totals use the Node reporter summary. The logs are authoritative for the scope of each count.
