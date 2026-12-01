#!/usr/bin/env node
// SP-05 fixture -> candidate-C1 adapter.
//
// Q-FIXTURE fixes the *fixture input dialect* only; its spec states that field
// spellings are placeholders which downstream candidate construction must map to
// the candidate's SPEC. This adapter performs exactly that mapping:
//
//   fixture dialect (suntory.yaml, content/data/taxonomies.yaml, frontmatter keys)
//     -> C1 SPEC (suntory.config.yaml, taxonomies.tags, declaredId/image)
//
// It never rewrites the frozen fixture. It writes a derived consumer tree and a
// machine-readable mapping report. Unrepresentable fixture constructs are
// reported as UNMAPPED and are never silently resolved.
//
// Tag values are mapped from the fixture dialect (term id or a registered
// per-locale label) to the C1 term id. A value that matches neither is a free
// tag: it is left untouched so the candidate's own free-tag behaviour (SP-04
// OUT-0347) decides the build. `--register-free` is a DIAGNOSTIC-ONLY switch
// that registers such tags as implicit terms, so that SP-05 sitemap/feed
// behaviour can be observed when the SP-04 construct blocks the build. It is
// never used for a binding SP-05 verdict. `--drop-unknown` likewise drops
// unrepresentable frontmatter keys (the SP-02 negative inputs) in the
// DIAGNOSTIC run only.
//
// Usage: node map-fixture.mjs --fixture DIR --consumer DIR --report TSV [--register-free]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";

const args = process.argv.slice(2);
function opt(name) {
  const i = args.indexOf(name);
  if (i === -1 || i + 1 >= args.length) throw new Error(`missing ${name}`);
  return args[i + 1];
}
const FIXTURE = path.resolve(opt("--fixture"));
const CONSUMER = path.resolve(opt("--consumer"));
const REPORT = path.resolve(opt("--report"));
const REGISTER_FREE = args.includes("--register-free");
const DROP_UNKNOWN = args.includes("--drop-unknown");

function loadYaml() {
  const bases = [
    path.join(CONSUMER, "node_modules", "suntory-theme", "package.json"),
    path.join(CONSUMER, "package.json"),
  ];
  for (const base of bases) {
    try { return createRequire(fs.realpathSync(base))("yaml"); } catch { /* next */ }
  }
  throw new Error("yaml module unavailable; run after the candidate install");
}
const YAML = loadYaml();

const rows = [];
function rec(fixtureKey, disposition, target, note) {
  rows.push([fixtureKey, disposition, target, note]);
}
const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

const fixtureJson = JSON.parse(fs.readFileSync(path.join(FIXTURE, "fixture.json"), "utf8"));
const rawYaml = fs.readFileSync(path.join(FIXTURE, "suntory.yaml"), "utf8");
const raw = YAML.parse(rawYaml);
if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
  throw new Error("fixture suntory.yaml is not a mapping");
}

// --- configuration mapping -------------------------------------------------
const ALLOWED_TOP = new Set(["site", "content", "features", "devPrivatePreview", "comments", "analytics", "vndb", "removed"]);
for (const key of Object.keys(raw)) {
  if (!ALLOWED_TOP.has(key)) throw new Error(`unhandled fixture config key: ${key}`);
}
const site = raw.site ?? {};
const contentCfg = raw.content ?? {};
const title = site.title;
const timeZone = site.timezone ?? "UTC";
const defaultLocale = site.defaultLocale ?? fixtureJson.default_locale;
const supported = site.locales ?? fixtureJson.locales;
const base = site.base ?? fixtureJson.base ?? "/";
const contentRootRel = contentCfg.root ?? "content";
if (!title) throw new Error("fixture config has no site.title");
if (!Array.isArray(supported) || supported.length === 0) throw new Error("fixture config has no locales");
if (!supported.includes(defaultLocale)) throw new Error("default locale not in locales");

rec("site.title", "MAPPED", "site.title", title);
rec("site.timezone", "MAPPED", "site.timeZone", timeZone);
rec("site.defaultLocale", "MAPPED", "locales.default", defaultLocale);
rec("site.locales", "MAPPED", "locales.supported", supported.join(","));
rec("site.base", "MAPPED", "astro.config.mjs base", base);
rec("content.root", "MAPPED", "content.root", contentRootRel);
if (fixtureJson.build_instant) rec("fixture.json:build_instant", "MAPPED", "build.instant", fixtureJson.build_instant);
for (const key of ["features", "removed", "devPrivatePreview", "comments", "analytics", "vndb"]) {
  if (raw[key] !== undefined) rec(key, "UNMAPPED", "-", "candidate C1 models no such feature surface; absence assertions apply to this key");
}

