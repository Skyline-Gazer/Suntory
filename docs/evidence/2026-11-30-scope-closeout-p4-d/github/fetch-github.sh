#!/usr/bin/env bash
# Read-only GitHub readback used for P4-D. Never writes to GitHub.
set -euo pipefail
REPO=Skyline-Gazer/Suntory
GH_REPO=CuteLeaf/Firefly
for n in 3 4 5 6 7 8 9 15 16 17 18 19 20 21 22 23 24; do
  gh api "repos/$REPO/issues/$n" > "issue-$n.json"
  gh api "repos/$REPO/issues/$n/comments?per_page=100" --paginate > "comments-$n.json"
done
gh api graphql -f query='query { organization(login:"Skyline-Gazer") { projectV2(number:19) { title fields(first:30){nodes{... on ProjectV2FieldCommon{id name dataType} ... on ProjectV2SingleSelectField{id name options{id name}}}} items(first:50){nodes{id content{__typename ... on Issue{number title state repository{nameWithOwner}}} fieldValues(first:30){nodes{... on ProjectV2ItemFieldSingleSelectValue{name field{... on ProjectV2SingleSelectField{name}}} ... on ProjectV2ItemFieldTextValue{text field{... on ProjectV2FieldCommon{name}}}}}}} } } }' > project19-suntory.json
for n in 654 649 615 581 471 378 208 131 91 77; do gh api "repos/$GH_REPO/issues/$n" > "upstream-issue-$n.json"; done
for n in 393 25; do gh api "repos/$GH_REPO/pulls/$n" > "upstream-pr-$n.json"; done
