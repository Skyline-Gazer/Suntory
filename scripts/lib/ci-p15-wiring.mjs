/**
 * Static P-15 wiring verifier for DEP-COMPAT v3.1 native qualification dependency.
 */

export const P15_NEGATIVE_CONTROL_RECEIPT = {
  schema: "suntory.ci.p15-negative-controls.v1",
  revision: 3,
  controls: [
    {
      id: "guard-removal",
      code: "P15_GUARD_REMOVED",
      description:
        "Removing the qualification applicability guard must fail wiring verification",
    },
    {
      id: "check-removal",
      code: "P15_CHECK_REMOVED",
      description:
        "Removing the guarded dep-compat invocation must fail wiring verification",
    },
  ],
};

export class P15WiringError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "P15WiringError";
    this.code = code;
  }
}

function fail(code, message) {
  throw new P15WiringError(code, message);
}

function qualificationSection(buildYaml) {
  const start = buildYaml.indexOf("\n  qualification:");
  if (start < 0) fail("P15_INVOCATION_MISSING", "qualification job is missing");
  const end = buildYaml.indexOf("\n  dispatch_biome:", start);
  return buildYaml.slice(start, end > start ? end : undefined);
}

export function verifyP15WorkflowWiring({
  buildYaml,
  qualificationYaml,
}) {
  if (!buildYaml.includes("uses: ./.github/workflows/qualification.yml")) {
    fail("P15_INVOCATION_MISSING", "build.yml must call qualification.yml");
  }
  const section = qualificationSection(buildYaml);
  if (
    !/if:\s*needs\.scope\.outputs\.qualification_required\s*==\s*'true'/.test(
      section,
    )
  ) {
    fail(
      "P15_GUARD_REMOVED",
      "qualification applicability guard (qualification_required) is missing",
    );
  }
  if (!/inputs\.release_candidate/.test(section)) {
    fail(
      "P15_GUARD_REMOVED",
      "qualification release_candidate guard is missing",
    );
  }
  if (!/target_sha:\s*\$\{\{\s*needs\.scope\.outputs\.target_sha\s*\}\}/.test(section)) {
    fail(
      "P15_INVOCATION_MISSING",
      "qualification target_sha binding to scope is missing",
    );
  }
  if (!/on:\s*[\s\S]*workflow_call:/.test(qualificationYaml)) {
    fail("P15_INVOCATION_MISSING", "qualification.yml must be workflow_call only");
  }
  if (!/WP-L5-DEP-COMPAT strict consumers/.test(qualificationYaml)) {
    fail("P15_CHECK_REMOVED", "DEP-COMPAT qualification step is missing");
  }
  if (!/pnpm test:wp-l5-dep-compat/.test(qualificationYaml)) {
    fail("P15_CHECK_REMOVED", "pnpm test:wp-l5-dep-compat invocation is missing");
  }
  if (!/SUNTORY_DEP_COMPAT_E2E:\s*"1"/.test(qualificationYaml)) {
    fail(
      "P15_GUARD_REMOVED",
      "SUNTORY_DEP_COMPAT_E2E guard is missing from dep-compat step",
    );
  }
  if (/run_package_tests\s+WP-L5-DEP-COMPAT/.test(buildYaml)) {
    fail(
      "P15_GUARD_BYPASSED",
      "frozen run_package_tests DEP-COMPAT wrapper must not remain in build.yml",
    );
  }
  return { ok: true, receipt: P15_NEGATIVE_CONTROL_RECEIPT };
}

