// R1 PoC: the ONE shared lifecycle filter. Every output surface (HTML, RSS, sitemap, llms)
// consumes these booleans — no surface re-implements visibility rules.
// Policy proposal (Owner decision pending):
//   renderable = !draft && !scheduled && !expired            (HTML page exists)
//   listed     = renderable && !unlisted                       (listings, feeds, llms index)
//   indexed    = listed && !noindex                            (sitemap)
//   protected  = password set (derived surfaces degrade; never emit body)
export function eligible(data, { now, isProd }) {
  const scheduled = data.published ? now < data.published : false;
  const expired = data.expiresAt ? now >= data.expiresAt : false;
  const renderable = !(isProd && (data.draft || scheduled || expired));
  const listed = renderable && !data.unlisted;
  const indexed = listed && !data.noindex;
  const protectedMeta = Boolean(data.password);
  return { scheduled, expired, renderable, listed, indexed, protectedMeta };
}

export function eligiblePosts(posts, { now, isProd }, pick) {
  return posts
    .map((post) => ({ post, life: eligible(post.data, { now, isProd }) }))
    .filter(({ life }) => life[pick])
    .sort((a, b) => b.post.data.published - a.post.data.published);
}
