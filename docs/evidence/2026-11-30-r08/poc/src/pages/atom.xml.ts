import type { APIRoute } from "astro";
import { buildAtom } from "../lib/feeds.js";

export const GET: APIRoute = () => buildAtom("en", "atom.xml");
