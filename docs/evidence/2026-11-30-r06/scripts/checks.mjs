// R6 evidence: semantic probes over dist/ derived surfaces (baseline 9df2a1a).
// Usage: node checks.mjs <distDir> [samplePostSlug]
// Prints one JSON object.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dist = process.argv[2] ?? "dist";
const sample = process.argv[3] ?? "posts/hello-world";
const read = (p) =>
	existsSync(join(dist, p)) ? readFileSync(join(dist, p), "utf8") : null;
const count = (re, s) => (s ? (s.match(re) ?? []).length : -1);
const out = {};

// post pages
try {
	const postsDir = join(dist, "posts");
	const walk = (d, acc = []) => {
		if (!existsSync(d)) return acc;
		for (const e of readdirSync(d, { withFileTypes: true })) {
			const p = join(d, e.name);
			if (e.isDirectory()) walk(p, acc);
			else if (e.name.endsWith(".html")) acc.push(p);
		}
		return acc;
	};
	out.postPages = walk(postsDir).length;
} catch {
	out.postPages = -1;
}

// JSON APIs
try {
	out.allPostMeta = JSON.parse(read("api/allPostMeta.json") ?? "ERR").length;
} catch {
	out.allPostMeta = "ERR";
}
try {
	out.dynamic = JSON.parse(read("api/dynamic.json") ?? "ERR").length;
} catch {
	out.dynamic = "ERR";
}

// sitemap (encrypted entries removed post-build at baseline)
const sm = read("sitemap-0.xml");
out.sitemapExists = sm !== null;
out.sitemapLocs = count(/<loc>/g, sm);

// feeds
out.rssItems = count(/<item>/g, read("rss.xml"));
out.atomEntries = count(/<entry>/g, read("atom.xml"));

// llms.txt (F-69: fixed 20 recent posts at baseline)
const llms = read("llms.txt");
out.llmsExists = llms !== null;
out.llmsLinks = count(/^- \[/gm, llms);

// sample post page: total hash + stats-widget number extraction
const ext = `${sample}.html`;
const pagePath = existsSync(join(dist, ext))
	? ext
	: `${sample}/index.html`;
const page = read(pagePath);
out.samplePage = pagePath;
if (page) {
	const { createHash: ch } = await import("node:crypto");
	const sha = ch("sha256").update(page).digest("hex");
	out.sampleSha = sha.slice(0, 16);
	// SiteStats widget: total words number appears in the stats widget rows;
	// fallback: capture all 2-8 digit numbers in the page and hash them — the
	// comparison across builds is what matters.
	const nums = page.match(/>\s*[\d,]{2,8}\s*</g) ?? [];
	out.sampleNumsSha = ch("sha256").update(nums.join("|")).digest("hex").slice(0, 16);
	// related posts block marker (post footer cards)
	out.hasRelated = /related/i.test(page);
}
console.log(JSON.stringify(out));
