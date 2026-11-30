import { getCollection } from "astro:content";
import { eligiblePosts } from "../collections/lifecycle.js";

// v0.2.0: theme-side addition — consumer files must not change.
export async function GET() {
  const now = new Date();
  const posts = await getCollection("posts");
  const items = eligiblePosts(posts, { now, isProd: import.meta.env.PROD }, "listed");
  const body = items
    .map(({ post }) => `# ${post.data.title}\n\nURL: /posts/${post.id}/\n\n${post.body ?? ""}\n`)
    .join("\n---\n");
  return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
