import assert from "node:assert/strict";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { rehypeDemoteH1 } from "../../src/plugins/rehype-demote-h1.mjs";
import { siteMarkdownProcessor } from "../../src/utils/markdown-processor.mjs";

const renderer = await siteMarkdownProcessor.createRenderer({});

async function render(markdown, filePath) {
	const { code } = await renderer.render(markdown, {
		fileURL: pathToFileURL(filePath),
	});
	return code;
}

const POST_PATH = "/site/src/content/posts/demo.md";
const ABOUT_PATH = "/site/src/content/spec/about.md";

test("demotes body h1 headings so the post title stays the only h1", async () => {
	const html = await render(
		"# Title Bar Takes Over\n\nBody text.\n",
		POST_PATH,
	);
	assert.doesNotMatch(html, /<h1[^>]*>/);
	assert.match(html, /<h2[^>]*id="title-bar-takes-over"/);
});

test("leaves heading levels below the demoted h1 untouched", async () => {
	// 只降级 h1：h2 / h3 的标签名（以及依赖标签名的排版间距）必须保持不变。
	const html = await render("# First\n\n## Second\n\n### Third\n", POST_PATH);
	assert.doesNotMatch(html, /<h1/);
	assert.match(html, /<h2[^>]*id="first"/);
	assert.match(html, /<h2[^>]*id="second"/);
	assert.match(html, /<h3[^>]*id="third"/);
});

test("leaves non-post markdown (about) h1 untouched", async () => {
	const html = await render("# About This Site\n", ABOUT_PATH);
	assert.match(html, /<h1[^>]*id="about-this-site"/);
});

test("leaves post content without a body h1 untouched", async () => {
	const html = await render("## Only Deeper\n\n### Deepest\n", POST_PATH);
	assert.match(html, /<h2[^>]*id="only-deeper"/);
	assert.match(html, /<h3[^>]*id="deepest"/);
});

test("recognises Windows-style vfile paths", () => {
	// Windows 上 vfile 的 history 条目是反斜杠路径字符串，插件必须先归一化再判断。
	const tree = {
		type: "root",
		children: [
			{ type: "element", tagName: "h1", properties: {}, children: [] },
		],
	};
	rehypeDemoteH1()(tree, {
		history: ["D:\\site\\src\\content\\posts\\demo.md"],
	});
	assert.equal(tree.children[0].tagName, "h2");
});

test("ignores a repository path that merely contains a posts directory", async () => {
	// 仓库自身路径含 “posts”（如 /work/posts/site）时，静态页的主标题不能被降级。
	const html = await render(
		"# About This Site\n",
		"/work/posts/site/src/content/spec/about.md",
	);
	assert.match(html, /<h1[^>]*id="about-this-site"/);
});

test("demotes MDX JSX h1 nodes in post bodies", () => {
	// MDX 正文里的字面 <h1> 是 JSX 节点（用 name 而非 tagName），同样要降级；
	// 其余 JSX 节点（组件、更深层级）必须保持不变。
	const tree = {
		type: "root",
		children: [
			{ type: "mdxJsxFlowElement", name: "h1", attributes: [], children: [] },
			{ type: "mdxJsxTextElement", name: "h2", attributes: [], children: [] },
			{ type: "mdxJsxFlowElement", name: "Card", attributes: [], children: [] },
		],
	};
	rehypeDemoteH1()(tree, { history: ["/site/src/content/posts/demo.mdx"] });
	assert.equal(tree.children[0].name, "h2");
	assert.equal(tree.children[1].name, "h2");
	assert.equal(tree.children[2].name, "Card");
});

test("leaves MDX JSX headings outside the posts collection untouched", () => {
	const tree = {
		type: "root",
		children: [
			{ type: "mdxJsxFlowElement", name: "h1", attributes: [], children: [] },
		],
	};
	rehypeDemoteH1()(tree, { history: ["/site/src/content/spec/about.mdx"] });
	assert.equal(tree.children[0].name, "h1");
});
