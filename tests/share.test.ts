import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ExportArtifact } from '../src/types/poster';
import {
  canSharePosterFiles,
  detectInAppWebView,
  sharePosterArtifact,
  triggerFileDownload,
} from '../src/lib/share';

function makeExportArtifact(
  filename = 'sunday-worship.png',
  mimeType: 'image/png' | 'image/jpeg' = 'image/png',
): ExportArtifact {
  const blob = new Blob(['poster-image-bytes'], { type: mimeType });
  const file = new File([blob], filename, { type: mimeType });
  return {
    blob,
    file,
    objectUrl: 'blob:artifact-preview',
    width: 1080,
    height: 1920,
    mimeType,
    byteSize: blob.size,
    renderedAt: 1700000000000,
    signature: 'sig-1',
  };
}

function setUserAgent(ua: string): void {
  Object.defineProperty(window.navigator, 'userAgent', {
    value: ua,
    configurable: true,
  });
}

function setShareApis(options: {
  canShare?: (data?: ShareData) => boolean;
  share?: (data?: ShareData) => Promise<void>;
}): void {
  Object.defineProperty(window.navigator, 'canShare', {
    value: options.canShare,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window.navigator, 'share', {
    value: options.share,
    configurable: true,
    writable: true,
  });
}

describe('detectInAppWebView', () => {
  it('detects WhatsApp Android WebView, Facebook, Instagram, Telegram, Line, and generic Android WebView', () => {
    const whatsappUa =
      'Mozilla/5.0 (Linux; Android 12; Redmi Note 11; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.3.76';
    expect(detectInAppWebView(whatsappUa)).toEqual({
      isInAppWebView: true,
      hostApp: 'WhatsApp',
      isFirefox: false,
      supportsFileShareLikely: false,
    });

    const fbUa =
      'Mozilla/5.0 (Linux; Android 13; Pixel 6; wv) AppleWebKit/537.36 [FBAN/FB4A;FBAV/450.0.0.40.109;]';
    expect(detectInAppWebView(fbUa)).toEqual({
      isInAppWebView: true,
      hostApp: 'Facebook',
      isFirefox: false,
      supportsFileShareLikely: false,
    });

    const instaUa =
      'Mozilla/5.0 (Linux; Android 13; SM-G991B; wv) AppleWebKit/537.36 Instagram 317.0.0.34.109 Android';
    expect(detectInAppWebView(instaUa)).toEqual({
      isInAppWebView: true,
      hostApp: 'Instagram',
      isFirefox: false,
      supportsFileShareLikely: false,
    });

    const telegramUa =
      'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Telegram-Android/10.9.1';
    expect(detectInAppWebView(telegramUa)).toEqual({
      isInAppWebView: true,
      hostApp: 'Telegram',
      isFirefox: false,
      supportsFileShareLikely: false,
    });

    const lineUa =
      'Mozilla/5.0 (Linux; Android 13; Pixel 7; wv) AppleWebKit/537.36 Line/14.1.0';
    expect(detectInAppWebView(lineUa)).toEqual({
      isInAppWebView: true,
      hostApp: 'Line',
      isFirefox: false,
      supportsFileShareLikely: false,
    });

    const genericWvUa =
      'Mozilla/5.0 (Linux; Android 11; SM-A125F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/110.0.0.0 Mobile Safari/537.36';
    expect(detectInAppWebView(genericWvUa)).toEqual({
      isInAppWebView: true,
      hostApp: 'Android WebView',
      isFirefox: false,
      supportsFileShareLikely: false,
    });
  });

  it('recognizes Chrome Android as likely supporting file share and Firefox Android as unsupported', () => {
    const chromeAndroidUa =
      'Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36';
    expect(detectInAppWebView(chromeAndroidUa)).toEqual({
      isInAppWebView: false,
      hostApp: null,
      isFirefox: false,
      supportsFileShareLikely: true,
    });

    const firefoxAndroidUa =
      'Mozilla/5.0 (Android 13; Mobile; rv:124.0) Gecko/124.0 Firefox/124.0';
    expect(detectInAppWebView(firefoxAndroidUa)).toEqual({
      isInAppWebView: false,
      hostApp: null,
      isFirefox: true,
      supportsFileShareLikely: false,
    });

    // Does not false-positive "Line/" on "Online" or "Linux"
    const linuxChromeUa =
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Online/1.0 Chrome/122.0.0.0 Safari/537.36';
    expect(detectInAppWebView(linuxChromeUa).isInAppWebView).toBe(false);
  });
});

describe('canSharePosterFiles & triggerFileDownload', () => {
  const originalUa = window.navigator.userAgent;

  afterEach(() => {
    vi.restoreAllMocks();
    setUserAgent(originalUa);
    setShareApis({ canShare: undefined, share: undefined });
  });

  it('safely checks navigator.canShare({ files }) without throwing', () => {
    setShareApis({ canShare: undefined });
    expect(canSharePosterFiles()).toBe(false);

    setShareApis({
      canShare: () => {
        throw new TypeError('Unsupported ShareData');
      },
    });
    expect(canSharePosterFiles()).toBe(false);

    const sampleFile = new File(['abc'], 'test.png', { type: 'image/png' });
    const canShareSpy = vi.fn(() => true);
    setShareApis({ canShare: canShareSpy });

    expect(canSharePosterFiles(sampleFile)).toBe(true);
    expect(canShareSpy).toHaveBeenCalledWith({ files: [sampleFile] });
  });

  it('triggers anchor download cleanly and revokes object URL', () => {
    const createSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:download-test');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL');

    const originalCreateElement = document.createElement.bind(document);
    const createdAnchors: HTMLAnchorElement[] = [];
    const clickSpy = vi.fn();

    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === 'a') {
        const anchor = el as HTMLAnchorElement;
        anchor.click = clickSpy;
        createdAnchors.push(anchor);
      }
      return el;
    });

    const blob = new Blob(['data'], { type: 'image/png' });
    triggerFileDownload(blob, 'flyer.png');

    expect(createSpy).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    const anchor = createdAnchors[0];
    expect(anchor).toBeDefined();
    expect(anchor?.download).toBe('flyer.png');
    expect(anchor?.href).toContain('blob:download-test');
    expect(anchor ? document.body.contains(anchor) : false).toBe(false);
    expect(revokeSpy).toHaveBeenCalledWith('blob:download-test');
  });
});

