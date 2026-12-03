// Unified strict OUT-0488 removed-config-key migration-message assertion (from SP-08).

export function evaluateOut0488({
  removedKeys,
  removedBuildExitC1,
  removedBuildExitC2,
  diagnosticC1,
  diagnosticC2,
}) {
  const keys = (removedKeys ?? []).map((s) => String(s).trim()).filter(Boolean);
  const exit1 = Number(removedBuildExitC1);
  const exit2 = Number(removedBuildExitC2);
  const failsClosed = Number.isFinite(exit1) && Number.isFinite(exit2) && exit1 !== 0 && exit2 !== 0;
  const names = (diag) => keys.filter((k) => diag.includes(k));
  const named1 = names(diagnosticC1 ?? "");
  const named2 = names(diagnosticC2 ?? "");
  const namesAllKeys =
    keys.length > 0 &&
    keys.every((k) => (diagnosticC1 ?? "").includes(k) && (diagnosticC2 ?? "").includes(k));

  let verdict;
  if (!failsClosed) verdict = "FAIL";
  else if (namesAllKeys) verdict = "PASS";
  else if (named1.length > 0 || named2.length > 0) verdict = "FAIL";
  else verdict = "FAIL";

  const weakExitOnlyPass = failsClosed && !namesAllKeys;

  return {
    outcomeId: "OUT-0488",
    expectedObserved: failsClosed ? "ERROR" : "PASS",
    verdict,
    weakExitOnlyPassRejected: weakExitOnlyPass,
    detail:
      failsClosed && !namesAllKeys
        ? `build fails closed but diagnostic does not name all removed keys [${keys.join(",")}]`
        : failsClosed
          ? "fails closed and names all removed keys"
          : "removed key did not fail the build (or exit codes missing)",
    namedC1: named1,
    namedC2: named2,
  };
}

export function weakExitOnly0488(exitCode) {
  return { verdict: exitCode !== 0 ? "PASS" : "FAIL", strict: false };
}