import { describe, expect, it } from 'vitest';
import { OFFLINE_SCENIC_BACKDROPS } from '../src/lib/backgrounds';
import { BIBLE_BOOKS } from '../src/lib/bible';
import {
  CONCEPT_INTENT_RULES,
  CONCEPT_QUICK_PRESETS,
  TENGLISH_CONCEPT_HINTS,
} from '../src/lib/concepts';
import {
  EXPORT_FORMAT_LIST,
  FONT_PAIR_LIST,
  PORTRAIT_FRAME_LIST,
  POSTER_BORDER_FRAME_LIST,
  POSTER_DESIGN_STYLE_LIST,
  POSTER_FILTER_LIST,
  POSTER_THEME_LIST,
  TEMPLATE_LIST,
} from '../src/lib/poster';
import { SEASONAL_CALENDAR_SPECS } from '../src/lib/showcase';
import { CURATED_CHURCH_DICTIONARY } from '../src/lib/telugu';

interface NodeFs {
  existsSync(path: string): boolean;
  readFileSync(path: string, encoding: 'utf8'): string;
}

interface NodePath {
  resolve(...segments: string[]): string;
}

interface JsonLdNode {
  '@type'?: string | string[];
  '@id'?: string;
  [key: string]: unknown;
}

const CANONICAL_URL = 'https://teluguchurchposters.dpdns.org/';
const BASE_ID = 'https://teluguchurchposters.dpdns.org/#';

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
  expect(fs.existsSync(target), `Missing expected file: ${target}`).toBe(true);
  return fs.readFileSync(target, 'utf8');
}

function hasType(node: JsonLdNode, expectedType: string): boolean {
  if (Array.isArray(node['@type'])) {
    return node['@type'].includes(expectedType);
  }
  return node['@type'] === expectedType;
}

