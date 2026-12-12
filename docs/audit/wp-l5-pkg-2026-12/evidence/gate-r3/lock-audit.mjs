import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const require = createRequire(resolve("package.json"));
const {parseAllDocuments}=require("yaml");
const raw = execFileSync("git", ["cat-file","blob","9c37b6258ca350638e06474e722e28f36b4157af:pnpm-lock.yaml"], {encoding:"utf8"});
const docs = (s) => parseAllDocuments(s).map(d => {assert.equal(d.errors.length,0);return d.toJS()});
const [before,after]=[raw,readFileSync("pnpm-lock.yaml","utf8")].map(docs);
assert.equal(before.length, after.length);
for(let n=0;n<before.length;n++) {
 for(const section of ["packages","snapshots"]) {
  assert.deepEqual(after[n][section],before[n][section]);
  console.log(n,section,Object.keys(before[n][section]).length,"identical");
 }
 const combine = (doc) => Object.assign({},...Object.values(doc.importers["."]));
 const a=combine(before[n]);console.log(a["@iconify/utils"]);delete a["@iconify/utils"];assert.deepEqual(a,combine(after[n]));
}
