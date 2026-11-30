/**
 * R7 PoC — LLM Content Discovery & Export library (contract candidate).
 * Single source of truth for: eligibility, ordering, canonical URLs,
 * llms.txt index, llms-full.txt aggregate, per-page Markdown mirrors.
 * Surfaces (index/aggregate/mirror/HTML discovery) MUST all go through
 * this module so no surface can drift from the shared filter.
 */
import type { CollectionEntry } from "astro:content";

export type PostEntry = CollectionEntry<"posts">;

/** Deterministic build-time clock reference for schedule/expiry semantics. */
export type ExportContext = {
  siteUrl: string;        // origin, no trailing slash, e.g. https://example.com
  basePath: string;       // Astro base path without trailing slash, "" or "/blog"
  defaultLocale: string;  // e.g. "en"
  locales: string[];      // configured non-default locales, e.g. ["ja"]
  now: Date;              // build-time now (schedule/expiry boundary)
  indexDescriptionMaxLength: number; // default 200; index only, never the body
  excludeTags: string[];
  excludeCategories: string[];
};

// ---------- locale + path resolution ----------

/** Split a content id ("ja/foo" | "foo") into { locale, slug }. */
export function resolveLocale(
  id: string,
  ctx: Pick<ExportContext, "defaultLocale" | "locales">,
): { locale: string; slug: string } {
  const parts = id.split("/");
  if (parts.length > 1 && ctx.locales.includes(parts[0])) {
    return { locale: parts[0], slug: parts.slice(1).join("/") };
  }
  return { locale: ctx.defaultLocale, slug: id };
}

/** URL path prefix for a locale ("" for the unprefixed default locale). */
export function localePrefix(
  locale: string,
  ctx: Pick<ExportContext, "defaultLocale">,
): string {
  return locale === ctx.defaultLocale ? "" : `/${locale}`;
}

/** Canonical HTML path of a post, base-relative, with trailing slash. */
export function postHtmlPath(
  slug: string,
  locale: string,
  ctx: Pick<ExportContext, "defaultLocale">,
): string {
  return `${localePrefix(locale, ctx)}/posts/${slug}/`;
}

/**
 * Markdown mirror path: the page URL with `index.md` appended
 * (llms.txt v2 "URLs without file names" form). Directory-style mirror so
 * authored relative links/images resolve identically to the HTML page.
 */
export function mirrorPathForHtmlPath(htmlPath: string): string {
  const p = htmlPath.endsWith("/") ? htmlPath : `${htmlPath}/`;
  return `${p}index.md`;
}

/** Absolute URL from a base-relative path ( basePath + path ). */
export function absUrl(path: string, ctx: ExportContext): string {
  return `${ctx.siteUrl}${ctx.basePath}${path}`;
}

/**
 * Base-relative link token for llms.txt file lists (v2.1): resolves against
 * the declared `Base URL:` line (siteUrl + basePath), saves tokens vs
 * repeating the origin. Never emits a leading slash.
 */
