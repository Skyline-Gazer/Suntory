import path from "node:path";
import ts from "typescript";

export type EnvFinding = {
	file: string;
	key: string;
	reason: "non-public" | "unresolved";
};

type Context = { source: string; kind: ts.ScriptKind };

type ParsedSourceFile = ts.SourceFile & {
	readonly parseDiagnostics?: readonly ts.Diagnostic[];
};

type Binding = {
	count: number;
	constInitializer?: ts.Expression;
	mutable: boolean;
};

const IMPORT_META_MEMBERS: Record<string, true> = {
	url: true,
	resolve: true,
	dirname: true,
	filename: true,
	main: true,
	hot: true,
	glob: true,
	globEager: true,
	env: true,
};
const BUILTIN_ENV: Record<string, true> = {
	BASE_URL: true,
	DEV: true,
	PROD: true,
	SITE: true,
	SSR: true,
};

const IMPORT_META_TOKENS =
	/import(?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*\.(?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*meta/;
function isPublicKey(key: string): boolean {
	return key.startsWith("PUBLIC_") || BUILTIN_ENV[key] === true;
}

function unwrap(node: ts.Node): ts.Node {
	let current = node;
	while (
		ts.isParenthesizedExpression(current) ||
		ts.isAsExpression(current) ||
		ts.isNonNullExpression(current)
	) {
		current = current.expression;
	}
	return current;
}

function isImportMeta(node: ts.Node): node is ts.MetaProperty {
	return (
		ts.isMetaProperty(node) &&
		node.keywordToken === ts.SyntaxKind.ImportKeyword &&
		node.name.text === "meta"
	);
}

function isEnvLiteral(node: ts.Node): boolean {
	const value = unwrap(node);
	return (
		(ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) &&
		value.text === "env"
	);
}

function isEnvBase(node: ts.Node): boolean {
	const value = unwrap(node);
	if (ts.isPropertyAccessExpression(value)) {
		return value.name.text === "env" && isImportMeta(unwrap(value.expression));
	}
	if (ts.isElementAccessExpression(value)) {
		return (
			isImportMeta(unwrap(value.expression)) &&
			isEnvLiteral(value.argumentExpression)
		);
	}
	return false;
}

function outerExpression(node: ts.Node): ts.Node {
	let current = node;
	while (true) {
		const parent = current.parent;
		if (!parent) return current;
		if (
			(ts.isParenthesizedExpression(parent) ||
				ts.isAsExpression(parent) ||
				ts.isNonNullExpression(parent)) &&
			parent.expression === current
		) {
			current = parent;
			continue;
		}
		return current;
	}
}

function forEachBindingName(
	name: ts.BindingName,
	callback: (identifier: ts.Identifier) => void,
): void {
	if (ts.isIdentifier(name)) {
		callback(name);
		return;
	}
	for (const element of name.elements) {
		if (ts.isOmittedExpression(element)) continue;
		forEachBindingName(element.name, callback);
	}
}

function collectBindings(sourceFile: ts.SourceFile): Map<string, Binding> {
	const bindings = new Map<string, Binding>();
	const declare = (name: string, constInitializer?: ts.Expression): void => {
		const existing = bindings.get(name);
		if (existing) {
			existing.count += 1;
			existing.constInitializer = undefined;
			return;
		}
		bindings.set(name, { count: 1, constInitializer, mutable: false });
	};
	const markAssigned = (target: ts.Expression): void => {
		const value = unwrap(target);
		if (ts.isIdentifier(value)) {
			const binding = bindings.get(value.text);
			if (binding) binding.mutable = true;
			return;
		}
		if (ts.isArrayLiteralExpression(value)) {
			for (const element of value.elements) markAssigned(element);
			return;
		}
		if (ts.isObjectLiteralExpression(value)) {
			for (const property of value.properties) {
				if (ts.isShorthandPropertyAssignment(property)) {
					markAssigned(property.name);
				} else if (ts.isPropertyAssignment(property)) {
					markAssigned(property.initializer);
				} else if (ts.isSpreadAssignment(property)) {
					markAssigned(property.expression);
				}
			}
		}
	};
	const visit = (node: ts.Node): void => {
		if (ts.isVariableDeclaration(node)) {
			const declarationList = node.parent;
			const isConst =
				ts.isVariableDeclarationList(declarationList) &&
				(declarationList.flags & ts.NodeFlags.Const) !== 0;
			const initializer = isConst ? node.initializer : undefined;
			if (ts.isIdentifier(node.name)) {
				declare(node.name.text, initializer);
			} else {
				forEachBindingName(node.name, (identifier) => {
					declare(identifier.text);
				});
			}
		} else if (ts.isParameter(node)) {
			forEachBindingName(node.name, (identifier) => {
				declare(identifier.text);
			});
		} else if (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) {
			if (node.name) declare(node.name.text);
		} else if (
			ts.isImportClause(node) ||
			ts.isImportSpecifier(node) ||
			ts.isNamespaceImport(node) ||
			ts.isImportEqualsDeclaration(node)
		) {
			if (node.name) declare(node.name.text);
		} else if (ts.isCatchClause(node) && node.variableDeclaration) {
			forEachBindingName(node.variableDeclaration.name, (identifier) => {
				declare(identifier.text);
			});
		}

		if (ts.isBinaryExpression(node)) {
			const kind = node.operatorToken.kind;
			if (
				kind >= ts.SyntaxKind.FirstAssignment &&
				kind <= ts.SyntaxKind.LastAssignment
			) {
				markAssigned(node.left);
			}
		} else if (
			ts.isPrefixUnaryExpression(node) ||
			ts.isPostfixUnaryExpression(node)
		) {
			if (
				node.operator === ts.SyntaxKind.PlusPlusToken ||
				node.operator === ts.SyntaxKind.MinusMinusToken
			) {
				markAssigned(node.operand);
			}
		} else if (
			(ts.isForOfStatement(node) || ts.isForInStatement(node)) &&
			!ts.isVariableDeclarationList(node.initializer)
		) {
			markAssigned(node.initializer);
		}

		ts.forEachChild(node, visit);
	};
	visit(sourceFile);
	return bindings;
}

type ResolvedKey = { kind: "literal"; key: string } | { kind: "public-prefix" };

function resolveKey(
	expression: ts.Expression,
	bindings: Map<string, Binding>,
	depth: number,
): ResolvedKey | null {
	if (depth > 3) return null;
	const value = unwrap(expression);
	if (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) {
		return { kind: "literal", key: value.text };
	}
	if (ts.isTemplateExpression(value)) {
		return value.head.text.startsWith("PUBLIC_")
			? { kind: "public-prefix" }
			: null;
	}
	if (ts.isIdentifier(value)) {
		const binding = bindings.get(value.text);
		if (!binding) return null;
		if (binding.count !== 1 || binding.mutable || !binding.constInitializer) {
			return null;
		}
		return resolveKey(binding.constInitializer, bindings, depth + 1);
	}
	return null;
}

type Report = (key: string, reason: EnvFinding["reason"]) => void;

function inspectEnvBase(
	node: ts.Node,
	bindings: Map<string, Binding>,
	report: Report,
): void {
	const outer = outerExpression(node);
	const container = outer.parent;
	if (!container) {
		report("<root>", "unresolved");
		return;
	}
	if (
		ts.isPropertyAccessExpression(container) &&
		container.expression === outer
	) {
		const key = container.name.text;
		if (!isPublicKey(key)) report(key, "non-public");
		return;
	}
	if (
		ts.isElementAccessExpression(container) &&
		container.expression === outer
	) {
		const resolved = resolveKey(container.argumentExpression, bindings, 0);
		if (!resolved) {
			report("<computed>", "unresolved");
			return;
		}
		if (resolved.kind === "literal" && !isPublicKey(resolved.key)) {
			report(resolved.key, "non-public");
		}
		return;
	}
	if (ts.isVariableDeclaration(container) && container.initializer === outer) {
		if (ts.isObjectBindingPattern(container.name)) {
			for (const element of container.name.elements) {
				if (element.dotDotDotToken) {
					report("<rest>", "unresolved");
					continue;
				}
				const name = element.propertyName ?? element.name;
				if (!ts.isIdentifier(name)) {
					report("<binding>", "unresolved");
					continue;
				}
				if (!isPublicKey(name.text)) report(name.text, "non-public");
			}
			return;
		}
		report("<aliased>", "unresolved");
		return;
	}
	report("<escape>", "unresolved");
}

function inspectImportMeta(node: ts.MetaProperty, report: Report): void {
	const outer = outerExpression(node);
	const parent = outer.parent;
	if (
		parent &&
		ts.isPropertyAccessExpression(parent) &&
		parent.expression === outer
	) {
		if (IMPORT_META_MEMBERS[parent.name.text] !== true) {
			report("<import-meta>", "unresolved");
		}
		return;
	}
	if (
		parent &&
		ts.isElementAccessExpression(parent) &&
		parent.expression === outer
	) {
		const argument = unwrap(parent.argumentExpression);
		const member =
			ts.isStringLiteral(argument) ||
			ts.isNoSubstitutionTemplateLiteral(argument)
				? argument.text
				: null;
		if (member === null || IMPORT_META_MEMBERS[member] !== true) {
			report("<import-meta>", "unresolved");
		}
		return;
	}
	report("<import-meta>", "unresolved");
}

function inspectContext(file: string, context: Context): EnvFinding[] {
	const sourceFile: ParsedSourceFile = ts.createSourceFile(
		file,
		context.source,
		ts.ScriptTarget.Latest,
		true,
		context.kind,
	);
	const findings: EnvFinding[] = [];
	const bindings = collectBindings(sourceFile);
	const report: Report = (key, reason) => {
		findings.push({ file, key, reason });
	};
	const visit = (node: ts.Node): void => {
		if (isImportMeta(node)) inspectImportMeta(node, report);
		if (isEnvBase(node)) inspectEnvBase(node, bindings, report);
		ts.forEachChild(node, visit);
	};
	visit(sourceFile);
	return findings;
}

function scriptKind(extension: string): ts.ScriptKind | null {
	switch (extension) {
		case ".ts":
		case ".mts":
		case ".cts":
			return ts.ScriptKind.TS;
		case ".tsx":
			return ts.ScriptKind.TSX;
		case ".jsx":
			return ts.ScriptKind.JSX;
		case ".js":
		case ".mjs":
		case ".cjs":
			return ts.ScriptKind.JS;
		default:
			return null;
	}
}

const JAVASCRIPT_SCRIPT_TYPES: Record<string, true> = {
	module: true,
	"text/javascript": true,
	"application/javascript": true,
};

function isInlineJavaScript(attributes: string): boolean {
	if (/\bsrc\s*=/.test(attributes)) return false;
	const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attributes);
	if (!type) return true;
	return JAVASCRIPT_SCRIPT_TYPES[type[1].toLowerCase()] === true;
}

/**
 * Extract script-bearing regions. `.astro` frontmatter and JavaScript
 * `<script>` blocks and `.svelte` `<script>` blocks are parsed as TypeScript
 * modules. Scripts with a `src` attribute or a non-JavaScript `type`
 * (e.g. `application/ld+json`) carry no inline script source and are skipped.
 */
export function extractEnvContexts(fileName: string, text: string): Context[] {
	const extension = path.extname(fileName).toLowerCase();
	if (extension === ".astro") {
		const contexts: Context[] = [];
		const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
		if (frontmatter) {
			contexts.push({ source: frontmatter[1], kind: ts.ScriptKind.TS });
		}
		for (const match of text.matchAll(
			/<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
		)) {
			if (!isInlineJavaScript(match[1])) continue;
			contexts.push({ source: match[2], kind: ts.ScriptKind.TS });
		}
		return contexts;
	}
	if (extension === ".svelte") {
		const contexts: Context[] = [];
		for (const match of text.matchAll(
			/<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
		)) {
			if (!isInlineJavaScript(match[1])) continue;
			contexts.push({ source: match[2], kind: ts.ScriptKind.TS });
		}
		return contexts;
	}
	const kind = scriptKind(extension);
	return kind === null ? [] : [{ source: text, kind }];
}

function remainingMarkup(fileName: string, text: string): string | null {
	const extension = path.extname(fileName).toLowerCase();
	if (extension !== ".astro" && extension !== ".svelte") return null;
	let remainder = text;
	if (extension === ".astro") {
		const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
		if (frontmatter) remainder = remainder.replace(frontmatter[0], "");
	}
	return remainder
		.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, "<script$1></script>")
		.replace(/<style\b([^>]*)>[\s\S]*?<\/style>/gi, "<style$1></style>");
}

