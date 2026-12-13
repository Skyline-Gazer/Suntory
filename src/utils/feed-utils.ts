import { loadRenderers } from "astro:container";
import type { CollectionEntry } from "astro:content";
import { render } from "astro:content";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
// @ts-expect-error Virtual module injected by suntoryTheme at config time.
import projection from "suntory-theme:public";
import { getContainerRenderer as getMDXRenderer } from "@astrojs/mdx/container-renderer";
import { getContainerRenderer as getSvelteRenderer } from "@astrojs/svelte/container-renderer";
import { getPostUrl, url } from "@utils/url-utils";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { parseFrontmatter } from "astro/markdown";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import sanitizeHtml from "sanitize-html";
import { parse } from "yaml";
import type { PublicProjection } from "../integration/public-projection";
import { validateFeedIdentity } from "../lib/content-identity";
import { requireFromTheme } from "../lib/theme-dependencies";
import {
	canonicalPostLocale,
	getFeedIdentitiesForPosts,
	getSortedPosts,
} from "./content-utils";

dayjs.extend(utc);
dayjs.extend(timezone);

const { locales, site }: PublicProjection = projection;
type Post = CollectionEntry<"posts">;
type Alternate = { hreflang: string; href: string };

// Derive all discovery links from the same visible set. Do not mutate the
// on-site listing predicate (in particular, noindex still appears there).
async function publicPosts(): Promise<Post[]> {
	return (await getSortedPosts()).filter((post) => !post.data.noindex);
}

function localeOf(post: Post): string {
	return canonicalPostLocale(post, locales.default);
}

export async function feedPaths(): Promise<{ params: { locale: string } }[]> {
	const languages = new Set([
		locales.default,
		...locales.supported,
		...(await publicPosts()).map(localeOf),
	]);
	return [...languages].sort().map((locale) => ({ params: { locale } }));
}

export async function feedPosts(
	locale: string = locales.default,
): Promise<Post[]> {
	return (await publicPosts()).filter((post) => localeOf(post) === locale);
}

// Root and default-locale aliases share a render, including rich post bodies.
const rendered = new Map<string, Promise<FeedEntry[]>>();
export async function feedEntries(
	locale: string | undefined,
	includeContent: boolean,
): Promise<FeedEntry[]> {
	const key = `${locale ?? locales.default}:${includeContent}`;
	const cached = rendered.get(key);
	if (cached) return cached;
	const entries = feedPosts(locale).then(async (posts) => {
		const feedUrns = await getFeedIdentitiesForPosts(posts);
		return renderFeedEntries(posts, { includeContent, feedUrns });
	});
	if (import.meta.env.PROD) rendered.set(key, entries);
	return entries;
}

function translationIndex(
	posts: Post[],
	origin: string,
): Map<string, Alternate[]> {
	const groups = new Map<string, Alternate[]>();
	const byUrl = new Map<string, Alternate[]>();
	for (const post of posts) {
		const hreflang = localeOf(post);
		const { decoded } = validateFeedIdentity(
			post.data.id,
			hreflang,
			post.filePath ?? post.id,
		);
		const href = new URL(
			getPostUrl(post.id, hreflang, locales.default),
			origin,
		).href;
		const group = groups.get(decoded) ?? [];
		group.push({ hreflang, href });
		groups.set(decoded, group);
		byUrl.set(href, group);
	}
	for (const group of groups.values()) {
		group.sort((a, b) => a.hreflang.localeCompare(b.hreflang, "en"));
		const fallback =
			group.find((link) => link.hreflang === locales.default) ?? group[0];
		group.push({ hreflang: "x-default", href: fallback.href });
	}
	return byUrl;
}

export function feedPrefix(locale?: string): string {
	return locale && locale !== locales.default ? `/${locale}` : "";
}

let translations: Promise<Map<string, Alternate[]>> | undefined;
function isPostDetailCanonical(pathname: string): boolean {
	return /\/posts\/[^/]+\/?$/.test(decodeURIComponent(pathname));
}

export async function alternateLinks(canonical: string): Promise<Alternate[]> {
	const page = new URL(canonical);
	if (!isPostDetailCanonical(page.pathname))
		return [
			{ hreflang: locales.default, href: canonical },
			{ hreflang: "x-default", href: canonical },
		];
	if (!translations || import.meta.env.DEV)
		translations = publicPosts().then((posts) =>
			translationIndex(posts, page.origin),
		);
	return (await translations).get(canonical) ?? [];
}

