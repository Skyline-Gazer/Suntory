import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://example.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap({
    i18n: { defaultLocale: 'zh', locales: { zh: 'zh-CN', en: 'en', ja: 'ja' } },
  })],
  i18n: {
    locales: ['zh', 'en', 'ja'],
    defaultLocale: 'zh',
    routing: { prefixDefaultLocale: false },
  },
  redirects: {
    // 静态路径重定向：term 改名场景
    '/tags/web-dev-legacy/': '/tags/web-dev/',
    // query 重定向负测试：Astro redirects 是否支持 query？
    '/archive/?tag=web-dev/': '/tags/web-dev/',
  },
});