describe('sharePosterArtifact', () => {
  const originalUa = window.navigator.userAgent;

  afterEach(() => {
    vi.restoreAllMocks();
    setUserAgent(originalUa);
    setShareApis({ canShare: undefined, share: undefined });
  });

  it('calls navigator.share synchronously with pre-rendered File and returns shared status', async () => {
    setUserAgent(
      'Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36',
    );
    const artifact = makeExportArtifact('grace-sunday.png');
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL');

    let shareInvokedBeforeAwait = false;
    const shareMock = vi.fn<(data?: ShareData) => Promise<void>>(
      async () => undefined,
    );
    setShareApis({
      canShare: () => true,
      share: (data) => {
        shareInvokedBeforeAwait = true;
        return shareMock(data);
      },
    });

    const sharePromise = sharePosterArtifact(artifact, 'Sunday Worship');
    // Crucial: navigator.share must have been invoked synchronously before any microtask
    // so Chromium's ~5s user-activation window is never lost.
    expect(shareInvokedBeforeAwait).toBe(true);

    const result = await sharePromise;
    expect(shareMock).toHaveBeenCalledWith({
      files: [artifact.file],
      title: 'Sunday Worship',
    });
    expect(result.status).toBe('shared');
    expect(createUrlSpy).not.toHaveBeenCalled();
  });

  it('treats AbortError as cancelled without triggering a download', async () => {
    setUserAgent(
      'Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36',
    );
    const artifact = makeExportArtifact();
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL');

    setShareApis({
      canShare: () => true,
      share: vi.fn().mockRejectedValue(new DOMException('User cancelled', 'AbortError')),
    });

    const result = await sharePosterArtifact(artifact, 'Sunday Worship');
    expect(result.status).toBe('cancelled');
    expect(createUrlSpy).not.toHaveBeenCalled();
  });

  it('falls back to download on non-AbortError share failure or unsupported browsers', async () => {
    setUserAgent(
      'Mozilla/5.0 (Android 13; Mobile; rv:124.0) Gecko/124.0 Firefox/124.0',
    );
    const artifact = makeExportArtifact('fasting.jpg', 'image/jpeg');
    const createUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:fallback-1');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL');
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    setShareApis({ canShare: () => false, share: undefined });
    const unsupportedResult = await sharePosterArtifact(
      artifact,
      'Fasting Prayer',
    );
    expect(unsupportedResult.status).toBe('downloaded-unsupported');
    expect(createUrlSpy).toHaveBeenCalledWith(artifact.blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:fallback-1');

    // Also test non-AbortError rejection on Chrome Android
    setUserAgent(
      'Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36',
    );
    setShareApis({
      canShare: () => true,
      share: vi
        .fn()
        .mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError')),
    });

    const errorFallbackResult = await sharePosterArtifact(
      artifact,
      'Fasting Prayer',
    );
    expect(errorFallbackResult.status).toBe('downloaded-unsupported');
    expect(createUrlSpy).toHaveBeenCalledTimes(2);
    expect(clickSpy).toHaveBeenCalledTimes(2);
  });

  it('downloads and returns downloaded-webview when opened inside WhatsApp in-app WebView', async () => {
    setUserAgent(
      'Mozilla/5.0 (Linux; Android 12; Redmi Note 11; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.3.76',
    );
    const artifact = makeExportArtifact('revival.png');
    const createUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:webview-dl');
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const shareMock = vi.fn(async () => undefined);
    setShareApis({ canShare: () => true, share: shareMock });

    const result = await sharePosterArtifact(artifact, 'Revival Meetings');

    expect(result.status).toBe('downloaded-webview');
    expect(result.message).toMatch(/WhatsApp/i);
    expect(result.message).toMatch(/Chrome/i);
    expect(shareMock).not.toHaveBeenCalled();
    expect(createUrlSpy).toHaveBeenCalledWith(artifact.blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });
});
