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

const BUILTIN_ENV: Record<string, true> = {
	BASE_URL: true,
	DEV: true,
	PROD: true,
	SITE: true,
	SSR: true,
};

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

function isImportMeta(node: ts.Node): boolean {
	return (
		ts.isMetaProperty(node) &&
		node.keywordToken === ts.SyntaxKind.ImportKeyword &&
		node.name.text === "meta"
	);
}

function isEnvBase(node: ts.Node): boolean {
	const value = unwrap(node);
	if (ts.isPropertyAccessExpression(value)) {
		return value.name.text === "env" && isImportMeta(unwrap(value.expression));
	}
	if (ts.isElementAccessExpression(value)) {
		const argument = unwrap(value.argumentExpression);
		return (
			isImportMeta(unwrap(value.expression)) &&
			(ts.isStringLiteral(argument) ||
				ts.isNoSubstitutionTemplateLiteral(argument)) &&
			argument.text === "env"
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

type ResolvedKey = { kind: "literal"; key: string } | { kind: "public-prefix" };

type Declarations = {
	initializers: Map<string, ts.Expression>;
	ambiguous: Set<string>;
};

function collectDeclarations(sourceFile: ts.SourceFile): Declarations {
	const initializers = new Map<string, ts.Expression>();
	const ambiguous = new Set<string>();
	const visit = (node: ts.Node): void => {
		if (
			ts.isVariableDeclaration(node) &&
			ts.isIdentifier(node.name) &&
			node.initializer
		) {
			const name = node.name.text;
			if (initializers.has(name)) {
				ambiguous.add(name);
				initializers.delete(name);
			} else if (!ambiguous.has(name)) {
				initializers.set(name, node.initializer);
			}
		}
		ts.forEachChild(node, visit);
	};
	visit(sourceFile);
	return { initializers, ambiguous };
}

function resolveKey(
	expression: ts.Expression,
	declarations: Declarations,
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
		const initializer = declarations.initializers.get(value.text);
		if (!initializer) return null;
		return resolveKey(initializer, declarations, depth + 1);
	}
	return null;
}

type Report = (key: string, reason: EnvFinding["reason"]) => void;

function inspectEnvBase(
	node: ts.Node,
	declarations: Declarations,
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
		const resolved = resolveKey(container.argumentExpression, declarations, 0);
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

function inspectContext(file: string, context: Context): EnvFinding[] {
	const sourceFile = ts.createSourceFile(
		file,
		context.source,
		ts.ScriptTarget.Latest,
		true,
		context.kind,
	);
	const findings: EnvFinding[] = [];
	const declarations = collectDeclarations(sourceFile);
	const report: Report = (key, reason) => {
		findings.push({ file, key, reason });
	};
	const visit = (node: ts.Node): void => {
		if (isEnvBase(node)) inspectEnvBase(node, declarations, report);
		ts.forEachChild(node, visit);
	};
	visit(sourceFile);
	return findings;
}

/**
 * Extract script-bearing regions. `.astro` frontmatter and `<script>` blocks
 * and `.svelte` `<script>` blocks are parsed as TypeScript modules; client
 * scripts with a `src` attribute are skipped because they carry no inline
 * source.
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
			if (/\bsrc\s*=/.test(match[1])) continue;
			contexts.push({ source: match[2], kind: ts.ScriptKind.TS });
		}
		return contexts;
	}
	if (extension === ".svelte") {
		const contexts: Context[] = [];
		for (const match of text.matchAll(
			/<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
		)) {
			if (/\bsrc\s*=/.test(match[1])) continue;
			contexts.push({ source: match[2], kind: ts.ScriptKind.TS });
		}
		return contexts;
	}
	if (/\.(?:[cm]?[jt]sx?)$/.test(extension)) {
		const kind = /\.(?:[cm]?js|jsx)$/.test(extension)
			? ts.ScriptKind.JS
			: ts.ScriptKind.TS;
		return [{ source: text, kind }];
	}
	return [];
}

/**
 * Report environment reads that are not provably public. Computed keys are
 * resolved one declaration level; anything the scanner cannot establish is
 * reported as unresolved so the caller fails closed.
 */
export function scanEnvAccess(fileName: string, text: string): EnvFinding[] {
	const findings: EnvFinding[] = [];
	for (const context of extractEnvContexts(fileName, text)) {
		if (!context.source.includes("import.meta")) continue;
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
	return findings;
}
