import { createRequire } from "node:module";

declare const __SUNTORY_THEME_MANIFEST__: string;

// Vite supplies the path at build time, so it also works for a custom output
// directory under node_modules and for a consumer's pnpm virtual store.
export function requireFromTheme(): NodeJS.Require {
	return createRequire(__SUNTORY_THEME_MANIFEST__);
}
