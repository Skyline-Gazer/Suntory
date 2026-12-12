import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const require = createRequire(resolve("package.json"));
const ts = require("typescript");
const url = pathToFileURL(require.resolve("astro/zod")).href;
const source = execFileSync("git", ["cat-file","blob","9c37b6258ca350638e06474e722e28f36b4157af:src/integration/config-schema.ts"], {encoding:"utf8"});
const {outputText} = ts.transpileModule(source.replace('"astro/zod"', JSON.stringify(url)), {compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ESNext}});
const baseline = await import("data:text/javascript;base64,"+Buffer.from(outputText).toString("base64"));
const candidate = await import(pathToFileURL(resolve(process.argv[2], "pnpm/node_modules/suntory-theme/dist/config/index.js")));
const fixture = () => ({site:{title:"T"},locales:{default:"en",supported:["en"]},legacyComments:true});
function contract(parser) {
  const parsed = parser("fixture", fixture);
  assert.match(parsed.deprecations.join("\n"), /CONFIG_REMOVED_KEY.*legacyComments.*fix=remove.*OUT-0488/);
  assert.equal("legacyComments" in parsed.config, false);
}
assert.throws(()=>contract(baseline.parseSuntoryConfig), {code:"ERR_ASSERTION"});
console.log("RED", "frozen baseline warns under the generic deprecation code");
contract(candidate.parseSuntoryConfig);
console.log("GREEN", "installed candidate emits required removed-key diagnostic and strips value");
const linked = pathToFileURL(resolve("package.json")).href;
assert.notEqual(linked, pathToFileURL(resolve(process.argv[2], "pnpm/node_modules/suntory-theme/package.json")).href);
