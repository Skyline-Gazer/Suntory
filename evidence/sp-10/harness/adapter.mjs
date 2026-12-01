#!/usr/bin/env node
// SP-02 fixture -> candidate-C1 adapter.
//
// Q-FIXTURE fixes the *fixture input dialect* only; its spec states that field
// spellings are placeholders which downstream candidate construction must map
// to the candidate's SPEC. This adapter performs exactly that mapping:
//
//   fixture dialect (suntory.yaml, content/data/taxonomies.yaml, frontmatter)
//     -> C1 SPEC (suntory.config.yaml, taxonomies.tags, declaredId/image)
//
// It never rewrites the frozen fixture. It writes a derived consumer tree and a
// machine-readable mapping report. Unrepresentable constructs are recorded as
// UNMAPPED/DROPPED and never silently resolved. A free tag that C1 requires to
// be registered is NOT auto-registered: the build is allowed to fail so the
// observation is real.
//
// Usage: node adapter.mjs --fixture DIR --consumer DIR --report TSV
//        [--entry REL] [--raw-config] [--keep-unknown]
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
function flag(name) { return args.includes(name); }

const FIXTURE = path.resolve(opt("--fixture"));
const CONSUMER = path.resolve(opt("--consumer"));
const REPORT = path.resolve(opt("--report"));
const ENTRY = args.includes("--entry") ? opt("--entry") : null;
const TAG_ALIAS = args.includes("--map-tag")
  ? opt("--map-tag").split(",").filter(Boolean).map((pair) => { const i = pair.indexOf("="); return [pair.slice(0, i), pair.slice(i + 1)]; })
  : [];
const EXCLUDE = args.includes("--exclude-entry")
  ? opt("--exclude-entry").split(",").filter(Boolean)
  : [];

function loadYaml() {
  for (const base of [
    path.join(CONSUMER, "node_modules", "suntory-theme", "package.json"),
    path.join(CONSUMER, "package.json"),
  ]) {
    try { return createRequire(fs.realpathSync(base))("yaml"); } catch { /* next */ }
  }
  throw new Error("yaml module unavailable; run after the candidate install");
}
const YAML = loadYaml();

const rows = [];
function rec(key, disposition, target, note) { rows.push([key, disposition, target, note]); }
const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

// ---- fixture config -------------------------------------------------------
const rawYaml = fs.readFileSync(path.join(FIXTURE, "suntory.yaml"), "utf8");
const fixtureJson = JSON.parse(fs.readFileSync(path.join(FIXTURE, "fixture.json"), "utf8"));

let raw;
try { raw = YAML.parse(rawYaml); } catch { raw = null; }
const configTarget = path.join(CONSUMER, "suntory.config.yaml");

if (flag("--raw-config")) {
  // Diagnostics fixture with deliberately malformed YAML: pass the bytes through
  // so C1's YAML parser (not the adapter) produces the diagnostic.
  fs.writeFileSync(configTarget, rawYaml);
  rec("suntory.yaml", "PASS_THROUGH", "suntory.config.yaml", "raw malformed YAML passed to the candidate parser unchanged");
  emitReport();
  process.exit(0);
}
if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
  throw new Error("fixture suntory.yaml is not a mapping");
}

const DIALECT_KEYS = new Set(["site", "content", "features", "devPrivatePreview", "comments", "analytics", "vndb", "removed"]);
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
for (const key of Object.keys(raw)) {
  if (DIALECT_KEYS.has(key)) {
    if (["features", "removed", "devPrivatePreview", "comments", "analytics", "vndb"].includes(key)) {
      rec(key, "UNMAPPED", "-", "candidate C1 models no such feature surface; absence assertions apply to this key");
    }
    continue;
  }
  if (flag("--keep-unknown")) {
    rec(key, "PASS_THROUGH", `suntory.config.yaml:${key}`, "unknown config key kept so the candidate rejects it (diagnostics execution input)");
  } else {
    rec(key, "DROPPED", "-", "unknown fixture-dialect config key");
  }
}

