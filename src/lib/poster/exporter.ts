import type { ExportArtifact, PosterConfig } from '../../types/poster';
import { getExportFormat } from './formats';
import { renderPosterToCanvas } from './renderer';

export const MAX_WHATSAPP_JPEG_BYTES = 1024 * 1024; // 1,048,576 bytes (1 MB)
export const JPEG_QUALITY_STEPS = [0.82, 0.75, 0.68] as const;

export interface ExportPosterOptions {
  canvas?: HTMLCanvasElement;
  skipFontLoad?: boolean;
}

/**
 * Computes a deterministic signature for all visual properties of a PosterConfig.
 * Used for pre-rendered export cache invalidation (ignores volatile updatedAt/id/preview guide state).
 */
export function getPosterConfigSignature(config: PosterConfig): string {
  const canonical = JSON.stringify({
    templateId: config.templateId,
    formatId: config.formatId,
    themeId: config.themeId,
    fontPairId: config.fontPairId,
    imageType: config.imageType,
    showFooterCredit: config.showFooterCredit,
    footerCreditText: config.showFooterCredit ? config.footerCreditText : '',
    customBackgroundDataUrl: config.customBackgroundDataUrl ?? '',
    customBackgroundAttribution: config.customBackgroundAttribution ?? '',
    visualEffects: config.visualEffects ?? null,
    fields: config.fields,
  });

  // Dual FNV-1a 32-bit hash for compact, collision-resistant deterministic cache keys
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < canonical.length; i += 1) {
    const code = canonical.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }

  return `${config.templateId}:${config.formatId}:${config.imageType}:${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}:${canonical.length}`;
}

function dataUrlToBlob(dataUrl: string, fallbackMime: string): Blob {
  const parts = dataUrl.split(',');
  if (parts.length < 2) {
    throw new Error('Invalid canvas data URL returned during poster export.');
  }
  const header = parts[0];
  const base64 = parts[1];
  const mimeMatch = /data:([^;]+);base64/i.exec(header);
  const mimeType = mimeMatch?.[1] || fallbackMime;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/jpeg',
  quality?: number,
): Promise<Blob> {
  if (typeof canvas.toBlob === 'function') {
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), mimeType, quality);
    });
    if (blob) {
      return blob;
    }
  }

  if (typeof canvas.toDataURL === 'function') {
    const dataUrl = canvas.toDataURL(mimeType, quality);
    if (dataUrl && dataUrl.startsWith('data:')) {
      return dataUrlToBlob(dataUrl, mimeType);
    }
  }

  throw new Error(`Failed to encode poster canvas as ${mimeType}.`);
}

export function buildPosterFilename(config: PosterConfig): string {
  const ext = config.imageType === 'jpeg' ? 'jpg' : 'png';
  return `telugu-church-${config.templateId}-${config.formatId}.${ext}`;
}

/**
 * Renders a PosterConfig onto an offscreen canvas at full export resolution (no safe-zone guides)
 * and produces a pre-rendered Blob, File, and objectUrl ready for one-tap WhatsApp sharing.
 * JPEG exports automatically step down quality (0.82 -> 0.75 -> 0.68) to stay <= 1 MB.
 */
export async function renderPosterArtifact(
  config: PosterConfig,
  options?: ExportPosterOptions,
): Promise<ExportArtifact> {
  const format = getExportFormat(config.formatId);
  const canvas = options?.canvas ?? document.createElement('canvas');

  await renderPosterToCanvas(canvas, config, {
    skipFontLoad: options?.skipFontLoad,
    previewMode: false,
  });

  const mimeType: 'image/png' | 'image/jpeg' =
    config.imageType === 'jpeg' ? 'image/jpeg' : 'image/png';

  let blob: Blob;
  let qualityUsed: number | undefined;

  if (mimeType === 'image/jpeg') {
    let selectedBlob: Blob | null = null;
    let selectedQuality: number = JPEG_QUALITY_STEPS[0];

    for (const quality of JPEG_QUALITY_STEPS) {
      const candidate = await canvasToBlob(canvas, mimeType, quality);
      selectedBlob = candidate;
      selectedQuality = quality;
      if (candidate.size <= MAX_WHATSAPP_JPEG_BYTES) {
        break;
      }
    }

    if (!selectedBlob) {
      throw new Error('Failed to encode JPEG poster artifact.');
    }
    blob = selectedBlob;
    qualityUsed = selectedQuality;
  } else {
    blob = await canvasToBlob(canvas, mimeType);
  }

  const renderedAt = Date.now();
  const filename = buildPosterFilename(config);
  const file = new File([blob], filename, {
    type: mimeType,
    lastModified: renderedAt,
  });
  const objectUrl = URL.createObjectURL(blob);

  return {
    blob,
    file,
    objectUrl,
    width: format.width,
    height: format.height,
    mimeType,
    byteSize: blob.size,
    qualityUsed,
    renderedAt,
    signature: getPosterConfigSignature(config),
  };
}
