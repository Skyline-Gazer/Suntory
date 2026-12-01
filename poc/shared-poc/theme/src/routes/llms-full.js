import { getCollection } from "astro:content";
import { localeFromId, stripLocale } from "../i18n.js";
import { eligible, selectPosts } from "../lifecycle.js";
import { config, lifecycleContext } from "../runtime.js";
import { absolute } from "../url.js";

export async function getStaticPaths() {
  return config.locales.map((locale) => ({ params: { locale }, props: { locale } }));
}

export async function GET({ props }) {
  const { locale } = props;
  const context = lifecycleContext();
  const posts = selectPosts(
    (await getCollection("posts")).filter((post) => localeFromId(post.id, config) === locale),
    context,
    "listed",
  ).filter((post) => !eligible(post.data, context).protectedMeta);

  const body = posts
    .map(
      (post) =>
        `# ${post.data.title}\n\n${absolute(`/${locale}/posts/${stripLocale(post.id, config)}/`)}\n\n${post.body ?? ""}`,
    )
    .join("\n\n---\n\n");

  return new Response(`${body}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
