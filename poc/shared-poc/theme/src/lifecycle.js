// The one lifecycle filter every surface consumes. No route re-implements visibility.
export function eligible(data, { now, isProd }) {
  const scheduled = data.published ? now < data.published : false;
  const expired = data.expiresAt ? now >= data.expiresAt : false;
  const protectedMeta = Boolean(data.password);
  const renderable = !(isProd && (data.draft || scheduled || expired));
  const listed = renderable && !data.unlisted;
  const indexed = listed && !data.noindex && !protectedMeta;
  return { scheduled, expired, renderable, listed, indexed, protectedMeta };
}

export function selectPosts(posts, context, pick) {
  return posts
    .map((post) => ({ post, life: eligible(post.data, context) }))
    .filter(({ life }) => life[pick])
    .sort((a, b) => b.post.data.published - a.post.data.published || a.post.id.localeCompare(b.post.id))
    .map(({ post }) => post);
}
