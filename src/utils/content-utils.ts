import type { GetStaticPaths, GetStaticPathsResult } from "astro";
import { type CollectionEntry, getCollection } from "astro:content";
// @ts-expect-error Virtual module injected by suntoryTheme at config time.
import projection from "suntory-theme:public";
import type { PublicProjection } from "@/integration/public-projection";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import { getCategoryUrl, removeFileExtension } from "@utils/url-utils";
import { siteConfig } from "@/config";
import {
	ContentIdentityError,
	canonicalLocale,
	validateFeedIdentity,
} from "../lib/content-identity";
import { isPostRoutable, isPublishedAsOfBuild } from "../lib/post-visibility";

// Canonical public discovery predicate (OD-03 / ICR-OD-16, L5-WP-10):
// drafts are never public; unlisted is direct-URL-only (200) but
// excluded from every listing, feed, taxonomy, and index surface.
// noindex still appears in on-site listings (it renders normally) but is
// excluded from sitemap/feeds/llms/allPostMeta via the surfaces that
// consume their own filters — see astro.config.mjs, feed-utils, llms.txt.
export function isPubliclyListed(
	data: { draft?: boolean; unlisted?: boolean },
	isProd: boolean,
): boolean {
	return isPostRoutable(data, isProd) && (!isProd || data.unlisted !== true);
}

function isDiscoverableListed(
	data: { draft?: boolean; unlisted?: boolean; published: Date },
	isProd: boolean,
): boolean {
	return isPubliclyListed(data, isProd) && isPublishedAsOfBuild(data.published);
}

// 置顶优先，再按发布日期降序
function sortPinnedThenPublished(
	a: CollectionEntry<"posts">,
	b: CollectionEntry<"posts">,
): number {
	// 首先按置顶状态排序，置顶文章在前
	if (a.data.pinned && !b.data.pinned) return -1;
	if (!a.data.pinned && b.data.pinned) return 1;

	// 如果置顶状态相同，则按发布日期排序
	const dateA = new Date(a.data.published);
	const dateB = new Date(b.data.published);
	return dateA > dateB ? -1 : 1;
}

function assignNeighbors(sorted: CollectionEntry<"posts">[]) {
	for (let i = 1; i < sorted.length; i++) {
		sorted[i].data.nextSlug = sorted[i - 1].id;
		sorted[i].data.nextTitle = sorted[i - 1].data.title;
	}
	for (let i = 0; i < sorted.length - 1; i++) {
		sorted[i].data.prevSlug = sorted[i + 1].id;
		sorted[i].data.prevTitle = sorted[i + 1].data.title;
	}
}

// // Retrieve posts and sort them by publication date
async function getRawSortedPosts(locale?: string) {
	const siteLocale = canonicalSiteLocale();
	const allBlogPosts = await getCollection("posts", ({ data }) => {
		return isDiscoverableListed(data, import.meta.env.PROD);
	});

	const scoped =
		locale === undefined
			? allBlogPosts
			: allBlogPosts.filter((post) =>
					postBelongsToLocale(post, locale, siteLocale),
				);

	return scoped.sort(sortPinnedThenPublished);
}

export async function getSortedPosts(
	locale?: string,
): Promise<CollectionEntry<"posts">[]> {
	const sorted = await getRawSortedPosts(locale);
	assignNeighbors(sorted);
	return sorted;
}

/** Site language from config, normalized to canonical lowercase BCP-47. */
function canonicalSiteLocale(): string {
	const built = canonicalLocale(siteConfig.lang);
	return built.ok ? built.normalized : "en";
}

export function postBelongsToLocale(
	post: CollectionEntry<"posts">,
	locale: string,
	siteLocale: string = canonicalSiteLocale(),
): boolean {
	return canonicalPostLocale(post, siteLocale) === locale;
}

export function assertUniquePostSlugsForLocale(
	posts: CollectionEntry<"posts">[],
	locale: string,
): void {
	const seen = new Map<string, string>();
	for (const post of posts) {
		const slug = removeFileExtension(post.id);
		const source = post.filePath ?? post.id;
		const prior = seen.get(slug);
		if (prior !== undefined) {
			throw new ContentIdentityError(
				"unescaped_colon_in_declaredId",
				5,
				`[POST_SLUG_COLLISION] slug=${slug} locale=${locale} entries=${prior}, ${source} fix=use distinct slugs within the same locale; file contents are not echoed (WP-L5-ML1 M7)`,
				[prior, source],
			);
		}
		seen.set(slug, source);
	}
}

