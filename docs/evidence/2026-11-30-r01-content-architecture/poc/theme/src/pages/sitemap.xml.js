import { getCollection } from "astro:content";
import { eligiblePosts } from "suntory-theme/collections/lifecycle";

export async function GET() {
  const now = new Date();
  const posts = await getCollection("posts");
  const urls = eligiblePosts(posts, { now, isProd: import.meta.env.PROD }, "indexed");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(({ post }) => `  <url><loc>/posts/${post.id}/</loc></url>`).join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
