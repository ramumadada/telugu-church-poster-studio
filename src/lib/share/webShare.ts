import type { ExportArtifact } from '../../types/poster';

export interface InAppWebViewInfo {
  isInAppWebView: boolean;
  hostApp: string | null;
  isFirefox: boolean;
  supportsFileShareLikely: boolean;
}

export type SharePosterStatus =
  | 'shared'
  | 'cancelled'
  | 'downloaded-webview'
  | 'downloaded-unsupported';

export interface SharePosterResult {
  status: SharePosterStatus;
  message: string;
}

function detectHostWebViewApp(userAgent: string): string | null {
  if (/WhatsApp/i.test(userAgent)) {
    return 'WhatsApp';
  }
  if (/\b(?:FBAN|FBAV|FB_IAB)\b|FBAN\/|FBAV\//i.test(userAgent)) {
    return 'Facebook';
  }
  if (/Instagram/i.test(userAgent)) {
    return 'Instagram';
  }
  if (/Telegram/i.test(userAgent)) {
    return 'Telegram';
  }
  if (/\bLine(?:\/|\s+\d)/i.test(userAgent)) {
    return 'Line';
  }
  if (/\([^)]*;\s*wv\b[^)]*\)/i.test(userAgent) || /;\s*wv[);]/i.test(userAgent)) {
    return 'Android WebView';
  }
  return null;
}

/**
 * Inspects a User-Agent string to detect Android System WebView (`; wv)`),
 * social in-app browsers (WhatsApp, Facebook, Instagram, Line, Telegram),
 * and Firefox browsers where Web Share Level 2 file sharing is typically unsupported.
 */
export function detectInAppWebView(userAgent?: string): InAppWebViewInfo {
  const ua =
    userAgent !== undefined
      ? userAgent
      : typeof navigator !== 'undefined'
        ? navigator.userAgent
        : '';

  const isFirefox = /Firefox\/|FxiOS\//i.test(ua);
  const hostApp = detectHostWebViewApp(ua);
  const isInAppWebView = hostApp !== null;
  const supportsFileShareLikely =
    Boolean(ua.trim()) && !isInAppWebView && !isFirefox;

  return {
    isInAppWebView,
    hostApp,
    isFirefox,
    supportsFileShareLikely,
  };
}

/**
 * Safely probes whether `navigator.canShare({ files: [...] })` supports image file sharing.
 */
export function canSharePosterFiles(sampleFile?: File): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') {
    return false;
  }

  let fileToCheck = sampleFile;
  if (!fileToCheck) {
    if (typeof File !== 'function') {
      return false;
    }
    fileToCheck = new File([''], 'poster.png', { type: 'image/png' });
  }

  try {
    return Boolean(navigator.canShare({ files: [fileToCheck] }));
  } catch {
    return false;
  }
}

/**
 * Triggers a clean browser download for a Blob and revokes the temporary object URL.
 */
export function triggerFileDownload(blob: Blob, filename: string): void {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return;
  }

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';

  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    if (anchor.parentNode) {
      anchor.parentNode.removeChild(anchor);
    }
    if (typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

function isAbortError(error: unknown): boolean {
  if (error instanceof Error && error.name === 'AbortError') {
    return true;
  }
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

/**
 * Shares a pre-rendered ExportArtifact immediately via Web Share Level 2 so Chromium's
 * user-activation window never expires. Falls back to file download on in-app WebViews
 * or unsupported browsers; treats AbortError cleanly as a user cancellation.
 */
export async function sharePosterArtifact(
  artifact: ExportArtifact,
  shareTitle: string,
): Promise<SharePosterResult> {
  const filename =
    artifact.file?.name ||
    `church-poster.${artifact.mimeType === 'image/png' ? 'png' : 'jpg'}`;
  const webView = detectInAppWebView();

  if (webView.isInAppWebView) {
    triggerFileDownload(artifact.blob, filename);
    return {
      status: 'downloaded-webview',
      message: `Poster downloaded. ${webView.hostApp ?? 'This in-app browser'} does not support 1-tap sharing — open in Chrome for 1-Tap Share.`,
    };
  }

  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    !canSharePosterFiles(artifact.file)
  ) {
    triggerFileDownload(artifact.blob, filename);
    return {
      status: 'downloaded-unsupported',
      message: webView.isFirefox
        ? 'Poster downloaded. Direct file sharing is limited in Firefox — open in Chrome or attach from Gallery in WhatsApp.'
        : 'Poster downloaded to your device. Attach it from your Gallery in WhatsApp.',
    };
  }

  try {
    await navigator.share({
      files: [artifact.file],
      title: shareTitle,
    });
    return {
      status: 'shared',
      message: 'Poster shared successfully.',
    };
  } catch (error: unknown) {
    if (isAbortError(error)) {
      return {
        status: 'cancelled',
        message: 'Share cancelled.',
      };
    }

    triggerFileDownload(artifact.blob, filename);
    return {
      status: 'downloaded-unsupported',
      message:
        'Direct share was unavailable, so the poster image was downloaded instead.',
    };
  }
}
