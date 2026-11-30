// R5 修正版契约注册表：identity（稳定标识）/ slug（URL 段）/ labels（显示名）三层分离
// 文章 frontmatter 引用 identity；URL 使用 slug；页面显示使用 labels[locale]。
// 所有校验在 getStaticPaths import 时执行 → 违规 = astro build 非零退出（无静默覆盖）。

export type Kind = "tag" | "category";

export interface TermDef {
	identity: string; // 文章引用的稳定标识
	kind: Kind;
	slug: string; // URL 段（≠ identity 时以 slug 为准）
	labels: Record<string, string>; // locale -> 显示名（缺 locale 回退 default 再回退 slug）
	aliases?: string[]; // 站点绝对路径 -> 本 term（生成 redirect 桩，非 HTTP 301）
}

const RENAME = process.env.R05_RENAME === "1"; // D3：slug 改名（identity 不变）→ 旧 slug 路径自动进 aliases
const RELABEL = process.env.R05_RELABEL === "1"; // D3：仅改 label → URL 必须完全不变
// 保留路由段（主题现有路由 + 生成目录 + 语言代码）：slug/alias 命中即构建失败
export const RESERVED_SEGMENTS: Record<string, true> = {
	tags: true, categories: true, archive: true, posts: true, post: true, page: true,
	api: true, search: true, rss: true, atom: true, feed: true, sitemap: true,
	"sitemap-index.xml": true, "llms.txt": true, "llms-full.txt": true, "404": true,
	about: true, friends: true, projects: true, series: true, gallery: true,
	dynamic: true, index: true, _astro: true, zh: true, en: true, ja: true, blog: true,
};
export const DEFAULT_LOCALE = "zh";
export const KIND_PREFIX: Record<Kind, string> = { tag: "tags", category: "categories" };

/** 显示名/标签归一化：NFC → trim → lowercase → 空白→连字符 */
export function normalize(s: string): string {
	return s.normalize("NFC").trim().toLowerCase().replace(/\s+/g, "-");
}

