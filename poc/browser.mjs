import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [base, output, mode] = process.argv.slice(2);
const request = (path) => fetch(new URL(path, base));
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const home = await page.goto(base);
  assert.equal(home.status(), 200);
  await page.waitForFunction(() => window.swup && getComputedStyle(document.documentElement).getPropertyValue('--primary'));
  assert.match(await page.title(), /Independent Firefly Site/);
  assert.equal(await page.locator('[data-site-layout="active"]').count(), 1);
  assert.equal(await page.locator('[data-site-footer="active"] #site-data').count(), 1);
  assert.equal(await page.locator('.site-footer a[href="https://github.com/CuteLeaf/Firefly"]').count(), 1);
  const siteRoute = await request('/site-probe/');
  assert.equal(siteRoute.status, 200);
  assert.match(await siteRoute.text(), /Independent site route/);
  const assets = await request('/anime-list.json');
  assert.deepEqual(await assets.json(), { items: [], trackBAsset: true });
  await page.screenshot({ path: join(output, `${mode}-home.png`), animations: 'disabled' });

  const link = page.locator('#swup-container a[href="/posts/field/aurora/"]').first();
  await page.evaluate(() => {
    window.trackBNodes = [document.querySelector('#swup-container'), document.querySelector('.site-footer')];
  });
  await link.click();
  await page.waitForFunction(() => window.trackBNodes && window.trackBNodes[0] !== document.querySelector('#swup-container') && !!document.querySelector('[data-pagefind-body]'));
  assert.equal(new URL(page.url()).pathname, '/posts/field/aurora/');
  assert.equal(await page.evaluate(() => window.trackBNodes[1] === document.querySelector('.site-footer')), true);
  const swupHead = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    canonical: document.querySelector('link[rel="canonical"]')?.href,
    published: document.querySelector('meta[property="article:published_time"]')?.content,
  }));
  console.log(JSON.stringify({ mode, sameDocument: true, retainedFooter: true, replacedContent: true, swupHead }));
  const directPost = await page.goto(new URL('/posts/field/aurora/', base).href);
  assert.equal(directPost.status(), 200);
  // Astro dev canonicalizes against the dev origin; the built site uses config `site`.
  const canonicalOrigin = mode === 'dev' ? new URL(base).origin : 'https://track-b.example';
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), `${canonicalOrigin}/posts/field/aurora/`);
  assert.equal(await page.locator('meta[property="article:published_time"]').getAttribute('content'), '2025-05-09T00:00:00.000Z');
  assert.equal(await page.locator('meta[property="article:modified_time"]').getAttribute('content'), '2025-06-01T00:00:00.000Z');
  assert.equal(await page.locator('meta[property="article:section"]').getAttribute('content'), 'Field work');
  assert.deepEqual(await page.locator('meta[property="article:tag"]').evaluateAll((tags) => tags.map((meta) => meta.content)), ['observations', 'optics']);
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  const series = page.locator('.series-nav');
  await series.getByRole('button').click();
  assert.equal(await series.getByRole('button').getAttribute('aria-expanded'), 'true');
  const seriesRows = await series.locator('ol li').allTextContents();
  assert.match(seriesRows[0], /Prism Laboratory/);
  assert.match(seriesRows[1], /Aurora Field Notes/);
  const postMeta = await (await request('/api/allPostMeta.json')).json();
  assert.deepEqual(postMeta.find(({ id }) => id === 'manual-id'), {
    id: 'manual-id', title: 'Prism Laboratory', description: '', published: Date.UTC(2025, 4, 10),
    publishedDate: '2025-05-10', category: '', password: false,
  });
  const mdImage = page.getByAltText('Local Markdown prism');
  await mdImage.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.images].some((image) => image.alt === 'Local Markdown prism' && image.naturalWidth > 0));
  if (mode !== 'dev') assert.match(await mdImage.getAttribute('src'), /\/_astro\/.+\.webp/);
  await page.screenshot({ path: join(output, `${mode}-post.png`), animations: 'disabled' });

  const mdx = await page.goto(new URL('/posts/manual-id/', base).href);
  assert.equal(mdx.status(), 200);
  assert.equal(await page.locator('[data-mdx-import="active"]').count(), 1);
  assert.equal(await page.getByAltText('Imported MDX prism').getAttribute('width'), '320');
  await page.getByAltText('Imported MDX prism').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.images].some((image) => image.alt === 'Imported MDX prism' && image.naturalWidth === 320));
  assert.equal((await request('/posts/field/prism/')).status, 404);
  const rss = await (await request('/rss.xml')).text();
  assert.match(rss, /https:\/\/track-b\.example\/posts\/field\/aurora\//);
  assert.match(rss, /https:\/\/track-b\.example\/posts\/manual-id\//);
  if (mode !== 'dev') {
    const og = await request('/og/field/aurora.png');
    assert.equal(og.status, 200);
    const png = Buffer.from(await og.arrayBuffer());
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.ok(png.readUInt32BE(16) > 1 && png.readUInt32BE(20) > 1);
  }
  const draft = await request('/posts/draft/');
  assert.equal(draft.status, mode === 'dev' ? 200 : 404);
  const search = async (term, namePattern) => {
    const input = page.locator('#search-input-desktop');
    const link = page.locator('#search-panel').getByRole('link', { name: namePattern });
    await input.focus();
    // Pagefind init is async; refill until the panel resolves a result instead of racing it.
    for (let attempt = 0; attempt < 20; attempt++) {
      await input.fill('');
      await input.fill(term);
      if (await link.count()) return link.first();
      await page.waitForTimeout(500);
    }
    await link.first().waitFor({ state: 'visible', timeout: 5000 });
    return link.first();
  };
  if (mode !== 'dev') {
    assert.doesNotMatch(rss, /Private Draft Probe/);
    await page.goto(new URL('/posts/manual-id/', base).href);
    assert.equal((await page.locator('html').getAttribute('lang')).toLowerCase(), 'zh-cn');
    const defaultResult = await search('Prismverifiable', /Prism Laboratory/);
    assert.match(await defaultResult.innerText(), /Prism Laboratory/);
    await page.goto(new URL('/posts/field/aurora/', base).href);
    const result = await search('Auroraverifiable', /Aurora Field Notes/);
    const resultPath = new URL(await result.getAttribute('href'), page.url()).pathname;
    assert.equal(resultPath, '/posts/field/aurora/');
    await page.screenshot({ path: join(output, `${mode}-search.png`), animations: 'disabled' });
    console.log(JSON.stringify({ navbarSearch: resultPath, indexes: ['zh-cn', 'en'] }));
  }
  console.log(JSON.stringify({ mode, markdown: true, mdx: true, overrideMarkers: true, directSeo: true, seriesOrder: true, rss: true, draftStatus: draft.status }));
} finally {
  await browser.close();
}
