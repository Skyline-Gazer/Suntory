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
  );

  const lines = posts.map((post) => {
    const life = eligible(post.data, context);
    const url = absolute(`/${locale}/posts/${stripLocale(post.id, config)}/`);
    const description = life.protectedMeta ? "" : post.data.description;
    return `- [${post.data.title}](${url})${description ? `: ${description}` : ""}`;
  });

  const body = `# ${config.siteTitle} (${locale})

> ${config.siteDescription || "Shared PoC candidate content export"}

## Posts

${lines.join("\n")}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
