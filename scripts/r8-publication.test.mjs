import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse as parseYaml } from "yaml";

const dir = process.env.R8_PACKED_DIST ?? "dist";
const packed = Boolean(process.env.R8_PACKED_DIST);
const base = packed
	? "https://example.test/blog/"
	: `https://firefly.cuteleaf.cn${process.env.BASE_URL || "/"}`;
const read = (name) => readFileSync(join(dir, name), "utf8");
const sitemap = read("sitemap-0.xml");
const files = (root) =>
	globSync(["**/rss.xml", "**/atom.xml", "sitemap-*.xml"], {
		cwd: root,
	}).sort();
const variants = packed
	? { en: "hello", fr: "bonjour" }
	: { "zh-cn": "code-examples" };
const defaultLocale = Object.keys(variants)[0];
const locales = packed ? ["en", "fr", "ja"] : [defaultLocale];

test("R8.1 all supported locales including empty feeds, default-only root", () => {
	for (const ext of ["rss.xml", "atom.xml"]) {
		assert.equal(read(ext) === read(`${defaultLocale}/${ext}`), true);
		for (const locale of locales) {
			const xml = read(`${locale}/${ext}`);
			const ids = xml.match(/urn:post:[^<]+/g) ?? [];
			if (packed)
				assert.deepEqual(
					ids,
					locale === "ja" ? [] : [`urn:post:hello%3Aworld:${locale}`],
				);
			else
				assert.ok(ids.length > 1 && ids.every((id) => id.endsWith(":zh-cn")));
		}
	}
});

test("R8.2 every sitemap entry has a canonical self alternate and x-default", () => {
	const entries = sitemap.match(/<url>.*?<\/url>/gs);
	assert.ok(entries.length > 5);
	for (const entry of entries) {
		const loc = entry.match(/<loc>(.*?)<\/loc>/)[1];
		assert.ok(loc.startsWith(base));
		assert.ok(entry.includes(`href="${loc}"`), entry);
		assert.ok(entry.includes('hreflang="x-default"'), entry);
	}
});

function postHtmlPath(locale, slug) {
	if (!packed) return `posts/${slug}/index.html`;
	return locale === defaultLocale
		? `posts/${slug}/index.html`
		: `${locale}/posts/${slug}/index.html`;
}

function expectedPostCanonical(locale, slug) {
	const prefix = packed && locale !== defaultLocale ? `${locale}/` : "";
	return `${base}${prefix}posts/${slug}/`;
}

function checkCanonical(actual, locale, slug) {
	assert.equal(actual, expectedPostCanonical(locale, slug));
}
test("R8.3 HTML, feeds, sitemap and llms agree on canonical URLs and translations", () => {
	for (const [locale, slug] of Object.entries(variants)) {
		const html = read(postHtmlPath(locale, slug));
		const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
		checkCanonical(canonical, locale, slug);
		for (const ext of ["rss", "atom"]) {
			const href = `${base}${locale === defaultLocale ? "" : `${locale}/`}${ext}.xml`;
			assert.ok(html.includes(`href="${href}"`), href);
		}
		assert.throws(
			() =>
				checkCanonical(
					`${base}${locale === defaultLocale || !packed ? "" : `${locale}/`}posts/wp-l5-ml1-negative-control/`,
					locale,
					slug,
				),
			assert.AssertionError,
		);
		const entry = sitemap
			.match(/<url>.*?<\/url>/gs)
			.find((item) => item.includes(`<loc>${canonical}</loc>`));
		assert.ok(entry);
		for (const [lang, id] of Object.entries({
			...variants,
			"x-default": variants[defaultLocale],
		})) {
			const loc = lang === "x-default" ? defaultLocale : lang;
			const alternate = `hreflang="${lang}" href="${expectedPostCanonical(loc, id)}"`;
			assert.ok(html.includes(alternate), alternate);
			assert.ok(entry.includes(alternate), entry);
		}
		assert.ok(read(`${locale}/rss.xml`).includes(`<link>${canonical}</link>`));
		assert.ok(
			read(`${locale}/atom.xml`).includes(
				`<link rel="alternate" href="${canonical}"`,
			),
		);
		const llmsPrefix = locale === defaultLocale ? "" : `${locale}/`;
		for (const file of ["llms.txt", "llms-full.txt"])
			assert.ok(
				read(`${llmsPrefix}${file}`).includes(canonical),
				`${llmsPrefix}${file}`,
			);
	}
});

