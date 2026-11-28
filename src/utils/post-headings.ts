import type { MarkdownHeading } from "astro";

/**
 * 正文自带的一级标题全部降级为二级：页面标题保持唯一的可见 h1
 * （WCAG 1.3.1），TOC 里的层级与锚点 id 保持一致。
 */
export function demoteBodyH1Headings(
	headings: MarkdownHeading[],
): MarkdownHeading[] {
	return headings.map((heading) =>
		heading.depth === 1 ? { ...heading, depth: 2 } : heading,
	);
}