// --- taxonomy registry mapping --------------------------------------------
const taxonomies = { tags: {} };
const taxonomyPath = path.join(FIXTURE, contentRootRel, "data", "taxonomies.yaml");
if (fs.existsSync(taxonomyPath)) {
  const doc = YAML.parse(fs.readFileSync(taxonomyPath, "utf8")) ?? {};
  const terms = doc.terms ?? {};
  for (const [termId, term] of Object.entries(terms)) {
    const slug = {};
    const label = {};
    for (const [locale, labelText] of Object.entries(term.labels ?? {})) {
      if (!supported.includes(locale)) {
        rec(`content/data/taxonomies.yaml#${termId}.labels.${locale}`, "UNMAPPED", "-", "locale not declared by site; C1 rejects undeclared term locales");
        continue;
      }
      label[locale] = labelText;
      slug[locale] = term.slug;
    }
    taxonomies.tags[termId] = { slug, label };
    rec(`content/data/taxonomies.yaml#${termId}`, "MAPPED", `taxonomies.tags.${termId}`, `slug=${term.slug} locales=${Object.keys(label).join(",")}`);
  }
} else {
  rec("content/data/taxonomies.yaml", "ABSENT", "-", "fixture declares no taxonomy registry");
}

// --- content layout mapping -----------------------------------------------
const srcContent = path.join(FIXTURE, contentRootRel);
const dstContent = path.join(CONSUMER, "content");
fs.rmSync(dstContent, { recursive: true, force: true });
fs.mkdirSync(dstContent, { recursive: true });

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(s, d);
    else if (entry.isFile()) fs.copyFileSync(s, d);
    else throw new Error(`unsupported fixture entry: ${s}`);
  }
}

const simplePosts = path.join(srcContent, "posts");
let layout;
if (fs.existsSync(simplePosts)) {
  layout = "simple";
  copyTree(srcContent, dstContent);
  rec("content layout", "MAPPED", "content/", "fixture content/posts -> C1 content/posts");
} else {
  layout = "locale-major";
  for (const entry of fs.readdirSync(srcContent, { withFileTypes: true })) {
    if (entry.isDirectory() && supported.includes(entry.name)) {
      const locDir = path.join(srcContent, entry.name);
      const posts = path.join(locDir, "posts");
      if (fs.existsSync(posts)) {
        const target = entry.name === defaultLocale ? path.join(dstContent, "posts") : path.join(dstContent, "posts", entry.name);
        copyTree(posts, target);
        rec(`content/${entry.name}/posts`, "MAPPED", path.relative(CONSUMER, target) + "/", `locale ${entry.name} posts`);
      }
      for (const sub of fs.readdirSync(locDir, { withFileTypes: true })) {
        if (!sub.isDirectory() || sub.name === "posts") continue;
        copyTree(path.join(locDir, sub.name), path.join(dstContent, sub.name));
        rec(`content/${entry.name}/${sub.name}`, "MAPPED", `content/${sub.name}/`, "copied unchanged");
      }
    } else if (entry.isDirectory()) {
      copyTree(path.join(srcContent, entry.name), path.join(dstContent, entry.name));
      rec(`content/${entry.name}`, "MAPPED", `content/${entry.name}/`, "copied unchanged");
    } else {
      throw new Error(`unsupported fixture content entry: ${entry.name}`);
    }
  }
}
rec("content layout", "MAPPED", layout === "simple" ? "content/posts" : "content/posts/<locale>", layout === "simple" ? "fixture posts root maps 1:1" : "fixture locale-major tree maps to C1 locale-suffix posts tree");

