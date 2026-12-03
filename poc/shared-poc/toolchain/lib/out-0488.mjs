// Unified strict OUT-0488 removed-config-key migration-message assertion (from SP-08).

export function evaluateOut0488({
  removedKeys,
  removedBuildExitC1,
  removedBuildExitC2,
  diagnosticC1,
  diagnosticC2,
}) {
  const keys = removedKeys.map((s) => s.trim()).filter(Boolean);
  const failsClosed = removedBuildExitC1 !== 0 && removedBuildExitC2 !== 0;
  const names = (diag) => keys.filter((k) => diag.includes(k));
  const named1 = names(diagnosticC1);
  const named2 = names(diagnosticC2);
  const namesKey = named1.length > 0 && named2.length > 0;

  let verdict;
  if (failsClosed && namesKey) verdict = "PASS";
  else if (failsClosed && !namesKey) verdict = "FAIL";
  else if (!failsClosed) verdict = "FAIL";
  else verdict = "INCOMPLETE";

  const weakExitOnlyPass = failsClosed && !namesKey && verdict === "FAIL";

  return {
    outcomeId: "OUT-0488",
    expectedObserved: failsClosed ? "ERROR" : "PASS",
    verdict,
    weakExitOnlyPassRejected: weakExitOnlyPass,
    detail:
      failsClosed && !namesKey
        ? `build fails closed but diagnostic does not name removed key(s) [${keys.join(",")}]`
        : failsClosed
          ? "fails closed and names the removed key"
          : "removed key did not fail the build",
    namedC1: named1,
    namedC2: named2,
  };
}

/** SP-12-style weak check: exit non-zero only — must be rejected by strict aggregator. */
export function weakExitOnly0488(exitCode) {
  return { verdict: exitCode !== 0 ? "PASS" : "FAIL", strict: false };
}