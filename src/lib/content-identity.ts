// E-R2-002 v1.1 (BLK-02=A) — uniform locale-qualified Feed URN identity.
//
// Grammar: urn:post:<declaredId>:<locale>
//
// declaredId is the explicit frontmatter `id`; locale is the canonical
// lowercase BCP-47 locale. The URN applies uniformly to all locales including
// the default locale — no default-locale exception, no unqualified form.
//
// Fail-closed exit-code taxonomy (frozen erratum E-R2-002, validate-feed-urn.mjs):
//   2  missing declaredId (no contentKey/slug/URL/path fallback redefinition)
//   3  unescaped ':' / invalid pct-encoding / forbidden chars / padding
//   4  missing or non-canonical locale
//   5  collision: same decoded (declaredId, locale) pair from two source paths
//
// This module is pure Node (no Astro imports) so scripts/*.test.mjs can drive
// it directly under tsx, while src/ imports it at build time (same pattern as
// scripts/lib/safe-path.ts).
//
// References: OUT-0342 (missing identity), OUT-0414 (identity collision),
// RFC 8141 (URN syntax), RFC 5646 (BCP-47).

const PCT = /^[0-9a-f]{2}$/i;
// RFC 8141 NSS-safe subset plus the pct-encoding escape `%`. `:` is reserved
// as the URN component separator and must appear only as %3A.
const NSS_SAFE = /^[A-Za-z0-9._~!$&%'()*+,;=@-]+$/;
const ALPHA = /^[A-Za-z]+$/;
const SINGLETON = /^[0-9A-WY-Za-wy-z]$/;

// RFC 5646 §2.1 grandfathered tags (irregular + regular), lowercased.
const GRANDFATHERED_TAGS = new Set([
	"en-gb-oed",
	"i-ami",
	"i-bnn",
	"i-default",
	"i-enochian",
	"i-hak",
	"i-klingon",
	"i-lux",
	"i-mingo",
	"i-navajo",
	"i-pwn",
	"i-tao",
	"i-tay",
	"i-tsu",
	"sgn-be-fr",
	"sgn-be-nl",
	"sgn-ch-de",
	"art-lojban",
	"cel-gaulish",
	"no-bok",
	"no-nyn",
	"zh-guoyu",
	"zh-hakka",
	"zh-min",
	"zh-min-nan",
	"zh-xiang",
]);

export type ContentIdentityCode = 2 | 3 | 4 | 5;

export type ContentIdentityErrorCode =
	| "missing_declaredId"
	| "declaredId_has_surrounding_whitespace"
	| "unescaped_colon_in_declaredId"
	| "invalid_pct_encoding_in_declaredId"
	| "declaredId_contains_forbidden_unencoded_chars"
	| "empty_locale"
	| "locale_not_canonical_bcp47_lowercase";

export class ContentIdentityError extends Error {
	override name = "ContentIdentityError";
	code: ContentIdentityCode;
	error: ContentIdentityErrorCode;
	sourcePaths: string[];

	constructor(
		error: ContentIdentityErrorCode,
		code: ContentIdentityCode,
		message: string,
		sourcePaths: readonly string[] = [],
	) {
		super(message);
		this.error = error;
		this.code = code;
		this.sourcePaths = [...sourcePaths];
	}
}

/** Render a value safely inside a one-line diagnostic (control chars masked). */
export function diagSafe(value: unknown): string {
	return String(value).replace(
		// biome-ignore lint/suspicious/noControlCharactersInRegex: diagnostic masking
		/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g,
		"?",
	);
}

type Failure = {
	ok: false;
	error: ContentIdentityErrorCode;
	code: ContentIdentityCode;
};

type DeclaredIdSuccess = {
	ok: true;
	/** RFC 8141-canonical declaredId (pct-escape hex uppercased). */
	declaredId: string;
	/** Percent-decoded byte string used for collision keys. */
	decoded: string;
};

type LocaleSuccess = {
	ok: true;
	/** Canonical lowercase BCP-47 locale. */
	normalized: string;
};

type UrnSuccess = {
	ok: true;
	urn: string;
	declaredId: string;
	locale: string;
	decoded: string;
};

export type DeclaredIdResult = DeclaredIdSuccess | Failure;
export type LocaleResult = LocaleSuccess | Failure;
export type FeedUrnResult = UrnSuccess | Failure;

/** Decode pct-sequences to a byte string for collision detection (E-R2-002 §2.4). */
export function decodePctNormalized(declaredId: string): string {
	let out = "";
	for (let i = 0; i < declaredId.length; i++) {
		if (declaredId[i] === "%" && i + 2 < declaredId.length) {
			const pair = declaredId.slice(i + 1, i + 3);
			if (PCT.test(pair)) {
				out += String.fromCharCode(Number.parseInt(pair, 16));
				i += 2;
				continue;
			}
		}
		out += declaredId[i];
	}
	return out;
}

/** Canonicalize every pct-escape's hex digits to uppercase (RFC 8141 §2.1). */
function canonicalizePctHexUpper(declaredId: string): string {
	let out = "";
	for (let i = 0; i < declaredId.length; i++) {
		if (declaredId[i] === "%" && i + 2 < declaredId.length) {
			const pair = declaredId.slice(i + 1, i + 3);
			if (PCT.test(pair)) {
				out += `%${pair.toUpperCase()}`;
				i += 2;
				continue;
			}
		}
		out += declaredId[i];
	}
	return out;
}

/**
 * Well-formed BCP-47 language tag (RFC 5646 §2.1), case-insensitive:
 * grandfathered tags plus language, extlang, script, region, variant,
 * extension and private-use subtags.
 */
function isWellFormedLocaleTag(tag: string): boolean {
	if (GRANDFATHERED_TAGS.has(tag.toLowerCase())) return true;
	const parts = tag.split("-");
	if (parts.length === 0 || parts.some((part) => part.length === 0)) {
		return false;
	}
	let i = 0;
	// Private-use-only tag (RFC 5646 §2.1: "x" 1*("-" 1*8alphanum))
	if (/^[xX]$/.test(parts[0])) {
		if (parts.length < 2) return false;
		for (let j = 1; j < parts.length; j += 1) {
			if (!/^[A-Za-z0-9]{1,8}$/.test(parts[j])) return false;
		}
		return true;
	}
	const language = parts[i];
	if (!ALPHA.test(language) || language.length < 2 || language.length > 8) {
		return false;
	}
	i += 1;
	if (language.length <= 3) {
		for (
			let extlang = 0;
			extlang < 3 && i < parts.length && /^[A-Za-z]{3}$/.test(parts[i]);
			extlang += 1
		) {
			i += 1;
		}
	}
	if (i < parts.length && /^[A-Za-z]{4}$/.test(parts[i])) i += 1;
	if (
		i < parts.length &&
		(/^[A-Za-z]{2}$/.test(parts[i]) || /^[0-9]{3}$/.test(parts[i]))
	) {
		i += 1;
	}
	const seenVariants = new Set<string>();
	while (
		i < parts.length &&
		(/^[A-Za-z0-9]{5,8}$/.test(parts[i]) ||
			/^[0-9][A-Za-z0-9]{3}$/.test(parts[i]))
	) {
		const v = parts[i].toLowerCase();
		if (seenVariants.has(v)) return false;
		seenVariants.add(v);
		i += 1;
	}
	const seenSingletons = new Set<string>();
	while (i < parts.length && SINGLETON.test(parts[i])) {
		const s = parts[i].toLowerCase();
		if (seenSingletons.has(s)) return false;
		seenSingletons.add(s);
		i += 1;
		const start = i;
		while (i < parts.length && /^[A-Za-z0-9]{2,8}$/.test(parts[i])) i += 1;
		if (i === start) return false;
	}
	if (i < parts.length && /^[xX]$/.test(parts[i])) {
		i += 1;
		const start = i;
		while (i < parts.length && /^[A-Za-z0-9]{1,8}$/.test(parts[i])) i += 1;
		if (i === start) return false;
	}
	return i === parts.length;
}

/**
 * Canonical BCP-47 lowercase locale (E-R2-002 §3): language, script and
 * region subtags lowercased. The site config convention uses `_` between
 * language and region (e.g. `zh_CN`); that separator is normalized to `-`
 * before the well-formedness check. Anything that is still not a well-formed
 * tag fails closed — validators never guess or coerce.
 */
export function canonicalLocale(raw: unknown): LocaleResult {
	if (typeof raw !== "string" || raw.trim() === "") {
		return { ok: false, error: "empty_locale", code: 4 };
	}
	const norm = raw.trim().replaceAll("_", "-").toLowerCase();
	if (!isWellFormedLocaleTag(norm)) {
		return {
			ok: false,
			error: "locale_not_canonical_bcp47_lowercase",
			code: 4,
		};
	}
	return { ok: true, normalized: norm };
}

/**
 * Validate and canonicalize an explicit frontmatter `id` (E-R2-002 §2).
 * Missing/empty fails with code 2 — never a fallback to contentKey, slug,
 * URL, or path identity.
 */
export function normalizeDeclaredId(raw: unknown): DeclaredIdResult {
	if (raw === undefined || raw === null) {
		return { ok: false, error: "missing_declaredId", code: 2 };
	}
	const rawString = String(raw);
	if (rawString.trim() === "") {
		return { ok: false, error: "missing_declaredId", code: 2 };
	}
	if (rawString !== rawString.trim()) {
		return {
			ok: false,
			error: "declaredId_has_surrounding_whitespace",
			code: 3,
		};
	}
	const declaredId = canonicalizePctHexUpper(rawString);
	// Unescaped ':' is the URN component separator — forbidden (exit 3).
	if (declaredId.includes(":")) {
		return { ok: false, error: "unescaped_colon_in_declaredId", code: 3 };
	}
	for (let i = 0; i < declaredId.length; i++) {
		if (declaredId[i] === "%") {
			const pair = declaredId.slice(i + 1, i + 3);
			if (pair.length !== 2 || !PCT.test(pair)) {
				return {
					ok: false,
					error: "invalid_pct_encoding_in_declaredId",
					code: 3,
				};
			}
			i += 2;
		}
	}
	if (!NSS_SAFE.test(declaredId)) {
		return {
			ok: false,
			error: "declaredId_contains_forbidden_unencoded_chars",
			code: 3,
		};
	}
	return { ok: true, declaredId, decoded: decodePctNormalized(declaredId) };
}

/**
 * Build the uniform locale-qualified Feed URN `urn:post:<declaredId>:<locale>`
 * (E-R2-002 §1/§4). Both components are validated fail-closed; the declaredId
 * is RFC 8141-canonical (uppercase pct hex) and the locale canonical
 * lowercase BCP-47.
 */
export function buildFeedUrn(
	declaredId: unknown,
	locale: unknown,
): FeedUrnResult {
	const id = normalizeDeclaredId(declaredId);
	if (!id.ok) return id;
	const loc = canonicalLocale(locale);
	if (!loc.ok) return loc;
	return {
		ok: true,
		urn: `urn:post:${id.declaredId}:${loc.normalized}`,
		declaredId: id.declaredId,
		locale: loc.normalized,
		decoded: id.decoded,
	};
}

/**
 * The only external identity field is explicit frontmatter `id` (E-R2-002 §2).
 * A legacy `slug`, path, or any other field must never satisfy or override it;
 * an empty/whitespace id counts as missing.
 */
export function explicitDeclaredId(
	data: Record<string, unknown> | undefined | null,
): string | undefined {
	if (!data || typeof data !== "object") return undefined;
	if (Object.hasOwn(data, "id") && data.id !== null) {
		const raw = data.id;
		if (typeof raw === "string" || typeof raw === "number") {
			const value = String(raw);
			if (value.trim() !== "") return value;
		}
	}
	return undefined;
}

export type FeedIdentitySource = {
	/** Source file path for diagnostics (named in exit-2/exit-5 failures). */
	sourcePath: string;
	/** Raw frontmatter data; only the explicit `id` and `lang` keys are read. */
	data: Record<string, unknown>;
};

/**
 * Per-locale decoded uniqueness over the feed-eligible set (E-R2-002 §5).
 * Colliding percent-decoded (declaredId, locale) pairs in the same canonical
 * lowercase BCP-47 locale fail closed (exit 5) naming both source paths;
 * sharing a declaredId across different locales is legal. Missing ids on
 * feed-eligible entries fail closed (exit 2) with an actionable migration
 * diagnostic. Never falls back to contentKey/slug/URL/path identity.
 */
export function assertFeedIdentitiesUnique(
	sources: readonly FeedIdentitySource[],
	defaultLocale: string,
): void {
	const defaultLoc = canonicalLocale(defaultLocale);
	if (!defaultLoc.ok) {
		throw new ContentIdentityError(
			defaultLoc.error,
			defaultLoc.code,
			`[FEED_LOCALE_INVALID] siteLocale=${diagSafe(defaultLocale)} reason=${defaultLoc.error} fix=configure a canonical BCP-47 site language (e.g. zh-cn, en)`,
		);
	}
	const feedKeys = new Map<string, string>();
	for (const source of sources) {
		const declaredId = explicitDeclaredId(source.data);
		if (declaredId === undefined) {
			throw new ContentIdentityError(
				"missing_declaredId",
				2,
				`[FEED_DECLARED_ID_MISSING] source=${diagSafe(source.sourcePath)} expected=explicit frontmatter id for feed-eligible posts actual=absent fix=add a stable "id:" frontmatter key to the post; identity never falls back to contentKey, slug, URL, or path (OUT-0342, E-R2-002 v1.1 exit 2)`,
				[source.sourcePath],
			);
		}
		const rawLang = source.data.lang;
		const localeInput =
			typeof rawLang === "string" && rawLang.trim() !== ""
				? rawLang
				: defaultLocale;
		const built = buildFeedUrn(declaredId, localeInput);
		if (!built.ok) {
			throw new ContentIdentityError(
				built.error,
				built.code,
				`[FEED_URN_INVALID] source=${diagSafe(source.sourcePath)} declaredId=${diagSafe(declaredId)} locale=${diagSafe(localeInput)} reason=${built.error} fix=use an RFC 8141-safe id (pct-encode any character outside A-Za-z0-9._~!$&'()*+,;=@-) and a canonical BCP-47 locale (OUT-0342, E-R2-002 v1.1 exit ${built.code})`,
				[source.sourcePath],
			);
		}
		// Collision key: percent-decoded declaredId + canonical locale, so
		// `a%3Ab` vs `a%3ab` and `hello` vs `%68ello` collide (E-R2-002 §5).
		const key = `${built.decoded}\u0000${built.locale}`;
		const prior = feedKeys.get(key);
		if (prior !== undefined) {
			throw new ContentIdentityError(
				"unescaped_colon_in_declaredId",
				5,
				`[FEED_URN_COLLISION] urn=${built.urn} entries=${diagSafe(prior)}, ${diagSafe(source.sourcePath)} fix=make feed identities unique per locale; both source paths are named (OUT-0414, E-R2-002 v1.1 exit 5)`,
				[prior, source.sourcePath],
			);
		}
		feedKeys.set(key, source.sourcePath);
	}
}

/** Build-time feed identity gate for a single post (exported to content-utils). */
export function validateFeedIdentity(
	declaredId: unknown,
	locale: unknown,
	sourcePath: string,
): { urn: string; declaredId: string; locale: string; decoded: string } {
	const built = buildFeedUrn(declaredId, locale);
	if (!built.ok) {
		const missing = built.error === "missing_declaredId";
		throw new ContentIdentityError(
			built.error,
			built.code,
			`[FEED_${missing ? "DECLARED_ID_MISSING" : "URN_INVALID"}] source=${sourcePath} declaredId=${missing ? "(absent)" : String(declaredId)} locale=${String(locale)} reason=${built.error} fix=${missing ? 'add a stable "id:" frontmatter key to the post; identity never falls back to contentKey, slug, URL, or path (OUT-0342, E-R2-002 v1.1 exit 2)' : "use an RFC 8141-safe id (pct-encode any character outside A-Za-z0-9._~!$&'()*+,;=@-) and a canonical BCP-47 locale (OUT-0342, E-R2-002 v1.1 exit 3/4)"}`,
			[sourcePath],
		);
	}
	return {
		urn: built.urn,
		declaredId: built.declaredId,
		locale: built.locale,
		decoded: built.decoded,
	};
}