/**
 * Resolve a post's canonical feed locale: the post's frontmatter `lang` when
 * present and well-formed, otherwise the site language. Canonical lowercase
 * BCP-47 (E-R2-002 v1.1 §3).
 */
export function canonicalPostLocale(
	post: CollectionEntry<"posts">,
	siteLocale: string,
): string {
	const raw = post.data.lang;
	if (typeof raw === "string" && raw.trim() !== "") {
		const built = canonicalLocale(raw);
		// Fail closed: a nonblank malformed `lang` must never silently inherit
		// the site locale — that would mint a wrong locale-qualified URN and
		// could mask a per-locale collision (Devin review finding, PR #112).
		if (!built.ok) {
			throw new ContentIdentityError(
				built.error,
				built.code,
				`[FEED_LOCALE_INVALID] source=${post.filePath ?? post.id} lang=${String(raw)} reason=${built.error} fix=use a canonical BCP-47 language tag (e.g. zh-CN, en) or omit the key to inherit the site locale (OUT-0342, E-R2-002 v1.1)`,
				[post.filePath ?? post.id],
			);
		}
		return built.normalized;
	}
	return siteLocale;
}

/**
 * E-R2-002 v1.1 feed identity gate (BLK-02=A). Feed-eligible posts must carry
 * an explicit frontmatter `id`; missing/invalid ids fail closed at build
 * (exit 2/3/4 family) with an actionable diagnostic — never a fallback to
 * contentKey, slug, URL, or path identity. Returns the uniform
 * locale-qualified URN `urn:post:<declaredId>:<locale>` per post, and asserts
 * per-locale percent-decoded uniqueness (exit 5 family, naming both source
 * paths).
 */
export async function getFeedIdentitiesForPosts(
	posts: CollectionEntry<"posts">[],
): Promise<Map<CollectionEntry<"posts">, string>> {
	const siteLocale = canonicalSiteLocale();
	const seen = new Map<string, { urn: string; sourcePath: string }>();
	const urns = new Map<CollectionEntry<"posts">, string>();
	for (const post of posts) {
		const locale = canonicalPostLocale(post, siteLocale);
		const sourcePath = post.filePath ?? post.id;
		const identity = validateFeedIdentity(post.data.id, locale, sourcePath);
		// Collision key uses the percent-DECODED declaredId (E-R2-002 §5), so
		// `a%3Ab` vs `a%3ab` and `hello` vs `%68ello` collide; the encoded
		// spelling is only kept for URN output (Devin review finding, PR #112).
		const key = `${identity.decoded}\u0000${identity.locale}`;
		const prior = seen.get(key);
		if (prior !== undefined) {
			throw new ContentIdentityError(
				"unescaped_colon_in_declaredId",
				5,
				`[FEED_URN_COLLISION] urn=${identity.urn} entries=${prior.sourcePath}, ${sourcePath} fix=make feed identities unique per locale; both source paths are named (OUT-0414, E-R2-002 v1.1 exit 5)`,
				[prior.sourcePath, sourcePath],
			);
		}
		seen.set(key, { urn: identity.urn, sourcePath });
		urns.set(post, identity.urn);
	}
	return urns;
}

/**
 * Posts eligible to emit direct routes for [...slug].getStaticPaths
 * (L5-WP-10, OD-03/ICR-OD-16): drafts emit in dev only
 * (authoring preview, same gate isPubliclyListed opens); unlisted emits —
 * its contract is direct-URL 200 with zero listing presence. Neighbors are
 * assigned exactly like getSortedPosts so post navigation (prev/next) works
 * on direct previews too — getStaticPaths must not use getSortedPosts since
 * its prod filter would drop unlisted routes (Devin review finding, PR #111).
 */
