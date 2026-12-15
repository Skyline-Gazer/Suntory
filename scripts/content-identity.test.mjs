// L5-WP-11A TDD case 1 (E-R2-002 v1.1 / BLK-02=A): feed identity contract.
//
// Drives scripts/lib/content-identity.ts in synthetic scenarios:
//   - missing explicit frontmatter `id` fails closed (exit 2 family,
//     actionable migration diagnostic, never a slug/path fallback);
//   - per-locale percent-decoded uniqueness — colliding (declaredId, locale)
//     pairs (`a%3Ab` vs `a%3ab`, `hello` vs `%68ello`) fail closed (exit 5
//     family, naming both source paths); different locales may share id;
//   - URN grammar: `urn:post:<declaredId>:<locale>`, RFC 8141 canonical
//     uppercase pct-encoding, canonical lowercase BCP-47 locale.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
	assertFeedIdentitiesUnique,
	buildFeedUrn,
	ContentIdentityError,
	explicitDeclaredId,
	normalizeDeclaredId,
} from "./lib/content-identity.ts";

function source(data, sourcePath = "src/content/posts/a.md") {
	return { data, sourcePath };
}

function exitCodeOf(fn) {
	try {
		fn();
	} catch (error) {
		assert.ok(
			error instanceof ContentIdentityError,
			`expected ContentIdentityError, got: ${error}`,
		);
		return {
			code: error.code,
			message: error.message,
			paths: error.sourcePaths,
		};
	}
	assert.fail("expected the call to fail closed");
}

test("missing explicit frontmatter id fails closed with exit 2 and actionable diagnostic", () => {
	const result = exitCodeOf(() =>
		assertFeedIdentitiesUnique([source({ title: "no id" })], "zh-cn"),
	);
	assert.equal(result.code, 2);
	assert.match(result.message, /FEED_DECLARED_ID_MISSING/);
	assert.match(result.message, /src\/content\/posts\/a\.md/);
	assert.match(result.message, /OUT-0342/);
	assert.match(result.message, /id:/);
	// No fallback identity is ever redefined: the diagnostic must not propose
	// a contentKey/slug/URL/path-derived identity.
	assert.doesNotMatch(result.message, /fallback to (contentKey|slug)/);
});

test("empty and whitespace-only id count as missing (exit 2)", () => {
	assert.equal(
		exitCodeOf(() => assertFeedIdentitiesUnique([source({ id: "" })], "en"))
			.code,
		2,
	);
	assert.equal(
		exitCodeOf(() => assertFeedIdentitiesUnique([source({ id: "   " })], "en"))
			.code,
		2,
	);
	assert.equal(
		exitCodeOf(() => assertFeedIdentitiesUnique([source({ id: null })], "en"))
			.code,
		2,
	);
	assert.equal(
		exitCodeOf(() => assertFeedIdentitiesUnique([source({})], "en")).code,
		2,
	);
});

test("normalizeDeclaredId never falls back: only exit codes 2/3, never a slug", () => {
	const missing = normalizeDeclaredId(undefined);
	assert.equal(missing.ok, false);
	assert.equal(missing.ok ? null : missing.code, 2);
	const padded = normalizeDeclaredId(" hello ");
	assert.equal(padded.ok ? null : padded.code, 3);
});

test("same declaredId across different locales passes (locale-qualified identity)", () => {
	assert.doesNotThrow(() =>
		assertFeedIdentitiesUnique(
			[
				source({ id: "hello-world", lang: "zh_CN" }, "src/content/posts/zh.md"),
				source({ id: "hello-world", lang: "ja" }, "src/content/posts/ja.md"),
			],
			"zh-cn",
		),
	);
});

test("same decoded id in the same locale collides (exit 5, both paths named)", () => {
	const result = exitCodeOf(() =>
		assertFeedIdentitiesUnique(
			[
				source({ id: "dup" }, "src/content/posts/a.md"),
				source({ id: "dup" }, "src/content/posts/b.md"),
			],
			"en",
		),
	);
	assert.equal(result.code, 5);
	assert.match(result.message, /FEED_URN_COLLISION/);
	assert.match(result.message, /OUT-0414/);
	assert.ok(result.paths.includes("src/content/posts/a.md"), result.message);
	assert.ok(result.paths.includes("src/content/posts/b.md"), result.message);
});

test("percent-decoded collision: `a%3Ab` vs `a%3ab` fails closed (exit 5)", () => {
	const result = exitCodeOf(() =>
		assertFeedIdentitiesUnique(
			[
				source({ id: "a%3Ab" }, "src/content/posts/upper.md"),
				source({ id: "a%3ab" }, "src/content/posts/lower.md"),
			],
			"en",
		),
	);
	assert.equal(result.code, 5);
	assert.ok(result.message.includes("src/content/posts/upper.md"));
	assert.ok(result.message.includes("src/content/posts/lower.md"));
});

