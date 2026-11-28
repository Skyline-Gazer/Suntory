#!/usr/bin/env bash
set -euo pipefail

if [[ "$#" -ne 1 || ! "$1" =~ ^[1-9][0-9]*/[1-9][0-9]*$ ]]; then
  echo "::error::Expected a Playwright shard in INDEX/TOTAL form, such as 1/4."
  exit 2
fi

shard="$1"
shard_index="${shard%%/*}"
shard_total="${shard##*/}"
if (( shard_index > shard_total )); then
  echo "::error::Shard index must not exceed the total shard count."
  exit 2
fi

# `astro dev` 在端口被占时会退到随机端口，而 Playwright 仍按 baseURL 访问固定端口，
# 用例于是可能打到别的过程（例如某一步用 `astro dev --background` 留下的服务器）上，
# 表现为与代码无关的偶发失败。这里先停掉本项目残留的后台服务器，确保端口空闲，
# 并把端口显式交给 playwright.config.ts（CI 下 reuseExistingServer=false，端口被占
# 会直接报错而不是静默换端口）。分片端口保持同一个值：feed/post/share 等用例的断言
# 里写死了 dev 源（http://localhost:4321），换端口会让它们失败。
export E2E_PORT="${E2E_PORT:-4321}"
pnpm exec astro dev stop >/dev/null 2>&1 || true

mapfile -t specs < <(node scripts/ci/list-style-regression-specs.mjs)
if [[ "${#specs[@]}" -eq 0 ]]; then
  echo "::error::No style regression specs were discovered."
  exit 1
fi

printf 'Running %s site specs in Playwright shard %s on dev port %s.\n' \
	"${#specs[@]}" "$shard" "$E2E_PORT"
pnpm exec playwright test "${specs[@]}" "--shard=$shard"
