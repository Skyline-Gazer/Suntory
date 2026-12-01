import type { Loader } from "astro/loaders";
import type { ZodType } from "astro/zod";

export declare function makeGenerateId(options: {
  locales: string[];
  defaultLocale: string;
}): (args: { entry: string; data: Record<string, unknown> }) => string;

export declare function postSchema(): (context: { image: () => ZodType }) => ZodType;
export declare function pageSchema(): ZodType;

export declare function postsCollection(options?: {
  contentDir?: string;
  locales?: string[];
  defaultLocale?: string;
}): { loader: Loader; schema: (context: { image: () => ZodType }) => ZodType };

export declare function pagesCollection(options?: {
  contentDir?: string;
  locales?: string[];
  defaultLocale?: string;
}): { loader: Loader; schema: ZodType };
