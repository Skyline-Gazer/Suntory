import themeConfig from "suntory-theme:config";

export const config = themeConfig;
export const isProd = import.meta.env.PROD;

export function lifecycleContext() {
  return { now: new Date(), isProd };
}
