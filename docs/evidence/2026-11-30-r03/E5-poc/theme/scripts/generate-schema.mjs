/**
 * R3-D4: schema generation from the single TS source of truth.
 * Emits TWO artifacts and records actual derivation capability:
 *   overlay.schema.json   — user-file semantics: config-map objects fully optional,
 *                           entity-array item schemas KEEP required fields.
 *   effective.schema.json — post-merge completeness: required exactly as TS declares.
 * Additional rules: additionalProperties:false on every config-map object AND on entity
 * items (typos are errors); enum + description + deprecated derivation recorded.
 * `default` is NOT derivable from plain TS types — the generator records its absence;
 * defaults live in the theme loader (single defaults home).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createGenerator } from "ts-json-schema-generator";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "..");
const OUT = join(ROOT, "src/schemas");
mkdirSync(OUT, { recursive: true });

const base = createGenerator({
	path: join(ROOT, "src/config-schema.ts"),
	type: "SuntoryConfig",
	expose: "none",
	topRef: false,
	skipTypeCheck: true, // plain tsc is run separately (see repro.sh); generator's internal program diverges
}).createSchema("SuntoryConfig");

// close unknown properties at every object level AND normalize @deprecated to boolean
// (ts-json-schema-generator emits the JSDoc text as a string; AJV's meta-schema rejects it)
function closeProps(node) {
	if (!node || typeof node !== "object") return;
	if (Array.isArray(node)) return node.forEach(closeProps);
	if (node.properties || node.type === "object") node.additionalProperties = false;
	if (node.deprecated !== undefined) node.deprecated = true;
	for (const v of Object.values(node)) closeProps(v);
}
closeProps(base);

// overlay variant: strip required ONLY outside array-item subtrees
function stripMapRequired(node, inItems = false) {
	if (!node || typeof node !== "object") return;
	if (Array.isArray(node)) return node.forEach((x) => stripMapRequired(x, inItems));
	if (!inItems && node.required && node.properties) delete node.required;
	if (node.items) stripMapRequired(node.items, true);
	if (node.properties) for (const v of Object.values(node.properties)) stripMapRequired(v, inItems);
	if (node.$defs) for (const v of Object.values(node.$defs)) stripMapRequired(v, inItems);
	if (node.definitions) for (const v of Object.values(node.definitions)) stripMapRequired(v, inItems);
}

const overlay = structuredClone(base);
stripMapRequired(overlay);

function finalize(schema, kind) {
	schema.$schema = "https://json-schema.org/draft/2020-12/schema";
	schema.$id = `https://suntory-theme.dev/schemas/config-${kind}-v1.json`;
	schema.title = `suntory-theme configuration (${kind}) v1`;
	return schema;
}
writeFileSync(join(OUT, "overlay.schema.json"), JSON.stringify(finalize(overlay, "overlay"), null, 2) + "\n");
writeFileSync(join(OUT, "effective.schema.json"), JSON.stringify(finalize(structuredClone(base), "effective"), null, 2) + "\n");

// derivation report
const meta = (p) => {
	const j = JSON.parse(readFileSync(join(OUT, p), "utf8"));
	const s = JSON.stringify(j);
	return {
		rootProps: Object.keys(j.properties ?? {}),
		descriptionDerived: s.includes('"description"'),
		enumDerived: s.includes('"enum"'),
		deprecatedDerived: s.includes('"deprecated"'),
		defaultDerived: s.includes('"default"'),
	};
};
console.log("[gen] overlay:", JSON.stringify(meta("overlay.schema.json")));
console.log("[gen] effective required kept:", JSON.stringify(JSON.parse(readFileSync(join(OUT, "effective.schema.json"), "utf8")).properties?.site?.required ?? null));
