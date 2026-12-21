import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
test("P-15 guarded dep-compat runs from qualification workflow_call, not frozen batch", () => {
  const build = readFileSync(".github/workflows/build.yml", "utf8");
  assert.doesNotMatch(build, /Run frozen package checks/);
  assert.doesNotMatch(build, /run_package_tests/);
  const qual = readFileSync(".github/workflows/qualification.yml", "utf8");
  assert.match(qual, /workflow_call/);
  assert.match(qual, /pnpm test:wp-l5-dep-compat/);
  assert.match(qual, /SUNTORY_DEP_COMPAT_E2E/);
  assert.match(build, /uses:\s*\.\/\.github\/workflows\/qualification\.yml/);
});
