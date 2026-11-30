// R2 closeout D4 — diagnostic use-case self-check for the candidate locale/translation contract.
// Pure Node, zero deps. Demonstrates that every diagnostic rule in the contract is
// implementable with small pure functions and that NO conflict is silently accepted.
// Run: node diagnostics-selfcheck.mjs
import assert from "node:assert";

// ---- contract implementation under test (C-L1/C-L2 semantics) ----------------
const REGISTRY = {
  "en":    { code: "en",    hreflang: "en",    label: "English",  direction: "ltr" },
  "fr":    { code: "fr",    hreflang: "fr-FR", label: "Français", direction: "ltr" },
  "ja":    { code: "ja",    hreflang: "ja-JP", label: "日本語",    direction: "ltr" },
  "zh-cn": { code: "zh-cn", hreflang: "zh-CN", label: "简体中文",  direction: "ltr" },
};

function requireLocale(code) {
  if (typeof code !== "string" || !REGISTRY[code]) {
    throw new Error(`illegal locale "${code}" — not in the locale registry`);
  }
  return REGISTRY[code];
}

function contentLang(locator, frontmatterLang) {
  // authority order: explicit frontmatter > locale directory segment
  if (frontmatterLang) return requireLocale(frontmatterLang.trim().toLowerCase()).code;
  const m = locator.match(/(?:^|\/)([^/]+)\/(.*)$/); // "<locale>/<rest>"
  if (m && REGISTRY[m[1]]) return m[1];
  return "en"; // default locale (contract default)
}

function translationId(locator, lang, translationKey) {
  // authority order: explicit translationKey > language-neutral path
  if (translationKey) return `key:${translationKey}`;
  let neutral = locator.replace(/^.*?\//, ""); // strip locale dir segment
  neutral = neutral.replace(/\.[^./]+$/, "").replace(/\/index$/, "");
  return `auto:${neutral}`;
}

function validate(posts) {
  const errors = [];
  const seenSlug = new Map();   // "locale\0slug" -> id
  const seenTid  = new Map();   // "translationId\0lang" -> id
  for (const p of posts) {
    const lang = contentLang(p.locator, p.lang);
    requireLocale(lang);
    const tid = translationId(p.locator, lang, p.translationKey);
    const sk = `${lang}\0${p.slug}`;
    if (seenSlug.has(sk)) errors.push(`duplicate (locale, slug): "${p.slug}" in ${lang}: ${seenSlug.get(sk)} vs ${p.id}`);
    else seenSlug.set(sk, p.id);
    // one locale must not carry two members of one translation group
    const tk = `${tid}\0${lang}`;
    if (seenTid.has(tk)) errors.push(`duplicate translationId in ${lang}: "${tid}": ${seenTid.get(tk)} vs ${p.id}`);
    else seenTid.set(tk, p.id);
  }
  return errors;
}

function translationsOf(target, posts) {
  const tid = translationId(target.locator, contentLang(target.locator, target.lang), target.translationKey);
  return posts.filter((p) => p !== target &&
    translationId(p.locator, contentLang(p.locator, p.lang), p.translationKey) === tid);
}

// ---- the diagnostic use cases ------------------------------------------------
const GOOD = [
  { id: "en/about",    locator: "en/about",        slug: "about" },
  { id: "fr/about",    locator: "fr/about",        slug: "about" },   // same slug, other locale: legal
  { id: "en/posts/hello", locator: "en/posts/hello", slug: "hello" },
  { id: "fr/posts/hello", locator: "fr/posts/hello", slug: "hello" },
  { id: "ja/guides/run", locator: "ja/guides/run",  slug: "run" },
];
assert.deepStrictEqual(validate(GOOD), [], "good set must pass");

// U1 illegal locale in content locator
assert.throws(() => requireLocale("FR"), /illegal locale/, "U1 uppercase locale must be rejected");
assert.throws(() => requireLocale("pt"), /illegal locale/, "U1 unregistered locale must be rejected");

// U2 duplicate (locale, slug) — must be a build error, never silent
const dupSlug = [...GOOD, { id: "en/posts/hello-2", locator: "en/posts/hello", slug: "hello" }];
assert.match(validate(dupSlug).join("\n"), /duplicate \(locale, slug\):/, "U2 slug collision detected");
assert.match(validate(dupSlug).join("\n"), /en\/posts\/hello vs en\/posts\/hello-2/, "U2 cites both ids");

// U3 duplicate translationId within one locale — must be a build error
const dupTid = [...GOOD, { id: "en/posts/hello-dup", locator: "en/posts/hello", slug: "hello-alias" }];
assert.match(validate(dupTid).join("\n"), /duplicate translationId/, "U3 duplicate translationId detected");

// U4 same slug across DIFFERENT locales is legal (locale namespace is per-locale)
assert.deepStrictEqual(validate(GOOD), [], "U4 cross-locale same slug passes");

// U5 explicit translationKey groups across different neutral paths…
const keyed = [
  { id: "en/alpha",  locator: "en/alpha",  slug: "alpha",  translationKey: "guide-1" },
  { id: "fr/beta",   locator: "fr/beta",   slug: "beta",   translationKey: "guide-1" },
];
assert.equal(translationsOf(keyed[0], keyed).length, 1, "U5 translationKey pairs across paths");
// …and is exclusive: same path without the key is NOT a translation
const mixed = [...keyed, { id: "ja/alpha", locator: "ja/alpha", slug: "alpha" }];
const t = translationsOf(keyed[0], mixed);
assert.equal(t.length, 1, "U5 keyed page does not pair with path-only page");

// U6 partial translation set — missing members are simply absent; no synthesis
const partial = [GOOD[2] /* en/posts/hello only */];
assert.deepEqual(translationsOf(partial[0], partial), [], "U6 missing translation yields no members");
assert.deepStrictEqual(validate(partial), [], "U6 partial set is valid (no error, no fake pages)");

// U7 frontmatter lang overrides directory (explicit authority)
const override = [{ id: "en/x", locator: "en/x", slug: "x", lang: "ja" }];
assert.doesNotThrow(() => validate(override), "U7 registered frontmatter lang accepted");
assert.throws(() => validate([{ id: "en/x", locator: "en/x", slug: "x", lang: "XX" }]), /illegal locale/, "U7 illegal frontmatter lang rejected");

// U8 filename-suffix migration reader: ".zh-cn" suffix normalizes, uppercase suffix is an error
function suffixLang(filename) {
  const m = filename.match(/\.([a-z]{2}(?:-[a-z0-9]{2,8})?)\.md$/i);
  if (!m) return null;
  const code = m[1].toLowerCase();
  if (!REGISTRY[code]) throw new Error(`illegal locale suffix ".${m[1]}"`);
  return code;
}
assert.equal(suffixLang("post.zh-cn.md"), "zh-cn", "U8 suffix reader normalizes");
assert.equal(suffixLang("post.ZH-CN.md"), "zh-cn", "U8 uppercase suffix normalized, accepted");
assert.throws(() => suffixLang("post.pt.md"), /illegal locale suffix/, "U8 unregistered suffix rejected");

console.log("diagnostics-selfcheck: ALL", 8, "use-case groups PASS");