// The collection schema has already converted bare days and explicit
// midnight timestamps to identical Dates. Recover only the lexical distinction.
async function feedDates(
	post: Post,
): Promise<{ published: Date; updated: Date }> {
	const raw = post.filePath
		? parse(
				parseFrontmatter(await readFile(post.filePath, "utf8")).rawFrontmatter,
			)
		: {};
	function resolveDate(key: "updated" | "published", date: Date) {
		const value = raw[key];
		return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
			? dayjs.tz(value, site.timeZone).endOf("day").toDate()
			: date;
	}
	const published = resolveDate("published", post.data.published);
	const updated = post.data.updated
		? resolveDate("updated", post.data.updated)
		: published;
	return { published, updated };
}

export function feedTimestamp(entries: FeedEntry[]): Date {
	// Empty locales have no content clock. A fixed epoch keeps Atom valid.
	return new Date(
		entries.length
			? entries.reduce(
					(max, e) => Math.max(max, e.published.getTime(), e.updated.getTime()),
					Number.NEGATIVE_INFINITY,
				)
			: 0,
	);
}

/**
 * 归一化后的 feed 条目，供 RSS 与 Atom 共用。
 */
export type FeedEntry = {
	post: CollectionEntry<"posts">;
	title: string;
	/** BASE_URL 感知的相对路径，如 "/posts/foo/" */
	link: string;
	/**
	 * E-R2-002 v1.1 (BLK-02=A): uniform locale-qualified feed identity
	 * `urn:post:<declaredId>:<locale>` (isPermaLink=false in RSS, <id> in Atom).
	 */
	feedUrn: string;
	published: Date;
	updated: Date;
	description: string;
	/** 已 sanitize 的 HTML 正文，或加密文章提示文案 */
	content: string;
};

/**
 * 移除 XML 非法字符（W3C 字符集规定外），避免 feed 文件解析失败。
 */
export function stripInvalidXmlChars(str: string): string {
	return str.replace(
		// biome-ignore lint/suspicious/noControlCharactersInRegex: https://www.w3.org/TR/xml/#charsets
		/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g,
		"",
	);
}

/**
 * XML 文本转义；先剥离非法字符再转义 5 个 XML 特殊字符。
 */
