import { visit } from "unist-util-visit";

/**
 * 文章正文自带的一级标题全部降级为二级：页面标题保持唯一的可见 h1
 * （WCAG 1.3.1），标题也保留在 TOC 与标题层级中。锚点 id 与 autolink
 * 不受影响（rehype-slug / rehype-autolink-headings 对降级后的标题照常工作）。
 *
 * 只作用于文章内容（文件路径位于 `content/posts/` 下）：about 等静态页
 * 以正文的 `#` 作为页面主标题，不在本契约范围内。
 */
export function rehypeDemoteH1() {
	return (tree, file) => {
		const raw = file?.history?.[0];
		// Windows 下 vfile 的 history 可能是反斜杠路径字符串，统一成正斜杠再判断。
		const filePath = String(
			typeof raw === "string" ? raw : (raw?.href ?? ""),
		).replace(/\\/g, "/");
		if (!filePath.includes("/posts/")) return;
		// 只有正文真的带 `#` 一级标题时才整体下移一层，保证标题层级相对结构
		// （以及 TOC 的相对层级过滤）与降级前完全一致。
		let hasH1 = false;
		visit(tree, (node) => {
			if (node.type === "element" && node.tagName === "h1") hasH1 = true;
		});
		if (!hasH1) return;
		visit(tree, (node) => {
			if (node.type === "element" && /^h[1-5]$/.test(node.tagName)) {
				node.tagName = `h${Number(node.tagName.slice(1)) + 1}`;
			}
		});
	};
}
