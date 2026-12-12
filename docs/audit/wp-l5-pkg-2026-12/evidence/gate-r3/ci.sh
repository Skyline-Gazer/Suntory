set -e
p=repos/Skyline-Gazer/Suntory
gh api "$p/pulls/127" --jq '{head:.head.sha,ref:.head.ref,base:.base.ref,base_commit:.base.sha,state}' >pr.json
gh api "$p/rules/branches/dev" --jq '[.[]|select(.type=="required_status_checks")]' >rules.json
gh api "$p/commits/$H/check-runs?per_page=100" --jq '[.check_runs[]|{name,status,conclusion,head_sha,app:.app.id,html_url}]' >checks.json
gh pr checks 127 -R Skyline-Gazer/Suntory --required >required.log