export async function getSortedPostsForRoutes(
	locale: string = canonicalSiteLocale(),
): Promise<CollectionEntry<"posts">[]> {
	const siteLocale = canonicalSiteLocale();
	const blogEntries = await getCollection("posts", ({ data }) =>
		isPostRoutable(data, import.meta.env.PROD),
	);
	const scoped = blogEntries.filter((post) =>
		postBelongsToLocale(post, locale, siteLocale),
	);
	const sorted = scoped.sort(sortPinnedThenPublished);
	const neighborEligible = sorted.filter(
		(entry) =>
			isPostRoutable(entry.data, import.meta.env.PROD) &&
			isPublishedAsOfBuild(entry.data.published),
	);
	assignNeighbors(neighborEligible);
	return sorted;
}
export type PostForList = {
	id: string;
	data: CollectionEntry<"posts">["data"];
};
export async function getSortedPostsList(
	locale?: string,
): Promise<PostForList[]> {
	const sortedFullPosts = await getRawSortedPosts(locale);

	// delete post.body
	const sortedPostsList = sortedFullPosts.map((post) => ({
		id: post.id,
		data: post.data,
	}));

	return sortedPostsList;
}

/**
 * 获取全部项目并按展示顺序排序
 * 排序规则：手动 order 降序（越大越靠前，未设置排最后）→ 发布时间降序 → 标题兜底
 * 注意：判断 order 是否设置必须用 !== undefined，否则 0 会被当作「未设置」排到最后
 */
export async function getSortedProjects(): Promise<
	CollectionEntry<"projects">[]
> {
	const allProjects = await getCollection("projects", ({ data }) => {
		return isPubliclyListed(data, import.meta.env.PROD);
	});

	return allProjects.sort((a, b) => {
		const ao = a.data.order;
		const bo = b.data.order;
		if (ao !== undefined && bo !== undefined) {
			if (ao !== bo) return bo - ao;
		} else if (ao === undefined && bo !== undefined) {
			return 1;
		} else if (ao !== undefined && bo === undefined) {
			return -1;
		}

		return (
			b.data.published.getTime() - a.data.published.getTime() ||
			a.data.title.localeCompare(b.data.title)
		);
	});
}

/**
 * 系列内排序：按 seriesOrder 升序，未设置者排最后；再按发布日期降序、标题兜底
 * 注意：判断 seriesOrder 是否设置必须用 !== undefined，否则 0 会被当作「未设置」排到最后
 */
function sortBySeriesOrder(a: PostForList, b: PostForList): number {
	const ao = a.data.seriesOrder;
	const bo = b.data.seriesOrder;
	if (ao !== undefined && bo !== undefined) {
		if (ao !== bo) return ao - bo;
	} else if (ao === undefined && bo !== undefined) {
		return 1;
	} else if (ao !== undefined && bo === undefined) {
		return -1;
	}
	// tiebreaker: 相同序号或都未设置时，按发布日期降序、标题兜底
	return (
		b.data.published.getTime() - a.data.published.getTime() ||
		a.data.title.localeCompare(b.data.title)
	);
}

/**
 * 获取当前文章所属系列的全部文章（按系列序号排序）
 * 文章未设置 series 时返回 null（文章页不渲染系列导航盒）
 */
export async function getSeriesPosts(
	currentPost: CollectionEntry<"posts">,
): Promise<{
	seriesName: string;
	posts: PostForList[];
	currentIndex: number;
} | null> {
	const seriesName = currentPost.data.series.trim();
	if (!seriesName) return null;

	const postLocale = canonicalPostLocale(currentPost, canonicalSiteLocale());
	const allPosts = await getSortedPostsList(postLocale);
	const posts = allPosts.filter((p) => p.data.series.trim() === seriesName);
	posts.sort(sortBySeriesOrder);

	const currentIndex = posts.findIndex((p) => p.id === currentPost.id);
	return { seriesName, posts, currentIndex };
}

export type Series = { name: string; count: number; posts: PostForList[] };

/**
 * 获取全站所有系列（按文章中 series 字段分组，每组内部按系列序号排序）
 * 供 /series/ 索引页使用
 */
export async function getSeriesList(locale?: string): Promise<Series[]> {
	const allPosts = await getSortedPostsList(locale);

	const groupMap = new Map<string, PostForList[]>();
	for (const post of allPosts) {
		const name = post.data.series.trim();
		if (!name) continue;
		if (!groupMap.has(name)) groupMap.set(name, []);
		groupMap.get(name)?.push(post);
	}

	const seriesList: Series[] = [];
	for (const [name, posts] of groupMap) {
		posts.sort(sortBySeriesOrder);
		seriesList.push({ name, count: posts.length, posts });
	}

	seriesList.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
	return seriesList;
}
export type Tag = {
	name: string;
	count: number;
};

