import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ConfigError } from "./config-schema";

/**
 * Default YAML parser resolution. `yaml` is a direct dependency of this
 * package, so normal Node package resolution applies first (works for
 * consumers installing the exported integration under standard pnpm/npm —
 * Sourcery review finding, PR #117); the hoisted-store candidate remains as
 * a fallback for this repository's own build, and when both are unavailable
 * (plain Node test processes inject their own parser) the hook requires an
 * injected parser and fails closed.
 */
export function defaultYamlParse(): (text: string) => unknown {
	const here = path.dirname(fileURLToPath(import.meta.url));
	const requireFromHere = createRequire(`${here}/__proxy__.js`);
	const candidates = [
		"yaml",
		`${here}/../../node_modules/.pnpm/node_modules/yaml/dist/index.js`,
	];
	for (const candidate of candidates) {
		try {
			const yaml = requireFromHere(candidate) as {
				parse: (text: string) => unknown;
			};
			if (typeof yaml.parse === "function") return yaml.parse;
		} catch {
			// try the next candidate
		}
	}
	throw new ConfigError("CONFIG_PARSER_MISSING", {
		file: "astro.config.mjs",
		path: "suntoryTheme.parseYaml",
		expected: "injected YAML 1.2 parse function",
		receivedType: "absent",
		fix: "pass parseYaml (e.g. import { parse } from 'yaml') to suntoryTheme()",
	});
}
