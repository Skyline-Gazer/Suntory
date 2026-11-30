/**
 * R7 PoC — LLM Content Discovery & Export library (closeout corrected).
 * Single source of truth for ordering, canonical URLs and rendering.
 * Per-surface eligibility lives in ./eligibility.mjs (three distinct predicates).
 * No production code; synthetic fixtures only.
 */
import type { CollectionEntry } from "astro:content";
import {
  isEncrypted,
  llmExportEligible,
  publicationEligible,
  searchEligible,
} from "./eligibility.mjs";
import { localePrefix, makeCtx } from "./ctx.mjs";

export type PostEntry = CollectionEntry<"posts">;
export interface ExportContext {
  siteUrl: string;
  basePath: string;
  defaultLocale: string;
  locales: string[];
  prefixDefaultLocale: boolean;
  now: Date;
  indexDescriptionMaxLength: number;
  excludeTags: string[];
  excludeCategories: string[];
}

export { isEncrypted, publicationEligible, searchEligible, llmExportEligible, localePrefix, makeCtx };
export const isEncryptedEntry = isEncrypted;

export type Eligibility = { eligible: boolean; reason: string };

/** LLM-export decision for one entry (wrapper around the shared pure predicate). */
export function eligibility(entry: PostEntry, ctx: ExportContext): Eligibility {
  if (!publicationEligible(entry.data, ctx)) return { eligible: false, reason: "unpublished" };
  if (isEncrypted(entry.data)) return { eligible: false, reason: "encrypted" };
  if (entry.data.noindex === true) return { eligible: false, reason: "noindex" };
  if (entry.data.unlisted === true) return { eligible: false, reason: "unlisted" };
  const tags = ctx.excludeTags ?? [];
  if (tags.length && (entry.data.tags ?? []).some((t) => tags.includes(t))) return { eligible: false, reason: "excluded-tag" };
  const cats = ctx.excludeCategories ?? [];
  if (cats.length && entry.data.category && cats.includes(entry.data.category)) return { eligible: false, reason: "excluded-category" };
  return llmExportEligible(entry.data, ctx)
    ? { eligible: true, reason: "public" }
    : { eligible: false, reason: "filtered" };
}

/** HTML publication decision: independent of LLM export. */
export function htmlEligibility(entry: PostEntry, ctx: ExportContext): boolean {
  return publicationEligible(entry.data, ctx);
}

export function resolveLocale(id: string, ctx: ExportContext): { locale: string; slug: string } {
  const parts = id.split("/");
  if (parts.length > 1 && ctx.locales.includes(parts[0])) {
    return { locale: parts[0], slug: parts.slice(1).join("/") };
  }
  return { locale: ctx.defaultLocale, slug: id };
}

export function postHtmlPath(slug: string, locale: string, ctx: ExportContext): string {
  return `${localePrefix(locale, ctx)}/posts/${slug}/`;
}

export function mirrorPathForHtmlPath(htmlPath: string): string {
  const p = htmlPath.endsWith("/") ? htmlPath : `${htmlPath}/`;
  return `${p}index.md`;
}

export function absUrl(path: string, ctx: ExportContext): string {
  return `${ctx.siteUrl}${ctx.basePath}${path}`;
}