// ---- taxonomy registry ----------------------------------------------------
const taxonomies = { tags: {} };
const taxonomyPath = path.join(FIXTURE, contentRootRel, "data", "taxonomies.yaml");
if (fs.existsSync(taxonomyPath)) {
  const doc = YAML.parse(fs.readFileSync(taxonomyPath, "utf8")) ?? {};
  for (const [termId, term] of Object.entries(doc.terms ?? {})) {
    const slug = {};
    const label = {};
    for (const [locale, labelText] of Object.entries(term.labels ?? {})) {
      if (!supported.includes(locale)) {
        rec(`taxonomies.yaml#${termId}.labels.${locale}`, "UNMAPPED", "-", "locale not declared by the site; C1 rejects undeclared term locales");
        continue;
      }
      label[locale] = labelText;
      slug[locale] = term.slug;
    }
    taxonomies.tags[termId] = { slug, label };
    rec(`taxonomies.yaml#${termId}`, "MAPPED", `taxonomies.tags.${termId}`, `slug=${term.slug} locales=${Object.keys(label).join(",") || "(none)"}`);
  }
} else {
  rec("taxonomies.yaml", "ABSENT", "-", "fixture declares no taxonomy registry");
}
// Supplementary isolation only: register a term the binding run deliberately
// leaves unregistered (free-tag semantics belong to FX-TAX-FREE / SP-04).
if (args.includes("--extra-term")) {
  for (const spec of opt("--extra-term").split(",")) {
    const [termId, slug, labelText] = spec.split(":");
    if (!termId) continue;
    const label = {}; const slugs = {};
    for (const loc of supported) { label[loc] = labelText ?? termId; slugs[loc] = slug ?? termId; }
    taxonomies.tags[termId] = { slug: slugs, label };
    rec(`extra-term:${termId}`, "MAPPED", `taxonomies.tags.${termId}`, `fixture-dialect term registered for C1 SPEC (slug=${slug ?? termId} label=${labelText ?? termId}); C1 requires every referenced tag term to be registered and lowercase kebab-case`);
  }
}

// ---- content copy ---------------------------------------------------------
const srcRoot = path.join(FIXTURE, contentRootRel);
const dstRoot = path.join(CONSUMER, contentRootRel);

function copyEntryOrTree(from, to) {
  const st = fs.lstatSync(from);
  if (st.isSymbolicLink()) {
    const target = fs.readlinkSync(from);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (fs.existsSync(to)) fs.rmSync(to, { force: true });
    fs.symlinkSync(target, to);
    rec(`symlink:${path.relative(FIXTURE, from)}`, "PRESERVED", path.relative(CONSUMER, to), `-> ${target}`);
    return;
  }
  if (st.isDirectory()) {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) copyEntryOrTree(path.join(from, entry.name), path.join(to, entry.name));
    return;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function copyContentRoot() {
  if (!fs.existsSync(srcRoot) && !isSymlink(srcRoot)) {
    rec(`content root ${contentRootRel}`, "ABSENT", "-", "fixture has no content root (missing-root diagnostics input)");
    return;
  }
  if (isSymlink(srcRoot)) {
    const target = fs.readlinkSync(srcRoot);
    const targetAbs = path.resolve(path.dirname(srcRoot), target);
    copyEntryOrTree(targetAbs, path.join(CONSUMER, path.relative(FIXTURE, targetAbs)));
    rec(`content root symlink ${contentRootRel}`, "PRESERVED", path.relative(CONSUMER, dstRoot), `-> ${target} (target copied)`);
    copyEntryOrTree(srcRoot, dstRoot);
    return;
  }
  copyEntryOrTree(srcRoot, dstRoot);
  rec(`content root ${contentRootRel}`, "MAPPED", path.relative(CONSUMER, dstRoot) + "/", "copied unchanged, symlinks preserved");
}
function isSymlink(p) { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } }

function destForEntry(entryRel) {
  // entryRel is relative to the fixture site root, e.g. content/posts/x.md
  const rel = path.relative(srcRoot, path.join(FIXTURE, entryRel)).replaceAll("\\", "/");
  const parts = rel.split("/");
  if (parts[0] === "pages") return path.join(dstRoot, rel);
  if (parts[0] === "posts") return path.join(dstRoot, rel);
  // locale-major: <locale>/posts/...
  if (parts.length > 2 && parts[1] === "posts" && supported.includes(parts[0])) {
    const locale = parts[0];
    const rest = parts.slice(2).join("/");
    return locale === defaultLocale ? path.join(dstRoot, "posts", rest) : path.join(dstRoot, "posts", locale, rest);
  }
  return path.join(dstRoot, rel);
}

