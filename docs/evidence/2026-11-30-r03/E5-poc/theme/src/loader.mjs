/**
 * R3 PoC loader: single defaults home + two-phase validation + client/server split.
 *
 * Flow (contract candidate):
 *   suntory.yaml → parse (hardened: no aliases/tags/multi-doc, dup keys rejected)
 *     → validateOverlay (pre-merge; unknown key/type/entity-required errors)
 *     → deepMerge(defaults, overlay)  // objects deep, arrays replaced, null explicit
 *     → validateEffective (post-merge completeness; schema drift guard)
 *     → split → { server: full, client: whitelist-only }
 *
 * Defaults live HERE (not in the JSON Schema): plain TS types cannot carry `default`
 * (derivation report, generate-schema.mjs). Single source, no duplication.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseAllDocuments, isAlias, isMap, isSeq } from "yaml";
import Ajv2020 from "ajv/dist/2020.js";
import overlaySchema from "./schemas/overlay.schema.json" with { type: "json" };
import effectiveSchema from "./schemas/effective.schema.json" with { type: "json" };

export const defaults = {
	site: { title: "Default Title", lang: "zh-CN", timeZone: "Asia/Shanghai" },
	profile: { name: "", links: [] },
	nav: { items: [{ preset: "home" }, { preset: "archive" }] },
	features: {
		comment: { enable: false },
		analytics: { googleAnalyticsId: "" },
		demoPage: true,
	},
};

/**
 * R3-D5 public client whitelist. Only these paths are serialized into the client
 * virtual module; everything else (credentials, internal switches, build paths)
 * stays server/build-only. Dot paths; arrays are whole-value entries.
 */
export const CLIENT_WHITELIST = [
	"site.title",
	"site.lang",
	"site.timeZone",
	"profile.name",
	"profile.links",
	"nav.items",
	"features.comment.enable",
	"features.analytics.googleAnalyticsId",
];

const ajvOverlay = new Ajv2020({ allErrors: true, strict: false });
const ajvEffective = new Ajv2020({ allErrors: true, strict: false });
const checkOverlay = ajvOverlay.compile(overlaySchema);
const checkEffective = ajvEffective.compile(effectiveSchema);

function isPlainObject(v) {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function deepMerge(base, over) {
	if (!isPlainObject(base) || !isPlainObject(over)) return over;
	const out = { ...base };
	for (const [k, v] of Object.entries(over)) {
		out[k] = k in base ? deepMerge(base[k], v) : v;
	}
	return out;
}

function fmtErrors(errors, file) {
	return errors
		.map((e) => {
			const path = e.instancePath ? e.instancePath.slice(1).replaceAll("/", ".") : "(root)";
			const where = `${file}'s ${path}`;
			if (e.keyword === "additionalProperties") return `  ${where}: unknown key '${e.params.additionalProperty}'`;
			if (e.keyword === "required") return `  ${where}: missing required '${e.params.missingProperty}'`;
			return `  ${where}: ${e.message}`;
		})
		.join("\n");
}

/** Hardened YAML parse (R3-D6 behaviors are asserted in run-tests.mjs). */
export function parseYamlSafe(text, file) {
	if (text.trim() === "") return null; // empty file = no overrides (old-product rule)
	const docs = parseAllDocuments(text, { uniqueKeys: true, mergeKeys: false, logLevel: "error" });
	if (docs.length > 1) throw new Error(`${file}: multi-document YAML is not allowed (single mapping only)`);
	const doc = docs[0];
	if (!doc) return null; // comments-only → no document node
	if (doc.errors.length) throw new Error(`${file}: ${doc.errors[0].message}`);
	if (doc.warnings.length) throw new Error(`${file}: ${doc.warnings[0].message}`);
	const seen = new Set();
	(function walk(node) {
		if (!node || typeof node !== "object") return;
		if (isAlias(node)) throw new Error(`${file}: YAML aliases are not allowed in config (deterministic merge only)`);
		if (seen.has(node)) throw new Error(`${file}: recursive/aliased structure detected`);
		seen.add(node);
		if (isMap(node)) {
			for (const it of node.items) {
				if (it.key?.value === "<<") throw new Error(`${file}: merge keys (<<) are not allowed in config`);
				walk(it.value);
			}
		}
		else if (isSeq(node)) for (const it of node.items) walk(it);
	})(doc.contents);
	return doc.toJS({ maxAliasCount: 0 });
}

export function pickWhitelisted(config, paths) {
	const out = {};
	for (const p of paths) {
		const seg = p.split(".");
		let src = config;
		let dst = out;
		for (let i = 0; i < seg.length; i++) {
			if (src == null || !(seg[i] in src)) break;
			if (i === seg.length - 1) dst[seg[i]] = src[seg[i]];
			else {
				dst[seg[i]] ??= {};
				dst = dst[seg[i]];
				src = src[seg[i]];
			}
		}
	}
	return out;
}

// Test helper (R3-D4): post-merge completeness check exposed for the assertion suite.
export function validateEffective(obj) {
	return checkEffective(obj) ? null : fmtErrors(checkEffective.errors, "effective");
}

/**
 * Load theme config from root/suntory.yaml.
 * @returns {{ effective: object, client: object, source: string|null }}
 */
export function loadThemeConfig(root, { file = "suntory.yaml" } = {}) {
	const path = join(root, file);
	let overlay = {};
	let source = null;
	if (existsSync(path)) {
		source = file;
		const raw = parseYamlSafe(readFileSync(path, "utf8"), file);
		if (raw === null) {
			return {
				effective: structuredClone(defaults),
				client: pickWhitelisted(defaults, CLIENT_WHITELIST),
				source: `${file} (empty → defaults)`,
			};
		}
		if (!isPlainObject(raw)) throw new Error(`${file}: top level must be a mapping`);
		if (!checkOverlay(raw)) throw new Error(`Invalid suntory-theme configuration (pre-merge):\n${fmtErrors(checkOverlay.errors, file)}`);
		overlay = raw;
	}
	const effective = deepMerge(structuredClone(defaults), overlay);
	if (!checkEffective(effective)) {
		throw new Error(`Invalid suntory-theme configuration (post-merge):\n${fmtErrors(checkEffective.errors, file)}`);
	}
	return { effective, client: pickWhitelisted(effective, CLIENT_WHITELIST), source };
}
