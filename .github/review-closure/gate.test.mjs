import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluate } from "./gate.mjs";
const cases = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));
for (const c of cases) test(c.name, () => { const result = evaluate(c.snapshot); if (c.expected === "REVIEW_EVIDENCE_PASS") assert.equal(result.verdict, c.expected); else { assert.equal(result.verdict, "BLOCKED"); assert.ok(result.blockers.some(b => b.code === c.expected), JSON.stringify(result)); } });
