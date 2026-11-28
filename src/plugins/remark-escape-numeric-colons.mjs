/**
 * remark 源码预处理：转义文本中的数字比例冒号。
 *
 * `remark-directive` 会把 `3:4`、`16:9` 这类文本里的 `:4`、`:9` 误判为
 * Text Directive（包括出现在图片 alt 文本中的情况），导致内容解析中断或丢失。
 * 这里在 Markdown 解析前把「数字:数字」中的冒号替换为 `\:` 转义写法；
 * Markdown 渲染 `\:` 时正常输出 `:`，作者可见文本保持不变。
 *
 * 围栏代码块（``` / ~~~）、行内代码、缩进代码块与 `<…>` autolink 不参与替换，原样保护。
 */

const FENCE_OPENER = /^ {0,3}(`{3,}|~{3,})/;
const FENCE_CLOSER = /^ {0,3}(`{3,}|~{3,})[\t ]*$/;
const INDENTED_CODE_LINE = /^(?: {4,}|\t)/;
const INLINE_SPAN = /(`+[^`\n]*`+|<[a-z][a-z0-9+.-]*:[^\s<>]*>)/i;

/** 仅匹配两侧均为数字的冒号（比例写法） */
const NUMERIC_COLON_PATTERN = /(?<=\d):(?=\d)/g;

function escapeOutsideInlineSpans(line) {
	return line
		.split(INLINE_SPAN)
		.map((part, index) =>
			// split 带捕获组时奇数下标为行内代码 / autolink 片段，保持原样
			index % 2 === 0 ? part.replace(NUMERIC_COLON_PATTERN, "\\:") : part,
		)
		.join("");
}

/**
 * 对 Markdown 源码执行比例冒号转义。
 *
 * @param {string} source 原始 Markdown 源码。
 * @returns {string} 转义后的源码。
 */
export function escapeNumericColons(source) {
	let fence = null;
	let inIndentedCode = false;
	let prevBlank = true;
	return source
		.split(/(\r?\n)/)
		.map((part) => {
			if (part === "\n" || part === "\r\n") return part;

			if (fence) {
				const closer = part.match(FENCE_CLOSER);
				if (
					closer &&
					closer[1][0] === fence.character &&
					closer[1].length >= fence.length
				) {
					fence = null;
				}
				return part;
			}

			const opener = part.match(FENCE_OPENER);
			if (opener) {
				fence = { character: opener[1][0], length: opener[1].length };
				inIndentedCode = false;
				prevBlank = false;
				return part;
			}

			if (/^[\t ]*$/.test(part)) {
				prevBlank = true;
				inIndentedCode = false;
				return part;
			}

			// 缩进代码块与 autolink 不解析反斜杠转义，注入 \: 会破坏输出
			if (INDENTED_CODE_LINE.test(part) && (prevBlank || inIndentedCode)) {
				inIndentedCode = true;
				return part;
			}

			prevBlank = false;
			inIndentedCode = false;
			return escapeOutsideInlineSpans(part);
		})
		.join("");
}

/**
 * remark 插件：包装解析器，在解析前转义数字比例冒号。
 * 必须注册在 remark-parse 可用之后（remarkPlugins 列表内即可）。
 *
 * @this {import('unified').Processor}
 */
export function remarkEscapeNumericColons() {
	const parser = this.parser;

	if (typeof parser !== "function") {
		throw new TypeError(
			"remarkEscapeNumericColons 需要在 Markdown 解析器配置完成之后注册。",
		);
	}

	this.parser = function parseWithEscapedNumericColons(source) {
		return parser(escapeNumericColons(String(source)));
	};
}
