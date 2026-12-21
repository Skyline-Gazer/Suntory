import { readFileSync } from "node:fs";
import { verifyP15WorkflowWiring } from "./lib/ci-p15-wiring.mjs";

const buildYaml = readFileSync(".github/workflows/build.yml", "utf8");
const qualificationYaml = readFileSync(
	".github/workflows/qualification.yml",
	"utf8",
);

const result = verifyP15WorkflowWiring({ buildYaml, qualificationYaml });
if (!result.ok) {
	throw new Error("P-15 workflow wiring verification failed");
}
process.stdout.write(`${JSON.stringify(result.receipt, null, 2)}\n`);
