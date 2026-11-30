// R3 PoC: theme-owned content collection schema (Starlight-style glue for content.config.ts).
import { z } from "zod";

export const postSchema = z.object({
	title: z.string(),
	published: z.coerce.date(),
	draft: z.boolean().default(false),
});
