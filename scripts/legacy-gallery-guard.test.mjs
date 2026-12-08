// F-50 / SEC-R11-13: fail-closed guard against consumer legacy `public/gallery/**`.
// The product no longer ships a gallery; Astro would still copy any consumer-owned
// `public/gallery/**` into `dist/` during upgrade, silently re-publishing legacy
// albums (including `urls.txt` link dumps). The guard must detect them BEFORE the
// copy step and fail the build with an explicit path diagnostic.
// Run: node --import tsx --test scripts/legacy-gallery-guard.test.mjs

import assert from "node:assert/strict";
import {
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
	detectLegacyGalleryFiles,
	LEGACY_GALLERY_RELATIVE_PATH,
} from "./lib/legacy-gallery-guard.ts";

function makeSite() {
	const root = mkdtempSync(join(tmpdir(), "gallery-guard-"));
	return {
		root,
		cleanup: () => rmSync(root, { recursive: true, force: true }),
	};
}

describe("detectLegacyGalleryFiles", () => {
	it("passes cleanly when no public/gallery exists", () => {
		const site = makeSite();
		try {
			mkdirSync(join(site.root, "public"));
			writeFileSync(join(site.root, "public", "keep.txt"), "x");
			const findings = detectLegacyGalleryFiles(site.root);
			assert.deepEqual(findings, []);
		} finally {
			site.cleanup();
		}
	});

	it("fails closed when a consumer legacy album is present under public/gallery", () => {
		const site = makeSite();
		try {
			const legacy = join(site.root, "public", "gallery", "legacy-upgrade");
			mkdirSync(legacy, { recursive: true });
			writeFileSync(join(legacy, "urls.txt"), "https://example.test/1.png");
			writeFileSync(join(legacy, "photo.png"), "not-a-real-image");

			const findings = detectLegacyGalleryFiles(site.root);
			assert.ok(findings.length >= 2, "must report every legacy file");
			assert.ok(
				findings.every((f) => f.includes(LEGACY_GALLERY_RELATIVE_PATH)),
				"findings must be prefixed with the gallery root",
			);
			assert.ok(
				findings.some((f) => f.endsWith(join("legacy-upgrade", "urls.txt"))),
			);
		} finally {
			site.cleanup();
		}
	});

	it("fails closed on an empty gallery directory too (not just files)", () => {
		const site = makeSite();
		try {
			mkdirSync(join(site.root, "public", "gallery"), { recursive: true });
			const findings = detectLegacyGalleryFiles(site.root);
			assert.equal(findings.length, 1);
			assert.ok(findings[0].includes(LEGACY_GALLERY_RELATIVE_PATH));
		} finally {
			site.cleanup();
		}
	});

	it("fails closed when public/gallery is a symlink pointing outside the workspace", () => {
		const site = makeSite();
		const outside = mkdtempSync(join(tmpdir(), "gallery-outside-"));
		try {
			mkdirSync(join(site.root, "public"), { recursive: true });
			writeFileSync(join(outside, "secret.txt"), "must-not-leak");
			symlinkSync(outside, join(site.root, "public", "gallery"), "dir");

			const findings = detectLegacyGalleryFiles(site.root);
			assert.equal(findings.length, 1);
			assert.match(findings[0], /symlink/i);
		} finally {
			site.cleanup();
			rmSync(outside, { recursive: true, force: true });
		}
	});

	it("ignores unrelated public content", () => {
		const site = makeSite();
		try {
			mkdirSync(join(site.root, "public", "favicon"), { recursive: true });
			writeFileSync(join(site.root, "public", "favicon", "icon.png"), "x");
			assert.deepEqual(detectLegacyGalleryFiles(site.root), []);
		} finally {
			site.cleanup();
		}
	});
});