if (ENTRY) {
  const src = path.join(FIXTURE, ENTRY);
  const dst = destForEntry(ENTRY);
  copyEntryOrTree(src, dst);
  // A content-entry fixture still needs both collection roots to exist so the
  // candidate's tree check is exercised on this entry alone.
  fs.mkdirSync(path.join(dstRoot, "posts"), { recursive: true });
  fs.mkdirSync(path.join(dstRoot, "pages"), { recursive: true });
  rec(`entry:${ENTRY}`, "MAPPED", path.relative(CONSUMER, dst), "content-entry isolated for its outcome");
  // page-bundle: copy sibling files next to index.md
  if (path.basename(src).toLowerCase() === "index.md") {
    for (const entry of fs.readdirSync(path.dirname(src), { withFileTypes: true })) {
      if (entry.name === path.basename(src)) continue;
      copyEntryOrTree(path.join(path.dirname(src), entry.name), path.join(path.dirname(dst), entry.name));
      rec(`bundle:${path.join(path.dirname(ENTRY), entry.name)}`, "MAPPED", path.relative(CONSUMER, path.join(path.dirname(dst), entry.name)), "page-bundle sibling copied");
    }
  }
} else {
  copyContentRoot();
  for (const rel of EXCLUDE) {
    const target = path.join(dstRoot, path.relative(srcRoot, path.join(FIXTURE, rel)));
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true });
      rec(`exclude:${rel}`, "SUPPLEMENTARY_EXCLUDED", path.relative(CONSUMER, target), "supplementary quarantine representation only; never used for a binding verdict");
    }
  }
}

// ---- user public/src and root-level extras --------------------------------
for (const dir of ["public", "src"]) {
  const from = path.join(FIXTURE, dir);
  if (!fs.existsSync(from)) continue;
  copyEntryOrTree(from, path.join(CONSUMER, dir));
  rec(dir, "MAPPED", `${dir}/`, "user-owned tree copied unchanged");
}
for (const entry of fs.readdirSync(FIXTURE, { withFileTypes: true })) {
  if (["suntory.yaml", "fixture.json", "content", "public", "src", "package.json", "pnpm-lock.yaml", "package-lock.json"].includes(entry.name)) continue;
  copyEntryOrTree(path.join(FIXTURE, entry.name), path.join(CONSUMER, entry.name));
  rec(`root:${entry.name}`, "MAPPED", entry.name, "site-root sibling copied so escape references resolve exactly as in the fixture");
}
for (const dir of ["package.json", "pnpm-lock.yaml", "package-lock.json"]) {
  if (fs.existsSync(path.join(FIXTURE, dir))) rec(dir, "DROPPED", "-", "fixture pins a historical candidate; frozen C1 is installed instead");
}

// ---- frontmatter mapping --------------------------------------------------
const POST_MAP = new Map([["id", "declaredId"], ["cover", "image"]]);
const POST_DROP = new Set(["category", "alias"]);
const PAGE_MAP = new Map([["id", "declaredId"]]);
const PAGE_DROP = new Set(["category", "cover", "alias", "published", "tags", "draft", "private", "unlisted", "expiresAt", "translationKey"]);
const PAGE_KEYS = new Set(["title", "description", "updated", "slug", "declaredId", "noindex"]);

function isPageFile(abs) {
  const rel = path.relative(dstRoot, abs).replaceAll("\\", "/");
  return rel === "pages" || rel.startsWith("pages/");
}

