// suntory-theme configuration schema (YAML 1.2) — L5-WP-11A.
//
// The theme's effective configuration lives in a site-owned YAML file (YAML
// 1.2 core schema, parsed by the caller-supplied parser). This module defines
// the schema (zod strictObject: unknown keys fail closed with redacted
// values) and the diagnostics taxonomy shared with the integration entry:
//
//   CONFIG_TYPE           value type mismatch (received value redacted)
//   CONFIG_UNKNOWN_KEY    unrecognized key (strictObject)
//   CONFIG_SCHEMA         any other schema violation
//   CONFIG_PATH_*         content path escape/symlink/absolute violations
//
// The parser is injected (`parseYaml`) rather than imported: this module must
// load identically from Astro build code and from plain `node --import tsx`
// test processes, and the root dependency set intentionally exposes only one
// YAML implementation path. Callers pass `yaml`'s `parse` (YAML 1.2) or an
// equivalent.
import { z } from "astro/zod";

const LOCALE_TAG = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;

// Route segments owned by the theme; a taxonomy term slug must never shadow
// them. Mirrors the built-in route table (rss.xml/atom.xml/llms.txt/...).
export const RESERVED_TERM_SEGMENTS: ReadonlySet<string> = new Set([
	"admin",
	"api",
	"_astro",
	"posts",
	"tags",
	"archive",
	"categories",
	"sitemap.xml",
	"rss.xml",
	"atom.xml",
	"llms.txt",
	"llms-full.txt",
]);

export type SuntoryConfig = {
	site: { title: string; description: string; timeZone: string };
	locales: { default: string; supported: string[] };
	content: { root: string; posts: string; pages: string };
	archive: { pageSize: number };
	feeds: { limit: number };
	taxonomies: {
		tags: Record<
			string,
			{ label: Record<string, string>; slug: Record<string, string> }
		>;
	};
	build: { instant?: string };
	devPrivatePreview: boolean;
};

const termSchema = z.strictObject({
	label: z.record(z.string(), z.string()).default({}),
	slug: z.record(z.string(), z.string()).default({}),
});

const suntoryConfigSchemaImpl: z.ZodType<SuntoryConfig> = z.strictObject({
	site: z.strictObject({
		title: z.string().min(1),
		description: z.string().default(""),
		timeZone: z.string().default("UTC"),
	}),
	locales: z.strictObject({
		default: z.string().regex(LOCALE_TAG),
		supported: z.array(z.string().regex(LOCALE_TAG)).min(1),
	}),
	content: z
		.strictObject({
			root: z.string().default("content"),
			posts: z.string().default("content/posts"),
			pages: z.string().default("content/pages"),
		})
		.default({
			root: "content",
			posts: "content/posts",
			pages: "content/pages",
		}),
	archive: z
		.strictObject({ pageSize: z.number().int().min(1).max(100).default(10) })
		.default({ pageSize: 10 }),
	feeds: z
		.strictObject({ limit: z.number().int().min(1).max(100).default(20) })
		.default({ limit: 20 }),
	taxonomies: z
		.strictObject({ tags: z.record(z.string(), termSchema).default({}) })
		.default({ tags: {} }),
	build: z.strictObject({ instant: z.string().optional() }).default({}),
	// Dev-only opt-in preview of private content. Production is always
	// fail-closed: the projected value is false there regardless of the input.
	devPrivatePreview: z.boolean().default(false),
});

export const suntoryConfigSchema: typeof suntoryConfigSchemaImpl =
	suntoryConfigSchemaImpl;

export class ConfigError extends Error {
	override name = "ConfigError";
	code: string;
	file: string;
	path: string;

	constructor(
		code: string,
		detail: {
			file: string;
			path?: string;
			expected?: string;
			receivedType?: string;
			fix?: string;
		},
	) {
		const parts = [`[${code}] file=${detail.file}`];
		if (detail.path !== undefined) parts.push(`path=${detail.path}`);
		if (detail.expected !== undefined)
			parts.push(`expected=${detail.expected}`);
		if (detail.receivedType !== undefined) {
			parts.push(`received=${detail.receivedType}`);
		}
		if (detail.fix !== undefined) parts.push(`fix=${detail.fix}`);
		super(parts.join(" "));
		this.code = code;
		this.file = detail.file;
		this.path = detail.path ?? "(root)";
	}
}