// --- user-owned public/src assets ----------------------------------------
for (const dir of ["public", "src"]) {
  const from = path.join(FIXTURE, dir);
  if (!fs.existsSync(from)) continue;
  fs.mkdirSync(path.join(CONSUMER, dir), { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(CONSUMER, dir, entry.name);
    if (fs.existsSync(d)) throw new Error(`fixture ${dir}/${entry.name} collides with consumer scaffolding`);
    if (entry.isDirectory()) copyTree(s, d);
    else fs.copyFileSync(s, d);
    rec(`${dir}/${entry.name}`, "MAPPED", `${dir}/${entry.name}`, "user-owned file copied unchanged");
  }
}
for (const dir of ["package.json", "pnpm-lock.yaml", "package-lock.json"]) {
  if (fs.existsSync(path.join(FIXTURE, dir))) {
    rec(dir, "DROPPED", "-", "fixture pins a historical candidate (poc.1..poc.4 are forbidden); SP-03 installs frozen C1 instead; upgrade/rollback is SP-08");
  }
}

// --- frontmatter key mapping ----------------------------------------------
const POST_MAP = new Map([["id", "declaredId"], ["cover", "image"]]);
// legacyGuid is the frozen feed-migration input (FX-FEED-LEGACY-GUID); C1 has
// no such field, so it is dropped and OUT-0390 stays NOT_VERIFIED by contract.
const POST_DROP = new Set(["category", "alias", "legacyGuid"]);
const PAGE_MAP = new Map([["id", "declaredId"]]);
const PAGE_DROP = new Set(["category", "cover", "alias", "published", "tags", "draft", "private", "unlisted", "expiresAt", "translationKey"]);
const POST_KEYS = new Set(["title", "published", "updated", "expiresAt", "draft", "private", "unlisted", "noindex", "declaredId", "slug", "translationKey", "tags", "description", "image"]);
const PAGE_KEYS = new Set(["title", "description", "updated", "slug", "declaredId", "noindex"]);

function isPageFile(abs) {
  const rel = path.relative(dstContent, abs).replaceAll("\\", "/");
  return rel === "pages" || rel.startsWith("pages/");
}

// label -> term id (any locale); the fixture dialect references terms by id or label.
const labelToId = {};
for (const [id, term] of Object.entries(taxonomies.tags)) {
  for (const label of Object.values(term.label)) labelToId[label] = id;
}
const freeTags = new Set();

const mappedInventory = [];
function walk(dst) {
  for (const entry of fs.readdirSync(dst, { withFileTypes: true })) {
    const abs = path.join(dst, entry.name);
    if (entry.isDirectory()) { walk(abs); continue; }
    if (!/\.(md|mdx|markdown)$/i.test(entry.name)) continue;
    const page = isPageFile(abs);
    const map = page ? PAGE_MAP : POST_MAP;
    const drop = page ? PAGE_DROP : POST_DROP;
    const keys = page ? PAGE_KEYS : POST_KEYS;
    const text = fs.readFileSync(abs, "utf8");
    const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    if (!match) throw new Error(`no frontmatter in ${abs}`);
    const seen = [];
    let inTags = false;
    const lines = match[1].split(/\r?\n/).map((line) => {
      // tag list entries (posts only; page tags are dropped above)
      if (inTags && /^\s+-\s+/.test(line)) {
        const value = line.replace(/^\s+-\s+/, "").replace(/^["']|["']$/g, "");
        const target = labelToId[value] ?? (Object.hasOwn(taxonomies.tags, value) ? value : null);
        if (target) {
          if (target !== value) rec(`${page ? "pages" : "posts"} frontmatter tag`, "MAPPED", target, `fixture label ${value} -> registered term id`);
          return `  - "${target}"`;
        }
        freeTags.add(value);
        rec(`${page ? "pages" : "posts"} frontmatter tag`, "FREE_TAG", value, "no registered term id or label; left untouched so the candidate free-tag behaviour decides");
        return line;
      }
      if (inTags && !/^\s/.test(line)) inTags = false;
      const m = /^([A-Za-z_][A-Za-z0-9_]*):(.*)$/.exec(line);
      if (!m) return line;
      const key = m[1];
      seen.push(key);
      const value = m[2].trim();
      if (key === "tags") inTags = true;
      if (drop.has(key)) {
        rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "DROPPED", "-", "candidate C1 schema has no such field");
        return null;
      }
      if (map.has(key)) {
        const target = map.get(key);
        rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "MAPPED", target, "key rename");
        return `${target}:${m[2]}`;
      }
      if (["published", "updated", "expiresAt"].includes(key) && value !== "" && !/^["']/.test(value)) {
        rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "MAPPED", key, "unquoted YAML timestamp quoted: C1 schema requires a string, the fixture dialect writes a bare timestamp that YAML parses as a date object");
        return `${key}: "${value}"`;
      }
      if (!keys.has(key)) {
        if (DROP_UNKNOWN) {
          rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "DIAGNOSTIC_DROPPED", "-", "unrepresentable key dropped for the non-binding diagnostic run so the SP-05 surface can be observed");
          return null;
        }
        // Pass unknown keys through unchanged: rejecting them is the candidate's
        // own fail-closed contract (SP-02), not the adapter's decision.
        rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "PASS_THROUGH", key, "not a C1 field; passed through so the candidate schema decides (fail closed)");
        return line;
      }
      return line;
    }).filter((line) => line !== null);
    if (!page && !seen.includes("published")) throw new Error(`post without published: ${abs}`);
    const rewritten = `---\n${lines.join("\n")}\n---${text.slice(match[0].length)}`;
    fs.writeFileSync(abs, rewritten);
    mappedInventory.push([path.relative(CONSUMER, abs), sha(Buffer.from(rewritten))]);
  }
}
walk(dstContent);

