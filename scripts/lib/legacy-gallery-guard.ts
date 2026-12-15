// F-50 legacy gallery guard (SD-03 / SEC-R11-13 / P2-NEW-OD-02).
// Suntory removed the F-50 gallery product (WP-07). Consumers upgrading from
// Firefly-derived sites may still carry `public/gallery/**` (legacy albums plus
// `urls.txt` dumps). Astro would copy `public/` verbatim into `dist/`, silently
// re-publishing those albums. This integration fails the build BEFORE the copy
// happens, with an explicit path diagnostic; it never deletes or quarantines
// user files, and it never follows symlinks out of the workspace.
import { existsSync, lstatSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { AstroIntegration } from "astro";

/** Workspace-relative prefix guarded against legacy consumer content. */
export const LEGACY_GALLERY_RELATIVE_PATH: string = join("public", "gallery");

function walkWithoutFollowingSymlinks(
	dir: string,
	root: string,
	findings: string[],
) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const child = join(dir, entry.name);
		if (entry.isSymbolicLink()) {
			findings.push(
				`${relative(root, child).split(sep).join("/")} (symlink; content not followed)`,
			);
			continue;
		}
		if (entry.isDirectory()) {
			walkWithoutFollowingSymlinks(child, root, findings);
			continue;
		}
		findings.push(`${relative(root, child).split(sep).join("/")}`);
	}
}

/**
 * Detect every legacy `public/gallery/**` artifact (including a bare
 * `public/gallery` directory or a symlink pointing anywhere) in the checked-out
 * workspace. Returns zero-findings when the tree is clean. Symlinked entries are
 * reported without being followed, so external files can never leak into dist/.
 */
export function detectLegacyGalleryFiles(root: string): string[] {
	const galleryRoot = join(root, LEGACY_GALLERY_RELATIVE_PATH);
	if (!existsSync(galleryRoot)) return [];
	const stats = lstatSync(galleryRoot);
	if (stats.isSymbolicLink()) {
		return [
			`${LEGACY_GALLERY_RELATIVE_PATH.split(sep).join("/")} (symlink; content not followed)`,
		];
	}
	const findings: string[] = [];
	if (stats.isDirectory()) {
		if (readdirSync(galleryRoot).length === 0) {
			findings.push(`${LEGACY_GALLERY_RELATIVE_PATH.split(sep).join("/")}/`);
		} else {
			walkWithoutFollowingSymlinks(galleryRoot, root, findings);
		}
	} else {
		findings.push(LEGACY_GALLERY_RELATIVE_PATH.split(sep).join("/"));
	}
	return findings;
}

/**
 * Astro integration: runs before Astro copies `public/` into `dist/` and fails
 * closed when any consumer legacy `public/gallery/**` content would be shipped.
 */
export function legacyGalleryGuard(): AstroIntegration {
	return {
		name: "legacy-gallery-guard",
		hooks: {
			"astro:build:start": ({ logger }) => {
				const root = process.cwd();
				const findings = detectLegacyGalleryFiles(root);
				if (findings.length === 0) return;
				const lines = [
					"LEGACY_GALLERY_FORBIDDEN: the F-50 gallery was removed in Suntory WP-07,",
					"but legacy consumer content would be copied into the build output:",
					...findings.map((f) => `  - ${f}`),
					"Move or remove these files outside public/gallery/ (e.g. archive them",
					"under src/assets/ with explicit provenance) and rebuild. The build is",
					"stopped fail-closed; nothing was deleted and nothing was published.",
				];
				logger.error(lines.join("\n"));
				throw new Error(
					"LEGACY_GALLERY_FORBIDDEN: public/gallery/** must not ship",
				);
			},
		},
	};
}
