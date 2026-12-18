/**
 * WP-L5-R12 (D-2) — outcomes 3–6 with positive and negative controls.
 *
 * Uses committed fixtures:
 *   wp10-fixture-noindex           — primary noindex (listed on-site, excluded from exports)
 *   wp12-fixture-draft-noindex     — draft+noindex coexistence
 *   wp12-fixture-unlisted-noindex  — unlisted+noindex coexistence
 *
 * Negative control slug: code-examples (must appear on every surface we assert exclusion on).
 */
import { existsSync, globSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { expect, test } from "@playwright/test";

const NOINDEX_SLUG = "wp10-fixture-noindex";
const DRAFT_NOINDEX_SLUG = "wp12-fixture-draft-noindex";
const UNLISTED_NOINDEX_SLUG = "wp12-fixture-unlisted-noindex";
const PUBLIC_CONTROL_SLUG = "code-examples";

const distRoot = path.resolve(process.cwd(), "dist");

function readDist(relPath: string): string | null {
	const target = path.join(distRoot, relPath);
	if (!existsSync(target)) return null;
	return readFileSync(target, "utf8");
}

function distSitemapBodies(): string {
	const parts: string[] = [];
	for (const name of ["sitemap-index.xml", "sitemap-0.xml"]) {
		const body = readDist(name);
		if (body) parts.push(body);
	}
	return parts.join("\n");
}

function feedAndExportRelPaths(): string[] {
	const patterns = [
		"rss.xml",
		"atom.xml",
		"llms.txt",
		"llms-full.txt",
		"api/allPostMeta.json",
		"**/rss.xml",
		"**/atom.xml",
		"**/llms.txt",
		"**/llms-full.txt",
	];
	const found = new Set<string>();
	for (const pattern of patterns) {
		for (const match of globSync(pattern, { cwd: distRoot })) {
			found.add(match.replace(/\\/g, "/"));
		}
	}
	return [...found].sort();
}

function gunzipAll(raw: Buffer): string {
	try {
		return zlib.gunzipSync(raw).toString("utf8");
	} catch {
		return "";
	}
}

async function pagefindDecodedContent(): Promise<string> {
	const pagefindDir = path.join(distRoot, "pagefind");
	const parts: string[] = [];
	const walk = (dir: string) => {
		if (!existsSync(dir)) return;
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const child = path.join(dir, entry.name);
			if (entry.isDirectory()) walk(child);
			else if (/\.(pf_fragment|pf_index|pf_meta)$/.test(entry.name)) {
				parts.push(gunzipAll(readFileSync(child)));
			} else if (entry.name.endsWith(".json")) {
				parts.push(readFileSync(child, "utf8"));
			}
		}
	};
	walk(pagefindDir);
	return parts.join("\n");
}

function paginationDistPaths(): string[] {
	const paths = ["index.html"];
	for (const match of globSync("**/index.html", { cwd: distRoot })) {
		const norm = match.replace(/\\/g, "/");
		if (/^(\d+)\/index\.html$/.test(norm)) paths.push(norm);
	}
	return paths;
}

