import { endpointPaths } from "../../paths.js";
import { respond } from "../../respond.js";

export async function getStaticPaths() {
  return endpointPaths("default", "sitemap");
}

export async function GET({ params }) {
  return respond("sitemap", params.locale);
}
