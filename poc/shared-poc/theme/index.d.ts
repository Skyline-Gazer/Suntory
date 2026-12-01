import type { AstroIntegration } from "astro";

export interface SuntoryThemeOptions {
  locales?: string[];
  defaultLocale?: string;
  archivePageSize?: number;
  siteTitle?: string;
  siteDescription?: string;
  /** Deprecated in C1; removed in C2 with a migration diagnostic. */
  pageSize?: number;
}

export default function suntoryTheme(options?: SuntoryThemeOptions): AstroIntegration;