describe('GEO, AEO, llms.txt & Schema.org Structured Data', () => {
  it('validates verified catalog counts against src/lib and public/ assets before checking AEO copy', async () => {
    const curatedRaw = JSON.parse(
      await readRepoText('public', 'bible', 'curated-verses.json'),
    ) as unknown[];
    const booksRaw = JSON.parse(
      await readRepoText('public', 'bible', 'books.json'),
    ) as unknown[];
    const licensesText = await readRepoText('public', 'fonts', 'LICENSES.txt');

    expect(TEMPLATE_LIST).toHaveLength(9);
    expect(EXPORT_FORMAT_LIST).toHaveLength(3);
    expect(POSTER_THEME_LIST).toHaveLength(5);
    expect(FONT_PAIR_LIST).toHaveLength(4);
    expect(POSTER_DESIGN_STYLE_LIST).toHaveLength(5);
    expect(POSTER_FILTER_LIST).toHaveLength(12);
    expect(POSTER_BORDER_FRAME_LIST).toHaveLength(10);
    expect(PORTRAIT_FRAME_LIST).toHaveLength(9);
    expect(OFFLINE_SCENIC_BACKDROPS).toHaveLength(8);
    expect(Object.keys(SEASONAL_CALENDAR_SPECS)).toHaveLength(12);
    expect(BIBLE_BOOKS).toHaveLength(66);
    expect(booksRaw).toHaveLength(66);
    expect(curatedRaw).toHaveLength(36);
    expect(CONCEPT_INTENT_RULES).toHaveLength(32);
    expect(CONCEPT_QUICK_PRESETS).toHaveLength(12);
    expect(Object.keys(TENGLISH_CONCEPT_HINTS)).toHaveLength(97);
    expect(Object.keys(CURATED_CHURCH_DICTIONARY)).toHaveLength(322);

    for (const fontName of [
      'Anek Telugu',
      'Noto Sans Telugu',
      'Ramabhadra',
      'Mandali',
      'Peddana',
    ]) {
      expect(licensesText).toContain(fontName);
    }
  });

  it('publishes llmstxt.org-compliant public/llms.txt with strictly verified facts and endpoints', async () => {
    const llmsTxt = await readRepoText('public', 'llms.txt');
    const lines = llmsTxt.split(/\r?\n/);

    expect(lines[0].trim()).toBe(
      '# Telugu Church Poster Studio (తెలుగు చర్చి పోస్టర్ స్టూడియో)',
    );
    const firstNonEmptyAfterTitle = lines.slice(1).find((l) => l.trim().length > 0);
    expect(firstNonEmptyAfterTitle?.startsWith('> ')).toBe(true);
    expect(llmsTxt).toContain(`Base URL: ${CANONICAL_URL}`);

    // Verified counts
    expect(llmsTxt).toContain('9 Church Poster Templates');
    expect(llmsTxt).toContain('3 WhatsApp Export Formats');
    expect(llmsTxt).toContain('1080×1920');
    expect(llmsTxt).toContain('1080×1350');
    expect(llmsTxt).toContain('1080×1080');
    expect(llmsTxt).toContain('5 self-hosted SIL OFL 1.1 Telugu fonts');
    expect(llmsTxt).toContain('4 curated font pairs');
    expect(llmsTxt).toContain('5 color themes');
    expect(llmsTxt).toContain('5 design styles');
    expect(llmsTxt).toContain('12 photo filters');
    expect(llmsTxt).toContain('10 border frames');
    expect(llmsTxt).toContain('9 portrait frames');
    expect(llmsTxt).toContain('8 built-in offline SVG scenic backdrops');
    expect(llmsTxt).toContain('12 seasonal/liturgical calendar windows');
    expect(llmsTxt).toContain('66-book IRV Telugu (2019)');
    expect(llmsTxt).toContain('36 curated template-matched verses');
    expect(llmsTxt).toContain('32 Christian concept intent rules');
    expect(llmsTxt).toContain('12 quick presets');
    expect(llmsTxt).toContain('₹0');

    // Required endpoints & documentation links
    expect(llmsTxt).toContain('## Core Documentation & Endpoints');
    expect(llmsTxt).toContain(`[Web Studio App](${CANONICAL_URL})`);
    expect(llmsTxt).toContain(
      `[Full Technical & Ministry Specification (llms-full.txt)](${CANONICAL_URL}llms-full.txt)`,
    );
    expect(llmsTxt).toContain(`[XML Sitemap](${CANONICAL_URL}sitemap.xml)`);

    // Licensing & attribution
    expect(llmsTxt).toContain('## Licensing & Attribution');
    expect(llmsTxt).toContain('Bridge Connectivity Solutions Pvt. Ltd.');
    expect(llmsTxt).toContain('CC BY-SA 4.0');
    expect(llmsTxt).toContain('SIL Open Font License 1.1');
    expect(llmsTxt).toContain('FCRA');

    // Zero fabricated metrics or reviews
    expect(llmsTxt).not.toMatch(/aggregateRating|ratingValue|reviewCount/i);
    expect(llmsTxt).not.toMatch(/\b\d{1,3},\d{3}\+\s*(churches|users|pastors)/i);
  });

  it('publishes complete, factual public/llms-full.txt covering all 9 templates, 3 formats, 12 seasons, typography, comparison table, and bilingual Q&As', async () => {
    const llmsFull = await readRepoText('public', 'llms-full.txt');

    expect(llmsFull).toContain(
      '# Telugu Church Poster Studio (తెలుగు చర్చి పోస్టర్ స్టూడియో)',
    );
    expect(llmsFull).toContain(`Base URL: ${CANONICAL_URL}`);

    // Every template ID, Telugu name, and English name must appear accurately
    for (const tpl of TEMPLATE_LIST) {
      expect(llmsFull, `Missing template id ${tpl.id}`).toContain(tpl.id);
      expect(llmsFull, `Missing template Telugu name ${tpl.nameTe}`).toContain(tpl.nameTe);
      expect(llmsFull, `Missing template English name ${tpl.nameEn}`).toContain(tpl.nameEn);
    }

    // All 3 WhatsApp formats & compression
    expect(llmsFull).toContain('1080×1920');
    expect(llmsFull).toContain('1080×1350');
    expect(llmsFull).toContain('1080×1080');
    expect(llmsFull).toContain('<= 1 MB');

    // All 5 self-hosted Telugu fonts & Unicode shaping details
    for (const font of [
      'Anek Telugu',
      'Noto Sans Telugu',
      'Ramabhadra',
      'Mandali',
      'Peddana',
    ]) {
      expect(llmsFull).toContain(font);
    }
    expect(llmsFull).toContain('Intl.Segmenter');
    expect(llmsFull).toContain('ZWJ');
    expect(llmsFull).toContain('ZWNJ');
    expect(llmsFull).toContain('te-IN');
    expect(llmsFull).toContain('en-IN');

    // All 12 seasonal keys & GenAI cascade
    for (const seasonId of Object.keys(SEASONAL_CALENDAR_SPECS)) {
      expect(llmsFull, `Missing season ${seasonId}`).toContain(seasonId);
    }
    expect(llmsFull).toContain('Cloudflare Worker');
    expect(llmsFull).toContain('gemini-3.5-flash-lite');

    // Comparison table & bilingual Q&As
    expect(llmsFull).toContain('Telugu Church Poster Studio vs Generic Design Apps');
    expect(llmsFull).toContain('Bilingual Questions & Answers');
    expect(llmsFull).toContain('Condolence');
    expect(llmsFull).toContain('dignified-slate');

    // Zero fake metrics or ratings
    expect(llmsFull).not.toMatch(/aggregateRating|ratingValue|reviewCount/i);
    expect(llmsFull).not.toMatch(/\b\d{1,3},\d{3}\+\s*(churches|users|pastors)/i);

    // Owner, maintainer, contact & social profiles
    expect(llmsFull).toContain('Digital Flumbra');
    expect(llmsFull).toContain('digitalflumbra@gmail.com');
    expect(llmsFull).toContain('https://digitalflumbra.netlify.app/');
    expect(llmsFull).toContain('https://www.instagram.com/digital_flumbra');
    expect(llmsFull).toContain('https://youtube.com/@DigitalFlumbra');
    expect(llmsFull).toContain('https://www.linkedin.com/company/digital-flumbra');
    expect(llmsFull).toContain('https://x.com/digitalflumbra');
    expect(llmsFull).toContain('© 2026 Digital Flumbra. All rights reserved.');
  });

  it('embeds valid multi-graph JSON-LD with all 6 schema.org entities and zero fake aggregateRating/review in index.html', async () => {
    const html = await readRepoText('index.html');
    const doc = new DOMParser().parseFromString(html, 'text/html');

    // Preserve Assignment A markers & SEO meta block intact
    expect(html).toContain('<!-- SEO & Social Meta -->');
    expect(html).toContain('<!-- /SEO & Social Meta -->');
    expect(html).toContain('<!-- AEO Structured Data -->');

    const ldScripts = Array.from(
      doc.querySelectorAll('script[type="application/ld+json"]'),
    );
    expect(ldScripts.length).toBeGreaterThanOrEqual(1);

    // Ensure raw HTML has no fake rating/review schemas
    expect(html).not.toContain('aggregateRating');
    expect(html).not.toMatch(/"@type"\s*:\s*"Review"/i);

    const parsedBlocks = ldScripts.map((script) => {
      const text = script.textContent?.trim() ?? '';
      expect(text.length).toBeGreaterThan(50);
      return JSON.parse(text) as { '@context'?: string; '@graph'?: JsonLdNode[] };
    });

    const primary = parsedBlocks[0];
    expect(primary['@context']).toBe('https://schema.org');
    expect(Array.isArray(primary['@graph'])).toBe(true);

    const graph = primary['@graph'] ?? [];
    expect(graph).toHaveLength(7);

    // 1. WebApplication + SoftwareApplication
    const appNode = graph.find(
      (n) => hasType(n, 'WebApplication') && hasType(n, 'SoftwareApplication'),
    );
    expect(appNode, 'Missing dual-typed WebApplication/SoftwareApplication').toBeDefined();
    expect(appNode?.['@id']).toBe(`${BASE_ID}app`);
    expect(appNode?.url).toBe(CANONICAL_URL);
    expect(appNode?.applicationCategory).toBe('DesignApplication');
    expect(appNode?.isAccessibleForFree).toBe(true);
    expect(appNode?.inLanguage).toEqual(['te-IN', 'en-IN']);
    expect(appNode?.screenshot).toBe(`${CANONICAL_URL}og-poster-studio.png`);
    expect(appNode?.aggregateRating).toBeUndefined();
    expect(appNode?.review).toBeUndefined();
    const offer = appNode?.offers as Record<string, unknown> | undefined;
    expect(offer?.['@type']).toBe('Offer');
    expect(offer?.price).toBe('0');
    expect(offer?.priceCurrency).toBe('INR');
    expect((appNode?.publisher as Record<string, unknown> | undefined)?.['@id']).toBe(
      `${BASE_ID}organization`,
    );
    expect((appNode?.creator as Record<string, unknown> | undefined)?.['@id']).toBe(
      `${BASE_ID}digital-flumbra`,
    );
    expect((appNode?.maintainer as Record<string, unknown> | undefined)?.['@id']).toBe(
      `${BASE_ID}digital-flumbra`,
    );
    expect((appNode?.copyrightHolder as Record<string, unknown> | undefined)?.['@id']).toBe(
      `${BASE_ID}digital-flumbra`,
    );
    expect(appNode?.copyrightYear).toBe(2026);

    // 2. Organization (Product Brand)
    const orgNode = graph.find((n) => n['@id'] === `${BASE_ID}organization`);
    expect(orgNode, 'Missing Organization node').toBeDefined();
    expect(orgNode?.knowsLanguage).toEqual(['te', 'en']);
    expect((orgNode?.logo as Record<string, unknown> | undefined)?.url).toBe(
      `${CANONICAL_URL}icons/icon-512.png`,
    );
    expect((orgNode?.parentOrganization as Record<string, unknown> | undefined)?.['@id']).toBe(
      `${BASE_ID}digital-flumbra`,
    );

    // 2b. Organization (Legal Owner / Maintainer: Digital Flumbra)
    const ownerNode = graph.find((n) => n['@id'] === `${BASE_ID}digital-flumbra`);
    expect(ownerNode, 'Missing Digital Flumbra Organization node').toBeDefined();
    expect(ownerNode?.name).toBe('Digital Flumbra');
    expect(ownerNode?.url).toBe('https://digitalflumbra.netlify.app/');
    expect(ownerNode?.foundingDate).toBe('2026-07-11');
    expect(ownerNode?.email).toBe('digitalflumbra@gmail.com');
    expect(ownerNode?.telephone).toBe('+91 62815 42107');
    expect((ownerNode?.address as Record<string, unknown> | undefined)?.addressLocality).toBe(
      'Kakinada',
    );
    const sameAs = ownerNode?.sameAs as string[] | undefined;
    expect(sameAs).toContain('https://www.instagram.com/digital_flumbra');
    expect(sameAs).toContain('https://youtube.com/@DigitalFlumbra');
    expect(sameAs).toContain('https://www.linkedin.com/company/digital-flumbra');
    expect(sameAs).toContain('https://x.com/digitalflumbra');
    expect(sameAs).toContain('https://www.facebook.com/messages/t/61591630150224/');

    // 3. WebSite
    const websiteNode = graph.find((n) => hasType(n, 'WebSite'));
    expect(websiteNode, 'Missing WebSite node').toBeDefined();
    expect(websiteNode?.['@id']).toBe(`${BASE_ID}website`);
    expect(websiteNode?.url).toBe(CANONICAL_URL);
    expect(websiteNode?.inLanguage).toEqual(['te-IN', 'en-IN']);
    expect((websiteNode?.publisher as Record<string, unknown> | undefined)?.['@id']).toBe(
      `${BASE_ID}organization`,
    );

    // 4. HowTo
    const howToNode = graph.find((n) => hasType(n, 'HowTo'));
    expect(howToNode, 'Missing HowTo node').toBeDefined();
    expect(howToNode?.['@id']).toBe(`${BASE_ID}howto`);
    expect(howToNode?.totalTime).toBe('PT1M');
    const steps = howToNode?.step as JsonLdNode[] | undefined;
    expect(Array.isArray(steps)).toBe(true);
    expect(steps).toHaveLength(3);
    expect(steps?.map((s) => s.position)).toEqual([1, 2, 3]);

    // 5. FAQPage
    const faqNode = graph.find((n) => hasType(n, 'FAQPage'));
    expect(faqNode, 'Missing FAQPage node').toBeDefined();
    expect(faqNode?.['@id']).toBe(`${BASE_ID}faq`);
    const questions = faqNode?.mainEntity as JsonLdNode[] | undefined;
    expect(Array.isArray(questions)).toBe(true);
    expect(questions).toHaveLength(7);
    for (const q of questions ?? []) {
      expect(q['@type']).toBe('Question');
      expect(typeof q.name).toBe('string');
      const ans = q.acceptedAnswer as JsonLdNode | undefined;
      expect(ans?.['@type']).toBe('Answer');
      expect(typeof ans?.text).toBe('string');
      expect((ans?.text as string).length).toBeGreaterThan(30);
    }

    // 6. ItemList (9 Templates)
    const listNode = graph.find((n) => hasType(n, 'ItemList'));
    expect(listNode, 'Missing ItemList node').toBeDefined();
    expect(listNode?.['@id']).toBe(`${BASE_ID}templates`);
    expect(listNode?.numberOfItems).toBe(9);
    const items = listNode?.itemListElement as JsonLdNode[] | undefined;
    expect(items).toHaveLength(9);
    TEMPLATE_LIST.forEach((tpl, idx) => {
      const item = items?.[idx];
      expect(item?.['@type']).toBe('ListItem');
      expect(item?.position).toBe(idx + 1);
      expect(String(item?.name)).toContain(tpl.nameTe);
      expect(String(item?.name)).toContain(tpl.nameEn);
    });
  });

  it('populates <div id="root"> with semantic crawlable pre-hydration HTML, 9 templates, FAQs, and <noscript>', async () => {
    const html = await readRepoText('index.html');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const root = doc.getElementById('root');

    expect(root).not.toBeNull();
    const h1 = root?.querySelector('h1');
    expect(h1?.textContent?.trim()).toBe(
      'తెలుగు చర్చి పోస్టర్ స్టూడియో | Telugu Church Poster Studio',
    );

    const rootText = root?.textContent ?? '';
    for (const tpl of TEMPLATE_LIST) {
      expect(rootText, `Missing pre-hydration template ${tpl.nameEn}`).toContain(tpl.nameTe);
      expect(rootText, `Missing pre-hydration template ${tpl.nameEn}`).toContain(tpl.nameEn);
    }

    expect(rootText).toContain('1080×1920');
    expect(rootText).toContain('66-book IRV Telugu');
    expect(rootText).toContain('zero watermarks');
    expect(rootText).toContain('dignified-slate');
    expect(rootText).toContain('A/B Comparison Studio');
    expect(root?.querySelectorAll('details')).toHaveLength(7);
    expect(root?.querySelector('noscript')).not.toBeNull();
    const ssrFooter = root?.querySelector('footer');
    expect(ssrFooter).not.toBeNull();
    expect(ssrFooter?.textContent).toContain('Digital Flumbra');
    expect(ssrFooter?.textContent).toContain('digitalflumbra@gmail.com');
    expect(ssrFooter?.textContent).toContain('© 2026 Digital Flumbra. All rights reserved.');
    expect(doc.querySelector('script[type="module"][src="/src/main.tsx"]')).not.toBeNull();
  });
});
