import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyEntries } from "./lib/ci-scope.mjs";

test("docs-only comparison asserts zero Build installs and frozen batches", () => {
  const scope = classifyEntries([
    { status: "M", path: "docs/ci.md" },
    { status: "A", path: "docs/new-guide.md" },
  ]);
  assert.equal(scope.scopeClass, "documentation");
  assert.equal(scope.build_install_required, false);
  assert.equal(scope.workCounts.site_builds, 0);
  assert.equal(scope.workCounts.frozen_batches, 0);
});