export async function getTagList(locale?: string): Promise<Tag[]> {
	const siteLocale = canonicalSiteLocale();
	const allBlogPosts = await getCollection<"posts">("posts", ({ data }) => {
		return isDiscoverableListed(data, import.meta.env.PROD);
	});

	const scoped =
		locale === undefined
			? allBlogPosts
			: allBlogPosts.filter((post) =>
					postBelongsToLocale(post, locale, siteLocale),
				);

	const countMap: { [key: string]: number } = {};
	scoped.forEach((post: { data: { tags: string[] } }) => {
		post.data.tags.forEach((tag: string) => {
			if (!countMap[tag]) countMap[tag] = 0;
			countMap[tag]++;
		});
	});

	// sort tags
	const keys: string[] = Object.keys(countMap).sort((a, b) => {
		return a.toLowerCase().localeCompare(b.toLowerCase());
	});

	return keys.map((key) => ({ name: key, count: countMap[key] }));
}

export type Category = {
	name: string;
	count: number;
	url: string;
};

export async function getCategoryList(locale?: string): Promise<Category[]> {
	const siteLocale = canonicalSiteLocale();
	const allBlogPosts = await getCollection<"posts">("posts", ({ data }) => {
		return isDiscoverableListed(data, import.meta.env.PROD);
	});
	const scoped =
		locale === undefined
			? allBlogPosts
			: allBlogPosts.filter((post) =>
					postBelongsToLocale(post, locale, siteLocale),
				);
	const count: { [key: string]: number } = {};
	scoped.forEach((post: { data: { category: string | null } }) => {
		if (!post.data.category) {
			const ucKey = i18n(I18nKey.uncategorized);
			count[ucKey] = count[ucKey] ? count[ucKey] + 1 : 1;
			return;
		}

		const categoryName =
			typeof post.data.category === "string"
				? post.data.category.trim()
				: String(post.data.category).trim();

		count[categoryName] = count[categoryName] ? count[categoryName] + 1 : 1;
	});

	const lst = Object.keys(count).sort((a, b) => {
		return (
			count[b] - count[a] || a.toLowerCase().localeCompare(b.toLowerCase())
		);
	});

	const ret: Category[] = [];
	for (const c of lst) {
		ret.push({
			name: c,
			count: count[c],
			url: getCategoryUrl(c),
		});
	}
	return ret;
}

/**
 * 对标题进行分词，支持中英文混合
 * 使用 Intl.Segmenter 对中文分词，英文按空格分词
 * 过滤标点和空白，英文统一小写
 */
function tokenizeTitle(title: string): Set<string> {
	const tokens = new Set<string>();
	const segmenter = new Intl.Segmenter("zh", { granularity: "word" });
	for (const { segment, isWordLike } of segmenter.segment(title)) {
		if (!isWordLike) continue;
		tokens.add(segment.toLowerCase());
	}
	return tokens;
}

/**
 * 计算两个集合的 Jaccard 相似度
 */
function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
	if (a.size === 0 && b.size === 0) return 0;
	let intersection = 0;
	for (const item of a) {
		if (b.has(item)) intersection++;
	}
	const union = a.size + b.size - intersection;
	return union === 0 ? 0 : intersection / union;
}

/**
 * 获取相关文章推荐
 * 评分公式: totalScore = tagMatchScore + titleSimilarityScore + timeFreshnessScore + categoryBonus
 * - tagMatchScore (0-100): 标签 Jaccard 相似度 × 100
 * - titleSimilarityScore (0-100): 标题分词 Jaccard 相似度 × 100
 * - timeFreshnessScore (0-30): 6 个月半衰期指数衰减
 * - categoryBonus (0 or 10): 同分类加 10 分
 */
