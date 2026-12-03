# Rollback / Disable Runbook — BLK-07 Rulesets & Q-GM Sandbox (B2-W0-GM-POC Epoch 2)

Scope: everything created by B2-W0-GM-POC is sandbox-scoped and individually reversible without touching product refs, frozen refs, or other WPs.

## R1. Disable or delete the four governance rulesets

```bash
# disable (keep for forensics)
gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622917 -F enforcement=disabled   # L1 product-protected
gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622822 -F enforcement=disabled   # L2 frozen-refs
gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622826 -F enforcement=disabled   # L3a r2-canonical
gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622828 -F enforcement=disabled   # L3b attempt-refs
# hard delete (if Owner prefers removal)
gh api -X DELETE repos/Skyline-Gazer/Suntory/rulesets/28622917
gh api -X DELETE repos/Skyline-Gazer/Suntory/rulesets/28622822
gh api -X DELETE repos/Skyline-Gazer/Suntory/rulesets/28622826
gh api -X DELETE repos/Skyline-Gazer/Suntory/rulesets/28622828
# verify
gh api repos/Skyline-Gazer/Suntory/rulesets --jq 'length'
```

## R2. Delete the disposable probe refs (requires temporarily allowing deletion)

The two N4 probe refs (`sandbox/r2-probe-n4`, `attempt/b2-w0-gm-poc/e2-probe-n4`) are deletion-protected by design. To remove them, an Owner/admin must first disable the governing rulesets (R1) or add themselves as a temporary bypass actor in the GitHub UI, then:

```bash
git push origin --delete refs/heads/sandbox/r2-probe-n4
git push origin --delete refs/heads/attempt/b2-w0-gm-poc/e2-probe-n4
```

## R3. Close sandbox artifacts

```bash
gh api -X PATCH repos/Skyline-Gazer/Suntory/issues/33 -F state=closed          # GitHub sandbox issue
# Project #19 sandbox item removal (ProjectsV2):
gh api graphql -f query='mutation{deleteProjectV2Item(input:{projectId:"PVT_kwDOEwGMMc4BtsUA",itemId:"PVTI_lADOEwGMMc4BtsUAzhN9f4Y"}){clientMutationId}}'
```

Multica sandbox issues THEB-35/THEB-36 (`multica issue status <id> cancelled`), WP issue THEB-30 (`multica issue status 01a2398a-2704-748c-8499-43eb0c41983c cancelled`).

## R4. Remove sandbox metadata links

```bash
"$MULTICA_CLI_PATH" issue metadata delete 01a239a7-bb63-74fe-a139-132cc6d6649c --key gh_issue_id
"$MULTICA_CLI_PATH" issue metadata delete 01a239a7-bb63-74fe-a139-132cc6d6649c --key gh_pr
"$MULTICA_CLI_PATH" issue metadata delete 01a239a7-bb63-74fe-a139-132cc6d6649c --key evidence_merge_sha
```

## R5. Promotion rollback (if the e2 PR is merged and must be undone)

```bash
gh api repos/Skyline-Gazer/Suntory/pulls/<e2-pr-number>          # capture merge_commit_sha
gh pr close <e2-pr-number>
# reset canonical evidence branch to pre-e2 head (Owner/admin; ruleset L3a blocks non-FF for everyone,
# so this requires temporarily disabling ruleset 28622826):
git push --force origin <pre_merge_sha>:refs/heads/evidence/r2-q-gm-poc
```

Epoch-1 artifacts (`attempt/b2-w0-gm-poc/e1796263426-6a979c22` @ `2a036bc1`, PR #34 history) are read-only forensic records: never delete or rewrite; rollback above only affects the canonical branch pointer.

## R6. BLK-08 property definitions (created later by Owner/admin)

```bash
multica property archive --name "Gate Verdict"   # archive (values preserved), or
# multica property definitions cannot be deleted once created — archive is the designed rollback.
```

## R7. Re-enable after investigation

Re-apply the committed ruleset bodies from `evidence/r2-q-gm-poc/rulesets/`:

```bash
gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622917 --input evidence/r2-q-gm-poc/evidence/rulesets/layer1-product-protected.json
gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622822 --input evidence/r2-q-gm-poc/evidence/rulesets/layer2-frozen-refs.json
gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622826 --input evidence/r2-q-gm-poc/evidence/rulesets/layer3a-r2-canonical.json
gh api -X PUT repos/Skyline-Gazer/Suntory/rulesets/28622828 --input evidence/r2-q-gm-poc/evidence/rulesets/layer3b-attempt-writable.json
```

Authority: any rollback of governance state above L1 sandbox scope requires explicit Owner authorization (GH comment) before execution.
