export interface TaxonomyTerm {
  label: Record<string, string>;
  slug: Record<string, string>;
}

export interface SiteConfig {
  site: { title: string; description: string; timeZone: string };
  locales: { default: string; supported: string[] };
  content: { root: string; posts: string; pages: string };
  archive: { pageSize: number };
  feeds: { maxItems: number };
  taxonomies: { tags: Record<string, TaxonomyTerm> };
  build: { instant?: string };
  devPrivatePreview: boolean;
  root: string;
  configFile: string;
  buildInstant: string;
  deprecations?: string[];
}

export declare class ConfigError extends Error {
  code: string;
}

export declare function loadSiteConfig(options?: {
  root?: string;
  configFile?: string;
  env?: Record<string, string | undefined>;
}): SiteConfig;

export declare function publicProjection(
  config: SiteConfig,
  options: { site: string; base: string; isProd: boolean },
): Record<string, unknown>;

export declare function redact(value: unknown): string;
