import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { verifyFrozenDigest } from "./digest.mjs";

export const POC5_C1_SHA256 = "6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2";

/**
 * Packed npm consumer install + optional script (fails closed on digest mismatch first).
 */
export function runPackedConsumer({
  workDir,
  tarballPath,
  expectedSha256 = POC5_C1_SHA256,
  manager = "npm",
  runScript,
}) {
  const gate = verifyFrozenDigest(tarballPath, expectedSha256);
  if (!gate.ok) return { ok: false, stage: "digest_gate", gate };

  fs.mkdirSync(workDir, { recursive: true });
  const pkgPath = path.join(workDir, "package.json");
  if (!fs.existsSync(pkgPath)) {
    fs.writeFileSync(
      pkgPath,
      JSON.stringify(
        {
          name: "poc-consumer-smoke",
          private: true,
          dependencies: { "suntory-theme": `file:${path.resolve(tarballPath)}` },
        },
        null,
        2,
      ) + "\n",
    );
  }

  const installCmd = manager === "pnpm" ? "pnpm" : "npm";
  const installArgs = manager === "pnpm" ? ["install", "--ignore-scripts"] : ["install", "--ignore-scripts"];
  let installExit;
  try {
    execFileSync(installCmd, installArgs, { cwd: workDir, stdio: "pipe" });
    installExit = 0;
  } catch (e) {
    installExit = e.status ?? 1;
  }
  if (installExit !== 0) return { ok: false, stage: "install", exitCode: installExit };

  if (!runScript) return { ok: true, stage: "install", exitCode: 0 };

  let scriptExit;
  try {
    execFileSync(installCmd, ["run", runScript], { cwd: workDir, stdio: "pipe" });
    scriptExit = 0;
  } catch (e) {
    scriptExit = e.status ?? 1;
  }
  return { ok: scriptExit === 0, stage: "run", exitCode: scriptExit };
}