/** Redact a raw value for diagnostics: only its type is ever printed. */
export function redact(value: unknown): string {
	if (value === null) return "null";
	if (Array.isArray(value)) return `array(len=${value.length})`;
	if (typeof value === "string" && value.length > 0) return "string(len>0)";
	return typeof value;
}

function zodDiagnostics(error: z.ZodError, file: string): ConfigError[] {
	const issues = error.issues ?? [];
	const diagnostics = issues.map((issue) => {
		const at = issue.path.length > 0 ? issue.path.join(".") : "(root)";
		const code =
			issue.code === "unrecognized_keys"
				? "CONFIG_UNKNOWN_KEY"
				: "CONFIG_SCHEMA";
		return new ConfigError(code, {
			file,
			path: at,
			expected:
				issue.code === "unrecognized_keys" ? "no unknown keys" : "valid value",
			receivedType:
				"received" in issue && typeof issue.received === "string"
					? issue.received
					: issue.code,
			fix:
				issue.code === "unrecognized_keys"
					? "remove unknown keys; values are redacted"
					: "correct the field type or value",
		});
	});
	return diagnostics.length > 0
		? diagnostics
		: [
				new ConfigError("CONFIG_SCHEMA", {
					file,
					expected: "valid configuration",
				}),
			];
}

export type ParsedSuntoryConfig = {
	config: SuntoryConfig;
	/** Structured deprecation warnings (accepted keys scheduled for removal). */
	deprecations: string[];
};

/**
 * Parse and validate the site-owned YAML 1.2 configuration. The raw YAML is
 * parsed by the injected parser; all validation happens on the parsed object
 * so the module stays parser-agnostic. Deprecated keys are migrated before
 * strict validation; unknown non-deprecated keys fail closed; values in
 * diagnostics are redacted.
 */
export function parseSuntoryConfig(
	raw: string,
	parseYaml: (text: string) => unknown,
	file = "suntory.config.yaml",
): ParsedSuntoryConfig {
	let parsed: unknown;
	try {
		parsed = parseYaml(raw);
	} catch {
		// Parser error text is never interpolated into the diagnostic
		// (CodeRabbit review finding, PR #112): an injected parser can embed
		// configuration values in its error message; the yaml library reports
		// positions, but the injected contract makes no guarantee. The caught
		// error is intentionally discarded — its text may echo document values.
		throw new ConfigError("CONFIG_SCHEMA", {
			file,
			expected: "parseable YAML 1.2 document",
			receivedType: "parse error",
			fix: "fix the YAML syntax (position details withheld; parser errors may echo document values)",
		});
	}
	if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
		throw new ConfigError("CONFIG_TYPE", {
			file,
			path: "(root)",
			expected: "mapping",
			receivedType: redact(parsed),
			fix: "the configuration root must be a YAML mapping",
		});
	}
	// Deprecated-key migration runs BEFORE strict validation (Devin/Sourcery
	// review findings, PR #112): `pageSize`/`feedLimit`/`legacyComments` are
	// unknown to the strict schema, so unmigrated they abort setup with
	// CONFIG_UNKNOWN_KEY instead of warning. extractDeprecations mutates the
	// parsed object in place (translated aliases applied, removed keys
	// deleted), so the schema then sees only canonical keys; invalid canonical
	// sections still fail strict validation below.
	const deprecations = extractDeprecations(
		parsed as Record<string, unknown>,
		file,
	);
	const result = suntoryConfigSchema.safeParse(parsed);
	if (!result.success) {
		const diagnostics = zodDiagnostics(result.error, file);
		throw diagnostics[0];
	}
	return { config: result.data, deprecations };
}