export async function getRelatedPosts(
	currentPost: CollectionEntry<"posts">,
	maxCount = 5,
): Promise<PostForList[]> {
	const allPosts = await getCollection<"posts">("posts", ({ data }) => {
		return isDiscoverableListed(data, import.meta.env.PROD);
	});

	const postLocale = canonicalPostLocale(currentPost, canonicalSiteLocale());
	// 排除自身和加密文章； related posts stay in the same locale
	const candidates = allPosts.filter(
		(p) =>
			p.id !== currentPost.id &&
			postBelongsToLocale(p, postLocale, canonicalSiteLocale()),
	);

	const currentTags = new Set(currentPost.data.tags || []);
	const currentTokens = tokenizeTitle(currentPost.data.title);
	const currentCategory = currentPost.data.category || "";
	const now = Date.now();

	const scored = candidates.map((post) => {
		const postTags = new Set(post.data.tags || []);

		// tagMatchScore (0-100)
		const tagMatchScore = jaccardSimilarity(currentTags, postTags) * 100;

		// titleSimilarityScore (0-100)
		const postTokens = tokenizeTitle(post.data.title);
		const titleSimilarityScore =
			jaccardSimilarity(currentTokens, postTokens) * 100;

		// timeFreshnessScore (0-30): 6 个月半衰期
		const daysSincePublished =
			(now - new Date(post.data.published).getTime()) / (1000 * 60 * 60 * 24);
		const timeFreshnessScore =
			30 * Math.exp((-Math.LN2 * daysSincePublished) / 180);

		// categoryBonus (0 or 10)
		const postCategory = post.data.category || "";
		const categoryBonus =
			currentCategory && postCategory && currentCategory === postCategory
				? 10
				: 0;

		const totalScore =
			tagMatchScore + titleSimilarityScore + timeFreshnessScore + categoryBonus;

		return {
			post,
			totalScore,
			tagMatchScore,
			timeFreshnessScore,
			categoryBonus,
		};
	});

	// 按总分降序排列
	scored.sort((a, b) => b.totalScore - a.totalScore);

	// 优先取有标签匹配的
	const withTagMatch = scored.filter((s) => s.tagMatchScore > 0);
	const withoutTagMatch = scored.filter((s) => s.tagMatchScore === 0);

	const result: PostForList[] = [];

	for (const s of withTagMatch) {
		if (result.length >= maxCount) break;
		result.push({ id: s.post.id, data: s.post.data });
	}

	// 不足时从剩余候选中按 timeFreshnessScore + categoryBonus 降序补充
	if (result.length < maxCount) {
		withoutTagMatch.sort(
			(a, b) =>
				b.timeFreshnessScore +
				b.categoryBonus -
				(a.timeFreshnessScore + a.categoryBonus),
		);
		for (const s of withoutTagMatch) {
			if (result.length >= maxCount) break;
			result.push({ id: s.post.id, data: s.post.data });
		}
	}

	return result;
}

const { locales: siteLocaleConfig } = projection as PublicProjection;

export function siteLocales(): PublicProjection["locales"] {
	return siteLocaleConfig;
}

export function prefixedLocales(): string[] {
	return siteLocaleConfig.supported.filter(
		(locale) => locale !== siteLocaleConfig.default,
	);
}

export const localeStaticPaths: GetStaticPaths = () =>
	prefixedLocales().map((locale) => ({ params: { locale } }));

export async function buildPostRoutePaths(
	servedLocale: string,
): Promise<GetStaticPathsResult> {
	const blogEntries = await getSortedPostsForRoutes(servedLocale);
	assertUniquePostSlugsForLocale(blogEntries, servedLocale);
	return blogEntries.map((entry: CollectionEntry<"posts">) => {
		const slug = removeFileExtension(entry.id);
		const params: Record<string, string> = { slug };
		if (servedLocale !== siteLocaleConfig.default) {
			params.locale = servedLocale;
		}
		return {
			params,
			props: { entry, servedLocale },
		};
	});
}

export async function buildLocalizedPaginatedPaths(
	paginate: Parameters<GetStaticPaths>[0]["paginate"],
	pageSize: number,
): Promise<GetStaticPathsResult> {
	const paths: GetStaticPathsResult = [];
	for (const locale of prefixedLocales()) {
		const posts = await getSortedPosts(locale);
		paths.push(
			...paginate(posts, {
				pageSize,
				params: { locale },
			}),
		);
	}
	return paths;
}

export function resolveServedLocale(
	params: { locale?: string },
	fallback: string = siteLocaleConfig.default,
): string {
	const candidate = params.locale;
	if (candidate && siteLocaleConfig.supported.includes(candidate)) {
		return candidate;
	}
	return fallback;
}

export function postLocaleOf(entry: CollectionEntry<"posts">): string {
	return canonicalPostLocale(entry, siteLocaleConfig.default);
}
