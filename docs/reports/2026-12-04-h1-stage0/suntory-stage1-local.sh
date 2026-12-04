#!/usr/bin/env bash
# Suntory Stage 1, authorized configuration-only operations.
# No tasks launched, issue status/dependency changes, credential removal or daemon restart.
set -euo pipefail
umask 077
command -v multica >/dev/null
command -v jq >/dev/null
WORKSPACE='eb38b568-475f-4c5d-a098-d203e0b371a2'
RULES='https://github.com/Skyline-Gazer/Suntory/blob/2c8c9160f077295af1b396564a8eb928dfea109c/AGENTS.md'
AUTH='https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7409564397'
WAKE='01a23ac9-0e2d-71b0-8937-f483af07f34a'
fail() { printf 'STOP: %s\n' "$*" >&2; exit 1; }

# Use the existing workspace. Refuse unexpected agents or in-flight work.
multica --version
multica daemon status
agents=$(multica agent list --output json)
jq -e --arg w "$WORKSPACE" 'type=="array" and ([.[]|select(.name|startswith("Suntory"))]|length)==6 and ([.[]|select(.name|startswith("Suntory"))]|all(.workspace_id==$w and .status=="idle"))' <<< "$agents" >/dev/null || fail 'Unexpected workspace, role count or non-idle agent'
agent_id() { jq -er --arg n "$1" '[.[]|select(.name==$n)]|if length==1 then .[0].id else error("missing or duplicate agent") end' <<< "$agents"; }
# Verify old blockers are still in place. Do not touch dependencies.
for n in 38 39 40 41 42 43 44 45 48 49; do
  issue=$(multica issue get "THEB-$n" --output json)
  want=todo; [[ "$n" == 38 || "$n" == 49 ]] && want=blocked
  jq -e --arg s "$want" --arg w "$WORKSPACE" '.status==$s and .workspace_id==$w' <<< "$issue" >/dev/null || fail "Unexpected state: THEB-$n"
  runs=$(multica issue runs "THEB-$n" --active --output json)
  jq -e 'type=="array" and length==0' <<< "$runs" >/dev/null || fail "Active run on THEB-$n"
done

# Disable the known obsolete release rule, but preserve the historical record.
w=$(multica issue wakeup get THEB-38 "$WAKE" --output json)
jq -e --arg id "$WAKE" --arg a "$(agent_id 'Suntory Composer Executor')" '.id==$id and .agent_id==$a and .condition.type=="issue_field" and .condition.field=="status" and .condition.value=="done" and .fire_count==0' <<< "$w" >/dev/null || fail 'Legacy wakeup changed; do not touch it'
if jq -e '.enabled==true' <<< "$w" >/dev/null; then
  multica issue wakeup disable THEB-38 "$WAKE" --output json >/dev/null
fi
multica issue wakeup get THEB-38 "$WAKE" --output json | jq -e '{id,enabled,fire_count}|select(.enabled==false and .fire_count==0)'
echo 'LEGACY_W1_WAKEUP_DISABLED=true'