export function escapeXml(str: string): string {
	return stripInvalidXmlChars(str)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

/**
 * 用 CDATA 包裹 HTML 内容，并安全处理内容中可能出现的 "]]>"（如代码块），
 * 使正文原样保留、不被二次转义。
 */
export function cdataWrapped(text: string): string {
	return `<![CDATA[${text.replace(/\]\]>/g, "]]]]><![CDATA[>")}]]>`;
}

/**
 * 折叠正文里超长的连续空白换行，使 feed 源码更整洁；同时保护 <pre>/<code>
 * 内的空白（代码缩进/空行有语义），避免被破坏。空行在 HTML 渲染中会被浏览器折叠，
 */
function collapseFeedWhitespace(html: string): string {
	const protectedBlocks: string[] = [];
	const masked = html.replace(
		/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>/gi,
		(match) => {
			protectedBlocks.push(match);
			return `@@PRE_BLOCK_${protectedBlocks.length - 1}@@`;
		},
	);
	// 3+ 个连续换行（即 2+ 个空行）折叠为一个空行，保留单个空行作为段落分隔
	const collapsed = masked.replace(/\n[ \t]*\n[ \t]*\n+/g, "\n\n");
	return collapsed.replace(/@@PRE_BLOCK_(\d+)@@/g, (_, index) => {
		return protectedBlocks[Number(index)];
	});
}

/**
 * 把路径解析成绝对 URL（Atom 规范强制要求绝对 IRI）。
 * path 为相对路径时直接相对 site 求绝对。
 */
export function toAbsoluteUrl(site: URL, path: string): string {
	return new URL(path.startsWith("/") ? path : `/${path}`, site).href;
}

/**
 * 渲染全部文章正文为 feed 条目。
 *
 * 复用 AstroContainer + 渲染器（MDX/Svelte），密码文章跳过渲染改用提示文案。
 * 保持「先剥离 XML 非法字符、后 sanitize」的顺序，确保 RSS 输出与旧版逐字节一致。
 */
export async function renderFeedEntries(
	posts: CollectionEntry<"posts">[],
	opts: {
		includeContent?: boolean;
		/** Mandatory: derive via getFeedIdentitiesForPosts (E-R2-002 v1.1). */
		feedUrns: Map<CollectionEntry<"posts">, string>;
	},
): Promise<FeedEntry[]> {
	const { includeContent = true, feedUrns } = opts;
	const resolveThemeDependency = requireFromTheme().resolve;
	const renderers = await loadRenderers(
		[getMDXRenderer(), getSvelteRenderer()].map((renderer) => ({
			...renderer,
			serverEntrypoint:
				typeof renderer.serverEntrypoint === "string"
					? pathToFileURL(resolveThemeDependency(renderer.serverEntrypoint))
							.href
					: renderer.serverEntrypoint,
		})),
	);
	const container = await AstroContainer.create({ renderers });
	const entries: FeedEntry[] = [];
	for (const post of posts) {
		const link = getPostUrl(
			post.id,
			localeOf(post),
			locales.default,
		);
		// E-R2-002 v1.1: the feed gate in content-utils has already validated
		// declaredId/locale and asserted per-locale uniqueness for every post
		// passed here; the URN map is mandatory for feed emission.
		const feedUrn = feedUrns?.get(post);
		if (feedUrn === undefined) {
			throw new Error(
				`[FEED_URN_MISSING] post=${post.id} fix=derive feed URNs via getFeedIdentitiesForPosts before renderFeedEntries (E-R2-002 v1.1)`,
			);
		}
		const { published, updated } = await feedDates(post);
		const base: Omit<FeedEntry, "content" | "isPasswordProtected"> = {
			post,
			title: post.data.title,
			link,
			feedUrn,
			published,
			updated,
			description: post.data.description || "",
		};
		// 摘要模式跳过正文渲染，仅保留描述，避免昂贵的 AstroContainer 开销
		if (!includeContent) {
			entries.push({ ...base, content: "" });
			continue;
		}
		const { Content } = await render(post);
		const rawContent = await container.renderToString(Content);
		const cleanedContent = stripInvalidXmlChars(rawContent);
		entries.push({
			...base,
			content: collapseFeedWhitespace(
				sanitizeHtml(cleanedContent, {
					allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
				}),
			),
		});
	}
	return entries;
}

/**
 * 构建 Atom 1.0（RFC 4287）feed 字符串。
 */
export function buildAtomFeed(opts: {
	site: URL;
	title: string;
	subtitle: string;
	entries: FeedEntry[];
	authorName: string;
	generator: string;
	locale?: string;
	includeContent?: boolean;
}): string {
	const {
		site,
		title,
		subtitle,
		entries,
		authorName,
		generator,
		includeContent = true,
	} = opts;
	const siteRoot = toAbsoluteUrl(site, url("/"));
	const prefix = feedPrefix(opts.locale);
	const selfLink = toAbsoluteUrl(site, url(`${prefix}/atom.xml`));
	const feedUpdated = feedTimestamp(entries);
	const entryXml = entries
		.map((e) => {
			const entryUrl = toAbsoluteUrl(site, e.link);
			const entryAuthor = e.post.data.author?.trim() || authorName;
			const contentXml = includeContent
				? `\n      <content type="html">${cdataWrapped(e.content)}</content>`
				: "";
			return `    <entry>
      <id>${escapeXml(e.feedUrn)}</id>
      <title type="text">${escapeXml(e.title)}</title>
      <published>${e.published.toISOString()}</published>
      <updated>${e.updated.toISOString()}</updated>
      <author><name>${escapeXml(entryAuthor)}</name></author>
      <link rel="alternate" href="${escapeXml(entryUrl)}"/>
      <summary type="text">${escapeXml(e.description)}</summary>${contentXml}
    </entry>`;
		})
		.join("\n");

	return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${escapeXml(prefix ? selfLink : siteRoot)}</id>
  <title type="text">${escapeXml(title)}</title>
  <subtitle type="text">${escapeXml(subtitle)}</subtitle>
  <updated>${feedUpdated.toISOString()}</updated>
  <author><name>${escapeXml(authorName)}</name></author>
  <link rel="alternate" href="${escapeXml(siteRoot)}"/>
  <link rel="self" href="${escapeXml(selfLink)}"/>
  <generator uri="https://github.com/CuteLeaf/Firefly">${escapeXml(generator)}</generator>
${entryXml}
</feed>
`;
}
