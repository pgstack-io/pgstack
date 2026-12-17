import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
const pages = readdirSync(new URL('../src/content/docs/', import.meta.url), { recursive: true })
  .filter((path) => path.endsWith('.md'))
  .map((path) => ({ path: path === 'index.md' ? '/' : `/${path.replace(/\\/g, '/').replace(/(?:\/index)?\.md$/, '')}/` }));

const root = new URL('../dist/', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const output = (path) => path.replace(/^\//, '') + 'index.html';
const canonical = (path) => `https://pgstack.io/docs${path === '/' ? '' : path.slice(0, -1)}`;
const decode = (text) => text.replaceAll('&amp;', '&');

for (const page of pages) {
  test(`${page.path} renders and points to its production canonical URL`, () => {
    const html = read(output(page.path));
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.match(html, /<meta property="og:image" content="https:\/\/pgstack\.io\/images\/preview\.png"\s*\/?>/);
    assert.match(html, /<meta name="twitter:image" content="https:\/\/pgstack\.io\/images\/preview\.png"\s*\/?>/);
    assert.ok(html.includes(`rel="canonical" href="${canonical(page.path)}"`));
    assert.ok(!/<meta[^>]+(?:name="robots"[^>]+content="noindex|content="noindex[^>]+name="robots")/.test(html));
    for (const match of html.matchAll(/(href|src)="([^"<>]+)"/g)) {
      const [, attribute, raw] = match;
      const url = new URL(decode(raw), canonical(page.path));
      if (attribute === 'href' && ['http:', 'https:'].includes(url.protocol)) {
        const external = url.hostname !== 'pgstack.io' && !url.hostname.endsWith('.pgstack.io');
        const tag = html.slice(html.lastIndexOf('<', match.index), html.indexOf('>', match.index) + 1);
        if (external) {
          assert.ok(tag.includes('target="_blank"'), `External link must open in a new tab: ${raw}`);
          assert.match(tag, /rel="[^"]*\bnoopener\b/, `Missing noopener: ${raw}`);
          assert.match(tag, /rel="[^"]*\bnoreferrer\b/, `Missing noreferrer: ${raw}`);
        } else {
          assert.ok(!tag.includes('target="_blank"'), `PgStack link must stay in the current tab: ${raw}`);
        }
      }
      if (url.origin !== 'https://pgstack.io') continue;
      if (attribute === 'src' || /^\/(?:audit|access|images|_astro|pagefind)(?:\/|$)/.test(url.pathname)) {
        assert.ok(url.pathname.startsWith('/docs/'), `Resource escaped docs base path: ${raw}`);
      }
      if (url.pathname !== '/docs' && !url.pathname.startsWith('/docs/')) continue;
      const path = url.pathname === '/docs' ? '' : decodeURIComponent(url.pathname.slice('/docs/'.length));
      const target = new URL(path, root);
      const index = new URL((path && !path.endsWith('/') ? path + '/' : path) + 'index.html', root);
      assert.ok(existsSync(target) || existsSync(index), `Missing local resource: ${raw}`);
      if (url.hash && (path.endsWith('/') || !path.split('/').at(-1).includes('.'))) {
        const destination = readFileSync(existsSync(index) ? index : target, 'utf8');
        assert.ok(destination.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `Missing anchor: ${raw}`);
      }
    }
  });
}

test('product navigation uses the docs base path', () => {
  const html = read('index.html');
  assert.ok(html.includes('PgStack (formerly Bemi)'));
  for (const path of ['/audit/', '/access/', '/audit/quickstart/', '/access/quickstart/']) {
    assert.ok(html.includes(`href="/docs${path.slice(0, -1)}"`), `Missing product link: ${path}`);
  }
  assert.ok(!existsSync(new URL('_redirects', root)));
});

test('sitemap covers every documentation page and search index is built', () => {
  const files = readdirSync(root);
  const sitemap = files.filter((file) => /^sitemap-\d+\.xml$/.test(file)).map(read).join('');
  for (const page of pages) assert.ok(sitemap.includes(`<loc>${canonical(page.path)}</loc>`));
  assert.ok(existsSync(new URL('pagefind/pagefind.js', root)));
  const entry = JSON.parse(read('pagefind/pagefind-entry.json'));
  assert.equal(entry.languages.en.page_count, pages.length);
});