# Keep original instructions; edit only exact known clauses. If the text has
# changed, stop instead of replacing an unexpected role instruction.
replace_once() {
  jq -er --arg old "$1" --arg new "$2" 'if contains($new) then . elif (split($old)|length)==2 then split($old)|join($new) else error("role text changed") end' <<< "$3"
}
# jq accepts a JSON string here. Explicitly encode each original string.
update_role() {
  local name="$1" id before original desired latest after tailtext fields
  id=$(agent_id "$name")
  before=$(multica agent get "$id" --output json)
  jq -e --arg w "$WORKSPACE" '.status=="idle" and .workspace_id==$w' <<< "$before" >/dev/null || fail "Agent not idle: $name"
  original=$(jq -er '.instructions|strings' <<< "$before")
  desired="$original"
  case "$name" in
    'Suntory Sol Reviewer')
      if [[ "$desired" == *$'\n\nCURRENT ASSIGNMENT\n'* ]]; then
        tailtext=${desired#*$'\n\nCURRENT ASSIGNMENT\n'}
        [[ "$tailtext" == 'THEB-38 / Suntory PR #40:'* && "$tailtext" != *$'\n'* ]] || fail 'Unexpected permanent assignment text'
        desired=${desired%%$'\n\nCURRENT ASSIGNMENT\n'*}
      fi
      ;;
    'Suntory Reviewer')
      desired=$(replace_once '- On PASS, record the accepted candidate SHA and move the issue to Done.' '- On PASS, record the independently reviewed exact candidate SHA and report to the designated coordinator. Change the issue to Done only when the current effective contract and explicit task authority permit it; technical review alone does not authorize formal delivery or downstream release.' "$(jq -n --arg s "$desired" '$s')") ;;
    'Suntory Integrator')
      desired=$(replace_once '- Execute only when assigned a concrete Bootstrap, reconciliation or integration task.' '- Execute only when assigned a concrete authorized bootstrap, reconciliation, integration or task-coordination action. When designated by the Owner, serialize the conflict check, assignment record and dispatch; use one native terminal wakeup, check active runs and current stage/SHA before each action, and do not substitute yourself or an internal subagent for independent review.' "$(jq -n --arg s "$desired" '$s')") ;;
    'Suntory Composer Executor')
      desired=$(replace_once '遵守 N7 Checkpoint 与安全接管协议。' '遵守当前有效的 N7 合同及安全接管协议；E-R2-N7-MIN-v1 仅在权威记录确认生效后替代对应旧条款。未生效前不得省略原合同要求。' "$(jq -n --arg s "$desired" '$s')") ;;
  esac
  if [[ "$desired" != *'SUNTORY-STAGE1-RULES-20261204'* ]]; then
    desired+=$'\n\nSUNTORY-STAGE1-RULES-20261204\n'
    desired+="Read the approved engineering rules at $RULES before authorized work; keep candidate ancestry unchanged. Stage 1 authority: $AUTH. Check current authority in GitHub issue #15 on each assignment: the N7 amendment replaces the old contract only after recorded effectiveness; never start Stage 2 or W1 before their own explicit release. Do not dispatch the superseded LOCKFIX successor THEB-48 without a new explicit Owner authorization. Task-specific instructions belong to the authorized issue, not permanent role instructions. Use precise terminology, TDD where applicable, assigned worktree/private temporary directory, and the two bound skills. Follow current effective contracts, independent review and Owner approval; do not silently change models, retry policy refusals, merge or expand scope."
  fi
  latest=$(multica agent get "$id" --output json)
  jq -e --arg s "$original" '.status=="idle" and .instructions==$s' <<< "$latest" >/dev/null || fail "Concurrent agent change: $name"
  if [[ "$original" != "$desired" ]]; then
    multica agent update "$id" --instructions "$desired" --output json >/dev/null
  fi
  after=$(multica agent get "$id" --output json)
  jq -e --arg s "$desired" '.instructions==$s' <<< "$after" >/dev/null || fail "Role write readback mismatch: $name"
  # Check other fields were preserved; do not print credentials or full args.
  fields='{model,runtime_id,runtime_mode,thinking_level,max_concurrent_tasks,custom_args,service_tier,permission_mode}'
  if ! jq -en --argjson a "$(jq -c "$fields" <<< "$before")" --argjson b "$(jq -c "$fields" <<< "$after")" '$a == $b' >/dev/null; then
    jq -n --argjson a "$(jq -c "$fields" <<< "$before")" --argjson b "$(jq -c "$fields" <<< "$after")" '[$a|keys[] as $k|select($a[$k]!=$b[$k])|$k]'
    fail "Unexpected role config change: $name"
  fi
  multica agent skills list "$id" --output json | jq -e 'type=="array" and ([.[]|select(.name=="suntory-handoff-guard" and .enabled==true)]|length)==1 and ([.[]|select(.name=="suntory-tdd-and-agents-rules" and .enabled==true)]|length)==1' >/dev/null || fail "Skill binding mismatch: $name"
  printf 'ROLE_READBACK_PASS: %s\n' "$name"
}
for name in 'Suntory Integrator' 'Suntory Sol Reviewer' 'Suntory Reviewer' 'Suntory Composer Executor' 'Suntory Executor'; do
  update_role "$name"
done

# Pin the approved rules in the existing shared skill; preserve its ID and bindings.
skills=$(multica skill list --output json)
sid=$(jq -er '[.[]|select(.name=="suntory-tdd-and-agents-rules")]|if length==1 then .[0].id else error("skill missing or duplicate") end' <<< "$skills")
s=$(multica skill get "$sid" --with-content --output json)
content=$(jq -er '.content|strings|select(length>0)' <<< "$s")
rev=$(jq -er '.revision|select(type=="number" and .>0)' <<< "$s")
if [[ "$content" != *"$RULES"* ]]; then
  new=$(replace_once 'Read the exact approved AGENTS.md revision supplied in the task brief.' "Read the exact approved AGENTS.md revision supplied in the task brief. Stage 1 approved engineering rules: $RULES." "$(jq -n --arg s "$content" '$s')")
  printf '%s\n' "$new" | multica skill update "$sid" --content-stdin --base-revision "$rev" --output json >/dev/null
  s=$(multica skill get "$sid" --with-content --output json)
  [[ $(jq -er '.content' <<< "$s") == "$new" ]] || fail 'Skill content readback mismatch'
fi
jq '{name,revision,content_length:(.content|length)}' <<< "$s"

# Read-only inventory. Do not disable unknown rules or mark historical issues done.
for n in $(seq 28 49); do
  issue="THEB-$n"
  printf 'WAKEUP_INVENTORY %s\n' "$issue"
  multica issue wakeup list "$issue" --output json | jq '[.[]|select(.enabled==true)|{id,agent_name,kind,condition,event_types,mode,fire_count,filter_agent_id}]'
done
printf '\nHOST_STORAGE (read-only)\n'
df -hP "$HOME" "${TMPDIR:-/tmp}"
df -iP "$HOME" "${TMPDIR:-/tmp}"
multica daemon disk-usage || echo 'DISK_USAGE_NOT_VERIFIED'
if command -v gh >/dev/null; then
  if gh auth status >/dev/null 2>&1; then echo 'HOST_GH_AUTH_AVAILABLE=true'; else echo 'HOST_GH_AUTH_AVAILABLE=false_or_unknown'; fi
fi
printf '\nROLE_STAGE1_READBACK_COMPLETE\nNO_TASK_DISPATCH\nNO_ISSUE_STATUS_OR_DEPENDENCY_CHANGE\nNO_W1_RELEASE\n'
