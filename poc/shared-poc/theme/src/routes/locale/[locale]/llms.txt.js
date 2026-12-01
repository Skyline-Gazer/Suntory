import { endpointPaths } from "../../../paths.js";
import { respond } from "../../../respond.js";

export async function getStaticPaths() {
  return endpointPaths("locale", "llms");
}

export async function GET({ params }) {
  return respond("llms", params.locale);
}