// Deprecated keys are accepted with a structured warning and applied to their
// replacement path when the value validates; they never fail the build.
const DEPRECATED_KEYS: Array<{
	path: string[];
	label: string;
	replacement: string | null;
	apply: boolean;
}> = [
	{
		path: ["legacyComments"],
		label: "legacyComments",
		replacement: null,
		apply: false,
	},
	{
		path: ["pageSize"],
		label: "pageSize",
		replacement: "archive.pageSize",
		apply: true,
	},
	{
		path: ["feedLimit"],
		label: "feedLimit",
		replacement: "feeds.limit",
		apply: true,
	},
];

function hasPath(object: Record<string, unknown>, segments: string[]): boolean {
	let cursor: unknown = object;
	for (const segment of segments) {
		if (
			cursor === null ||
			typeof cursor !== "object" ||
			Array.isArray(cursor)
		) {
			return false;
		}
		if (!Object.hasOwn(cursor, segment)) return false;
		cursor = (cursor as Record<string, unknown>)[segment];
	}
	return true;
}

function setPath(
	object: Record<string, unknown>,
	segments: string[],
	value: unknown,
): void {
	let cursor = object;
	for (let index = 0; index < segments.length - 1; index += 1) {
		const next = cursor[segments[index]];
		if (next === undefined) {
			// Create the parent only when it is absent (Devin review finding,
			// PR #112 round 2): an existing non-mapping parent (`archive: false`)
			// must stay intact so strict validation rejects it — migrating an
			// alias into it would silently mask the invalid section.
			cursor[segments[index]] = {};
		} else if (
			next === null ||
			typeof next !== "object" ||
			Array.isArray(next)
		) {
			return;
		}
		cursor = cursor[segments[index]] as Record<string, unknown>;
	}
	cursor[segments[segments.length - 1]] = value;
}

function deletePath(object: Record<string, unknown>, segments: string[]): void {
	let cursor: unknown = object;
	for (let index = 0; index < segments.length - 1; index += 1) {
		if (
			cursor === null ||
			typeof cursor !== "object" ||
			Array.isArray(cursor)
		) {
			return;
		}
		cursor = (cursor as Record<string, unknown>)[segments[index]];
	}
	if (cursor !== null && typeof cursor === "object" && !Array.isArray(cursor)) {
		delete (cursor as Record<string, unknown>)[segments[segments.length - 1]];
	}
}

function extractDeprecations(
	raw: Record<string, unknown>,
	file: string,
): string[] {
	const deprecations: string[] = [];
	for (const entry of DEPRECATED_KEYS) {
		if (!hasPath(raw, entry.path)) continue;
		const value = getPathValue(raw, entry.path);
		const valid =
			value !== null &&
			value !== undefined &&
			(entry.label === "pageSize" || entry.label === "feedLimit"
				? typeof value === "number" &&
					Number.isInteger(value) &&
					value >= 1 &&
					value <= 100
				: true);
		if (entry.apply && entry.replacement !== null && valid) {
			const replacement = entry.replacement.split(".");
			if (!hasPath(raw, replacement)) {
				setPath(raw, replacement, value);
			}
		}
		deletePath(raw, entry.path);
		deprecations.push(
			entry.replacement
				? `[CONFIG_DEPRECATED_KEY] file=${file} path=${entry.label} replacement=${entry.replacement} fix=rename ${entry.label} to ${entry.replacement}; the deprecated alias is accepted with a warning`
				: `[CONFIG_DEPRECATED_KEY] file=${file} path=${entry.label} replacement=none fix=remove ${entry.label}; the deprecated setting is ignored and accepted with a warning`,
		);
	}
	return deprecations;
}

function getPathValue(
	object: Record<string, unknown>,
	segments: string[],
): unknown {
	let cursor: unknown = object;
	for (const segment of segments) {
		if (
			cursor === null ||
			typeof cursor !== "object" ||
			Array.isArray(cursor)
		) {
			return undefined;
		}
		cursor = (cursor as Record<string, unknown>)[segment];
	}
	return cursor;
}
