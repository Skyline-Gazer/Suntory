import { getCollection } from "astro:content";
import { eligiblePosts } from "../collections/lifecycle.js";

export async function GET() {
  const now = new Date();
  const posts = await getCollection("posts");
  const items = eligiblePosts(posts, { now, isProd: import.meta.env.PROD }, "listed");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>R1 PoC</title>
<link>/</link>
<description>lifecycle-filtered feed</description>
${items
  .map(
    ({ post }) => `  <item>
    <title>${post.data.title.replace(/&/g, "&amp;")}</title>
    <link>/posts/${post.id}/</link>
    <guid>urn:post:${post.id}</guid>
    <pubDate>${post.data.published.toUTCString()}</pubDate>
  </item>`,
  )
  .join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
