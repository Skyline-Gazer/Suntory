import { endpointPaths } from "../../../../paths.js";
import { respond } from "../../../../respond.js";

export async function getStaticPaths() {
  return endpointPaths("locale", "mirror");
}

export async function GET({ params }) {
  return respond("mirror", params.locale, params);
}
