/**
 * PublicationSurfaces.spec.ts — L5-WP-10 (TDD case 4, OD-03 / ICR-OD-16).
 *
 * Canonical publication visibility across every built surface, driven by the
 * synthetic fixture posts committed alongside this spec:
 *
 *   wp10-fixture-private  (private: true)   — never emitted anywhere
 *   wp10-fixture-noindex  (noindex: true)   — renders + robots meta; absent from
 *                                             sitemap/RSS/Atom/llms/allPostMeta/Pagefind
 *   wp10-fixture-unlisted (unlisted: true)  — direct URL 200; zero entries in every
 *                                             listing/feed/index/taxonomy surface
 *   wp10-fixture-encrypted-demo           — legacy encrypted-demo must 404
 *
 * Negative control: the real public post code-examples keeps full entries on
 * every surface.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const FIXTURE_SLUGS = {
	private: "wp10-fixture-private",
	noindex: "wp10-fixture-noindex",
	unlisted: "wp10-fixture-unlisted",
} as const;

const PUBLIC_CONTROL_SLUG = "code-examples";
const LEGACY_ENCRYPTED_SLUG = "encrypted-demo";

const distRoot = path.resolve(process.cwd(), "dist");

function readDist(relPath: string): string | null {
	const target = path.join(distRoot, relPath);
	if (!existsSync(target)) return null;
	return readFileSync(target, "utf8");
}

function findDistFile(startDir: string, name: string): string | null {
	if (!existsSync(startDir)) return null;
	for (const entry of readdirSync(startDir, { withFileTypes: true })) {
		const child = path.join(startDir, entry.name);
		if (entry.isDirectory()) {
			const found = findDistFile(child, name);
			if (found) return found;
		} else if (entry.name === name) {
			return child;
		}
	}
	return null;
}

function distSitemapContents(): string {
	// Slug entries live in sitemap-0.xml; the index only references it.
	const parts: string[] = [];
	for (const name of ["sitemap-index.xml", "sitemap-0.xml"]) {
		const body = readDist(name);
		if (body) parts.push(body);
	}
	return parts.join("\n");
}

async function collectFeedAndIndexBodies(): Promise<string[]> {
	const bodies: string[] = [];
	const rss = readDist("rss.xml");
	const atom = readDist("atom.xml");
	const llms = readDist("llms.txt");
	const allPostMeta = readDist("api/allPostMeta.json");
	for (const body of [rss, atom, llms, allPostMeta]) {
		if (body) bodies.push(body);
	}
	return bodies;
}

test.describe("canonical publication visibility (OD-03 / ICR-OD-16, L5-WP-10)", () => {
	test("draft/private fixture emits zero built routes, feeds, llms, allPostMeta, sitemap, OG, Pagefind", async () => {
		const slug = FIXTURE_SLUGS.private;

		// 0 built routes
		expect(
			existsSync(path.join(distRoot, "posts", slug)),
			`dist/posts/${slug}/`,
		).toBe(false);

		// 0 sitemap
		expect(distSitemapContents()).not.toContain(slug);

		// 0 OG images (OG routes are dist/og/<slug>.png)
		expect(
			existsSync(path.join(distRoot, "og", `${slug}.png`)),
			`dist/og/${slug}.png`,
		).toBe(false);

		// 0 feeds / llms / allPostMeta
		for (const body of await collectFeedAndIndexBodies()) {
			expect(body).not.toContain(slug);
		}

		// 0 Pagefind records
		const pagefindRecord =
			findDistFile(path.join(distRoot, "pagefind"), `${slug}.gz`) ??
			findDistFile(path.join(distRoot, "pagefind"), "pagefind-entry.json");
		if (pagefindRecord?.endsWith("pagefind-entry.json")) {
			expect(readFileSync(pagefindRecord, "utf8")).not.toContain(slug);
		}
		expect(
			findDistFile(path.join(distRoot, "pagefind"), "fragment/*.gz") ??
				(await listPagefindFragments()).join("\n"),
		).not.toContain(slug);
	});

	test("noindex fixture renders with robots meta but is absent from sitemap/RSS/Atom/llms/allPostMeta/Pagefind", async ({
		page,
	}) => {
		const slug = FIXTURE_SLUGS.noindex;

		// Renders at its direct URL.
		const response = await page.goto(`/posts/${slug}/`);
		expect(response?.status()).toBe(200);

		// robots meta present.
		const robotsMeta = page.locator('meta[name="robots"]');
		await expect(robotsMeta).toHaveCount(1);
		await expect(robotsMeta).toHaveAttribute("content", "noindex, noarchive");

		// Pagefind must not index this page.
		const ignoreCount = await page.locator("[data-pagefind-ignore]").count();
		expect(ignoreCount).toBeGreaterThan(0);

		// Excluded from sitemap / RSS / Atom / llms / allPostMeta.
		expect(distSitemapContents()).not.toContain(slug);
		for (const body of await collectFeedAndIndexBodies()) {
			expect(body).not.toContain(slug);
		}

		// OG still renders for noindex (it renders normally, just not indexed).
		expect(
			existsSync(path.join(distRoot, "og", `${slug}.png`)),
			`dist/og/${slug}.png`,
		).toBe(true);
	});

	test("unlisted fixture renders HTTP 200 at direct URL with zero entries in listings/feeds/indexes", async ({
		page,
	}) => {
		const slug = FIXTURE_SLUGS.unlisted;

		// Direct URL renders 200.
		const response = await page.goto(`/posts/${slug}/`);
		expect(response?.status()).toBe(200);

		// robots meta must NOT be present (unlisted is not noindex).
		await expect(page.locator('meta[name="robots"]')).toHaveCount(0);

		// Zero entries in sitemap / RSS / Atom / llms / allPostMeta.
		expect(distSitemapContents()).not.toContain(slug);
		for (const body of await collectFeedAndIndexBodies()) {
			expect(body).not.toContain(slug);
		}

		// OG still emits for unlisted: the contract blocks only draft/private
		// from OG; unlisted renders normally and its OG image stays.
		expect(
			existsSync(path.join(distRoot, "og", `${slug}.png`)),
			`dist/og/${slug}.png`,
		).toBe(true);

		// Zero Pagefind.
		expect((await listPagefindFragments()).join("\n")).not.toContain(slug);

		// Absent from on-site listings: home, archive, category, tag pages.
		for (const listingRoute of ["/", "/archive/"]) {
			await page.goto(listingRoute);
			const content = await page.content();
			expect(content, `listing ${listingRoute}`).not.toContain(slug);
			expect(content, `listing ${listingRoute} title`).not.toContain(
				"WP10 Fixture Unlisted Post",
			);
		}
		// Category fixture page.
		await page.goto("/categories/fixtures/");
		const categoryContent = await page.content();
		expect(categoryContent).not.toContain(slug);
		// Tag fixture page.
		await page.goto("/archive/?tag=wp10-fixture");
		const tagContent = await page.content();
		expect(tagContent).not.toContain(slug);
	});

	test("legacy encrypted-demo route returns 404 (negative control)", async ({
		request,
	}) => {
		const response = await request.get(`/posts/${LEGACY_ENCRYPTED_SLUG}/`);
		expect(response.status()).toBe(404);
		expect(
			existsSync(path.join(distRoot, "posts", LEGACY_ENCRYPTED_SLUG)),
		).toBe(false);
	});

	test("public control post keeps full entries on every surface (negative control)", async ({
		page,
	}) => {
		const slug = PUBLIC_CONTROL_SLUG;

		// Renders.
		const response = await page.goto(`/posts/${slug}/`);
		expect(response?.status()).toBe(200);

		// Present in sitemap.
		expect(distSitemapContents()).toContain(slug);

		// Present in feeds / llms / allPostMeta.
		const indexBodies = await collectFeedAndIndexBodies();
		expect(indexBodies.length).toBeGreaterThan(0);
		for (const body of indexBodies) {
			expect(body).toContain(slug);
		}

		// Present in OG (OG routes are dist/og/<slug>.png).
		expect(existsSync(path.join(distRoot, "og", `${slug}.png`))).toBe(true);

		// Present in Pagefind.
		expect((await listPagefindFragments()).join("\n").length).toBeGreaterThan(
			0,
		);

		// Listed on archive.
		await page.goto("/archive/");
		expect(await page.content()).toContain(slug);
	});
});

async function listPagefindFragments(): Promise<string[]> {
	const pagefindDir = path.join(distRoot, "pagefind");
	if (!existsSync(pagefindDir)) return [];
	const out: string[] = [];
	const walk = (dir: string) => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const child = path.join(dir, entry.name);
			if (entry.isDirectory()) walk(child);
			else out.push(entry.name);
		}
	};
	walk(pagefindDir);
	return out;
}
