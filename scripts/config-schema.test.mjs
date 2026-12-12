// L5-WP-11A TDD support (suntory-theme integration, src/integration/*).
//
// Regression coverage for PR #112 review rounds 1–2:
//   - deprecated root-level aliases (pageSize/feedLimit/legacyComments)
//     migrate BEFORE strict validation, so setup warns instead of aborting
//     (Devin-0007);
//   - an explicit canonical value takes precedence over a legacy alias;
//   - an existing NON-MAPPING parent (`archive: false` / `feeds: 3`) stays
//     intact so strict validation rejects it — alias migration must not
//     mask an invalid section (Devin round 2);
//   - parser error text never reaches ConfigError messages (CodeRabbit):
//     an injected parser whose error embeds document values cannot leak them;
//   - unknown non-deprecated keys still fail closed.

import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import {
	ConfigError,
	parseSuntoryConfig,
} from "../src/integration/config-schema.ts";

// Injected parser: identity over a prebuilt object (the module contract is
// parser-agnostic; validation happens on the parsed object).
const parseObj = (obj) => () => obj;

function failureOf(fn) {
	try {
		fn();
	} catch (error) {
		assert.ok(
			error instanceof ConfigError,
			`expected ConfigError, got: ${error}`,
		);
		return error;
	}
	assert.fail("expected the call to fail closed");
}

const BASE = {
	site: { title: "T" },
	locales: { default: "en", supported: ["en"] },
};

test("deprecated root-level aliases migrate with a warning instead of aborting setup", () => {
	const parsed = parseSuntoryConfig(
		"unused",
		parseObj({
			...BASE,
			pageSize: 25,
			feedLimit: 30,
			legacyComments: true,
		}),
	);
	assert.equal(parsed.deprecations.length, 3);
	assert.equal(parsed.config.archive.pageSize, 25);
	assert.equal(parsed.config.feeds.limit, 30);
});

test("explicit canonical values take precedence over legacy aliases", () => {
	const parsed = parseSuntoryConfig(
		"unused",
		parseObj({
			...BASE,
			pageSize: 25,
			archive: { pageSize: 7 },
		}),
	);
	assert.equal(parsed.config.archive.pageSize, 7);
	assert.equal(parsed.deprecations.length, 1);
});

test("alias migration never masks an invalid non-mapping parent (archive: false)", () => {
	const error = failureOf(() =>
		parseSuntoryConfig(
			"unused",
			parseObj({ ...BASE, pageSize: 12, archive: false }),
		),
	);
	assert.match(error.message, /CONFIG_TYPE|CONFIG_SCHEMA/);
});

test("alias migration never masks an invalid non-mapping parent (feeds: 3)", () => {
	const error = failureOf(() =>
		parseSuntoryConfig(
			"unused",
			parseObj({ ...BASE, feedLimit: 20, feeds: 3 }),
		),
	);
	assert.match(error.message, /CONFIG_TYPE|CONFIG_SCHEMA/);
});

test("parser error text never leaks document values into diagnostics", () => {
	const leaky = () => {
		throw new Error("internal-release-name: title: [secret-value]");
	};
	try {
		parseSuntoryConfig(BASE, leaky);
		assert.fail("expected the call to fail closed");
	} catch (error) {
		assert.ok(error instanceof ConfigError, `got: ${error}`);
		assert.equal(error.message.includes("secret-value"), false);
		assert.equal(error.message.includes("internal-release-name"), false);
	}
});

test("unknown non-deprecated keys still fail closed", () => {
	const error = failureOf(() =>
		parseSuntoryConfig("unused", parseObj({ ...BASE, unknownKey: 1 })),
	);
	assert.match(error.message, /CONFIG_UNKNOWN_KEY/);
});

test("empty consumer content warns and skips only unavailable optional pages", async () => {
	const { default: theme } = await import("../src/integration/index.ts");
	const root = mkdtempSync(path.join(tmpdir(), "suntory-empty-"));
	try {
		for (const entry of ["src", "content", "suntory.config.yaml"]) {
			cpSync(
				new URL(`../starter/${entry}`, import.meta.url),
				path.join(root, entry),
				{ recursive: true },
			);
		}
		const setup = () => {
			const routes = new Set();
			const warnings = [];
			theme().hooks["astro:config:setup"]({
				config: {
					root: pathToFileURL(`${root}/`),
					srcDir: pathToFileURL(`${root}/src/`),
					site: "https://example.test",
					base: "/",
				},
				command: "build",
				updateConfig() {},
				injectRoute({ pattern }) {
					routes.add(pattern);
				},
				logger: {
					warn(message) {
						warnings.push(message);
					},
					info() {},
				},
			});
			return { routes, warnings };
		};
		const full = setup();
		rmSync(path.join(root, "content"), { recursive: true });
		mkdirSync(path.join(root, "content"));
		const empty = setup();
		assert.ok(
			empty.warnings.some((message) => message.includes("CONTENT_ROOT_EMPTY")),
		);
		for (const route of ["/about", "/friends", "/guestbook"])
			assert.ok(full.routes.delete(route), route);
		assert.deepEqual(empty.routes, full.routes);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("removed devPrivatePreview warns without changing effective config", () => {
	const baseline = parseSuntoryConfig("", parseObj({ ...BASE }));
	const parsed = parseSuntoryConfig(
		"",
		parseObj({ ...BASE, devPrivatePreview: true }),
	);
	assert.match(
		parsed.deprecations.join(" "),
		/CONFIG_REMOVED_KEY.*devPrivatePreview.*remove.*draft/,
	);
	assert.deepEqual(parsed.config, baseline.config);
});

test("post schema rejects resolved legacy keys before dropping or publishing content", async () => {
	const { parseFrontmatter } = await import("astro/markdown");
	const { suntoryCollections } = await import("../src/collections.ts");
	const { schema } = suntoryCollections().posts;
	const parse = (fields) =>
		schema.safeParse(
			parseFrontmatter(
				`---\ntitle: Example\npublished: 2026-01-01\n${fields}\n---\n`,
			).frontmatter,
		);
	for (const fields of [
		"private: true",
		'"private": true',
		"noindex: &flag true\nprivate: *flag",
		"private: !!bool true",
		"<<: {private: true}",
		'private: "false"',
		"private: null",
	]) {
		const result = parse(fields);
		assert.equal(result.success, false, fields);
		assert.deepEqual(result.error.issues[0].path, ["private"]);
		assert.match(result.error.issues[0].message, /draft: true/);
	}
	for (const fields of ["private: false", "draft: &off false\nprivate: *off"]) {
		assert.match(
			parse(fields).error.issues[0].message,
			/remove "private: false"/,
		);
	}
	for (const key of ["password", "passwordHint", "encrypted"]) {
		assert.match(
			parse(`${key}: true`).error.issues[0].message,
			/LEGACY_ENCRYPTION_FORBIDDEN/,
		);
	}
	assert.equal("private" in parse("").data, false);
});
