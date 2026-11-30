import { getCollection } from "astro:content";
import { eligiblePosts } from "../collections/lifecycle.js";

// R1 PoC stub: llms.txt listing uses the SAME "listed" eligibility as RSS.
// Full v2.1 compliance, Markdown mirrors and locale-scoped llms-full are R7's scope.
export async function GET() {
  const now = new Date();
  const posts = await getCollection("posts");
  const items = eligiblePosts(posts, { now, isProd: import.meta.env.PROD }, "listed");
  const body = `# R1 PoC\n\n## Posts\n\n${items
    .map(({ post }) => `- [${post.data.title}](/posts/${post.id}/)`)
    .join("\n")}\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
