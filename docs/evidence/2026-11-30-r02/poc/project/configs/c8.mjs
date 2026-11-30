import { injectPoC } from "../src/integrations/inject.mjs";
export default { integrations: [injectPoC()], i18n: { locales: ["en", "fr", "ja"], defaultLocale: "en", routing: { prefixDefaultLocale: false } } };
