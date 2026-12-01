import { endpointPaths } from "../../../paths.js";
import { respond } from "../../../respond.js";

export async function getStaticPaths() {
  return endpointPaths("locale", "atom");
}

export async function GET({ params }) {
  return respond("atom", params.locale);
}