test("percent-decoded collision: `hello` vs `%68ello` fails closed (exit 5)", () => {
	const result = exitCodeOf(() =>
		assertFeedIdentitiesUnique(
			[
				source({ id: "hello" }, "src/content/posts/plain.md"),
				source({ id: "%68ello" }, "src/content/posts/encoded.md"),
			],
			"en",
		),
	);
	assert.equal(result.code, 5);
	assert.ok(result.message.includes("src/content/posts/plain.md"));
	assert.ok(result.message.includes("src/content/posts/encoded.md"));
});

test("locale is canonicalized: `zh_CN` and `EN-US` normalize to lowercase BCP-47", () => {
	const zh = buildFeedUrn("post-1", "zh_CN");
	assert.ok(zh.ok);
	assert.equal(zh.ok ? zh.locale : "", "zh-cn");
	const en = buildFeedUrn("post-1", "EN-US");
	assert.ok(en.ok);
	assert.equal(en.ok ? en.locale : "", "en-us");
});

test("invalid locale fails closed with exit 4 (never guessed or coerced)", () => {
	const empty = buildFeedUrn("x", "");
	assert.equal(empty.ok ? null : empty.code, 4);
	const bad = buildFeedUrn("x", "not a locale!");
	assert.equal(bad.ok ? null : bad.code, 4);
});

test("unescaped colon in declaredId fails with exit 3", () => {
	const result = exitCodeOf(() =>
		assertFeedIdentitiesUnique([source({ id: "a:b" })], "en"),
	);
	assert.equal(result.code, 3);
});

test("invalid pct-encoding and forbidden characters fail with exit 3", () => {
	assert.equal(
		exitCodeOf(() => assertFeedIdentitiesUnique([source({ id: "a%zz" })], "en"))
			.code,
		3,
	);
	assert.equal(
		exitCodeOf(() => assertFeedIdentitiesUnique([source({ id: "a/b" })], "en"))
			.code,
		3,
	);
});

test("buildFeedUrn emits the uniform locale-qualified URN for every locale (including default)", () => {
	const urn = buildFeedUrn("hello-world", "zh_CN");
	assert.ok(urn.ok);
	assert.equal(urn.ok ? urn.urn : "", "urn:post:hello-world:zh-cn");
	const defaultLocale = buildFeedUrn("hello-world", "en");
	assert.ok(defaultLocale.ok);
	assert.equal(
		defaultLocale.ok ? defaultLocale.urn : "",
		"urn:post:hello-world:en",
	);
});

test("pct-escape hex digits canonicalize to uppercase (RFC 8141)", () => {
	const urn = buildFeedUrn("my%2fpost", "en");
	assert.ok(urn.ok);
	assert.equal(urn.ok ? urn.urn : "", "urn:post:my%2Fpost:en");
});

test("explicitDeclaredId reads only the frontmatter `id` key (never slug/path)", () => {
	assert.equal(explicitDeclaredId({ id: "real", slug: "decoy" }), "real");
	assert.equal(explicitDeclaredId({ slug: "decoy" }), undefined);
	assert.equal(explicitDeclaredId({ id: 42 }), "42");
	assert.equal(explicitDeclaredId(undefined), undefined);
});

test("rename/move invariance: the URN contains no path, slug, or URL component", () => {
	const a = buildFeedUrn("same-id", "en");
	const b = buildFeedUrn("same-id", "en");
	assert.ok(a.ok && b.ok);
	assert.equal(a.ok ? a.urn : "", b.ok ? b.urn : "");
	assert.ok(!(a.ok ? a.urn : "").includes("posts/"));
	assert.ok(!(a.ok ? a.urn : "").includes(".md"));
});

test("R8.4 built root RSS and Atom have matching locale-qualified identities", () => {
	const rss = readFileSync("dist/rss.xml", "utf8");
	const atom = readFileSync("dist/atom.xml", "utf8");
	const guids = Array.from(
		rss.matchAll(/<guid isPermaLink="false">([^<]+)<\/guid>/g),
		(m) => m[1],
	);
	const ids = Array.from(
		atom.matchAll(/<entry>\s*<id>([^<]+)<\/id>/g),
		(m) => m[1],
	);
	assert.ok(guids.includes("urn:post:code-examples:zh-cn"));
	assert.equal(guids.length, rss.match(/<item>/g)?.length);
	assert.equal(ids.length, atom.match(/<entry>/g)?.length);
	assert.deepEqual(guids, ids);
	for (const urn of ids) {
		const [, , id, locale] = urn.split(":");
		assert.equal(locale, "zh-cn");
		assert.equal(buildFeedUrn(id, locale).urn, urn);
	}
});
