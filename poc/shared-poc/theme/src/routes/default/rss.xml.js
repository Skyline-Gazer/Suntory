import { endpointPaths } from "../../paths.js";
import { respond } from "../../respond.js";

export async function getStaticPaths() {
  return endpointPaths("default", "rss");
}

export async function GET({ params }) {
  return respond("rss", params.locale);
}
