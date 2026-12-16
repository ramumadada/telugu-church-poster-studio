import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FREE_BACKGROUND_COMPRESSION_OPTIONS,
  FREE_BG_QUERY_PRESETS,
  OFFLINE_SCENIC_BACKDROPS,
  clearFreeBackgroundCache,
  fetchPicsumScenicList,
  getFreeBackgroundCacheSize,
  getOfflineBackdropById,
  getRecommendedBackdropsForTemplate,
  importFreeBackgroundAsDataUrl,
  inferBackgroundCategory,
  searchFreeBackgrounds,
  searchWikimediaBackgrounds,
  stripHtmlTags,
} from '../src/lib/backgrounds';
import type { FreeBackgroundItem, TemplateId } from '../src/types/poster';

function makeJsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => data,
  } as unknown as Response;
}

function makeBlobResponse(
  blob: Blob,
  status = 200,
  contentType = blob.type || 'image/jpeg',
): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': contentType }),
    blob: async () => blob,
  } as unknown as Response;
}

describe('offlineBackdrops (100% offline SVG scenic pack)', () => {
  it('provides all 8 distinct atmospheric SVG backdrops with zero external URLs', () => {
    const expectedIds = [
      'scenic-golden-dawn',
      'scenic-starry-vigil',
      'scenic-candle-bokeh',
      'scenic-mountain-peace',
      'scenic-stained-light',
      'scenic-festive-floral',
      'scenic-peaceful-sky',
      'scenic-quiet-silver',
    ];

    expect(OFFLINE_SCENIC_BACKDROPS).toHaveLength(8);
    expect(OFFLINE_SCENIC_BACKDROPS.map((b) => b.id)).toEqual(expectedIds);

    const parser = new DOMParser();

    for (const item of OFFLINE_SCENIC_BACKDROPS) {
      expect(item.provider).toBe('offline-scenic');
      expect(item.titleEn.trim().length).toBeGreaterThan(3);
      expect(item.titleTe).toMatch(/[\u0C00-\u0C7F]/);
      expect(item.attribution).toBeTruthy();
      expect(item.license).toBeTruthy();

      expect(item.previewUrl).toBe(item.fullUrl);
      expect(item.fullUrl.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(
        true,
      );

      const rawSvg = decodeURIComponent(
        item.fullUrl.slice('data:image/svg+xml;charset=utf-8,'.length),
      );

      // Zero external network references or unsafe SVG constructs (ignoring standard XML namespace URI)
      const svgWithoutXmlns = rawSvg.replace(
        'xmlns="http://www.w3.org/2000/svg"',
        '',
      );
      expect(svgWithoutXmlns).not.toMatch(/https?:\/\//i);
      expect(rawSvg).not.toMatch(/xlink:href\s*=\s*["']\s*(?:https?:|\/\/)/i);
      expect(rawSvg).not.toMatch(/<image\b/i);
      expect(rawSvg).not.toMatch(/<script\b/i);
      expect(rawSvg).not.toMatch(/<foreignObject\b/i);
      expect(rawSvg).not.toMatch(/@import/i);

      const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
      const parserError = doc.querySelector('parsererror');
      expect(parserError).toBeNull();

      const svgEl = doc.documentElement;
      expect(svgEl.tagName.toLowerCase()).toBe('svg');
      expect(svgEl.getAttribute('xmlns')).toBe('http://www.w3.org/2000/svg');
      expect(Number(svgEl.getAttribute('width'))).toBeGreaterThanOrEqual(1080);
      expect(Number(svgEl.getAttribute('height'))).toBeGreaterThanOrEqual(1080);
      expect(svgEl.querySelector('defs')).not.toBeNull();
    }
  });

  it('orders recommended backdrops by template category without mutating the source array', () => {
    const snapshotIds = OFFLINE_SCENIC_BACKDROPS.map((item) => item.id);

    const nightVigil = getRecommendedBackdropsForTemplate('all-night-prayer');
    expect(nightVigil).toHaveLength(8);
    expect(nightVigil[0]?.id).toBe('scenic-starry-vigil');
    expect(nightVigil[0]?.category).toBe('night');
    expect(nightVigil[1]?.category).toBe('sanctuary');

    const memorial = getRecommendedBackdropsForTemplate('condolence-memorial');
    expect(memorial[0]?.id).toBe('scenic-quiet-silver');
    expect(memorial[0]?.category).toBe('memorial');

    const birthday = getRecommendedBackdropsForTemplate('birthday-blessing');
    expect(birthday[0]?.id).toBe('scenic-festive-floral');
    expect(birthday[0]?.category).toBe('celebration');

    const houseDedication =
      getRecommendedBackdropsForTemplate('house-dedication');
    expect(houseDedication[0]?.id).toBe('scenic-festive-floral');

    const sunday = getRecommendedBackdropsForTemplate('sunday-worship');
    expect(sunday[0]?.category).toBe('sanctuary');

    const allTemplates: TemplateId[] = [
      'sunday-worship',
      'fasting-prayer',
      'all-night-prayer',
      'house-dedication',
      'revival-gospel',
      'vbs-announcement',
      'birthday-blessing',
      'condolence-memorial',
      'sermon-takeaway',
    ];
    for (const templateId of allTemplates) {
      expect(getRecommendedBackdropsForTemplate(templateId)).toHaveLength(8);
    }

    expect(getRecommendedBackdropsForTemplate(undefined)).toEqual(
      OFFLINE_SCENIC_BACKDROPS,
    );
    expect(OFFLINE_SCENIC_BACKDROPS.map((item) => item.id)).toEqual(snapshotIds);

    expect(getOfflineBackdropById('scenic-golden-dawn')?.category).toBe(
      'sunrise',
    );
    expect(getOfflineBackdropById('non-existent')).toBeUndefined();
  });
});

describe('backgroundApi (Wikimedia Commons, Lorem Picsum & CORS import)', () => {
  beforeEach(() => {
    clearFreeBackgroundCache();
  });

  afterEach(() => {
    clearFreeBackgroundCache();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('exports curated bilingual query presets and cleans HTML tags safely', () => {
    expect(FREE_BG_QUERY_PRESETS.length).toBeGreaterThanOrEqual(6);
    for (const preset of FREE_BG_QUERY_PRESETS) {
      expect(preset.query.trim().length).toBeGreaterThan(0);
      expect(preset.labelEn.trim().length).toBeGreaterThan(0);
      expect(preset.labelTe).toMatch(/[\u0C00-\u0C7F]/);
    }

    expect(
      stripHtmlTags(
        '<a href="//commons.wikimedia.org/wiki/User:Grace" title="User:Grace">Grace &amp; Peace</a> <span>Studio</span>',
      ),
    ).toBe('Grace & Peace Studio');
    expect(
      stripHtmlTags(
        '&lt;script&gt;alert(1)&lt;/script&gt;<b>Ravi Kumar</b>',
      ),
    ).toBe('Ravi Kumar');
    expect(
      stripHtmlTags('<script>evil()</script><div class="fn">John Doe</div>'),
    ).toBe('John Doe');

    expect(inferBackgroundCategory('Sunrise Clouds')).toBe('sunrise');
    expect(inferBackgroundCategory('Night Sky Stars')).toBe('night');
    expect(inferBackgroundCategory('Candlelight Sanctuary')).toBe('sanctuary');
    expect(inferBackgroundCategory('White Lilies')).toBe('memorial');
    expect(inferBackgroundCategory('Mountain Mist')).toBe('nature');
  });

  it('parses Wikimedia Commons JSON, strips Artist HTML, and filters out SVG & small files', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      makeJsonResponse({
        query: {
          pages: {
            '10': {
              pageid: 10,
              index: 2,
              title: 'File:Golden_Dawn_Clouds.png',
              imageinfo: [
                {
                  width: 1400,
                  height: 900,
                  mime: 'image/png',
                  url: 'https://upload.wikimedia.org/wikipedia/commons/1/10/Golden_Dawn_Clouds.png',
                  thumburl:
                    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Golden_Dawn_Clouds.png/1280px-Golden_Dawn_Clouds.png',
                  extmetadata: {
                    Artist: {
                      value:
                        '<div class="fn"><a href="https://commons.wikimedia.org/wiki/User:Prakash">Prakash &amp; Sons</a></div>',
                    },
                    LicenseShortName: { value: 'CC BY 4.0' },
                    ObjectName: { value: '<b>Golden Dawn Clouds</b>' },
                  },
                },
              ],
            },
            '11': {
              pageid: 11,
              index: 1,
              title: 'File:Sanctuary_Candle_Glow.jpg',
              imageinfo: [
                {
                  width: 800,
                  height: 1200,
                  mime: 'image/jpeg',
                  url: 'https://upload.wikimedia.org/wikipedia/commons/2/11/Sanctuary_Candle_Glow.jpg',
                  extmetadata: {
                    Artist: { value: '<span>Maria Jose</span>' },
                    LicenseShortName: { value: 'CC0' },
                  },
                },
              ],
            },
            '12': {
              pageid: 12,
              index: 3,
              title: 'File:Vector_Sun.svg',
              imageinfo: [
                {
                  width: 2000,
                  height: 2000,
                  mime: 'image/svg+xml',
                  url: 'https://upload.wikimedia.org/wikipedia/commons/3/12/Vector_Sun.svg',
                },
              ],
            },
            '13': {
              pageid: 13,
              index: 4,
              title: 'File:Tiny_Icon.jpg',
              imageinfo: [
                {
                  width: 480,
                  height: 360,
                  mime: 'image/jpeg',
                  url: 'https://upload.wikimedia.org/wikipedia/commons/4/13/Tiny_Icon.jpg',
                },
              ],
            },
            '14': {
              pageid: 14,
              index: 5,
              title: 'File:HighRes_Archive.tiff',
              imageinfo: [
                {
                  width: 3000,
                  height: 2000,
                  mime: 'image/tiff',
                  url: 'https://upload.wikimedia.org/wikipedia/commons/5/14/HighRes_Archive.tiff',
                },
              ],
            },
            '15': {
              pageid: 15,
              index: 6,
              title: 'File:Morning_Valley.webp',
              imageinfo: [
                {
                  width: 600,
                  height: 900,
                  mime: 'image/webp',
                  url: 'https://upload.wikimedia.org/wikipedia/commons/6/15/Morning_Valley.webp',
                  extmetadata: {
                    LicenseShortName: { value: 'Public domain' },
                  },
                },
              ],
            },
          },
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const items = await searchWikimediaBackgrounds('  sunrise   clouds ', {
      limit: 10,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requestedUrl = String(fetchMock.mock.calls[0]?.[0]);
    expect(requestedUrl).toContain('https://commons.wikimedia.org/w/api.php?');
    expect(requestedUrl).toContain('gsrsearch=filetype:bitmap+sunrise%20clouds');
    expect(requestedUrl).toContain('gsrnamespace=6');
    expect(requestedUrl).toContain('gsrlimit=10');
    expect(requestedUrl).toContain('iiurlwidth=1280');
    expect(requestedUrl).toContain('origin=*');

    // Only PNG (1400px), JPEG (800px), and WebP (600px) pass; SVG, 480px JPEG, and TIFF are filtered out
    expect(items).toHaveLength(3);
    // Preserves Wikimedia index order (index 1, 2, 6)
    expect(items.map((item) => item.id)).toEqual([
      'wikimedia-11',
      'wikimedia-10',
      'wikimedia-15',
    ]);

    expect(items[0]).toMatchObject({
      id: 'wikimedia-11',
      provider: 'wikimedia',
      titleEn: 'Sanctuary Candle Glow',
      category: 'sanctuary',
      fullUrl:
        'https://upload.wikimedia.org/wikipedia/commons/2/11/Sanctuary_Candle_Glow.jpg',
      attribution: 'Maria Jose (CC0)',
      license: 'CC0',
    });

    expect(items[1]).toMatchObject({
      id: 'wikimedia-10',
      provider: 'wikimedia',
      titleEn: 'Golden Dawn Clouds',
      category: 'sunrise',
      fullUrl:
        'https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Golden_Dawn_Clouds.png/1280px-Golden_Dawn_Clouds.png',
      attribution: 'Prakash & Sons (CC BY 4.0)',
      license: 'CC BY 4.0',
    });
    expect(items[1]?.attribution).not.toContain('<');
    expect(items[1]?.attribution).not.toContain('>');

    expect(items[2]?.attribution).toBe('Wikimedia Commons (Public domain)');

    // Blank query does not issue network request
    expect(await searchWikimediaBackgrounds('   ')).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('builds Picsum URLs with format-aware dimensions (9:16, 4:5, 1:1) and attribution', async () => {
    const picsumPayload = [
      { id: '101', author: 'Alejandro Escamilla', width: 2621, height: 1747 },
      { id: '204', author: 'Lukas Budimaier', width: 5184, height: 3456 },
    ];

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(makeJsonResponse(picsumPayload))
      .mockResolvedValueOnce(makeJsonResponse(picsumPayload))
      .mockResolvedValueOnce(makeJsonResponse(picsumPayload));
    vi.stubGlobal('fetch', fetchMock);

    const statusItems = await fetchPicsumScenicList({
      page: 2,
      limit: 6,
      formatId: 'whatsapp-status',
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      'https://picsum.photos/v2/list?page=2&limit=6',
    );
    expect(statusItems).toHaveLength(2);
    expect(statusItems[0]).toMatchObject({
      id: 'picsum-101',
      provider: 'picsum',
      previewUrl: 'https://picsum.photos/id/101/360/480',
      fullUrl: 'https://picsum.photos/id/101/1080/1920',
      attribution: 'Photo by Alejandro Escamilla (Lorem Picsum)',
      license: 'Unsplash / Picsum Free',
    });

    const groupItems = await fetchPicsumScenicList({
      formatId: 'whatsapp-group',
    });
    expect(groupItems[0]?.fullUrl).toBe(
      'https://picsum.photos/id/101/1080/1350',
    );
    expect(groupItems[0]?.previewUrl).toBe(
      'https://picsum.photos/id/101/360/480',
    );

    const squareItems = await fetchPicsumScenicList({
      formatId: 'square',
    });
    expect(squareItems[1]?.fullUrl).toBe(
      'https://picsum.photos/id/204/1080/1080',
    );
  });

  it('combines Wikimedia + Picsum when online and falls back gracefully when offline or failing', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('commons.wikimedia.org')) {
        return makeJsonResponse({
          query: {
            pages: {
              '1': {
                pageid: 1,
                index: 1,
                title: 'File:Night_Stars_Hill.jpg',
                imageinfo: [
                  {
                    width: 1600,
                    height: 1200,
                    mime: 'image/jpeg',
                    url: 'https://upload.wikimedia.org/wikipedia/commons/Night_Stars_Hill.jpg',
                    extmetadata: {
                      Artist: { value: 'Samuel' },
                      LicenseShortName: { value: 'CC BY 4.0' },
                    },
                  },
                ],
              },
            },
          },
        });
      }
      if (url.includes('picsum.photos')) {
        return makeJsonResponse([{ id: '42', author: 'Luke' }]);
      }
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const onlineResult = await searchFreeBackgrounds(
      'Night Sky Stars',
      'whatsapp-group',
      { limit: 6 },
    );
    expect(onlineResult.degradedOffline).toBe(false);
    expect(onlineResult.error).toBeUndefined();
    expect(onlineResult.items.some((i) => i.provider === 'wikimedia')).toBe(
      true,
    );
    expect(onlineResult.items.some((i) => i.provider === 'picsum')).toBe(true);
    const picsumItem = onlineResult.items.find((i) => i.provider === 'picsum');
    expect(picsumItem?.fullUrl).toBe('https://picsum.photos/id/42/1080/1350');

    // Partial failure: Wikimedia 500 while Picsum succeeds still serves online Picsum items
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('commons.wikimedia.org')) {
          return makeJsonResponse({ error: 'upstream error' }, 503);
        }
        return makeJsonResponse([{ id: '88', author: 'Paul' }]);
      }),
    );
    const partialResult = await searchFreeBackgrounds('Sunrise', 'square', {
      limit: 6,
    });
    expect(partialResult.degradedOffline).toBe(false);
    expect(partialResult.items).toHaveLength(1);
    expect(partialResult.items[0]?.provider).toBe('picsum');

    // Pre-aborted signal returns [] gracefully without calling fetch
    const abortedController = new AbortController();
    abortedController.abort();
    const abortFetchSpy = vi.fn();
    vi.stubGlobal('fetch', abortFetchSpy);
    await expect(
      searchWikimediaBackgrounds('Sunrise', {
        signal: abortedController.signal,
      }),
    ).resolves.toEqual([]);
    expect(abortFetchSpy).not.toHaveBeenCalled();

    // Individual functions return [] cleanly on network failure
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    );
    await expect(searchWikimediaBackgrounds('Sunrise')).resolves.toEqual([]);
    await expect(fetchPicsumScenicList()).resolves.toEqual([]);

    // Combined search reports degradedOffline: true with matching offline fallback
    const offlineFallback = await searchFreeBackgrounds(
      'Night Sky Stars',
      'whatsapp-status',
    );
    expect(offlineFallback.degradedOffline).toBe(true);
    expect(offlineFallback.error).toMatch(/Failed to fetch/i);
    expect(offlineFallback.items.length).toBe(8);
    expect(offlineFallback.items[0]?.id).toBe('scenic-starry-vigil');

    // Explicit offline navigator skips network fetch completely
    const neverCalledFetch = vi.fn();
    vi.stubGlobal('fetch', neverCalledFetch);
    vi.stubGlobal('navigator', { onLine: false });
    const navigatorOffline = await searchFreeBackgrounds(
      'Candlelight',
      'square',
    );
    expect(neverCalledFetch).not.toHaveBeenCalled();
    expect(navigatorOffline.degradedOffline).toBe(true);
    expect(navigatorOffline.items[0]?.category).toBe('sanctuary');
  });

  it('imports data: URLs immediately and fetches CORS blobs into 1280px JPEG 0.84 with caching', async () => {
    const offlineItem = OFFLINE_SCENIC_BACKDROPS[0]!;
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const immediate = await importFreeBackgroundAsDataUrl(offlineItem);
    expect(immediate).toEqual({
      dataUrl: offlineItem.fullUrl,
      attribution: offlineItem.attribution,
    });
    expect(fetchSpy).not.toHaveBeenCalled();

    // Mock Image + Canvas to test 1280px JPEG 0.84 compression + memory cleanup + Map cache
    const drawImage = vi.fn();
    const fillRect = vi.fn();
    const toDataURL = vi.fn(() => 'data:image/jpeg;base64,CACHED_1280_BG');
    const createdCanvases: HTMLCanvasElement[] = [];

    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(
      (tagName: string) => {
        const el = originalCreateElement(tagName);
        if (tagName.toLowerCase() === 'canvas') {
          const canvas = el as HTMLCanvasElement;
          createdCanvases.push(canvas);
          vi.spyOn(canvas, 'getContext').mockReturnValue({
            drawImage,
            clearRect: vi.fn(),
            fillRect,
            fillStyle: '',
          } as unknown as CanvasRenderingContext2D);
          vi.spyOn(canvas, 'toDataURL').mockImplementation(toDataURL);
        }
        return el;
      },
    );

    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      naturalWidth = 2560;
      naturalHeight = 1920;
      width = 2560;
      height = 1920;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal('Image', MockImage);

    const remoteItem: FreeBackgroundItem = {
      id: 'picsum-77',
      provider: 'picsum',
      titleTe: 'ప్రకృతి దృశ్యం',
      titleEn: 'Misty Forest',
      category: 'nature',
      previewUrl: 'https://picsum.photos/id/77/360/480',
      fullUrl: 'https://picsum.photos/id/77/1080/1920',
      attribution: 'Photo by Elena (Lorem Picsum)',
      license: 'Unsplash / Picsum Free',
    };

    const corsFetchMock = vi.fn(async () =>
      makeBlobResponse(new Blob(['jpeg-bytes'], { type: 'image/jpeg' })),
    );
    vi.stubGlobal('fetch', corsFetchMock);

    const first = await importFreeBackgroundAsDataUrl(remoteItem);
    expect(first).toEqual({
      dataUrl: 'data:image/jpeg;base64,CACHED_1280_BG',
      attribution: 'Photo by Elena (Lorem Picsum)',
    });
    expect(corsFetchMock).toHaveBeenCalledTimes(1);
    expect(corsFetchMock).toHaveBeenCalledWith(
      'https://picsum.photos/id/77/1080/1920',
      expect.objectContaining({ mode: 'cors' }),
    );

    // Verify 1280px cap & JPEG 0.84 compression + canvas heap release
    expect(FREE_BACKGROUND_COMPRESSION_OPTIONS).toEqual({
      maxDimension: 1280,
      mimeType: 'image/jpeg',
      quality: 0.84,
    });
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1280, 960);
    expect(toDataURL).toHaveBeenCalledWith('image/jpeg', 0.84);
    expect(createdCanvases[0]?.width).toBe(0);
    expect(createdCanvases[0]?.height).toBe(0);
    expect(getFreeBackgroundCacheSize()).toBe(1);

    // Re-selecting the same photo returns instantaneously from cache with zero fetch
    const second = await importFreeBackgroundAsDataUrl(remoteItem);
    expect(second).toEqual(first);
    expect(corsFetchMock).toHaveBeenCalledTimes(1);

    // Switching format URL fetches the newly-sized URL instead of colliding in cache
    const squareRemoteItem: FreeBackgroundItem = {
      ...remoteItem,
      fullUrl: 'https://picsum.photos/id/77/1080/1080',
    };
    await importFreeBackgroundAsDataUrl(squareRemoteItem);
    expect(corsFetchMock).toHaveBeenCalledTimes(2);
    expect(getFreeBackgroundCacheSize()).toBe(2);

    // Concurrent calls for the same uncached URL share one in-flight fetch
    clearFreeBackgroundCache();
    expect(getFreeBackgroundCacheSize()).toBe(0);
    const [concA, concB] = await Promise.all([
      importFreeBackgroundAsDataUrl(remoteItem),
      importFreeBackgroundAsDataUrl(remoteItem),
    ]);
    expect(concA).toEqual(concB);
    expect(corsFetchMock).toHaveBeenCalledTimes(3);
  });

  it('falls back to FileReader when Canvas 2D is unavailable and rejects invalid responses', async () => {
    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(
      (tagName: string) => {
        const el = originalCreateElement(tagName);
        if (tagName.toLowerCase() === 'canvas') {
          vi.spyOn(el as HTMLCanvasElement, 'getContext').mockReturnValue(null);
        }
        return el;
      },
    );

    class MockImage {
      onload: (() => void) | null = null;
      naturalWidth = 1080;
      naturalHeight = 1350;
      width = 1080;
      height = 1350;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal('Image', MockImage);

    const pngBlob = new Blob(['png-data'], { type: 'image/png' });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(makeBlobResponse(pngBlob, 200, 'image/png'))
      .mockResolvedValueOnce(makeBlobResponse(new Blob(['not found']), 404))
      .mockResolvedValueOnce(
        makeBlobResponse(
          new Blob(['<html>error</html>'], { type: 'text/html' }),
          200,
          'text/html',
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const validItem: FreeBackgroundItem = {
      id: 'wikimedia-500',
      provider: 'wikimedia',
      titleTe: 'ప్రకృతి దృశ్యం',
      titleEn: 'Sunrise Valley',
      category: 'sunrise',
      previewUrl: 'https://upload.wikimedia.org/sunrise.png',
      fullUrl: 'https://upload.wikimedia.org/sunrise.png',
      attribution: 'Grace Media (CC BY 4.0)',
    };

    const result = await importFreeBackgroundAsDataUrl(validItem);
    expect(result.dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(result.attribution).toBe('Grace Media (CC BY 4.0)');

    await expect(
      importFreeBackgroundAsDataUrl({
        ...validItem,
        id: 'missing-404',
        fullUrl: 'https://upload.wikimedia.org/missing.png',
      }),
    ).rejects.toThrow(/404/);

    await expect(
      importFreeBackgroundAsDataUrl({
        ...validItem,
        id: 'html-response',
        fullUrl: 'https://upload.wikimedia.org/html-error',
      }),
    ).rejects.toThrow(/content-type|MIME/i);
  });
});