if (REGISTER_FREE) {
  // DIAGNOSTIC ONLY: register unmatched tags as implicit terms under a distinct id
  // (simulates the SP-04 free-tag fallback so SP-03 locale behaviour is observable).
  const slugify = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "term";
  for (const value of freeTags) {
    const id = `free-${slugify(value)}`;
    taxonomies.tags[id] = { slug: { [defaultLocale]: id }, label: { [defaultLocale]: value } };
    rec(`free tag ${value}`, "DIAGNOSTIC_REGISTERED", `taxonomies.tags.${id}`, "non-binding diagnostic: simulates SP-04 free-tag fallback so SP-03 locale behaviour can be observed");
  }
  // rewrite the free tags now that the diagnostic terms exist
  const rewrite = (dst) => {
    for (const entry of fs.readdirSync(dst, { withFileTypes: true })) {
      const abs = path.join(dst, entry.name);
      if (entry.isDirectory()) { rewrite(abs); continue; }
      if (!/\.(md|mdx|markdown)$/i.test(entry.name)) continue;
      const text = fs.readFileSync(abs, "utf8");
      const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
      if (!match) continue;
      let inTags = false;
      const lines = match[1].split(/\r?\n/).map((line) => {
        if (inTags && /^\s+-\s+/.test(line)) {
          const value = line.replace(/^\s+-\s+/, "").replace(/^["']|["']$/g, "");
          if (freeTags.has(value)) return `  - "free-${slugify(value)}"`;
          return line;
        }
        if (inTags && !/^\s/.test(line)) inTags = false;
        if (/^tags:/.test(line)) inTags = true;
        return line;
      });
      fs.writeFileSync(abs, `---\n${lines.join("\n")}\n---${text.slice(match[0].length)}`);
    }
  };
  rewrite(dstContent);
}

// --- emit C1 configuration ------------------------------------------------
const config = {
  site: { title, description: "", timeZone },
  locales: { default: defaultLocale, supported },
  content: { root: "content", posts: "content/posts", pages: "content/pages" },
  taxonomies,
  build: fixtureJson.build_instant ? { instant: fixtureJson.build_instant } : {},
};
const configPath = path.join(CONSUMER, "suntory.config.yaml");
fs.writeFileSync(configPath, YAML.stringify(config));

// --- reports ---------------------------------------------------------------
fs.mkdirSync(path.dirname(REPORT), { recursive: true });
const header = "fixture_key\tdisposition\ttarget\tnote\n";
const seenRow = new Set();
const uniqueRows = rows.filter((r) => {
  const key = r.join("\t");
  if (seenRow.has(key)) return false;
  seenRow.add(key);
  return true;
});
fs.writeFileSync(REPORT, header + uniqueRows.map((r) => r.join("\t")).join("\n") + "\n");
fs.writeFileSync(REPORT.replace(/\.tsv$/, "-mapped-files.tsv"), "path\tsha256\n" + mappedInventory.sort((a, b) => a[0].localeCompare(b[0])).map((r) => r.join("\t")).join("\n") + "\n");

console.log(JSON.stringify({ fixture: fixtureJson.fixture_id, layout, mapped_files: mappedInventory.length, free_tags: [...freeTags], diagnostic: REGISTER_FREE, config: configPath }, null, 2));
