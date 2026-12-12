set -ex
cd "$S"
mkdir latest
(cd latest; bash -x ../ci.sh)
cd "$R"
git rev-parse HEAD HEAD^{tree} 9c37b6258^{tree}
git -C "$S/old" rev-parse HEAD HEAD^{tree}
git status --short
git -C "$S/old" status --short
test -z "$(git status --porcelain)"
test -z "$(git -C "$S/old" status --porcelain)"
node scripts/verify-workspace-binding.mjs --worktree "$R"
git ls-remote canonical refs/heads/dev refs/heads/l5-pkg
sha256sum "$C"/dispatch/wp-l5-pkg-{cbe-contract.md,owner-approval-2026-12-12.md} "$C"/receipts/wp-l5-pkg-{gate-receipt,remediation}-2026-12-12.json "$C"/reports/wp-l5-pkg-independent-review-verification-2026-12-12.json
cd "$S"
sha256sum *.tgz original/*.tgz *user-tree*.json *user-tree*.status
for manager in npm pnpm; do
 (cd "$manager"; git status --short -- content suntory.config.yaml data public astro.config.mjs src/content.config.ts | diff - "../$manager-user-tree-previous.status")
done
python3 verify.py
sha256sum "$C"/receipts/wp-l5-pkg-{gate-receipt-2026-12-12-r2,remediation-2026-12-12-r3}.json
grep -F 'is not exported' starter-deny.log
grep -F 'About page content not found' oldsite-empty.log
grep -F 'ATTACHMENT_PROTECTED_SOURCE' extracted/package/dist/integration/index.js
node -v
npm -v
(cd pnpm; pnpm -v)
(cd "$R"; pnpm -v)
test "$(git -C "$R" rev-parse HEAD)" = "$H"
test "$(git -C "$R" rev-parse HEAD^{tree})" = 6e4b2d32eba89433e0127ed5e5bb0ea739f0d07f
test "$(git -C "$R" rev-parse "$L5_BASELINE^{tree}")" = f48fefab99fc55d182f12afed500eda28428445d
