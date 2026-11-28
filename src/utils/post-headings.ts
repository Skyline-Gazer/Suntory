import type { MarkdownHeading } from "astro";

/**
 * 正文自带一级标题时，整份正文标题层级下移一层（h1→h2、h2→h3……）：
 * 页面标题保持唯一的可见 h1（WCAG 1.3.1），同时标题层级的相对结构、
 * TOC 的相对层级过滤与锚点 id 都与降级前保持一致。
 */
export function demoteBodyH1Headings(
	headings: MarkdownHeading[],
): MarkdownHeading[] {
	if (!headings.some((heading) => heading.depth === 1)) return headings;
	return headings.map((heading) => ({
		...heading,
		depth: Math.min(heading.depth + 1, 6) as MarkdownHeading["depth"],
	}));
}
