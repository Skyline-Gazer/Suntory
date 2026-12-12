// suntory-theme integration entry — L5-WP-11A.
//
// Implements the theme-facing integration surface over the YAML 1.2 schema
// (config-schema.ts) and the server-only vs public projection boundary
// (public-projection.ts). The final `package.json` `exports` wiring
// (`suntory-theme`, `suntory-theme/config`, `suntory-theme/public`) lands in
// downstream L5-WP-11C to keep the 11A || 11B write scopes disjoint; until
// then consumers import these modules by path.
//
// Boundary summary:
//   - the effective YAML config is read in Node only (server-only);
//   - routes receive the default-deny public projection;
//   - client imports of the config modules fail closed (RH-33 guard).
import { existsSync, globSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { AstroIntegration } from "astro";
import { close, createIndex } from "pagefind";
import { detectLegacyGalleryFiles } from "../../scripts/lib/legacy-gallery-guard";
import { normalizeBaseUrl } from "../../scripts/site-root";
import {
	isSafeRelativePath,
	resolveWithinRoot,
	resolveWorkspaceRoot,
} from "../lib/safe-path";
import { publishBundleAttachments } from "./attachment-publisher";
import {
	ConfigError,
	type ParsedSuntoryConfig,
	parseSuntoryConfig,
} from "./config-schema";
import {
	publicProjection,
	suntoryConfigServerBoundary,
} from "./public-projection";
import {
	themePackageRoot,
	themeViteAliases,
	themeVitePlugins,
} from "./theme-consumer";
import { resolveThemeFonts } from "./theme-fonts";
import { themeSitemap } from "./theme-sitemap.mjs";

export {
	ConfigError,
	parseSuntoryConfig,
	redact,
	suntoryConfigSchema,
} from "./config-schema";
export {
	CONFIG_BOUNDARY,
	type PublicProjection,
	publicProjection,
	suntoryConfigServerBoundary,
} from "./public-projection";

export type SuntoryThemeOptions = {
	allowEmptyContent?: boolean;
	/** Site-owned YAML 1.2 config file, relative to the project root. */
	configFile?: string;
	/**
	 * Injected YAML 1.2 parser (e.g. `yaml`'s `parse`). Injected rather than
	 * imported so the module loads identically from Astro build code and plain
	 * Node test processes.
	 */
	parseYaml?: (text: string) => unknown;
};

function readConfigFile(
	root: string,
	configFile: string,
	parseYaml: (text: string) => unknown,
): ParsedSuntoryConfig {
	let raw: string;
	try {
		raw = readFileSync(`${root}/${configFile}`, "utf8");
	} catch (error) {
		const code = (error as NodeJS.ErrnoException).code;
		if (code === "ENOENT") {
			// No site YAML config in this tree: treat as absent, not corrupt.
			// The astro.config.mjs wiring injects a resolver that synthesizes
			// the minimal schema-valid config from src/config (review finding,
			// PR #117 — the integration must register without a YAML file).
			raw = "";
		} else {
			throw error;
		}
	}
	return parseSuntoryConfig(raw, parseYaml, configFile);
}

/**
 * suntory-theme Astro integration (L5-WP-11A scope): validates the site YAML
 * 1.2 config at config-setup, enforces the server-only config boundary, and
 * exposes the public projection to routes via the `suntory-theme:public`
 * virtual module. Route injection and attachment publication are downstream
 * (WP-11C/ICR-OD-05 build wiring); this entry only owns config validation and
 * the projection boundary.
 */
export default function suntoryTheme(
	rawOptions: SuntoryThemeOptions = {},
): AstroIntegration {
	// Project root captured by astro:config:setup, consumed by
	// astro:build:done (the output dir's parent is not the project root when
	// a custom outDir is configured). Scoped per suntoryTheme() call.
	let packagedConsumer = false;
	let buildContextRoot: string | undefined;
	let consumerPosts: string | undefined;
	let consumerLocale = "en";
	if (
		rawOptions === null ||
		typeof rawOptions !== "object" ||
		Array.isArray(rawOptions)
	) {
		throw new ConfigError("CONFIG_TYPE", {
			file: "astro.config.mjs",
			path: "suntoryTheme",
			expected: "object",
			receivedType: "non-object",
			fix: "pass { configFile?, parseYaml? }",
		});
	}
	for (const key of Object.keys(rawOptions)) {
		if (
			key !== "configFile" &&
			key !== "parseYaml" &&
			key !== "allowEmptyContent"
		) {
			throw new ConfigError("CONFIG_UNKNOWN_KEY", {
				file: "astro.config.mjs",
				path: `suntoryTheme.${key}`,
				expected: "configFile | parseYaml | allowEmptyContent",
				receivedType: "unknown key",
				fix: "remove the unknown option; values are redacted",
			});
		}
	}
	const configFile = rawOptions.configFile ?? "suntory.config.yaml";
	if (
		typeof configFile !== "string" ||
		!isSafeRelativePath(configFile) ||
		configFile.trim() === ""
	) {
		throw new ConfigError("CONFIG_FILE", {
			file: "astro.config.mjs",
			path: "suntoryTheme.configFile",
			expected: "non-empty relative path",
			receivedType: "invalid",
			fix: "use e.g. suntory.config.yaml",
		});
	}
	const allowEmptyContent = rawOptions.allowEmptyContent ?? false;
	if (typeof allowEmptyContent !== "boolean") {
		throw new ConfigError("CONFIG_TYPE", {
			file: "astro.config.mjs",
			path: "suntoryTheme.allowEmptyContent",
			expected: "boolean",
			receivedType: typeof allowEmptyContent,
			fix: "pass a boolean",
		});
	}
	const parseYaml = rawOptions.parseYaml;
	if (parseYaml !== undefined && typeof parseYaml !== "function") {
		throw new ConfigError("CONFIG_TYPE", {
			file: "astro.config.mjs",
			path: "suntoryTheme.parseYaml",
			expected: "function",
			receivedType: typeof parseYaml,
			fix: "pass a YAML 1.2 parse function (e.g. yaml's parse)",
		});
	}

	return {
		name: "suntory-theme",
		hooks: {
			"astro:config:setup": ({
				config,
				command,
				updateConfig,
				logger,
				injectRoute,
			}) => {
				if (!config.site) {
					throw new ConfigError("CONFIG_SITE_REQUIRED", {
						file: "astro.config.mjs",
						path: "site",
						expected: "absolute site URL",
						receivedType: "absent",
						fix: "set site; sitemap, feeds and canonical URLs require it",
					});
				}
				const root = fileURLToPath(config.root);
				// Captured at config time and reused by astro:build:done: the
				// project root is the Astro root, NOT the output directory's
				// parent — a custom `outDir` (e.g. `build/site`) would otherwise
				// point content discovery and config loading at the wrong tree
				// (Sourcery review finding, PR #117).
				buildContextRoot = root;
				const isProd = command === "build" || command === "preview";
				const parse =
					parseYaml ?? defaultYamlParse(fileURLToPath(import.meta.url));
				const packageRoot = themePackageRoot(import.meta.url);
				packagedConsumer = packageRoot !== path.resolve(root);
				const configPath = packagedConsumer
					? resolveWithinRoot(root, configFile)
					: path.join(root, configFile);
				if (configPath === null) {
					throw new ConfigError("CONFIG_PATH_ESCAPE", {
						file: configFile,
						expected: "regular configuration file inside the site root",
						receivedType: "invalid path",
						fix: "use a regular file with a path relative to the Astro root",
					});
				}
				const hasConfig = existsSync(configPath);
				if (packagedConsumer && !hasConfig && !allowEmptyContent) {
					throw new ConfigError("CONFIG_FILE_MISSING", {
						file: configFile,
						expected: "site configuration",
						receivedType: "absent",
						fix: "copy suntory.config.yaml from the starter",
					});
				}
				const { config: siteConfig, deprecations } =
					packagedConsumer && !hasConfig
						? parseSuntoryConfig(
								"",
								() => ({
									site: { title: new URL(String(config.site)).hostname },
									locales: { default: "en", supported: ["en"] },
								}),
								configFile,
							)
						: readConfigFile(root, configFile, parse);
				for (const warning of deprecations) {
					logger.warn(warning);
				}

				const projection = publicProjection(siteConfig, {
					site: new URL(String(config.site)).href,
					base: config.base,
					isProd,
				});
				const serialized = JSON.stringify(projection);

				const aliases = themeViteAliases(packageRoot);
				const consumerPlugins = packagedConsumer
					? themeVitePlugins(packageRoot, projection)
					: [];
				if (packagedConsumer) {
					const schemaExists = ["ts", "mts", "js", "mjs"].some((ext) =>
						statSync(new URL(`content.config.${ext}`, config.srcDir), {
							throwIfNoEntry: false,
						})?.isFile(),
					);
					if (!schemaExists) {
						throw new ConfigError("CONTENT_SCHEMA_MISSING", {
							file: "content.config.ts",
							expected: "Astro content schema in the consumer source directory",
							receivedType: "absent",
							fix: "copy starter/src/content.config.ts to the consumer source directory",
						});
					}
					const { content } = siteConfig;
					consumerLocale = siteConfig.locales.default;
					const contentPath = resolveWorkspaceRoot(root, content.root);
					const pagesPath = resolveWorkspaceRoot(root, content.pages);
					consumerPosts =
						resolveWorkspaceRoot(root, content.posts) ?? undefined;
					if (
						!contentPath ||
						!pagesPath ||
						!isSafeRelativePath(content.pages) ||
						!consumerPosts ||
						!isSafeRelativePath(content.root) ||
						!isSafeRelativePath(content.posts)
					) {
						throw new ConfigError("CONFIG_PATH_ESCAPE", {
							file: configFile,
							path: "content",
							expected: "content paths inside the site root",
							receivedType: "invalid path",
							fix: "use relative paths without symlinks",
						});
					}
					if (!existsSync(contentPath) && !allowEmptyContent) {
						throw new Error(
							`CONTENT_ROOT_MISSING: create ${content.root} or enable allowEmptyContent`,
						);
					}
					if (
						!existsSync(contentPath) ||
						globSync("**/*.{md,mdx}", { cwd: contentPath }).length === 0
					) {
						logger.warn(
							`CONTENT_ROOT_EMPTY: add Markdown content to ${content.root}`,
						);
					}
					const findings = detectLegacyGalleryFiles(root);
					if (findings.length) {
						throw new Error(
							`LEGACY_GALLERY_FORBIDDEN: archive these files outside public/gallery before rebuilding: ${findings.join(", ")}`,
						);
					}
					updateConfig({
						integrations: [
							themeSitemap(consumerPosts, normalizeBaseUrl(config.base)),
						],
					});
					const pages = path.join(packageRoot, "src/pages");
					for (const entry of globSync("**/*.{astro,ts}", {
						cwd: pages,
					}).sort()) {
						if (
							allowEmptyContent &&
							["about.astro", "friends.astro", "guestbook.astro"].includes(
								entry,
							)
						) {
							const name = entry.slice(0, -".astro".length);
							if (
								!["md", "mdx"].some((ext) =>
									existsSync(path.join(pagesPath, `${name}.${ext}`)),
								)
							)
								continue;
						}
						const pattern = entry
							.replace(/\.(astro|ts)$/, "")
							.replace(/(^|\/)index$/, "");
						injectRoute({
							pattern: `/${pattern}`,
							entrypoint: pathToFileURL(path.join(pages, entry)),
						});
					}
				}
				updateConfig({
					...(packagedConsumer
						? { fonts: resolveThemeFonts(), prerenderConflictBehavior: "error" }
						: {}),
					vite: {
						resolve: aliases,
						define: {
							__SUNTORY_THEME_MANIFEST__: JSON.stringify(
								path.join(packageRoot, "package.json"),
							),
						},
						plugins: [
							...(consumerPlugins ?? []),
							suntoryConfigServerBoundary(),
							{
								name: "suntory-theme:public",
								resolveId(id: string) {
									if (id === "suntory-theme:public") {
										return "\0suntory-theme:public";
									}
									return null;
								},
								load(id: string) {
									if (id === "\0suntory-theme:public") {
										return `export default ${serialized};`;
									}
									return null;
								},
							},
						],
					},
				});
				logger.info(
					`suntory-theme: config validated (${siteConfig.locales.supported.length} locales), server-only boundary active`,
				);
			},
			"astro:build:done": async ({ dir, logger }) => {
				// ICR-OD-05=A build wiring (deferred from L5-WP-11A to keep the
				// 11A || 11B write scopes disjoint): plan and publish Leaf Page
				// Bundle attachments to `posts/<qualifiedId>/<reference>` under
				// dist. Planning is pure (planBundleAttachments) and fail-closed;
				// the publisher copies only planned files.
				const contextRoot =
					buildContextRoot ?? path.resolve(fileURLToPath(dir), "..");
				const rootOverride = process.env.SUNTORY_CONTENT_ROOT;
				const contentRoot =
					consumerPosts ??
					(rootOverride
						? path.resolve(rootOverride)
						: path.resolve(contextRoot, "src/content/posts"));
				const distDir = fileURLToPath(dir);
				const defaultLocale = packagedConsumer
					? consumerLocale
					: readConfigFile(
							contextRoot,
							configFile,
							parseYaml ?? defaultYamlParse(fileURLToPath(import.meta.url)),
						).config.locales.default;
				const result =
					packagedConsumer && !existsSync(contentRoot)
						? { published: [], deduplicated: [], bundles: 0 }
						: publishBundleAttachments({ contentRoot, distDir, defaultLocale });
				if (packagedConsumer) {
					try {
						const { index, errors } = await createIndex();
						if (!index) throw new Error(errors.join("\n"));
						const added = await index.addDirectory({ path: distDir });
						const written = await index.writeFiles({
							outputPath: path.join(distDir, "pagefind"),
						});
						const failures = [...added.errors, ...written.errors];
						if (failures.length) throw new Error(failures.join("\n"));
					} finally {
						await close();
					}
				}
				logger.info(
					`suntory-theme: attachments published=${result.published.length} deduplicated=${result.deduplicated.length} bundles=${result.bundles}`,
				);
			},
		},
	};
}

/**
 * Default YAML parser resolution. `yaml` is a direct dependency of this
 * package, so normal Node package resolution applies first (works for
 * consumers installing the exported integration under standard pnpm/npm —
 * Sourcery review finding, PR #117); the hoisted-store candidate remains as
 * a fallback for this repository's own build, and when both are unavailable
 * (plain Node test processes inject their own parser) the hook requires an
 * injected parser and fails closed.
 */
function defaultYamlParse(moduleUrl: string): (text: string) => unknown {
	const here = path.dirname(moduleUrl);
	const requireFromHere = createRequire(`${here}/__proxy__.js`);
	const candidates = [
		"yaml",
		`${here}/../../node_modules/.pnpm/node_modules/yaml/dist/index.js`,
	];
	for (const candidate of candidates) {
		try {
			const yaml = requireFromHere(candidate) as {
				parse: (text: string) => unknown;
			};
			if (typeof yaml.parse === "function") return yaml.parse;
		} catch {
			// try the next candidate
		}
	}
	throw new ConfigError("CONFIG_PARSER_MISSING", {
		file: "astro.config.mjs",
		path: "suntoryTheme.parseYaml",
		expected: "injected YAML 1.2 parse function",
		receivedType: "absent",
		fix: "pass parseYaml (e.g. import { parse } from 'yaml') to suntoryTheme()",
	});
}
