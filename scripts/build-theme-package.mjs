#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "astro/zod";
// WP-L5-PKG — build dist/ artifacts shipped in the suntory-theme tarball.
import * as esbuild from "esbuild";
import ts from "typescript";

const root = resolve(import.meta.dirname, "..");
const dist = join(root, "dist");
const nodeTarget = `node${readFileSync(join(root, ".node-version"), "utf8").trim()}`;

const external = [
	"astro",
	"astro/*",
	"astro:*",
	"@astrojs/*",
	"svelte",
	"yaml",
	"node:*",
	"vite",
	"vite/*",
	"@tailwindcss/vite",
	"tailwindcss",
	"@tailwindcss/*",
	"esbuild",
	"pagefind",
	"gray-matter",
];

function bundle(entry, outfile) {
	mkdirSync(dirname(outfile), { recursive: true });
	return esbuild.build({
		entryPoints: [entry],
		outfile,
		bundle: true,
		format: "esm",
		platform: "node",
		target: nodeTarget,
		logLevel: "silent",
		external,
	});
}

mkdirSync(dist, { recursive: true });

await bundle(
	join(root, "src/collections.ts"),
	join(dist, "collections/index.js"),
);
await bundle(
	join(root, "src/integration/index.ts"),
	join(dist, "integration/index.js"),
);
await bundle(
	join(root, "src/integration/config-schema.ts"),
	join(dist, "config/index.js"),
);
await bundle(
	join(root, "src/integration/public-projection.ts"),
	join(dist, "public/index.js"),
);
await esbuild.build({
	entryPoints: [join(root, "src/integration/consumer-integrations.ts")],
	outfile: join(dist, "integration/consumer-integrations.js"),
	bundle: true,
	format: "esm",
	platform: "node",
	target: nodeTarget,
	logLevel: "silent",
	packages: "external",
	plugins: [
		{
			name: "raw-text-imports",
			setup(build) {
				build.onResolve({ filter: /\?raw$/ }, ({ path, resolveDir }) => ({
					path: relative(root, resolve(resolveDir, path.slice(0, -4))),
					namespace: "raw-text",
				}));
				build.onLoad({ filter: /.*/, namespace: "raw-text" }, ({ path }) => ({
					contents: readFileSync(join(root, path), "utf8"),
					loader: "text",
				}));
			},
		},
	],
});
const schemaDir = join(dist, "schemas");
mkdirSync(schemaDir, { recursive: true });
const { suntoryConfigSchema } = await import(
	pathToFileURL(join(dist, "config/index.js")).href
);
writeFileSync(
	join(schemaDir, "suntory-config.schema.json"),
	`${JSON.stringify(
		z.toJSONSchema(suntoryConfigSchema, { io: "input" }),
		null,
		2,
	)}\n`,
);

for (const [source, output] of [
	["src/collections.ts", "collections/index.d.ts"],
	["src/integration/config-schema.ts", "config/index.d.ts"],
	["src/integration/public-projection.ts", "public/index.d.ts"],
	["src/integration/index.ts", "integration/index.d.ts"],
	[
		"src/integration/consumer-integrations.ts",
		"integration/consumer-integrations.d.ts",
	],
]) {
	const { outputText, diagnostics } = ts.transpileDeclaration(
		readFileSync(join(root, source), "utf8"),
		{ fileName: source, reportDiagnostics: true },
	);
	if (diagnostics?.length) {
		throw new Error(
			diagnostics
				.map((entry) =>
					ts.flattenDiagnosticMessageText(entry.messageText, "\n"),
				)
				.join("\n"),
		);
	}
	writeFileSync(
		join(dist, output),
		outputText
			.replaceAll('"./config-schema"', '"../config/index.js"')
			.replaceAll('"./public-projection"', '"../public/index.js"'),
	);
}

console.error("build-theme-package: dist/ ready");