export function baseUrlRelative(path: string, ctx: ExportContext): string {
  const p = `${ctx.basePath}${path}`;
  const rel = p.replace(/^\//, "");
  // "" resolves to the Base URL itself; markdown file-list links need a token.
  return rel === "" ? "." : rel;
}

// ---------- eligibility (the one shared filter) ----------

export type Eligibility = { eligible: boolean; reason: string };

/**
 * Fail-closed encryption predicate: a non-empty password marks the post
 * encrypted; `encrypted: true` without a password is a configuration error.
 * (Same contract as Suntory src/utils/post-encryption.ts.)
 */
export function isEncryptedEntry(data: { encrypted?: boolean; password?: string | number }): boolean {
  const hasPassword =
    data.password !== undefined && String(data.password).trim().length > 0;
  if (data.encrypted && !hasPassword) {
    throw new Error("Encrypted posts require a non-empty password");
  }
  return hasPassword;
}

/**
 * The single public-content eligibility predicate for EVERY LLM surface.
 * Deterministic: depends only on frontmatter, config and the build clock.
 */
export function eligibility(entry: PostEntry, ctx: ExportContext): Eligibility {
  const d = entry.data;
  if (d.draft === true) return { eligible: false, reason: "draft" };
  if (isEncryptedEntry(d)) return { eligible: false, reason: "encrypted" };
  if (d.publishedAt && d.publishedAt.getTime() > ctx.now.getTime())
    return { eligible: false, reason: "scheduled" };
  if (d.expiredAt && d.expiredAt.getTime() <= ctx.now.getTime())
    return { eligible: false, reason: "expired" };
  if (d.unlisted === true) return { eligible: false, reason: "unlisted" };
  if (d.noindex === true) return { eligible: false, reason: "noindex" };
  if (ctx.excludeTags.length && d.tags?.some((t) => ctx.excludeTags.includes(t)))
    return { eligible: false, reason: "excluded-tag" };
  if (
    ctx.excludeCategories.length &&
    d.category &&
    ctx.excludeCategories.includes(d.category)
  )
    return { eligible: false, reason: "excluded-category" };
  return { eligible: true, reason: "public" };
}

/** Stable ordering: published desc, ties broken by slug asc. */
export function sortPosts(posts: PostEntry[]): PostEntry[] {
  return [...posts].sort((a, b) => {
    const da = a.data.published?.getTime() ?? 0;
    const db = b.data.published?.getTime() ?? 0;
    if (db !== da) return db - da;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

/** Eligible public posts of one locale, deterministically ordered. */
export function eligiblePostsFor(
  posts: PostEntry[],
  locale: string,
  ctx: ExportContext,
): PostEntry[] {
  return sortPosts(
    posts.filter((p) => {
      const { locale: loc } = resolveLocale(p.id, ctx);
      return loc === locale && eligibility(p, ctx).eligible;
    }),
  );
}

// ---------- markdown cleaning ----------

const FENCE_RE = /(?:^|\n)([ \t]*(?:`{3,}|~{3,}))([^\n]*)\n[\s\S]*?\n?[ \t]*\1(?:\n|$)/g;
const LLM_ONLY_RE = /<llm-only>([\s\S]*?)<\/llm-only>/gi;
const LLM_EXCLUDE_RE = /<llm-exclude>[\s\S]*?<\/llm-exclude>/gi;
const HTML_COMMENT_RE = /<!--[\s\S]*?-->/g;
const ENCRYPT_CONTAINER_RE = /(?:^|\n)[ \t]*:{3,}[ \t]*encrypt[^\n]*\n[\s\S]*?\n[ \t]*:{3,}(?:\n|$)/gi;
const DIRECTIVE_RE = /(?:^|\n)[ \t]*:{3,}[ \t]*([\w-]+)(?:\[(.*?)\])?(?:\{[^}]*\})?[ \t]*\n([\s\S]*?)\n[ \t]*:{3,}(?:\n|$)/g;
const MD_LINK_RE = /(!?\[)([^\]]*)\]\(([^)\s]+)(\s+"[^"]*")?\)/g;

/**
 * Clean authored Markdown for LLM consumption:
 * expand <llm-only>, drop <llm-exclude>, HTML comments and :::encrypt
 * containers, degrade :::directives to plain Markdown, protect code fences.
 */
export function cleanMarkdown(raw: string): string {
  if (!raw) return "";
  const fences: string[] = [];
  let out = raw.replace(FENCE_RE, (m) => {
    fences.push(m);
    return `\n\u0000FENCE${fences.length - 1}\u0000\n`;
  });
  out = out.replace(ENCRYPT_CONTAINER_RE, "\n");
  out = out.replace(LLM_ONLY_RE, "$1");
  out = out.replace(LLM_EXCLUDE_RE, "");
  out = out.replace(HTML_COMMENT_RE, "");
  out = out.replace(
    DIRECTIVE_RE,
    (_m, name: string, label: string | undefined, body: string) => {
      const type = String(name).toLowerCase();
      const clean = body.trim();
      if (["note", "tip", "important", "warning", "caution"].includes(type)) {
        const header = label ? `**[${label}]**\n` : `**[${type.toUpperCase()}]**\n`;
        return `\n> ${header}${clean.split("\n").map((l) => `> ${l}`).join("\n")}\n`;
      }
      if (type === "details" && label) return `\n### ${label}\n\n${clean}\n`;
      return `\n${clean}\n`;
    },
  );
  fences.forEach((code, i) => {
    out = out.replace(`\u0000FENCE${i}\u0000`, code.trim());
  });
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

function isExternal(target: string): boolean {
  return (
    /^[a-z][a-z0-9+.-]*:/i.test(target) || // scheme: http, mailto, ...
    target.startsWith("#") ||
    target.startsWith("//")
  );
}

/**
 * Absolutize authored-relative markdown links/images against the page's
 * canonical URL. Used ONLY for the llms-full.txt aggregate (a single file at
 * the site root, where authored relative paths would resolve wrongly).
 * Code fences are protected. Mirrors keep the authored form (their URL sits
 * in the same directory as the HTML page, so relative links resolve as-is).
 */
export function absolutizeRelativeLinks(markdown: string, pageUrl: string): string {
  const fences: string[] = [];
  let out = markdown.replace(FENCE_RE, (m) => {
    fences.push(m);
    return `\n\u0000FENCE${fences.length - 1}\u0000\n`;
  });
  out = out.replace(
    MD_LINK_RE,
    (m, bang: string, text: string, target: string, title: string | undefined) => {
      if (isExternal(target)) return m;
      const abs = new URL(target, pageUrl).href;
      return `${bang}${text}](${abs}${title ?? ""})`;
    },
  );
  fences.forEach((code, i) => {
    out = out.replace(`\u0000FENCE${i}\u0000`, code.trim());
  });
  return out;
}

function isoDate(d: Date | undefined): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

function escIndexDescription(desc: string, maxLen: number): string {
  const flat = desc.replace(/\s+/g, " ").trim();
  // Truncation is allowed ONLY in the index file list; bodies are never cut.
  if (flat.length <= maxLen) return flat;
  return `${flat.slice(0, Math.max(0, maxLen - 1))}…`;
}

// ---------- index (llms.txt, one per locale) ----------

export type StaticIndexPage = {
  title: string;
  htmlPath: string; // base-relative, trailing slash
  description?: string;
  mirrored: boolean;
};

export function generateIndex(opts: {
  ctx: ExportContext;
  locale: string;
  siteTitle: string;
  summary: string;
  details?: string;
  corePages: StaticIndexPage[];
  posts: PostEntry[]; // already eligible + sorted, same locale
}): string {
  const { ctx, locale, siteTitle, summary, corePages, posts } = opts;
  const maxLen = ctx.indexDescriptionMaxLength;
  const lines: string[] = [];
  lines.push(`# ${siteTitle}`);
  lines.push("");
  if (summary) lines.push(`> ${summary.replace(/\s+/g, " ").trim()}`, "");
  lines.push(`Base URL: ${absUrl("/", ctx)}`, "");
  if (opts.details) lines.push(opts.details.trim(), "");
  lines.push(
    `Locale: ${locale}. This index lists public content of this locale only; other locales publish their own indexes.`,
    "",
  );

  if (corePages.length) {
    lines.push("## Core Pages", "");
    for (const p of corePages) {
      const target = p.mirrored ? mirrorPathForHtmlPath(p.htmlPath) : p.htmlPath;
      const desc = p.description ? `: ${escIndexDescription(p.description, maxLen)}` : "";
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
        ? `: ${escIndexDescription(post.data.description, maxLen)} (canonical HTML: ${baseUrlRelative(html, ctx)})`
        : ` (canonical HTML: ${baseUrlRelative(html, ctx)})`;
      lines.push(`- [${post.data.title}](${baseUrlRelative(mirror, ctx)})${desc}`);
    }
    lines.push("");
  }

  const others = ctx.locales.filter((l) => l !== locale);
  if (others.length) {
    lines.push("## Translations", "");
    for (const l of others) {
      lines.push(
        `- [${l} index](${baseUrlRelative(`${localePrefix(l, ctx)}/llms.txt`, ctx)}): content index of the ${l} locale`,
      );
    }
    lines.push("");
  }

  const fullBase = locale === ctx.defaultLocale ? "/llms-full.txt" : `${localePrefix(locale, ctx)}/llms-full.txt`;
  lines.push("## Full Content", "");
  lines.push(
    `- [Full Content Archive](${baseUrlRelative(fullBase, ctx)}): complete public Markdown content of this locale, no truncation.`,
  );
  lines.push("");
  return `${lines.join("\n").trimEnd()}\n`;
}

// ---------- aggregate (llms-full.txt, one per locale) ----------

export function generateFull(opts: {
  ctx: ExportContext;
  locale: string;
  siteTitle: string;
  summary: string;
  posts: PostEntry[]; // eligible + sorted, same locale
}): string {
  const { ctx, locale, siteTitle, posts } = opts;
  const parts: string[] = [];
  parts.push(`# ${siteTitle} — Full Content (${locale})`);
  parts.push("");
  if (opts.summary) parts.push(`> ${opts.summary.replace(/\s+/g, " ").trim()}`, "");
  parts.push(`Base URL: ${absUrl("/", ctx)}`, "");
  parts.push(
    `Complete public content of locale ${locale}. Documents are separated by ---; every document carries its canonical source link. Bodies are untruncated.`,
    "",
  );
  for (const post of posts) {
    const { slug } = resolveLocale(post.id, ctx);
    const html = postHtmlPath(slug, locale, ctx);
    const mirror = mirrorPathForHtmlPath(html);
    const pageUrl = absUrl(html, ctx);
    parts.push("---", "");
    parts.push(`## ${post.data.title}`, "");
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

// ---------- per-page mirror ----------

export function generateMirror(post: PostEntry, ctx: ExportContext): string {
  const { locale, slug } = resolveLocale(post.id, ctx);
  const pageUrl = absUrl(postHtmlPath(slug, locale, ctx), ctx);
  const head: string[] = [];
  head.push(`<!--`);
  head.push(`title: ${post.data.title}`);
  if (isoDate(post.data.published)) head.push(`published: ${isoDate(post.data.published)}`);
  if (isoDate(post.data.updated)) head.push(`updated: ${isoDate(post.data.updated)}`);
  head.push(`canonical: ${pageUrl}`);
  head.push(`llms-index: ${absUrl(localePrefix(locale, ctx) === "" ? "/llms.txt" : `${localePrefix(locale, ctx)}/llms.txt`, ctx)}`);
  head.push(`-->`);
  head.push("");
  const body = cleanMarkdown(post.body ?? "");
  return `${head.join("\n")}\n${body}\n`;
}
