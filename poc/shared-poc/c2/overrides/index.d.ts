import type { AstroIntegration } from "astro";

export interface SuntoryThemeOptions {
  configFile?: string;
}

export default function suntoryTheme(options?: SuntoryThemeOptions): AstroIntegration;
