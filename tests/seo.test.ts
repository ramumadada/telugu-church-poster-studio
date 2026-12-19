import { describe, expect, it, vi } from 'vitest';
import worker from '../worker/index';

interface NodeFs {
  existsSync(path: string): boolean;
  readFileSync(path: string, encoding: 'utf8'): string;
}

interface NodePath {
  resolve(...segments: string[]): string;
}

const CANONICAL_URL = 'https://teluguchurchposters.dpdns.org/';
const OG_IMAGE_URL =
  'https://teluguchurchposters.dpdns.org/og-poster-studio.png';
const SITEMAP_URL =
  'https://teluguchurchposters.dpdns.org/sitemap.xml';

async function importBuiltin<T>(specifier: string): Promise<T> {
  return (await import(/* @vite-ignore */ specifier)) as T;
}

async function repoPath(...segments: string[]): Promise<string> {
  const nodePath = await importBuiltin<NodePath>('node:path');
  const proc = (globalThis as unknown as { process: { cwd(): string } }).process;
  return nodePath.resolve(proc.cwd(), ...segments);
}

async function readRepoText(...segments: string[]): Promise<string> {
  const fs = await importBuiltin<NodeFs>('node:fs');
  const target = await repoPath(...segments);
  expect(fs.existsSync(target), `Expected file to exist: ${target}`).toBe(true);
  return fs.readFileSync(target, 'utf8');
}

function getRobotsGroupLines(robotsTxt: string, userAgent: string): string[] {
  const lines = robotsTxt.split(/\r?\n/);
  const result: string[] = [];
  let inGroup = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (/^User-agent:/i.test(line)) {
      const ua = line.replace(/^User-agent:\s*/i, '').trim();
      if (ua.toLowerCase() === userAgent.toLowerCase()) {
        inGroup = true;
        continue;
      }
      if (inGroup && result.length > 0) {
        break;
      }
      inGroup = false;
      continue;
    }
    if (/^Sitemap:/i.test(line)) {
      inGroup = false;
      continue;
    }
    if (inGroup) {
      result.push(line);
    }
  }
  return result;
}

function getHeaderBlock(headersText: string, routePath: string): string {
  const lines = headersText.split(/\r?\n/);
  const captured: string[] = [];
  let inBlock = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!line.startsWith(' ') && !line.startsWith('\t')) {
      if (trimmed === routePath) {
        inBlock = true;
        continue;
      }
      if (inBlock && trimmed.length > 0) {
        break;
      }
      continue;
    }
    if (inBlock && trimmed.length > 0) {
      captured.push(trimmed);
    }
  }
  return captured.join('\n');
}