test.describe("WP-L5-R12 noindex amendment (outcomes 3–6)", () => {
	test("outcome 3: noindex retained on on-site listings (positive + negative controls)", async ({
		page,
	}) => {
		const postListingRoutes = [
			"/",
			"/archive/",
			"/series/",
			"/archive/?category=fixtures",
			"/archive/?tag=wp10-fixture",
		];

		for (const route of postListingRoutes) {
			const resp = await page.goto(route);
			expect(resp?.ok(), route).toBe(true);
			const html = await page.content();
			expect(html, `noindex on ${route}`).toContain(NOINDEX_SLUG);
			expect(html, `control on ${route}`).toContain(PUBLIC_CONTROL_SLUG);
		}

		// Static taxonomy index pages list names/counts, not post slugs.
		for (const route of ["/categories/", "/tags/"]) {
			const resp = await page.goto(route);
			expect(resp?.ok(), route).toBe(true);
			const html = await page.content();
			expect(html, `fixtures category on ${route}`).toContain("fixtures");
			expect(html, `wp10-fixture tag on ${route}`).toContain("wp10-fixture");
			expect(html, `control category on ${route}`).toContain("文章示例");
		}

		// Pagination: at least one numbered page exists and lists the public control;
		// the noindex fixture must appear on some built homepage page.
		const pageHtmls = paginationDistPaths().map((rel) => readDist(rel) ?? "");
		expect(pageHtmls.some((h) => h.includes(PUBLIC_CONTROL_SLUG))).toBe(true);
		expect(pageHtmls.some((h) => h.includes(NOINDEX_SLUG))).toBe(true);
		const numberedPages = numberedPaginationDistPaths();
		expect(numberedPages.length, "numbered pages").toBeGreaterThan(0);
		for (const rel of numberedPages) {
			const pageNum = rel.match(/^(\d+)\//)?.[1];
			const resp = await page.goto(`/${pageNum}/`);
			expect(resp?.ok(), `page /${pageNum}/`).toBe(true);
			expect((await page.content()).length).toBeGreaterThan(500);
			await expectEligibleActualPostCard(page, `page /${pageNum}/`);
		}
	});

	test("outcome 4: exports exclude noindex; control present on each surface (negative controls)", () => {
		const exportPaths = feedAndExportRelPaths();
		expect(exportPaths.length).toBeGreaterThan(0);

		for (const rel of exportPaths) {
			const body = readDist(rel);
			expect(body, rel).not.toBeNull();
			const text = body as string;
			expect(text, rel).not.toContain(NOINDEX_SLUG);
			expect(text, rel).not.toContain(`/posts/${NOINDEX_SLUG}/`);
			expect(text, `control on ${rel}`).toContain(PUBLIC_CONTROL_SLUG);
		}

		expect(distSitemapBodies()).not.toContain(NOINDEX_SLUG);
		expect(distSitemapBodies()).toContain(PUBLIC_CONTROL_SLUG);

		expect(existsSync(path.join(distRoot, "posts", `${NOINDEX_SLUG}.md`))).toBe(
			false,
		);
		expect(
			existsSync(path.join(distRoot, "posts", `${PUBLIC_CONTROL_SLUG}.md`)),
		).toBe(true);
	});

	test("outcome 5: robots noindex metadata on noindex page", async ({
		page,
	}) => {
		const response = await page.goto(`/posts/${NOINDEX_SLUG}/`);
		expect(response?.status()).toBe(200);
		const robotsMeta = page.locator('meta[name="robots"]');
		await expect(robotsMeta).toHaveCount(1);
		await expect(robotsMeta).toHaveAttribute("content", "noindex, noarchive");
	});

	test("outcome 6a: draft+noindex — no route, listing, or export", async ({
		request,
	}) => {
		const slug = DRAFT_NOINDEX_SLUG;
		const response = await request.get(`/posts/${slug}/`);
		expect(response.status()).toBe(404);
		expect(existsSync(path.join(distRoot, "posts", slug))).toBe(false);

		expect(distSitemapBodies()).not.toContain(slug);
		for (const rel of feedAndExportRelPaths()) {
			const body = readDist(rel);
			expect(body, rel).not.toContain(slug);
		}
		expect((await pagefindDecodedContent()) as string).not.toContain(slug);
	});

	test("outcome 6b: unlisted+noindex — route, robots, absent listings/exports; control on exports", async ({
		page,
	}) => {
		const slug = UNLISTED_NOINDEX_SLUG;
		const response = await page.goto(`/posts/${slug}/`);
		expect(response?.status()).toBe(200);

		const robotsMeta = page.locator('meta[name="robots"]');
		await expect(robotsMeta).toHaveCount(1);
		await expect(robotsMeta).toHaveAttribute("content", "noindex, noarchive");

		for (const route of ["/", "/archive/", "/series/"]) {
			await page.goto(route);
			const html = await page.content();
			expect(html, route).not.toContain(slug);
			expect(html, route).toContain(PUBLIC_CONTROL_SLUG);
		}

		expect(distSitemapBodies()).not.toContain(slug);
		for (const rel of feedAndExportRelPaths()) {
			const body = readDist(rel);
			expect(body, rel).not.toContain(slug);
			expect(body, rel).toContain(PUBLIC_CONTROL_SLUG);
		}
		expect(await pagefindDecodedContent()).not.toContain(slug);
	});

	test("outcome 4 supplement: Pagefind excludes noindex; control indexed", async () => {
		const decoded = await pagefindDecodedContent();
		expect(decoded).not.toContain(NOINDEX_SLUG);
		expect(decoded).toContain(PUBLIC_CONTROL_SLUG);
	});
});

function numberedPaginationDistPaths(): string[] {
	return paginationDistPaths()
		.filter((rel) => /^(\d+)\/index\.html$/.test(rel))
		.sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));
}

const HIDDEN_FIXTURE_SLUGS = new Set([
	"wp10-fixture-draft",
	"wp10-fixture-unlisted",
	DRAFT_NOINDEX_SLUG,
	UNLISTED_NOINDEX_SLUG,
	"wp-i4a-future-scheduled",
]);

function isEligibleActualPostCard(card: {
	href: string;
	text: string;
}): boolean {
	if (!card.text) return false;
	let url: URL;
	try {
		url = new URL(card.href, "https://example.invalid");
	} catch {
		return false;
	}
	if (url.origin !== "https://example.invalid") return false;
	const match = url.pathname.match(
		/^\/(?:[a-z]{2,3}(?:-[a-z0-9]{2,8})*\/)?posts\/(.+?)\/?$/,
	);
	if (!match) return false;
	const slug = match[1];
	if (HIDDEN_FIXTURE_SLUGS.has(slug)) return false;
	const rel = url.pathname.replace(/^\/+|\/+$/g, "");
	return rel.length > 0 && existsSync(path.join(distRoot, rel, "index.html"));
}

async function expectEligibleActualPostCard(
	page: import("@playwright/test").Page,
	label: string,
): Promise<void> {
	const cards = await page.locator("a.post-card-title").evaluateAll((nodes) =>
		nodes.map((node) => ({
			href: node.getAttribute("href") ?? "",
			text: (node.textContent ?? "").trim(),
		})),
	);
	expect(
		cards.filter(isEligibleActualPostCard).length,
		`${label} eligible actual post card`,
	).toBeGreaterThan(0);
}
