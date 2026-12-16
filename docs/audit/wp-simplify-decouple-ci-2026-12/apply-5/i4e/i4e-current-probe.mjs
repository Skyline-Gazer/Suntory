import { createHash } from "node:crypto";
import {
	copyFileSync,
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	readlinkSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

function parseArgs(argv) {
	const out = {};
	for (let i = 0; i < argv.length; i += 1) {
		const key = argv[i];
		if (!key.startsWith("--")) throw new Error(`unexpected argument: ${key}`);
		out[key.slice(2)] = argv[i + 1];
		i += 1;
	}
	return out;
}

const args = parseArgs(process.argv.slice(2));
const required = ["root", "out", "label", "commit", "tree"];
for (const key of required) {
	if (!args[key]) throw new Error(`missing --${key}`);
}
const root = path.resolve(args.root);
const outDir = path.resolve(args.out);
const label = args.label;
const tmpRoot = path.resolve(
	process.env.TMPDIR ?? path.join(root, ".scratch", "tmp"),
);
mkdirSync(tmpRoot, { recursive: true });
const runId = mkdtempSync(path.join(tmpRoot, `i4e-current-${label}-`));
const artifactsRoot = path.join(outDir, "artifacts", label);
rmSync(artifactsRoot, { recursive: true, force: true });
mkdirSync(artifactsRoot, { recursive: true });

const publisher = await import(
	pathToFileURL(path.join(root, "src/integration/attachment-publisher.ts")).href
);
const containment = await import(
	pathToFileURL(path.join(root, "src/lib/attachment-containment.ts")).href
);
const { publishBundleAttachments } = publisher;
const { isSafeAttachmentReference } = containment;

const baseReplacements = [
	[runId, "<RUN>"],
	[tmpRoot, "<TMPDIR>"],
	[root, "<ARCHIVE>"],
	[homedir(), "<HOME>"],
].filter(([from]) => typeof from === "string" && from.length > 0);

function sanitize(value, extra = []) {
	const pairs = [...baseReplacements, ...extra]
		.filter(([from]) => typeof from === "string" && from.length > 0)
		.sort((a, b) => b[0].length - a[0].length);
	let text = String(value);
	for (const [from, to] of pairs) text = text.split(from).join(to);
	if (text.includes("/home/")) {
		text = text.replace(/\/home\/[^\s"'`]+/g, "<PRIVATE_PATH>");
	}
	return text;
}

function sha256File(file) {
	return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function sha256String(text) {
	return createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex");
}

function makeDir(dir) {
	mkdirSync(dir, { recursive: true });
}

function writeText(file, text) {
	makeDir(path.dirname(file));
	writeFileSync(file, text, "utf8");
}

function writeBytes(file, bytes) {
	makeDir(path.dirname(file));
	writeFileSync(file, bytes);
}

function listFiles(dir) {
	const out = [];
	if (!existsSync(dir)) return out;
	const walk = (current) => {
		const entries = readdirSync(current, { withFileTypes: true }).sort((a, b) =>
			a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
		);
		for (const entry of entries) {
			const abs = path.join(current, entry.name);
			const rel = path.relative(dir, abs).split(path.sep).join("/");
			const stat = lstatSync(abs);
			if (stat.isSymbolicLink()) {
				out.push({
					path: rel,
					type: "symlink",
					target: readlinkSync(abs),
				});
			} else if (stat.isDirectory()) {
				walk(abs);
			} else if (stat.isFile()) {
				out.push({
					path: rel,
					type: "file",
					size: stat.size,
					sha256: sha256File(abs),
				});
			}
		}
	};
	walk(dir);
	return out.sort((a, b) => a.path.localeCompare(b.path));
}

function makeBundle(contentRoot, dir, frontmatter, files = {}) {
	const bundleDir = path.join(contentRoot, dir);
	makeDir(bundleDir);
	writeText(
		path.join(bundleDir, "index.md"),
		`---\n${frontmatter}\n---\nbody\n`,
	);
	for (const [name, content] of Object.entries(files)) {
		const target = path.join(bundleDir, name);
		if (
			content &&
			typeof content === "object" &&
			typeof content.symlink === "string"
		) {
			makeDir(path.dirname(target));
			symlinkSync(content.symlink, target);
		} else {
			writeBytes(target, content);
		}
	}
	return bundleDir;
}

function saveArtifacts(distDir, scenarioName) {
	const destRoot = path.join(artifactsRoot, scenarioName);
	const saved = [];
	for (const file of listFiles(distDir)) {
		if (file.type !== "file") continue;
		const src = path.join(distDir, ...file.path.split("/"));
		const dst = path.join(destRoot, ...file.path.split("/"));
		makeDir(path.dirname(dst));
		copyFileSync(src, dst);
		saved.push({
			path: file.path,
			evidence_path: `artifacts/${label}/${scenarioName}/${file.path}`,
			size: file.size,
			sha256: sha256File(dst),
		});
	}
	return saved;
}

const scenarios = [];

async function runScenario(name, setup, options = {}) {
	const scenarioRoot = mkdtempSync(path.join(runId, `${name}-`));
	const contentRoot = path.join(scenarioRoot, "src", "content", "posts");
	const distDir = path.join(scenarioRoot, "dist");
	makeDir(contentRoot);
	makeDir(distDir);
	const san = (value) =>
		sanitize(value, [
			[distDir, "<DIST>"],
			[contentRoot, "<CONTENT_ROOT>"],
			[scenarioRoot, "<SCENARIO>"],
		]);
	const meta = (await setup({ scenarioRoot, contentRoot, distDir, san })) ?? {};
	if (typeof meta.beforePublish === "function") meta.beforePublish();
	const inputs = listFiles(contentRoot).map((entry) => ({
		path: entry.path,
		type: entry.type,
		size: entry.size ?? null,
		sha256: entry.sha256 ?? null,
		target: entry.target ?? null,
	}));
	let result = null;
	let error = null;
	try {
		result = publishBundleAttachments({
			contentRoot,
			distDir,
			defaultLocale: meta.defaultLocale ?? "en",
		});
	} catch (caught) {
		error = {
			name: caught?.name ?? null,
			code: caught?.code ?? null,
			message: san(caught?.message ?? String(caught)),
		};
	}
	const observedCode =
		error?.code ??
		(/^\[([A-Z0-9_]+)\]/.exec(error?.message ?? "")?.[1] ?? null);
	const distFiles = listFiles(distDir).map((entry) => ({
		path: entry.path,
		type: entry.type,
		size: entry.size ?? null,
		sha256: entry.sha256 ?? null,
		target: entry.target ?? null,
	}));
	const artifacts =
		options.saveArtifacts === false
			? []
			: saveArtifacts(distDir, name);
	let after = null;
	if (typeof meta.after === "function") {
		after = await meta.after({
			scenarioRoot,
			contentRoot,
			distDir,
			san,
			result,
			error,
			distFiles,
		});
	}
	let check;
	if (options.expectError) {
		check = {
			kind: "expect_error",
			expected_code: options.expectError,
			actual_code: observedCode,
			ok: observedCode === options.expectError,
			dist_file_count: distFiles.length,
		};
	} else if (options.expectSuccess === true) {
		check = {
			kind: "expect_success",
			ok: error === null,
			actual_code: observedCode,
		};
	} else {
		check = {
			kind: "record_only",
			ok: true,
			actual_code: observedCode,
		};
	}
	const record = {
		name,
		default_locale: meta.defaultLocale ?? "en",
		inputs,
		result: result
			? {
					bundles: result.bundles,
					published: result.published
						.map((item) => ({
							destination: item.destination,
							source: san(item.source),
						}))
						.sort((a, b) => a.destination.localeCompare(b.destination)),
					deduplicated: result.deduplicated
						.map((item) => ({
							destination: item.destination,
							qualified_id: item.qualifiedId,
							reference: item.reference,
							source: san(item.sourceReal),
						}))
						.sort((a, b) => a.destination.localeCompare(b.destination)),
				}
			: null,
		error,
		dist_files: distFiles,
		artifacts,
		after,
		check,
	};
	scenarios.push(record);
	return record;
}

await runScenario(
	"S1_nondefault_zh_cn",
	({ contentRoot }) => {
		makeBundle(
			contentRoot,
			"hello",
			"title: t\npublished: 2026-01-01\nlang: zh-CN",
			{ "photo.png": "PNG-ZH" },
		);
	},
	{ expectSuccess: true },
);

await runScenario(
	"S2_default_en",
	({ contentRoot }) => {
		makeBundle(contentRoot, "hello", "title: t\npublished: 2026-01-01", {
			"photo.png": "PNG-EN",
			"a.bin": "A",
			"b.bin": "B",
		});
	},
	{ expectSuccess: true },
);

await runScenario(
	"S2_nested_default_en",
	({ contentRoot }) => {
		makeBundle(contentRoot, "hello", "title: t\npublished: 2026-01-01", {
			"img/deep/photo.png": "PNG-EN-NESTED",
			"img/other.png": "PNG-EN-OTHER",
		});
	},
	{ expectSuccess: true },
);

await runScenario("S3_same_slug_two_locales", ({ contentRoot }) => {
	makeBundle(
		contentRoot,
		"hello",
		"title: t\npublished: 2026-01-01\nlang: zh-CN",
		{ "photo.png": "ZH" },
	);
	makeBundle(
		contentRoot,
		"hello-en",
		"title: t\npublished: 2026-01-01\nslug: hello\nlang: en",
		{ "photo.png": "EN" },
	);
});

await runScenario(
	"S4_nested_nondefault_zh_cn",
	({ contentRoot }) => {
		makeBundle(
			contentRoot,
			"hello",
			"title: t\npublished: 2026-01-01\nlang: zh-CN",
			{ "img/deep/photo.png": "PNG-NESTED" },
		);
	},
	{ expectSuccess: true },
);

await runScenario("S5_configurable_default_zh_cn", ({ contentRoot }) => {
	makeBundle(
		contentRoot,
		"hello",
		"title: t\npublished: 2026-01-01\nlang: zh-CN",
		{ "photo.png": "ZH-DEFAULT" },
	);
	makeBundle(
		contentRoot,
		"hello-en",
		"title: t\npublished: 2026-01-01\nslug: hello\nlang: en",
		{ "photo.png": "EN-PREFIXED" },
	);
	return { defaultLocale: "zh-CN" };
});

await runScenario(
	"S3_negative_same_locale_collision",
	({ contentRoot }) => {
		makeBundle(
			contentRoot,
			"a",
			"title: t\npublished: 2026-01-01\nslug: dup",
			{ "photo.png": "A" },
		);
		makeBundle(
			contentRoot,
			"b",
			"title: t\npublished: 2026-01-01\nslug: dup",
			{ "photo.png": "B" },
		);
	},
	{ expectError: "ATTACHMENT_COLLISION", saveArtifacts: false },
);

await runScenario(
	"containment_eligibility_exclusions",
	({ contentRoot }) => {
		makeBundle(
			contentRoot,
			"public",
			"title: t\npublished: 2026-01-01",
			{ "ok.png": "OK" },
		);
		makeBundle(
			contentRoot,
			"secret-private",
			"title: t\npublished: 2026-01-01\nprivate: true",
			{ "leak.png": "PRIVATE" },
		);
		makeBundle(
			contentRoot,
			"secret-password",
			"title: t\npublished: 2026-01-01\npassword: secret",
			{ "leak.png": "PASSWORD" },
		);
		makeBundle(
			contentRoot,
			"secret-hint",
			"title: t\npublished: 2026-01-01\npasswordHint: hint",
			{ "leak.png": "HINT" },
		);
		makeBundle(
			contentRoot,
			"secret-encrypted",
			"title: t\npublished: 2026-01-01\nencrypted: true",
			{ "leak.png": "ENCRYPTED" },
		);
		makeBundle(
			contentRoot,
			"secret-draft",
			"title: t\npublished: 2026-01-01\ndraft: true",
			{ "leak.png": "DRAFT" },
		);
	},
	{ expectSuccess: true },
);

await runScenario(
	"containment_contained_symlink",
	({ contentRoot }) => {
		makeBundle(contentRoot, "linked", "title: t\npublished: 2026-01-01", {
			"link.png": { symlink: "../shared/real.png" },
		});
		writeBytes(path.join(contentRoot, "shared", "real.png"), "REAL");
	},
	{ expectSuccess: true },
);

await runScenario(
	"containment_symlink_escape",
	({ scenarioRoot, contentRoot }) => {
		writeBytes(path.join(scenarioRoot, "outside", "external.png"), "EXTERNAL");
		makeBundle(contentRoot, "linked", "title: t\npublished: 2026-01-01", {
			"escape.png": { symlink: "../../../../outside/external.png" },
		});
		return {
			after: ({ scenarioRoot: sr }) => {
				const external = path.join(sr, "outside", "external.png");
				return {
					ok:
						existsSync(external) &&
						readFileSync(external, "utf8") === "EXTERNAL",
					external_untouched: existsSync(external),
					external_sha256: existsSync(external) ? sha256File(external) : null,
				};
			},
		};
	},
	{ expectError: "ATTACHMENT_SYMLINK_ESCAPE", saveArtifacts: false },
);

await runScenario(
	"containment_protected_reference",
	({ contentRoot }) => {
		makeBundle(
			contentRoot,
			"secret",
			"title: t\npublished: 2026-01-01\nprivate: true",
			{ "leak.png": "SECRET" },
		);
		makeBundle(contentRoot, "public", "title: t\npublished: 2026-01-01", {
			"leak.png": { symlink: "../secret/leak.png" },
		});
	},
	{ expectError: "ATTACHMENT_PROTECTED_SOURCE", saveArtifacts: false },
);

await runScenario(
	"containment_missing_dangling_symlink",
	({ contentRoot }) => {
		makeBundle(contentRoot, "dangling", "title: t\npublished: 2026-01-01", {
			"ghost.png": { symlink: "never-committed.bin" },
		});
	},
	{ expectError: "ATTACHMENT_MISSING", saveArtifacts: false },
);

await runScenario(
	"containment_output_collision_zero_partial",
	({ contentRoot, distDir }) => {
		makeBundle(contentRoot, "hello", "title: t\npublished: 2026-01-01", {
			"a.png": "A",
			"b.png": "B",
		});
		writeText(path.join(distDir, "posts", "hello", "b.png"), "EXISTING");
		return {
			after: ({ distDir: dd }) => {
				const a = path.join(dd, "posts", "hello", "a.png");
				const b = path.join(dd, "posts", "hello", "b.png");
				return {
					ok: !existsSync(a) && existsSync(b) && readFileSync(b, "utf8") === "EXISTING",
					a_removed: !existsSync(a),
					b_preexisting_intact:
						existsSync(b) && readFileSync(b, "utf8") === "EXISTING",
				};
			},
		};
	},
	{ expectError: "ATTACHMENT_OUTPUT_COLLISION", saveArtifacts: false },
);

await runScenario(
	"containment_case_collision",
	({ contentRoot }) => {
		makeBundle(
			contentRoot,
			"lower",
			"title: t\npublished: 2026-01-01\nslug: dup",
			{ "photo.png": "A" },
		);
		makeBundle(
			contentRoot,
			"upper",
			"title: t\npublished: 2026-01-01\nslug: dup",
			{ "Photo.png": "B" },
		);
	},
	{ expectError: "ATTACHMENT_COLLISION", saveArtifacts: false },
);

await runScenario(
	"containment_nfc_collision",
	({ contentRoot }) => {
		makeBundle(
			contentRoot,
			"nfc",
			"title: t\npublished: 2026-01-01\nslug: dup",
			{ "caf\u00e9.png": "NFC" },
		);
		makeBundle(
			contentRoot,
			"nfd",
			"title: t\npublished: 2026-01-01\nslug: dup",
			{ "cafe\u0301.png": "NFD" },
		);
	},
	{ expectError: "ATTACHMENT_COLLISION", saveArtifacts: false },
);

await runScenario(
	"containment_file_dir_collision",
	({ contentRoot }) => {
		makeBundle(
			contentRoot,
			"file",
			"title: t\npublished: 2026-01-01\nslug: dup",
			{ "photo.png": "FILE" },
		);
		makeBundle(
			contentRoot,
			"dir",
			"title: t\npublished: 2026-01-01\nslug: dup",
			{ "photo.png/x.png": "DIR" },
		);
	},
	{ expectError: "ATTACHMENT_COLLISION", saveArtifacts: false },
);

await runScenario(
	"containment_nested_markdown_excluded",
	({ contentRoot }) => {
		makeBundle(contentRoot, "hello", "title: t\npublished: 2026-01-01", {
			"photo.png": "PHOTO",
			"nested/note.md": "NOTE",
		});
	},
	{ expectSuccess: true },
);

await runScenario(
	"containment_unloaded_boundary_excluded",
	({ contentRoot }) => {
		makeBundle(contentRoot, "hello", "title: t\npublished: 2026-01-01", {
			"ok.png": "OK",
			"sub/index.markdown": "BOUNDARY",
			"sub/leak.png": "LEAK",
		});
	},
	{ expectSuccess: true },
);

const lexicalCases = [
	["traversal", "../outside.png", "ATTACHMENT_TRAVERSAL"],
	["absolute_unix", "/etc/passwd", "ATTACHMENT_ABSOLUTE"],
	["absolute_windows", "C:\\win\\evil.png", "ATTACHMENT_BACKSLASH"],
	["absolute_unc", "//host/share.png", "ATTACHMENT_ABSOLUTE"],
	["encoded_traversal", "%2e%2e/evil.png", "ATTACHMENT_ENCODED_ESCAPE"],
	["encoded_nul", "a%00b.png", "ATTACHMENT_ENCODED_ESCAPE"],
	["encoded_backslash", "a%5cb.png", "ATTACHMENT_ENCODED_ESCAPE"],
	["nul", "a\0b.png", "ATTACHMENT_NUL"],
	["backslash", "a\\b.png", "ATTACHMENT_BACKSLASH"],
	["empty", "", "ATTACHMENT_EMPTY"],
	["literal_percent", "100%_chart.png", null],
];
const lexicalChecks = lexicalCases.map(([name, reference, expectedCode]) => {
	const actual = isSafeAttachmentReference(reference);
	const actualCode = actual.ok ? null : actual.code;
	return {
		name,
		reference_sha256: sha256String(reference),
		reference_preview: reference.replaceAll("\0", "<NUL>"),
		expected_code: expectedCode,
		actual_ok: actual.ok,
		actual_code: actualCode,
		ok: actualCode === expectedCode,
		normalized: actual.ok ? actual.normalized : null,
	};
});

const summary = {
	schema: "suntory-i4e-current-fixture-evidence-v1",
	label,
	candidate_commit: args.commit,
	candidate_tree: args.tree,
	node_version: process.version,
	platform: process.platform,
	arch: process.arch,
	probe_script_sha256: sha256File(process.argv[1]),
	real_publisher: "publishBundleAttachments",
	scenario_count: scenarios.length,
	scenarios,
	lexical_checks: lexicalChecks,
	invariants_ok:
		scenarios.every(
			(scenario) =>
				scenario.check.ok &&
				(scenario.after === null || scenario.after.ok !== false),
		) && lexicalChecks.every((check) => check.ok),
};

const serialized = `${JSON.stringify(summary, null, 2)}\n`;
if (serialized.includes("/home/") || serialized.includes(homedir())) {
	throw new Error("sanitization check failed");
}
writeFileSync(path.join(outDir, `${label}.json`), serialized, "utf8");
rmSync(runId, { recursive: true, force: true });
console.log(
	JSON.stringify(
		{
			label,
			scenario_count: scenarios.length,
			invariants_ok: summary.invariants_ok,
			failed_scenarios: scenarios
				.filter(
					(scenario) =>
						!scenario.check.ok ||
						(scenario.after !== null && scenario.after.ok === false),
				)
				.map((scenario) => scenario.name),
			failed_lexical: lexicalChecks
				.filter((check) => !check.ok)
				.map((check) => check.name),
		},
		null,
		2,
	),
);
if (!summary.invariants_ok) process.exitCode = 1;