describe('Technical SEO, Crawlers, Discovery & Edge Headers', () => {
  it('configures index.html with Telugu lang/dir, canonical, hreflang, OpenGraph, Twitter, and discovery links', async () => {
    const html = await readRepoText('index.html');
    const doc = new DOMParser().parseFromString(html, 'text/html');

    expect(doc.documentElement.getAttribute('lang')).toBe('te');
    expect(doc.documentElement.getAttribute('dir')).toBe('ltr');
    expect(html).toContain('<!-- SEO & Social Meta -->');
    expect(html).toContain('<!-- /SEO & Social Meta -->');
    expect(html).toContain('<!-- AEO Structured Data -->');

    // Core document integrity
    expect(doc.querySelector('meta[charset="UTF-8"]')).not.toBeNull();
    expect(doc.querySelector('#root')).not.toBeNull();
    expect(doc.querySelector('script[type="module"][src="/src/main.tsx"]')).not.toBeNull();

    // Title and meta description
    expect(doc.title).toBe(
      'తెలుగు చర్చి పోస్టర్ స్టూడియో | Free Telugu Church Poster & WhatsApp Flyer Maker',
    );
    const descriptions = doc.querySelectorAll('meta[name="description"]');
    expect(descriptions).toHaveLength(1);
    const desc = descriptions[0].getAttribute('content') ?? '';
    expect(desc.length).toBeGreaterThan(80);
    expect(desc.length).toBeLessThanOrEqual(158);
    expect(desc).toContain('₹0');
    expect(desc).toContain('Telugu Unicode');
    expect(desc).toContain('9 church templates');
    expect(desc).toContain('66-book IRV Bible');
    expect(desc).toContain('WhatsApp');
    expect(desc).toContain('zero watermarks');
    expect(desc).toContain('offline PWA');

    // Crawler directives & PWA app meta
    const expectedRobots =
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(expectedRobots);
    expect(doc.querySelector('meta[name="googlebot"]')?.getAttribute('content')).toBe(
      expectedRobots,
    );
    expect(doc.querySelector('meta[name="application-name"]')?.getAttribute('content')).toBe(
      'Telugu Church Poster Studio',
    );
    expect(
      doc.querySelector('meta[name="apple-mobile-web-app-title"]')?.getAttribute('content'),
    ).toBe('Church Posters');
    expect(
      doc.querySelector('meta[name="apple-mobile-web-app-capable"]')?.getAttribute('content'),
    ).toBe('yes');
    expect(
      doc.querySelector('meta[name="mobile-web-app-capable"]')?.getAttribute('content'),
    ).toBe('yes');
    expect(doc.querySelector('meta[name="author"]')?.getAttribute('content')).toBe(
      'Digital Flumbra',
    );
    expect(doc.querySelector('meta[name="creator"]')?.getAttribute('content')).toBe(
      'Digital Flumbra',
    );
    expect(doc.querySelector('meta[name="publisher"]')?.getAttribute('content')).toBe(
      'Digital Flumbra',
    );
    expect(doc.querySelector('meta[name="copyright"]')?.getAttribute('content')).toContain(
      '© 2026 Digital Flumbra',
    );

    // Canonical & hreflang alternates
    const canonical = doc.querySelector('link[rel="canonical"]');
    expect(canonical?.getAttribute('href')).toBe(CANONICAL_URL);

    for (const lang of ['te', 'te-IN', 'en', 'en-IN', 'x-default']) {
      const link = doc.querySelector(`link[rel="alternate"][hreflang="${lang}"]`);
      expect(link, `Missing hreflang=${lang}`).not.toBeNull();
      expect(link?.getAttribute('href')).toBe(CANONICAL_URL);
    }

    // Discovery links
    const sitemapLink = doc.querySelector('link[rel="sitemap"]');
    expect(sitemapLink?.getAttribute('type')).toBe('application/xml');
    expect(sitemapLink?.getAttribute('href')).toBe('/sitemap.xml');

    const llmsLink = doc.querySelector('link[rel="alternate"][href="/llms.txt"]');
    expect(llmsLink?.getAttribute('type')).toBe('text/plain');

    // OpenGraph tags
    expect(doc.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe('website');
    expect(doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      CANONICAL_URL,
    );
    expect(doc.querySelector('meta[property="og:site_name"]')?.getAttribute('content')).toBe(
      'Telugu Church Poster Studio',
    );
    expect(doc.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(doc.title);
    expect(doc.querySelector('meta[property="og:description"]')?.getAttribute('content')).toBe(
      desc,
    );
    expect(doc.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe('te_IN');
    expect(
      doc.querySelector('meta[property="og:locale:alternate"]')?.getAttribute('content'),
    ).toBe('en_IN');
    expect(doc.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
      OG_IMAGE_URL,
    );
    expect(doc.querySelector('meta[property="og:image:secure_url"]')?.getAttribute('content')).toBe(
      OG_IMAGE_URL,
    );
    expect(doc.querySelector('meta[property="og:image:type"]')?.getAttribute('content')).toBe(
      'image/png',
    );
    expect(doc.querySelector('meta[property="og:image:width"]')?.getAttribute('content')).toBe(
      '1200',
    );
    expect(doc.querySelector('meta[property="og:image:height"]')?.getAttribute('content')).toBe(
      '630',
    );
    expect(
      (doc.querySelector('meta[property="og:image:alt"]')?.getAttribute('content') ?? '').length,
    ).toBeGreaterThan(20);

    // Twitter Card tags
    expect(doc.querySelector('meta[name="twitter:card"]')?.getAttribute('content')).toBe(
      'summary_large_image',
    );
    expect(doc.querySelector('meta[name="twitter:title"]')?.getAttribute('content')).toBe(
      doc.title,
    );
    expect(doc.querySelector('meta[name="twitter:description"]')?.getAttribute('content')).toBe(
      desc,
    );
    expect(doc.querySelector('meta[name="twitter:image"]')?.getAttribute('content')).toBe(
      OG_IMAGE_URL,
    );
    expect(
      (doc.querySelector('meta[name="twitter:image:alt"]')?.getAttribute('content') ?? '').length,
    ).toBeGreaterThan(20);
  });

  it('publishes robots.txt allowing search & AI bots on / while disallowing /api/', async () => {
    const robotsTxt = await readRepoText('public', 'robots.txt');

    const expectedAgents = [
      '*',
      'Googlebot',
      'Bingbot',
      'Google-Extended',
      'GPTBot',
      'OAI-SearchBot',
      'ChatGPT-User',
      'PerplexityBot',
      'ClaudeBot',
      'anthropic-ai',
      'Applebot-Extended',
      'DuckAssistBot',
    ];

    for (const agent of expectedAgents) {
      const rules = getRobotsGroupLines(robotsTxt, agent);
      expect(rules, `Expected rules for User-agent: ${agent}`).toContain('Allow: /');
      expect(rules, `Expected /api/ disallow for User-agent: ${agent}`).toContain(
        'Disallow: /api/',
      );
    }

    expect(robotsTxt).toContain(`Sitemap: ${SITEMAP_URL}`);
  });

  it('publishes valid UTF-8 sitemap.xml with single canonical URL and hreflang alternates', async () => {
    const sitemapXml = await readRepoText('public', 'sitemap.xml');
    expect(sitemapXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(sitemapXml).not.toContain('#');

    const xmlDoc = new DOMParser().parseFromString(sitemapXml, 'application/xml');
    expect(xmlDoc.querySelector('parsererror')).toBeNull();

    const urlset = xmlDoc.documentElement;
    expect(urlset.getAttribute('xmlns')).toBe('http://www.sitemaps.org/schemas/sitemap/0.9');
    expect(urlset.getAttribute('xmlns:xhtml')).toBe('http://www.w3.org/1999/xhtml');

    const urls = xmlDoc.getElementsByTagName('url');
    expect(urls).toHaveLength(1);

    const locs = xmlDoc.getElementsByTagName('loc');
    expect(locs).toHaveLength(1);
    expect(locs[0].textContent?.trim()).toBe(CANONICAL_URL);
    expect(xmlDoc.getElementsByTagName('lastmod')[0]?.textContent?.trim()).toBe('2026-12-18');
    expect(xmlDoc.getElementsByTagName('changefreq')[0]?.textContent?.trim()).toBe('weekly');
    expect(xmlDoc.getElementsByTagName('priority')[0]?.textContent?.trim()).toBe('1.0');

    const xhtmlLinks = Array.from(xmlDoc.getElementsByTagName('xhtml:link'));
    const hreflangs = xhtmlLinks.map((node) => node.getAttribute('hreflang'));
    expect(hreflangs).toEqual(['te', 'te-IN', 'en', 'en-IN', 'x-default']);
    for (const node of xhtmlLinks) {
      expect(node.getAttribute('rel')).toBe('alternate');
      expect(node.getAttribute('href')).toBe(CANONICAL_URL);
    }
  });

  it('preserves existing security/cache headers and configures discovery & OG headers in public/_headers', async () => {
    const headersText = await readRepoText('public', '_headers');

    // Existing rules checked by tests/bible.test.ts
    expect(headersText).toContain('X-Content-Type-Options: nosniff');
    expect(headersText).toContain('Referrer-Policy: strict-origin-when-cross-origin');
    expect(headersText).toContain('max-age=31536000, immutable');
    expect(headersText).toContain('max-age=86400');

    const robotsBlock = getHeaderBlock(headersText, '/robots.txt');
    expect(robotsBlock).toContain('Content-Type: text/plain; charset=utf-8');
    expect(robotsBlock).toContain('Cache-Control:');

    const sitemapBlock = getHeaderBlock(headersText, '/sitemap.xml');
    expect(sitemapBlock).toContain('Content-Type: application/xml; charset=utf-8');
    expect(sitemapBlock).toContain('Cache-Control:');

    const llmsBlock = getHeaderBlock(headersText, '/llms.txt');
    expect(llmsBlock).toContain('Content-Type: text/plain; charset=utf-8');
    expect(llmsBlock).toContain('Cache-Control:');

    const llmsFullBlock = getHeaderBlock(headersText, '/llms-full.txt');
    expect(llmsFullBlock).toContain('Content-Type: text/plain; charset=utf-8');
    expect(llmsFullBlock).toContain('Cache-Control:');

    const ogBlock = getHeaderBlock(headersText, '/og-poster-studio.png');
    expect(ogBlock).toContain('Content-Type: image/png');
    expect(ogBlock).toContain('Cache-Control:');
  });

  it('configures PWA manifest metadata, shortcuts, and Workbox crawler exclusions in vite.config.ts', async () => {
    const viteConfigText = await readRepoText('vite.config.ts');

    // Unchanged identity & icons
    expect(viteConfigText).toContain("name: 'Telugu Church Poster Studio'");
    expect(viteConfigText).toContain("short_name: 'Church Posters'");
    expect(viteConfigText).toContain("lang: 'te-IN'");
    expect(viteConfigText).toContain("src: '/icons/icon-192.png'");
    expect(viteConfigText).toContain("src: '/icons/icon-512.png'");
    expect(viteConfigText).toContain("src: '/icons/icon.svg'");

    // Enhanced manifest fields
    expect(viteConfigText).toContain("id: '/'");
    expect(viteConfigText).toContain("dir: 'ltr'");
    expect(viteConfigText).toContain("categories: ['utilities', 'productivity', 'design']");
    expect(viteConfigText).toContain("name: 'Sunday Worship'");
    expect(viteConfigText).toContain("url: '/?template=sunday-worship'");
    expect(viteConfigText).toContain("name: 'Fast Prayer / Upavasa'");
    expect(viteConfigText).toContain("url: '/?template=fasting-prayer'");
    expect(viteConfigText).toContain("name: 'Sermon Takeaway'");
    expect(viteConfigText).toContain("url: '/?template=sermon-takeaway'");

    // Workbox exclusions & offline URL parameter matching for crawler/OG/API/shortcut assets
    expect(viteConfigText).toContain(
      "globIgnores: ['icons/*.png', 'icons/*.svg', 'og-poster-studio.png']",
    );
    expect(viteConfigText).toContain('ignoreURLParametersMatching:');
    expect(viteConfigText).toContain('/^utm_/');
    expect(viteConfigText).toContain('/^fbclid$/');
    expect(viteConfigText).toContain('/^template$/');
    expect(viteConfigText).toContain('navigateFallbackDenylist:');
    expect(viteConfigText).toContain('/^\\/api\\//');
    expect(viteConfigText).toContain('/^\\/robots\\.txt$/');
    expect(viteConfigText).toContain('/^\\/sitemap\\.xml$/');
    expect(viteConfigText).toContain('/^\\/llms\\.txt$/');
    expect(viteConfigText).toContain('/^\\/llms-full\\.txt$/');
    expect(viteConfigText).toContain('/^\\/og-poster-studio\\.png$/');
  });

  it('adds X-Robots-Tag: noindex, nofollow on /api/* Worker JSON responses without affecting ASSETS passthrough', async () => {
    const healthRes = await worker.fetch(new Request(`${CANONICAL_URL}api/health`), {});
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');

    const assetFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('ok', { status: 200 }));
    const staticRes = await worker.fetch(new Request(CANONICAL_URL), {
      ASSETS: { fetch: assetFetch },
    });
    expect(assetFetch).toHaveBeenCalledTimes(1);
    expect(staticRes.headers.get('X-Robots-Tag')).toBeNull();
  });
});
