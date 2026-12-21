import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  P15_NEGATIVE_CONTROL_RECEIPT,
  verifyP15WorkflowWiring,
} from "./lib/ci-p15-wiring.mjs";

const build = readFileSync(".github/workflows/build.yml", "utf8");
const qualification = readFileSync(".github/workflows/qualification.yml", "utf8");

test("P-15 guarded dep-compat runs from qualification workflow_call, not frozen batch", () => {
  assert.doesNotMatch(build, /Run frozen package checks/);
  assert.doesNotMatch(build, /run_package_tests/);
  assert.match(qualification, /workflow_call/);
  assert.match(qualification, /pnpm test:wp-l5-dep-compat/);
  assert.match(qualification, /SUNTORY_DEP_COMPAT_E2E/);
  assert.match(build, /uses:\s*\.\/\.github\/workflows\/qualification\.yml/);
});

test("P-15 wiring verification GREEN on reviewed workflows", () => {
  const result = verifyP15WorkflowWiring({ buildYaml: build, qualificationYaml: qualification });
  assert.equal(result.ok, true);
  assert.deepEqual(result.receipt, P15_NEGATIVE_CONTROL_RECEIPT);
  writeFileSync(
    join("receipts", "s154-r3", "p15-negative-controls.json"),
    `${JSON.stringify(P15_NEGATIVE_CONTROL_RECEIPT, null, 2)}\n`,
  );
});

test("P-15 negative control: guard removal fails for intended reason", () => {
  const mutated = build.replace(
    /if:\s*needs\.scope\.outputs\.qualification_required == 'true' \|\| \(github\.event_name == 'workflow_dispatch' && inputs\.release_candidate\)\n/,
    "",
  );
  assert.throws(
    () => verifyP15WorkflowWiring({ buildYaml: mutated, qualificationYaml: qualification }),
    (error) => error.code === "P15_GUARD_REMOVED",
  );
});

test("P-15 negative control: check removal fails for intended reason", () => {
  const mutated = qualification.replace(
    /      - name: WP-L5-DEP-COMPAT strict consumers \(guarded dependency\)\n        env:\n          SUNTORY_DEP_COMPAT_E2E: "1"\n        run: pnpm test:wp-l5-dep-compat\n/,
    "",
  );
  assert.throws(
    () => verifyP15WorkflowWiring({ buildYaml: build, qualificationYaml: mutated }),
    (error) => error.code === "P15_CHECK_REMOVED",
  );
});