const mappedInventory = [];
function rewriteFile(abs) {
  if (!/\.(md|mdx|markdown)$/i.test(abs)) return;
  const page = isPageFile(abs);
  const map = page ? PAGE_MAP : POST_MAP;
  const drop = page ? PAGE_DROP : POST_DROP;
  const text = fs.readFileSync(abs, "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) throw new Error(`no frontmatter in ${abs}`);
  const seen = [];
  const lines = match[1].split(/\r?\n/).map((line) => {
    const m = /^([A-Za-z_][A-Za-z0-9_]*):(.*)$/.exec(line);
    if (!m) return line;
    const key = m[1];
    seen.push(key);
    const value = m[2].trim();
    if (drop.has(key)) {
      rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "DROPPED", "-", "candidate C1 schema has no such field");
      return null;
    }
    if (map.has(key)) {
      rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "MAPPED", map.get(key), "key rename");
      return `${map.get(key)}:${m[2]}`;
    }
    if (["published", "updated", "expiresAt"].includes(key) && value !== "" && !/^["']/.test(value)) {
      rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "MAPPED", key, "unquoted timestamp quoted: C1 schema requires a string");
      return `${key}: "${value}"`;
    }
    if (page && !PAGE_KEYS.has(key)) {
      rec(`pages frontmatter ${key}`, "DROPPED", "-", "page schema has no such field");
      return null;
    }
    if (!page && !["title", "published", "updated", "expiresAt", "draft", "private", "unlisted", "noindex", "declaredId", "slug", "translationKey", "tags", "description", "image"].includes(key)) {
      rec(`posts frontmatter ${key}`, "PASS_THROUGH", key, "unknown key kept so the candidate schema rejects it");
    }
    return line;
  }).filter((line) => line !== null);
  let rewritten = `---\n${lines.join("\n")}\n---${text.slice(match[0].length)}`;
  for (const [from, to] of TAG_ALIAS) {
    const quoted = new RegExp(`(\\n\\s*-\\s*)"${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`, "g");
    const bare = new RegExp(`(\\n\\s*-\\s*)${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\s*$)`, "gm");
    const before = rewritten;
    rewritten = rewritten.replace(quoted, `$1"${to}"`).replace(bare, `$1${to}`);
    if (before !== rewritten) rec(`tag value ${from}`, "MAPPED", to, "fixture-dialect tag term mapped to a registered C1 term id; the sentinel value is preserved as the term label");
  }
  fs.writeFileSync(abs, rewritten);
  mappedInventory.push([path.relative(CONSUMER, abs), sha(Buffer.from(rewritten))]);
}

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue; // symlinked content stays a symlink; the candidate decides
    if (entry.isDirectory()) walk(abs);
    else if (entry.isFile()) rewriteFile(abs);
  }
}
walk(dstRoot);

// ---- emit C1 config -------------------------------------------------------
const postsRootRel = args.includes("--posts-root") ? opt("--posts-root") : `${contentRootRel}/posts`;
const pagesRootRel = args.includes("--pages-root") ? opt("--pages-root") : `${contentRootRel}/pages`;
const config = {
  site: { title, description: "", timeZone },
  locales: { default: defaultLocale, supported },
  content: {
    root: contentRootRel,
    posts: postsRootRel,
    pages: pagesRootRel,
  },
  taxonomies,
  build: fixtureJson.build_instant ? { instant: fixtureJson.build_instant } : {},
};
if (flag("--keep-unknown")) {
  for (const key of Object.keys(raw)) {
    if (!DIALECT_KEYS.has(key)) config[key] = raw[key];
  }
}
fs.writeFileSync(configTarget, YAML.stringify(config));

emitReport();

function emitReport() {
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  const seen = new Set();
  const unique = rows.filter((r) => { const k = r.join("\t"); if (seen.has(k)) return false; seen.add(k); return true; });
  fs.writeFileSync(REPORT, "fixture_key\tdisposition\ttarget\tnote\n" + unique.map((r) => r.join("\t")).join("\n") + "\n");
  fs.writeFileSync(REPORT.replace(/\.tsv$/, "-mapped-files.tsv"),
    "path\tsha256\n" + mappedInventory.sort((a, b) => a[0].localeCompare(b[0])).map((r) => r.join("\t")).join("\n") + "\n");
  console.log(JSON.stringify({ fixture: fixtureJson.fixture_id, entry: ENTRY, config: configTarget, mapped_files: mappedInventory.length }));
}
