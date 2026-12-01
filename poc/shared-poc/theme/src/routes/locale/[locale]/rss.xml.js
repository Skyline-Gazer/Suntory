import { endpointPaths } from "../../../paths.js";
import { respond } from "../../../respond.js";

export async function getStaticPaths() {
  return endpointPaths("locale", "rss");
}

export async function GET({ params }) {
  return respond("rss", params.locale);
}
