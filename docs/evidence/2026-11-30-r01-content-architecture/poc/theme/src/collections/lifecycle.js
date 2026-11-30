// R1 PoC: the ONE shared lifecycle filter. Every output surface (HTML, RSS, sitemap, llms)
// consumes these booleans — no surface re-implements visibility rules.
// Policy proposal (Owner decision pending):
//   renderable = !draft && !scheduled && !expired            (HTML page exists)
//   listed     = renderable && !unlisted                       (listings, feeds, llms index)
//   indexed    = listed && !noindex && !protected              (robots index + sitemap)
//   protected  = password set (derived surfaces degrade; never emit body;
//                never indexed, never copied as a public attachment — D5/RH-20)
export function eligible(data, { now, isProd }) {
  const scheduled = data.published ? now < data.published : false;
  const expired = data.expiresAt ? now >= data.expiresAt : false;
  const protectedMeta = Boolean(data.password);
  const renderable = !(isProd && (data.draft || scheduled || expired));
  const listed = renderable && !data.unlisted;
  // Protected pages stay reachable at their URL but are never indexed (robots noindex,
  // sitemap URL removed), matching the product's encrypted-page policy (CC-5).
  const indexed = listed && !data.noindex && !protectedMeta;
  return { scheduled, expired, renderable, listed, indexed, protectedMeta };
}

export function eligiblePosts(posts, { now, isProd }, pick) {
  return posts
    .map((post) => ({ post, life: eligible(post.data, { now, isProd }) }))
    .filter(({ life }) => life[pick])
    .sort((a, b) => b.post.data.published - a.post.data.published);
}
