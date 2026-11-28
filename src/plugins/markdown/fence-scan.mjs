/**
 * Markdown 源码扫描辅助：容器前缀剥离与代码围栏识别。
 * 供 remark-fields 与 remark-escape-numeric-colons 共用。
 */

/** 计算前导空白占用的列数（tab 展开到下一个 4 列制表位，遵循 CommonMark） */
export function indentColumns(text) {
	let columns = 0;
	for (const ch of text) {
		if (ch === "\t") columns += 4 - (columns % 4);
		else if (ch === " ") columns += 1;
		else break;
	}
	return columns;
}

/**
 * 剥离行首的 Markdown 容器前缀（blockquote `>` 与列表标记），保留原样返回。
 * 返回 { prefix, rest }；rest 为容器内容，prefix 为容器标记原文。
 */
export function splitContainerPrefix(line) {
	let index = 0;
	for (;;) {
		const indent = /^[\t ]*/.exec(line.slice(index))[0];
		const columns = indentColumns(indent);
		if (columns > 3) break;
		index += indent.length;
		const rest = line.slice(index);
		if (rest.startsWith(">")) {
			// blockquote 标记，后随至多一个空格 / tab
			index += 1;
			if (line[index] === " " || line[index] === "\t") index += 1;
			continue;
		}
		const listMarker = rest.match(/^([-*+]|\d{1,9}[.)])[\t ]+/);
		if (listMarker) {
			index += listMarker[0].length;
			continue;
		}
		break;
	}
	return { prefix: line.slice(0, index), rest: line.slice(index) };
}

const FENCE_MARKER = /^([\t ]*)(`{3,}|~{3,})(.*)$/;

/**
 * 判断容器内容是否打开代码围栏。
 * 缩进须 ≤3 列；反引号围栏的 info string 不允许包含反引号（否则是行内代码）。
 * 返回 { character, length } 或 null。
 */
export function matchFenceOpener(rest) {
	const match = rest.match(FENCE_MARKER);
	if (!match || indentColumns(match[1]) > 3) return null;
	const marker = match[2];
	const info = match[3];
	if (marker[0] === "`" && info.includes("`")) return null;
	return { character: marker[0], length: marker.length };
}

/** 判断容器内容是否闭合当前围栏（同字符、长度不小于开栏、缩进 ≤3 列） */
export function matchFenceCloser(rest, fence) {
	const match = rest.match(/^([\t ]*)(`{3,}|~{3,})[\t ]*$/);
	if (!match || indentColumns(match[1]) > 3) return false;
	const marker = match[2];
	return (
		marker[0] === fence.character && marker.length >= fence.length
	);
}
