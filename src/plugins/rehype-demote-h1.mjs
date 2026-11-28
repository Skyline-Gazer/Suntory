import { visit } from "unist-util-visit";

/**
 * 文章正文自带的一级标题全部降级为二级：页面标题保持唯一的可见 h1
 * （WCAG 1.3.1），标题也保留在 TOC 与标题层级中。锚点 id 与 autolink
 * 不受影响（rehype-slug / rehype-autolink-headings 对降级后的标题照常工作）。
 *
 * 只作用于文章内容（文件路径位于文章集合根目录 `content/posts/` 下）：about 等
 * 静态页以正文的 `#` 作为页面主标题，不在本契约范围内。MDX 正文里的 JSX 标题
 * 节点（`mdxJsxFlowElement` / `mdxJsxTextElement`）与 hast 元素一并降级。
 */
export function rehypeDemoteH1() {
	return (tree, file) => {
		const raw = file?.history?.[0];
		// Windows 下 vfile 的 history 可能是反斜杠路径字符串，统一成正斜杠再判断。
		const filePath = String(
			typeof raw === "string" ? raw : (raw?.href ?? ""),
		).replace(/\\/g, "/");
		// 匹配文章集合根目录而非任意 “posts” 目录：仓库路径本身含 posts 时，
		// about 等静态页不应被降级（Windows 反斜杠已在上面归一化）。
		if (!filePath.includes("/content/posts/")) return;
		visit(
			tree,
			(node) =>
				(node.type === "element" && node.tagName === "h1") ||
				((node.type === "mdxJsxFlowElement" ||
					node.type === "mdxJsxTextElement") &&
					node.name === "h1"),
			(node) => {
				if (node.type === "element") {
					node.tagName = "h2";
				} else {
					node.name = "h2";
				}
			},
		);
	};
}
