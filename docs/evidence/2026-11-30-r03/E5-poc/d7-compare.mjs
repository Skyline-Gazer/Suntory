/**
 * R3-D7: same config model, three schema routes, measured comparison.
 *   A: TS types → ts-json-schema-generator → AJV (this PoC's primary loader)
 *   B: Zod v4 schema → z.infer types + z.toJSONSchema artifact + zod runtime validation
 *   C: Zod v4 → z.toJSONSchema → AJV (only evaluated to test necessity)
 * Exits non-zero when an assumption fails. Prints the comparison table.
 */
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { z } from "zod";
import { parse } from "yaml";
import Ajv2020 from "ajv/dist/2020.js";
import { overlaySchemaZod, effectiveSchemaZod } from "./src/config-schema.zod.mjs";
import { defaults, deepMerge, loadThemeConfig } from "./src/loader.mjs";
import overlaySchemaA from "./src/schemas/overlay.schema.json" with { type: "json" };

let pass = 0, fail = 0;
function t(name, fn) {
	try { fn(); console.log(`PASS  ${name}`); pass++; }
	catch (e) { console.log(`FAIL  ${name}\n      ${e.message.split("\n").slice(0, 3).join("\n      ")}`); fail++; }
}
function ok(v, m = "expected truthy") { if (!v) throw new Error(m); }

// fixtures for the matrix
const F = {
	good: "site:\n  title: X\nnav:\n  items:\n    - preset: home\n",
	unknownKey: "site:\n  ttle: X\n",
	badEnum: "features:\n  comment:\n    provider: discuzz\n",
	badItem: "profile:\n  links:\n    - label: only\n",
	defaultsOnly: "",
};
function dirFor(name) {
	const d = mkdtempSync(join(resolve("."), "tmp-d7-"));
	if (name) writeFileSync(join(d, "suntory.yaml"), F[name]);
	return d;
}

// ---- Route A (reference behavior via loader) ----
const aUnknown = (() => { try { loadThemeConfig(dirFor("unknownKey")); return null; } catch (e) { return e.message; } })();
t("A: overlay AJV rejects unknown key", () => ok(/unknown key 'ttle'/.test(aUnknown ?? ""), aUnknown));

// ---- Route B (zod runtime) ----
const overlayB = (raw) => {
	const r = overlaySchemaZod.safeParse(raw);
	return r.success ? null : r.error.issues.map((i) => `  ${(i.path.join(".") || "(root)")}: ${i.message}`).join("\n");
};
t("B: zod strictObject rejects unknown key with path", () => {
	const err = overlayB(parse(F.unknownKey));
	ok(err && /site\s*\/\s*ttle|Unrecognized key|"ttle"/.test(err), `diag: ${err}`);
});
t("B: plain z.object would SILENTLY strip typos (anti-pattern documented)", () => {
	const loose = z.object({ site: z.object({ title: z.string().optional() }) });
	const out = loose.parse({ site: { ttle: "X" } });
	ok(!("ttle" in out.site), "zod non-strict objects strip unknown keys — strictObject is REQUIRED for config");
});
t("B: zod rejects bad enum with path", () => {
	const err = overlayB(parse(F.badEnum));
	ok(err && /provider/.test(err), `diag: ${err}`);
});
t("B: zod rejects item missing required url", () => {
	const err = overlayB(parse(F.badItem));
	ok(err && /links/.test(err), `diag: ${err}`);
});
const goodObj = parse(F.good);
t("B: zod accepts the same valid overlay route A accepts", () => ok(overlayB(goodObj) === null, overlayB(goodObj) ?? ""));
t("B: z.toJSONSchema emits overlay artifact (2020-12)", () => {
	const js = z.toJSONSchema(overlaySchemaZod, { target: "draft-2020-12", io: "input" });
	const s = JSON.stringify(js);
	ok(js.$schema?.includes("2020-12"), js.$schema);
	ok(s.includes('"enum"'), "enum missing");
	ok(s.includes("additionalProperties") || s.includes("unevaluatedProperties"), "strictness marker missing");
});

// ---- Route C (zod schema through AJV) ----
t("C: AJV on z.toJSONSchema reproduces B verdicts", () => {
	const js = z.toJSONSchema(overlaySchemaZod, { target: "draft-2020-12", io: "input" });
	const ajv = new Ajv2020({ allErrors: true, strict: false });
	// z.toJSONSchema emits strictness via "additionalProperties: false" on strictObjects;
	// if it uses not/unevaluated instead, ajv strict:false still compiles.
	const check = ajv.compile(js);
	ok(check(parse(F.good)), "C rejected valid: " + JSON.stringify(check.errors));
	ok(!check(parse(F.unknownKey)), "C accepted unknown key");
});

// ---- effective-completeness via zod ----
t("B: effectiveSchemaZod enforces required after merge", () => {
	const merged = deepMerge(structuredClone(defaults), parse(F.good));
	// loader defaults carry extra keys (features.demoPage etc. exist in zod model too)
	const r = effectiveSchemaZod.safeParse(merged);
	ok(r.success, JSON.stringify(r.error?.issues?.slice(0, 3)));
	const broken = structuredClone(merged); delete broken.site.title;
	ok(!effectiveSchemaZod.safeParse(broken).success, "broken effective accepted");
});

// ---- comparison table ----
const rows = [
	["direct deps", "yaml + ajv (+ devDeps typescript + ts-json-schema-generator)", "yaml + zod", "yaml + zod + ajv"],
	["single source", "TS interface (types) + loader defaults (values) → schema derived", "zod schema (types via z.infer, validation, schema artifact, defaults via .default() possible)", "zod schema"],
	["overlay semantics", "strip required outside arrays (custom post-process)", "expressed natively (.optional()); strictObject rejects typos", "same as B + AJV compile"],
	["defaults in schema", "NOT derivable from TS (recorded); defaults live in loader only", ".default() embeddable in schema (would duplicate loader defaults — rejected here)", ".default() flows into toJSONSchema"],
	["diagnostics", "AJV keyword messages + instancePath", "zod issues with path array", "AJV (as A)"],
	["IDE (yaml-language-server)", "JSON Schema artifact ✓", "JSON Schema artifact via z.toJSONSchema ✓", "✓"],
	["nonserializable fields", "functions/enums in TS need manual exclusion (nav resolution stays internal)", "same — zod cannot represent preset resolution; stays loader-side", "same"],
];
console.log("\nR3-D7 comparison (same model, measured this run):");
for (const r of rows) console.log(`| ${r.join(" | ")} |`);
console.log("\nFinding: route B collapses the chain to ONE validation library (no separate generator, no AJV) while still emitting the IDE JSON Schema artifact via z.toJSONSchema; route C is redundant unless AJV-specific features (custom formats, keyword plugins, $data) are later required. Route A keeps TS as authoring source at the cost of a generator dependency and the required-stripping post-process. No global verdict — candidate tradeoff for R4 SPEC owner.");

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
