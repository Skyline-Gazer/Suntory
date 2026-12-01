import type { AstroIntegration } from "astro";

export interface SuntoryThemeOptions {
  locales?: string[];
  defaultLocale?: string;
  archivePageSize?: number;
  feedLimit?: number;
  siteTitle?: string;
  siteDescription?: string;
}

export default function suntoryTheme(options?: SuntoryThemeOptions): AstroIntegration;
