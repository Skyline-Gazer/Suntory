// suntory-theme public projection — L5-WP-11A (RH-33 server-only boundary).
//
// The effective configuration (config-schema.ts) is a server-only artifact:
// it is read in Node at build time and never reaches a client bundle. Routes
// receive only the default-deny public projection produced here — an
// explicitly enumerated allowlist, so a future config key cannot silently
// become public.
//
// The boundary itself is enforced by the Vite plugin exported below: any
// client (non-SSR) import of the config modules fails with an explicit
// boundary error naming the offending import and the boundary.
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { SuntoryConfig } from "./config-schema";

export const CONFIG_BOUNDARY = "server-only-config";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));

const CONFIG_SPECIFIERS = new Set([
	"suntory-theme/config",
	"suntory-theme/src/config.js",
	"suntory-theme/src/config",
	"suntory-theme/config-schema",
	"suntory-theme/public",
]);

function normalizeResolvedId(id: string): string {
	const bare = id.split(/[?#]/, 1)[0];
	if (bare.startsWith("/@fs/")) {
		return bare.slice("/@fs".length).replaceAll("\\", "/");
	}
	if (bare.startsWith("file://")) {
		try {
			return fileURLToPath(bare).replaceAll("\\", "/");
		} catch {
			return bare;
		}
	}
	return bare.replaceAll("\\", "/");
}

export function isConfigSpecifier(id: unknown): boolean {
	if (typeof id !== "string") return false;
	const bare = id.split(/[?#]/, 1)[0];
	if (CONFIG_SPECIFIERS.has(bare)) return true;
	const normalized = normalizeResolvedId(id);
	return (
		normalized.endsWith("/src/integration/config-schema.ts") ||
		normalized.endsWith("/src/integration/config.js") ||
		normalized.endsWith("/src/integration/index.ts")
	);
}

export function configClientBoundaryError(
	id: string,
	importer?: string,
): Error {
	const error = new Error(
		`[CONFIG_CLIENT_IMPORT_BOUNDARY] import=${id} boundary=${CONFIG_BOUNDARY} importer=${importer ?? "(entry)"} expected=server-only import actual=client bundle fix=import suntory-theme/config only from build/server code; client code must read the injected suntory-theme:public projection`,
	);
	error.name = "ConfigClientBoundaryError";
	Object.assign(error, {
		code: "CONFIG_CLIENT_IMPORT_BOUNDARY",
		boundary: CONFIG_BOUNDARY,
		importId: id,
	});
	return error;
}

/**
 * Vite plugin enforcing the server-only configuration boundary (RH-33).
 * Client-graph imports of the config modules throw a boundary error; SSR
 * loads pass through untouched.
 */
export function suntoryConfigServerBoundary(): {
	name: string;
	enforce: "pre";
	resolveId: (
		id: string,
		importer: string | undefined,
		options: { ssr?: boolean } | undefined,
	) => null;
	load: (id: string, options: { ssr?: boolean } | undefined) => null;
} {
	return {
		name: "suntory-theme:server-only-config",
		enforce: "pre",
		resolveId(id, importer, options) {
			if (!isConfigSpecifier(id)) return null;
			if (options?.ssr === true) return null;
			throw configClientBoundaryError(id, importer);
		},
		load(id, options) {
			if (!isConfigSpecifier(id)) return null;
			if (options?.ssr === true) return null;
			throw configClientBoundaryError(id, undefined);
		},
	};
}

export type PublicProjection = {
	site: {
		title: string;
		description: string;
		timeZone: string;
	};
	locales: {
		default: string;
		supported: string[];
	};
	base: string | undefined;
	siteUrl: string;
	buildInstant: string;
	isProd: boolean;
	archive: { pageSize: number };
	feeds: { limit: number };
	taxonomies: {
		tags: Record<
			string,
			{
				label: Record<string, string>;
				slug: Record<string, string>;
			}
		>;
	};
	content: { posts: string; pages: string };
	// Dev-only opt-in preview of private content; production is always false
	// (fail-closed) regardless of the source config.
	preview: { private: boolean };
};

/**
 * Project the effective server-only configuration onto its public surface.
 * Every key here is an explicit allowlist entry — the projection is
 * default-deny by construction.
 */
export function publicProjection(
	config: SuntoryConfig,
	opts: { site: string; base?: string; isProd: boolean; buildInstant?: string },
): PublicProjection {
	const isProd = opts.isProd === true;
	return {
		site: {
			title: config.site.title,
			description: config.site.description,
			timeZone: config.site.timeZone,
		},
		locales: {
			default: config.locales.default,
			supported: [...config.locales.supported],
		},
		base: opts.base,
		siteUrl: opts.site,
		buildInstant:
			opts.buildInstant ?? config.build.instant ?? new Date().toISOString(),
		isProd,
		archive: { pageSize: config.archive.pageSize },
		feeds: { limit: config.feeds.limit },
		taxonomies: {
			tags: Object.fromEntries(
				Object.entries(config.taxonomies.tags).map(([id, term]) => [
					id,
					{
						label: { ...term.label },
						slug: { ...term.slug },
					},
				]),
			),
		},
		content: {
			posts: config.content.posts,
			pages: config.content.pages,
		},
		// Dev-only private preview is opt-in; production is always fail-closed.
		preview: { private: !isProd && config.devPrivatePreview === true },
	};
}

// THIS_DIR is retained for boundary tests that assert the module's own
// location resolves inside the integration directory.
export const integrationDir: string = THIS_DIR;