/** URL 路径级归一化：在 normalize 之上剔除路径非法字符（Hugo path-sanitizer 的对照面）——a,b 与 a:b 在此同形 */
export function pathNorm(s: string): string {
	return normalize(s).replace(/[,;:!?*/'"<>\\|&$%(){}[\]^`= ]+/g, "");
}

function baseRegistry(): TermDef[] {
	return [
		{ identity: "a-comma", kind: "tag", slug: "a,b", labels: { zh: "A,B" } },
		{ identity: "a-colon", kind: "tag", slug: "a:b", labels: { zh: "A:B" } },
		{ identity: "ai", kind: "tag", slug: "ai", labels: { zh: "人工智能", en: "Artificial Intelligence", ja: "人工知能" } },
		{ identity: "ml", kind: "tag", slug: "machine-learning", labels: { zh: "机器学习", en: "Machine Learning", ja: "機械学習" } },
		{
			identity: "webdev",
			kind: "tag",
			slug: RENAME ? "frontend-dev" : "web-dev",
			labels: { zh: RELABEL ? "网页开发" : "Web 开发", en: "Web Dev" },
			aliases: RENAME ? ["/tags/web-dev/"] : ["/tags/frontend/"],
		},
		{ identity: "tech", kind: "category", slug: "technology", labels: { zh: "技术", en: "Technology" } },
		{ identity: "life", kind: "category", slug: "life", labels: { zh: "生活" } }, // 所有 locale 均无成员 → 任何 term 页都不生成
	];
}

export class TaxonomyError extends Error {}

export interface RegistryReport {
	terms: TermDef[];
	errors: string[];
}

/** 纯函数校验（可脱离 Astro 单测，见 selftest.mjs）。errors 非空 = 构建必须失败。 */
export function validateRegistry(reg = baseRegistry(), opts: { extraBad?: string[] } = {}): RegistryReport {
	const errors: string[] = [];
	// identity 全局唯一（含跨 kind 复用同一 identity）
	const ids = new Map<string, Kind>();
	for (const t of reg) {
		const prev = ids.get(t.identity);
		if (prev) errors.push(`duplicate identity "${t.identity}" across kinds: ${prev} & ${t.kind}`);
		else ids.set(t.identity, t.kind);
	}
	// 同 kind 内 slug 路径归一化唯一（大小写/空格/标点归一同形即冲突）
	for (const kind of Object.keys(KIND_PREFIX) as Kind[]) {
		const byPath = new Map<string, string>();
		for (const t of reg.filter((x) => x.kind === kind)) {
			const p = pathNorm(t.slug);
			const prev = byPath.get(p);
			if (prev && prev !== t.identity) errors.push(`[${kind}] slug path collision: "${prev}" vs "${t.identity}" -> "${p}"`);
			byPath.set(p, t.identity);
			if (RESERVED_SEGMENTS[p]) errors.push(`[${kind}] reserved segment as slug: "${t.slug}"`);
		}
	}
	// alias：格式 / 转义 / query 禁止 / 不得命中真实路由或保留段 / 全局唯一
	const aliasSeen = new Map<string, string>();
	for (const t of reg) {
		for (const a of t.aliases ?? []) {
			const label = `${t.identity}:${a}`;
			if (!a.startsWith("/")) errors.push(`alias must be site-absolute: "${a}" (${t.identity})`);
			if (a.includes("?") || a.includes("#")) errors.push(`alias with query/fragment unsupported (would be stripped/mis-matched): "${a}" (${t.identity})`);
			if (a.split("/").includes("..")) errors.push(`path escape in alias: "${a}" (${t.identity})`);
			if (!pathNorm(a)) errors.push(`alias path empty after normalization: "${a}"`);
			const seg = a.replace(/^\/+|\/+$/g, "").split("/");
			const checkSeg = seg[0] === "tags" || seg[0] === "categories" ? seg[1] : seg[0];
			if (checkSeg && RESERVED_SEGMENTS[checkSeg]) errors.push(`alias reserved root segment: "${a}" (${t.identity})`);
			// alias 不得等于任何（归一化后）term 路由
			for (const x of reg) {
				const route = `/${KIND_PREFIX[x.kind]}/${pathNorm(x.slug)}/`;
				if (pathNorm(a) === pathNorm(route)) errors.push(`alias targets existing term route: "${a}" == "${route}"`);
			}
			const prev = aliasSeen.get(pathNorm(a));
			if (prev && prev !== label) errors.push(`duplicate alias source: "${a}" (${t.identity} vs ${prev})`);
			aliasSeen.set(pathNorm(a), label);
		}
	}
	// 隐式标签解析歧义：同一归一化名映射到多个 identity（label/case/标点混撞）
	const resolveMap = new Map<string, string>();
	for (const t of reg) {
		for (const key of [t.identity, t.slug, ...Object.values(t.labels)]) {
			const n = pathNorm(key);
			const prev = resolveMap.get(n);
			if (prev && prev !== t.identity) errors.push(`ambiguous resolution "${n}" -> ${prev} vs ${t.identity}`);
			resolveMap.set(n, t.identity);
		}
	}
	return { terms: reg, errors };
}

/** 文章引用的原始标签 → 注册 identity（大小写/空格/label/NFC 容错）；未注册 → null（隐式） */
export function resolveIdentity(raw: string, kind: Kind, reg = baseRegistry()): TermDef | null {
	const n = pathNorm(raw);
	for (const t of reg.filter((x) => x.kind === kind)) {
		if (n === pathNorm(t.identity) || n === pathNorm(t.slug)) return t;
		for (const lbl of Object.values(t.labels)) if (n === pathNorm(lbl)) return t;
	}
	return null;
}

export interface BuiltTerm {
	slug: string;
	label: string;
	identity: string | null; // 隐式术语为 null
	members: string[]; // post id
}

/** 按 locale 严格隔离构建 term 集合；0 成员一律不生成（无空/假翻译页） */
export function termsForLocale(rawPosts: { id: string; data: { tags?: string[]; category?: string; lang?: string } }[], kind: Kind, locale: string, reg = baseRegistry()): BuiltTerm[] {
	const posts = rawPosts.filter((p) => (p.data.lang ?? DEFAULT_LOCALE) === locale);
	const out: BuiltTerm[] = [];
	const byPath = new Map<string, BuiltTerm>();
	const push = (b: BuiltTerm) => {
		const p = pathNorm(b.slug);
		if (!p) return;
		const prev = byPath.get(p);
		if (prev) {
			// 注册与隐式在归一化后同形：成员合并仅当同 identity；否则报错（禁止错误成员集合并）
			if (prev.identity !== b.identity) throw new TaxonomyError(`[${kind}/${locale}] runtime path collision with DIFFERENT identities: "${prev.identity}" vs "${b.identity}" -> "${p}"`);
			prev.members.push(...b.members);
			return;
		}
		byPath.set(p, b);
		out.push(b);
	};
	for (const t of reg.filter((x) => x.kind === kind)) {
		const members: string[] = [];
		for (const p of posts) {
			const refs = kind === "tag" ? (p.data.tags ?? []) : p.data.category ? [p.data.category] : [];
			if (refs.some((r) => resolveIdentity(r, kind, reg)?.identity === t.identity)) members.push(p.id);
		}
		if (members.length) push({ slug: t.slug, label: t.labels[locale] ?? t.labels[DEFAULT_LOCALE] ?? t.slug, identity: t.identity, members });
	}
	// 隐式术语：未注册原始标签 → pathNorm(raw) 作 slug（CJK 保留，输出层编码）
	const implicit = new Map<string, { label: string; members: string[] }>();
	for (const p of posts) {
		const refs = kind === "tag" ? (p.data.tags ?? []) : p.data.category ? [p.data.category] : [];
		for (const r of refs) {
			if (resolveIdentity(r, kind, reg)) continue;
			const key = pathNorm(r);
			if (!implicit.has(key)) implicit.set(key, { label: r, members: [] });
			implicit.get(key)!.members.push(p.id);
		}
	}
	for (const [key, v] of implicit) push({ slug: v.label, label: v.label, identity: null, members: v.members });
	return out.sort((a, b) => pathNorm(a.slug).localeCompare(pathNorm(b.slug)));
}

export function registry(): TermDef[] {
	const { terms, errors } = validateRegistry();
	if (errors.length) throw new TaxonomyError(`[taxonomy] build failed: ${errors.join("; ")}`);
	return terms;
}

export function allAliasEntries(): { from: string; to: string }[] {
	const terms = registry();
	return terms.flatMap((t) => (t.aliases ?? []).map((a) => ({ from: a, to: `/${KIND_PREFIX[t.kind]}/${pathNorm(t.slug)}/` })));
}
