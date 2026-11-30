import { z } from "zod";
// Theme-owned content schema, imported by the user's src/content.config.ts (Starlight-style glue)
export const postSchema = z.object({
  title: z.string(),
  published: z.coerce.date(),
  draft: z.boolean().default(false),
});