function extractMarkupExpressions(markup: string): string[] {
	const expressions: string[] = [];
	let depth = 0;
	let start = -1;
	for (let index = 0; index < markup.length; index += 1) {
		const character = markup[index];
		if (character === "{") {
			if (depth === 0) start = index + 1;
			depth += 1;
		} else if (character === "}" && depth > 0) {
			depth -= 1;
			if (depth === 0 && start >= 0) {
				const content = markup.slice(start, index);
				if (IMPORT_META_TOKENS.test(content)) expressions.push(content);
				start = -1;
			}
		}
	}
	return expressions;
}

function inspectMarkup(fileName: string, markup: string): EnvFinding[] {
	if (!IMPORT_META_TOKENS.test(markup)) return [];
	const expressions = extractMarkupExpressions(markup);
	if (expressions.length === 0) {
		return [{ file: fileName, key: "<markup>", reason: "unresolved" }];
	}
	const findings: EnvFinding[] = [];
	for (const expression of expressions) {
		const wrapped = `const __markup = (${expression});`;
		const parsed: ParsedSourceFile = ts.createSourceFile(
			fileName,
			wrapped,
			ts.ScriptTarget.Latest,
			true,
			ts.ScriptKind.TSX,
		);
		if (parsed.parseDiagnostics?.length) {
			findings.push({ file: fileName, key: "<markup>", reason: "unresolved" });
			continue;
		}
		findings.push(
			...inspectContext(fileName, {
				source: wrapped,
				kind: ts.ScriptKind.TSX,
			}),
		);
	}
	return findings;
}

function dedupe(findings: EnvFinding[]): EnvFinding[] {
	const seen = new Set<string>();
	return findings.filter((finding) => {
		const key = `${finding.file}\0${finding.key}\0${finding.reason}`;
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

/**
 * Report environment reads that are not provably public. Computed keys are
 * resolved only through a single, never-reassigned `const` binding; anything
 * the scanner cannot establish (mutable, shadowed, aliased, escaped, dynamic
 * `import.meta` member) is reported as unresolved so the caller fails closed.
 */
export function scanEnvAccess(fileName: string, text: string): EnvFinding[] {
	const findings: EnvFinding[] = [];
	const markup = remainingMarkup(fileName, text);
	if (markup !== null) findings.push(...inspectMarkup(fileName, markup));
	for (const context of extractEnvContexts(fileName, text)) {
		const parsed: ParsedSourceFile = ts.createSourceFile(
			fileName,
			context.source,
			ts.ScriptTarget.Latest,
			true,
			context.kind,
		);
		if (parsed.parseDiagnostics?.length) {
			findings.push({ file: fileName, key: "<parse>", reason: "unresolved" });
			continue;
		}
		findings.push(...inspectContext(fileName, context));
	}
	return dedupe(findings);
}
