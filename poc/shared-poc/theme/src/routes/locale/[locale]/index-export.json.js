import { endpointPaths } from "../../../paths.js";
import { respond } from "../../../respond.js";

export async function getStaticPaths() {
  return endpointPaths("locale", "index-export");
}

export async function GET({ params }) {
  return respond("index-export", params.locale);
}