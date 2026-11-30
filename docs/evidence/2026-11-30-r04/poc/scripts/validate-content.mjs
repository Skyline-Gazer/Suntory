#!/usr/bin/env node
// Read-only content validator: validates frontmatter against the Astro-generated
// JSON Schema (.astro/collections/posts.schema.json) and prints deterministic,
// structured diagnostics. NEVER writes files; NEVER echoes frontmatter values.
import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse as parseYaml } from "yaml";

const SCHEMA = ".astro/collections/posts.schema.json";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const target = args.find((a) => !a.startsWith("--")) || "src/content/posts";
if (!fs.existsSync(target)) {
	console.error(`error: target does not exist: ${target}`);
	process.exit(3);
}

const HINTS = {
	required: "add this required field",
	additionalProperties: "unknown key; check spelling against the schema/docs",
	type: "fix the value type",
	format: "use RFC3339, e.g. 2026-01-31T09:30:00Z",
	enum: "use one of the allowed values",
};

const schemaPath = path.resolve(SCHEMA);
if (!fs.existsSync(schemaPath)) {
	console.error(`schema missing: run \`npx astro sync\` to generate ${SCHEMA}`);
	process.exit(2);
}
const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
const ajv = new Ajv2020({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(schema);

// Defense in depth: validator output must not leak sensitive values.
const redact = (s) =>
	s
		.replace(/({{SECRET_\w+}})/g, "***")
		.replace(/(password"?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,}\]]+)/gi, "$1***");

function walk(dir) {
	if (!fs.existsSync(dir)) return [];
	const st = fs.statSync(dir);
	if (st.isFile()) return /\.mdx?$/.test(dir) ? [dir] : [];
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) return walk(p);
		return /\.mdx?$/.test(e.name) ? [p] : [];
	});
}

const diagnostics = [];
for (const file of walk(target)) {
	const raw = fs.readFileSync(file, "utf8");
	const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (!m) {
		diagnostics.push({ file, path: "$", keyword: "missing_frontmatter", message: "no frontmatter block", hint: "add a --- block at file start" });
		continue;
	}
	let data;
	try {
		data = parseYaml(m[1]);
	} catch (e) {
		diagnostics.push({ file, path: "$", keyword: "yaml_parse", message: redact(String(e.message)).slice(0, 200), hint: "fix YAML syntax" });
		continue;
	}
	const ok = validate(data ?? {});
	if (!ok) {
		for (const err of validate.errors) {
			let p = "$" + (err.instancePath || "").split("/").filter(Boolean).map((seg) => "." + seg).join("");
			if (err.keyword === "additionalProperties" && err.params?.additionalProperty) p += "." + err.params.additionalProperty;
			diagnostics.push({
				file: path.relative(process.cwd(), file),
				path: p,
				keyword: err.keyword,
				message: redact(err.message || ""),
				hint: HINTS[err.keyword] ?? null,
			});
		}
	}
}

diagnostics.sort((a, b) => a.file.localeCompare(b.file) || a.path.localeCompare(b.path));
if (asJson) {
	console.log(JSON.stringify({ target, ok: diagnostics.length === 0, diagnostics }, null, 2));
} else {
	for (const d of diagnostics)
		console.log(`${d.file}  ${d.path}  [${d.keyword}] ${d.message}${d.hint ? ` — hint: ${d.hint}` : ""}`);
	console.log(diagnostics.length ? `\n${diagnostics.length} problem(s)` : "all frontmatter valid");
}
process.exit(diagnostics.length ? 1 : 0);