export function baseUrlRelative(path: string, ctx: ExportContext): string {
  const rel = `${ctx.basePath}${path}`.replace(/^\//, "");
  return rel === "" ? "." : rel;
}

export function sortPosts(posts: PostEntry[]): PostEntry[] {
  return [...posts].sort((a, b) => {
    const da = a.data.published?.getTime() ?? 0;
    const db = b.data.published?.getTime() ?? 0;
    if (db !== da) return db - da;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

export function eligiblePostsFor(posts: PostEntry[], locale: string, ctx: ExportContext): PostEntry[] {
  return sortPosts(posts.filter((p) => resolveLocale(p.id, ctx).locale === locale && llmExportEligible(p.data, ctx)));
}

/** HTML-published posts of a locale (may include LLM-excluded content). */
export function htmlPostsFor(posts: PostEntry[], locale: string, ctx: ExportContext): PostEntry[] {
  return sortPosts(posts.filter((p) => resolveLocale(p.id, ctx).locale === locale && publicationEligible(p.data, ctx)));
}

const FENCE_RE = /(?:^|\n)([ \t]*(?:`{3,}|~{3,}))([^\n]*)\n[\s\S]*?\n?[ \t]*\1(?:\n|$)/g;
const LLM_ONLY_RE = /<llm-only>([\s\S]*?)<\/llm-only>/gi;
const LLM_EXCLUDE_RE = /<llm-exclude>[\s\S]*?<\/llm-exclude>/gi;
const HTML_COMMENT_RE = /<!--[\s\S]*?-->/g;
const ENCRYPT_CONTAINER_RE = /(?:^|\n)[ \t]*:{3,}[ \t]*encrypt[^\n]*\n[\s\S]*?\n[ \t]*:{3,}(?:\n|$)/gi;
const DIRECTIVE_RE = /(?:^|\n)[ \t]*:{3,}[ \t]*([\w-]+)(?:\[(.*?)\])?(?:\{[^}]*\})?[ \t]*\n([\s\S]*?)\n[ \t]*:{3,}(?:\n|$)/g;
const MD_LINK_RE = /(!?\[)([^\]]*)\]\(([^)\s]+)(\s+"[^"]*")?\)/g;

export function cleanMarkdown(raw: string): string {
  if (!raw) return "";
  const fences: string[] = [];
  let out = raw.replace(FENCE_RE, (m) => { fences.push(m); return `\n\u0000FENCE${fences.length - 1}\u0000\n`; });
  out = out.replace(ENCRYPT_CONTAINER_RE, "\n").replace(LLM_ONLY_RE, "$1").replace(LLM_EXCLUDE_RE, "").replace(HTML_COMMENT_RE, "");
  out = out.replace(DIRECTIVE_RE, (_m, name: string, label: string | undefined, body: string) => {
    const type = String(name).toLowerCase();
    const clean = body.trim();
    if (["note", "tip", "important", "warning", "caution"].includes(type)) {
      const header = label ? `**[${label}]**\n` : `**[${type.toUpperCase()}]**\n`;
      return `\n> ${header}${clean.split("\n").map((l) => `> ${l}`).join("\n")}\n`;
    }
    if (type === "details" && label) return `\n### ${label}\n\n${clean}\n`;
    return `\n${clean}\n`;
  });
  fences.forEach((code, i) => { out = out.replace(`\u0000FENCE${i}\u0000`, code.trim()); });
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

const isExternal = (t: string) => /^[a-z][a-z0-9+.-]*:/i.test(t) || t.startsWith("#") || t.startsWith("//");

export function absolutizeRelativeLinks(markdown: string, pageUrl: string): string {
  const fences: string[] = [];
  let out = markdown.replace(FENCE_RE, (m) => { fences.push(m); return `\n\u0000FENCE${fences.length - 1}\u0000\n`; });
  out = out.replace(MD_LINK_RE, (m, bang: string, text: string, target: string, title: string | undefined) => {
    if (isExternal(target)) return m;
    return `${bang}${text}](${new URL(target, pageUrl).href}${title ?? ""})`;
  });
  fences.forEach((code, i) => { out = out.replace(`\u0000FENCE${i}\u0000`, code.trim()); });
  return out;
}

const isoDate = (d: Date | undefined) => (d ? d.toISOString().slice(0, 10) : "");
function escDescription(desc: string, maxLen: number): string {
  const flat = desc.replace(/\s+/g, " ").trim();
  return flat.length <= maxLen ? flat : `${flat.slice(0, Math.max(0, maxLen - 1))}…`;
}

export type StaticIndexPage = { title: string; htmlPath: string; description?: string; mirrored: boolean };

export function generateIndex(opts: {
  ctx: ExportContext; locale: string; siteTitle: string; summary: string;
  details?: string; corePages: StaticIndexPage[]; posts: PostEntry[];
}): string {
  const { ctx, locale, siteTitle, summary, corePages, posts } = opts;
  const maxLen = ctx.indexDescriptionMaxLength;
  const lines: string[] = [`# ${siteTitle}`, ""];
  if (summary) lines.push(`> ${summary.replace(/\s+/g, " ").trim()}`, "");
  lines.push(`Base URL: ${absUrl("/", ctx)}`, "");
  if (opts.details) lines.push(opts.details.trim(), "");
  lines.push(`Locale: ${locale}. This index lists public content of this locale only; other locales publish their own indexes.`, "");

  if (corePages.length) {
    lines.push("## Core Pages", "");
    for (const p of corePages) {
      const target = p.mirrored ? mirrorPathForHtmlPath(p.htmlPath) : p.htmlPath;
      const desc = p.description ? `: ${escDescription(p.description, maxLen)}` : "";
      lines.push(`- [${p.title}](${baseUrlRelative(target, ctx)})${desc}`);
    }
    lines.push("");
  }
  if (posts.length) {
    lines.push("## Articles", "");
    for (const post of posts) {
      const { slug } = resolveLocale(post.id, ctx);
      const html = postHtmlPath(slug, locale, ctx);
      const mirror = mirrorPathForHtmlPath(html);
      const desc = post.data.description
        ? `: ${escDescription(post.data.description, maxLen)} (canonical HTML: ${baseUrlRelative(html, ctx)})`
        : ` (canonical HTML: ${baseUrlRelative(html, ctx)})`;
      lines.push(`- [${post.data.title}](${baseUrlRelative(mirror, ctx)})${desc}`);
    }
    lines.push("");
  }
  const others = ctx.locales.filter((l) => l !== locale);
  if (others.length) {
    lines.push("## Translations", "");
    for (const l of others) {
      lines.push(`- [${l} index](${baseUrlRelative(`${localePrefix(l, ctx)}/llms.txt`, ctx)}): content index of the ${l} locale`);
    }
    lines.push("");
  }
  lines.push("## Full Content", "");
  lines.push(`- [Full Content Archive](${baseUrlRelative(`${localePrefix(locale, ctx)}/llms-full.txt`, ctx)}): complete public Markdown content of this locale, no truncation.`);
  lines.push("");
  return `${lines.join("\n").trimEnd()}\n`;
}

/** D6: root discovery index when prefixDefaultLocale=true. No content mixing. */
export function generateRootDiscovery(opts: { ctx: ExportContext; siteTitle: string; summary: string }): string {
  const { ctx, siteTitle, summary } = opts;
  const lines = [`# ${siteTitle}`, ""];
  if (summary) lines.push(`> ${summary.replace(/\s+/g, " ").trim()}`, "");
  lines.push(`Base URL: ${absUrl("/", ctx)}`, "");
  lines.push("This is a discovery-only index. It contains no article content and does not mix languages. Each configured locale publishes its own scoped index and full-content archive.", "");
  lines.push("## Locales", "");
  for (const l of [ctx.defaultLocale, ...ctx.locales]) {
    const pre = localePrefix(l, ctx);
    lines.push(`- [${l} index](${baseUrlRelative(`${pre}/llms.txt`, ctx)}): ${l} content index`);
  }
  lines.push("");
  return `${lines.join("\n").trimEnd()}\n`;
}

export function generateFull(opts: {
  ctx: ExportContext; locale: string; siteTitle: string; summary: string; posts: PostEntry[];
}): string {
  const { ctx, locale, siteTitle, posts } = opts;
  const parts: string[] = [`# ${siteTitle} — Full Content (${locale})`, ""];
  if (opts.summary) parts.push(`> ${opts.summary.replace(/\s+/g, " ").trim()}`, "");
  parts.push(`Base URL: ${absUrl("/", ctx)}`, "");
  parts.push(`Complete public content of locale ${locale}. Documents are separated by ---; every document carries its canonical source link. Bodies are untruncated.`, "");
  for (const post of posts) {
    const { slug } = resolveLocale(post.id, ctx);
    const html = postHtmlPath(slug, locale, ctx);
    const mirror = mirrorPathForHtmlPath(html);
    const pageUrl = absUrl(html, ctx);
    parts.push("---", "", `## ${post.data.title}`, "");
    parts.push(`- Canonical source: ${pageUrl}`);
    parts.push(`- Markdown mirror: ${absUrl(mirror, ctx)}`);
    if (isoDate(post.data.published)) parts.push(`- Published: ${isoDate(post.data.published)}`);
    if (isoDate(post.data.updated)) parts.push(`- Updated: ${isoDate(post.data.updated)}`);
    if (post.data.category) parts.push(`- Category: ${post.data.category}`);
    if (post.data.tags?.length) parts.push(`- Tags: ${post.data.tags.join(", ")}`);
    if (post.data.description) parts.push(`- Description: ${post.data.description}`);
    parts.push("");
    const body = cleanMarkdown(post.body ?? "");
    if (body) parts.push(absolutizeRelativeLinks(body, pageUrl), "");
  }
  return `${parts.join("\n").trimEnd()}\n`;
}

export function generateMirror(post: PostEntry, ctx: ExportContext): string {
  const { locale, slug } = resolveLocale(post.id, ctx);
  const pageUrl = absUrl(postHtmlPath(slug, locale, ctx), ctx);
  const head = [
    "<!--",
    `title: ${post.data.title}`,
    ...(isoDate(post.data.published) ? [`published: ${isoDate(post.data.published)}`] : []),
    ...(isoDate(post.data.updated) ? [`updated: ${isoDate(post.data.updated)}`] : []),
    `canonical: ${pageUrl}`,
    `llms-index: ${absUrl(`${localePrefix(locale, ctx)}/llms.txt`, ctx)}`,
    "-->",
    "",
  ];
  return `${head.join("\n")}\n${cleanMarkdown(post.body ?? "")}\n`;
}
