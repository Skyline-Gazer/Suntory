import type { AstroIntegration } from "astro";

export interface SuntoryAttachmentsOptions {
  enabled?: boolean;
  maxFileBytes?: number;
  manifestPath?: string;
}

export interface SuntoryPagefindOptions {
  enabled?: boolean;
  outputSubdir?: string;
  excludeSelectors?: string[];
  rootSelector?: string;
  forceLanguage?: string;
  packageName?: string;
}

export interface SuntoryThemeOptions {
  configFile?: string;
  attachments?: boolean | SuntoryAttachmentsOptions;
  pagefind?: boolean | SuntoryPagefindOptions;
}

export default function suntoryTheme(options?: SuntoryThemeOptions): AstroIntegration;
