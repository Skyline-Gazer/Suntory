import type { MarkdownHeading } from "astro";

/**
 * 正文自带一级标题时，把这些 h1 降为 h2：页面标题保持唯一的可见 h1
 * （WCAG 1.3.1），正文更深的层级与锚点不变。附带效果：TOC 以“最浅层级”为顶层
 * 做相对层级过滤，顶层合并后下一层一并显示（与不含正文 h1 的文章一致）。
 */
export function demoteBodyH1Headings(
	headings: MarkdownHeading[],
): MarkdownHeading[] {
	if (!headings.some((heading) => heading.depth === 1)) return headings;
	return headings.map((heading) =>
		heading.depth === 1 ? { ...heading, depth: 2 } : heading,
	);
}
