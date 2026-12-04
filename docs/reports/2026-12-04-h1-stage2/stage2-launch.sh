#!/usr/bin/env bash
set -euo pipefail
umask 077
export GODEBUG="${GODEBUG:-tlsmlkem=0}" MULTICA_HTTP_TIMEOUT="${MULTICA_HTTP_TIMEOUT:-60s}"
repo=Skyline-Gazer/Suntory
endpoint="repos/$repo/rulesets/28742725"
base=a72a2d062317df8898a2a4ee510f17007f54d17b
probe=fix/r2-stage2-gate-probe
candidate=ca283956024f4592995e0d83d2ef30b0c98ebb8e
scratch=$(mktemp -d "${TMPDIR:-/tmp}/suntory-stage2.XXXXXX")
echo "Receipt directory: $scratch"
gh api "$endpoint" > "$scratch/before.json"
jq -e ' .id==28742725 and .name=="R2 Canonical Delivery" and .enforcement=="active" and .bypass_actors==[] and (.conditions.ref_name.include|sort)==["refs/heads/fix/r2-wp-pagefind","refs/heads/fix/r2-wp-tax-id-legacy"] and .conditions.ref_name.exclude==[] and ([.rules[].type]|sort)==["deletion","non_fast_forward","pull_request"] and any(.rules[]; .type=="pull_request" and .parameters.required_review_thread_resolution==true and .parameters.required_approving_review_count==0)' "$scratch/before.json" >/dev/null
test "$(gh api "repos/$repo/git/ref/heads/$probe" --jq .object.sha)" = "$base"
jq --arg ref "refs/heads/$probe" '{name,target,enforcement,bypass_actors,conditions,rules} | .conditions.ref_name.include += [$ref]' "$scratch/before.json" > "$scratch/probe.json"
gh api -X PUT "$endpoint" --input "$scratch/probe.json" > "$scratch/probe-readback.json"
jq -e --arg ref "refs/heads/$probe" '.enforcement=="active" and .bypass_actors==[] and (.conditions.ref_name.include|index($ref))!=null and any(.rules[]; .type=="pull_request")' "$scratch/probe-readback.json" >/dev/null
if gh api -X PATCH "repos/$repo/git/refs/heads/$probe" -f "sha=$candidate" -F force=false > "$scratch/negative.log" 2>&1; then
  echo "STOP: direct update unexpectedly succeeded on disposable probe; preserve evidence and do not release."
  exit 1
fi
if ! grep -Eiq 'changes must be made through a pull request|must be made through a pull request|pull request.*required' "$scratch/negative.log"; then
  echo "STOP: rejection reason not proven; inspect $scratch/negative.log. No further writes."
  exit 1
fi
test "$(gh api "repos/$repo/git/ref/heads/$probe" --jq .object.sha)" = "$base"
echo "DIRECT_UPDATE_NEGATIVE_PASS"
jq '{name,target,enforcement,bypass_actors,conditions,rules} | .rules += [{"type":"required_status_checks","parameters":{"strict_required_status_checks_policy":true,"do_not_enforce_on_create":false,"required_status_checks":[{"context":"R2 candidate tests","integration_id":15368}]}}]' "$scratch/before.json" > "$scratch/final.json"
gh api -X PUT "$endpoint" --input "$scratch/final.json" > "$scratch/final-readback.json"
jq -e ' .enforcement=="active" and .bypass_actors==[] and (.conditions.ref_name.include|sort)==["refs/heads/fix/r2-wp-pagefind","refs/heads/fix/r2-wp-tax-id-legacy"] and any(.rules[]; .type=="required_status_checks" and .parameters.strict_required_status_checks_policy==true and any(.parameters.required_status_checks[]; .context=="R2 candidate tests" and .integration_id==15368))' "$scratch/final-readback.json" >/dev/null
echo "REQUIRED_CI_READBACK_PASS"
# Evidence: only sanitized negative reason and final configuration, no credentials.
reason=$(grep -Ei 'changes must be made through a pull request|must be made through a pull request|pull request.*required' "$scratch/negative.log" | head -n 1)
gh api -X POST "repos/$repo/issues/15/comments" -f body="Stage2 host gate receipt: DIRECT_UPDATE_NEGATIVE_PASS on disposable $probe (unchanged $base); rejected descendant $candidate. Reason: $reason. REQUIRED_CI_READBACK_PASS: ruleset 28742725, exact two target branches, no bypass, R2 candidate tests app 15368 strict. No actual canonical ref update or product merge." --jq .html_url
# The single native coordinator dispatch is authorized, not product release.
# The description references a fixed GitHub commit supplied as the first argument.
ref="${1:?Supply pinned Stage2 dispatch commit}"
[[ "$ref" =~ ^[0-9a-f]{40}$ ]]
url="https://github.com/$repo/blob/$ref/docs/reports/2026-12-04-h1-stage2/01_Stage2_Dispatch.md"
multica issue create --project 9df89b9c-0732-4e8f-b820-55480cb9de31 --title "SUNTORY-STAGE2-QUALIFICATION-2026-12-04" --status todo --assignee-id f6f1ad3b-1837-468f-a1b7-a2e7e6a8dd47 --description "Owner authorization #15 comment 7410572530. Read and execute the pinned dispatch contract $url. Stage2 only until actual independent PASS, then conditional release THEB-40/42 already authorized. Native event-driven handoff; no extra paid usage, no destructive cleanup, no product merge. If blocked report exact gate and stop." --output json
echo "STAGE2_COORDINATOR_CREATED; product release depends on actual qualification"