test("R8.5 content clock and identical XML inventories across builds", () => {
	const prior = process.env.R8_COMPARE;
	if (prior) {
		assert.deepEqual(files(dir), files(prior));
		for (const file of files(dir))
			assert.ok(
				readFileSync(join(dir, file)).equals(readFileSync(join(prior, file))),
				file,
			);
	}
	const date = read("rss.xml").match(
		/<lastBuildDate>(.*?)<\/lastBuildDate>/,
	)?.[1];
	assert.equal(
		date,
		packed ? "Thu, 01 Jan 2026 23:59:59 GMT" : "Sat, 03 Jan 1970 23:59:59 GMT",
	);
});

test("R8.6 bare dates end the UTC day while explicit midnight survives", () => {
	const stamp = packed ? "2026-01-01" : "1970-01-03";
	assert.ok(
		read("atom.xml").includes(`<published>${stamp}T23:59:59.999Z</published>`),
	);
	assert.ok(
		read("rss.xml").includes(
			`<pubDate>${new Date(`${stamp}T23:59:59Z`).toUTCString()}</pubDate>`,
		),
	);
	if (packed) {
		assert.ok(
			read("fr/rss.xml").includes(
				"<lastBuildDate>Tue, 03 Feb 2026 23:59:59 GMT</lastBuildDate>",
			),
		);
		assert.equal(
			read("fr/atom.xml").match(/<updated>2026-02-03T23:59:59.999Z<\/updated>/g)
				?.length,
			2,
		);
		assert.ok(
			read("fr/atom.xml").includes(
				"<published>2026-02-01T00:00:00.000Z</published>",
			),
		);
	}
});

test("R8 hidden posts excluded from every feed and sitemap, unlisted still routes", () => {
	const prefix = packed ? "" : "wp10-fixture-";
	for (const flag of ["draft", "unlisted", "noindex"]) {
		const slug = prefix + flag;
		assert.equal(
			existsSync(join(dir, "posts", slug, "index.html")),
			flag !== "draft",
		);
		for (const file of files(dir))
			assert.ok(
				!read(file).includes(`/posts/${slug}/`) &&
					!read(file).includes(`urn:post:${slug}:`),
				file,
			);
	}
});

const plain = /^[\p{L}\p{N} ，。、！？；：.]+$/u;

function ordinaryParagraph(line) {
	const label = line.match(/^\*\*[\p{L}\p{N} ]+\*\* /u)?.[0] ?? "";
	const text = line.slice(label.length);
	return plain.test(text) &&
		text === text.trim() &&
		!/^(?:import|export)\b|^\d+\.\s/i.test(text)
		? text
		: null;
}

function sourceEligibleParagraphs(relativePath) {
	const source = readFileSync(relativePath, "utf8");
	const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source);
	assert.ok(match, `frontmatter missing: ${relativePath}`);
	const data = parseYaml(match[1]) ?? {};
	const lines = match[2].split("\n");
	const paragraphs = [];
	for (let index = 0; index < lines.length; index++) {
		const line = lines[index];
		if (
			!line ||
			(index > 0 && lines[index - 1] !== "") ||
			(index + 1 < lines.length && lines[index + 1] !== "")
		) {
			continue;
		}
		const paragraph = ordinaryParagraph(line);
		if (paragraph) paragraphs.push(paragraph);
	}
	const route = String(
		data.slug ??
			relativePath
				.replace(/^src\/content\/posts\//, "")
				.replace(/\.md$/, "")
				.replace(/\/index$/, ""),
	);
	return { paragraphs, route };
}

if (!packed)
	test("R8.5 ordinary visible body prose reaches the page and both full feeds", () => {
		const inventory = JSON.parse(
			readFileSync("scripts/ci-scope.inventory.json", "utf8"),
		);
		const rss = read("rss.xml");
		const atom = read("atom.xml");
		for (const entry of inventory) {
			const { paragraphs, route } = sourceEligibleParagraphs(entry.path);
			if (!paragraphs.length) continue;
			for (const paragraph of paragraphs) {
				const page = read(postHtmlPath(defaultLocale, route));
				assert.ok(page.includes(paragraph), `${entry.path}: page`);
				const canonical = page.match(
					/<link rel="canonical" href="([^"]+)"/,
				)?.[1];
				assert.ok(canonical, `${entry.path}: canonical`);
				const rssItem = rss
					.match(/<item>[\s\S]*?<\/item>/g)
					?.find((item) => item.includes(`<link>${canonical}</link>`));
				assert.ok(rssItem, `${entry.path}: rss item`);
				const atomEntry = atom
					.match(/<entry>[\s\S]*?<\/entry>/g)
					?.find((item) =>
						item.includes(`<link rel="alternate" href="${canonical}"`),
					);
				assert.ok(atomEntry, `${entry.path}: atom entry`);
				assert.ok(rssItem.includes(paragraph), `${entry.path}: rss content`);
				assert.ok(atomEntry.includes(paragraph), `${entry.path}: atom content`);
			}
		}
	});
