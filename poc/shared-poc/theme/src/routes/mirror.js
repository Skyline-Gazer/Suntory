import { getCollection } from "astro:content";
import { localeFromId, stripLocale } from "../i18n.js";
import { eligible } from "../lifecycle.js";
import { config, lifecycleContext } from "../runtime.js";

export async function getStaticPaths() {
  const context = lifecycleContext();
  const posts = await getCollection("posts");
  return posts
    .filter((post) => eligible(post.data, context).listed && !eligible(post.data, context).protectedMeta)
    .map((post) => ({
      params: { locale: localeFromId(post.id, config), slug: stripLocale(post.id, config) },
      props: { post },
    }));
}

export async function GET({ props }) {
  return new Response(props.post.body ?? "", {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
