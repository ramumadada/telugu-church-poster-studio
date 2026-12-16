export type CompressibleMimeType = 'image/png' | 'image/jpeg' | 'image/webp';

export interface CompressImageOptions {
  maxDimension: number;
  mimeType?: CompressibleMimeType;
  quality?: number;
}

export const LOGO_COMPRESSION_OPTIONS: CompressImageOptions = {
  maxDimension: 512,
  mimeType: 'image/png',
};

export const PORTRAIT_COMPRESSION_OPTIONS: CompressImageOptions = {
  maxDimension: 960,
  mimeType: 'image/jpeg',
  quality: 0.82,
};

export const BACKGROUND_COMPRESSION_OPTIONS: CompressImageOptions = {
  maxDimension: 960,
  mimeType: 'image/jpeg',
  quality: 0.82,
};

/**
 * Computes aspect-ratio-preserving target dimensions capped at `maxDimension` without upscaling.
 */
export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension: number,
): { width: number; height: number } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Image has invalid dimensions.');
  }
  if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
    throw new Error('maxDimension must be a positive number.');
  }

  const longestSide = Math.max(width, height);
  if (longestSide <= maxDimension) {
    return {
      width: Math.round(width),
      height: Math.round(height),
    };
  }

  const scale = maxDimension / longestSide;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  if (
    typeof Image === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return Promise.reject(
      new Error('Image decoding APIs are not available in this environment.'),
    );
  }

  const objectUrl = URL.createObjectURL(blob);

  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    let settled = false;

    const cleanup = (): void => {
      img.onload = null;
      img.onerror = null;
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // Ignore cleanup failures in mocked environments
      }
    };

    img.onload = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(img);
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error('Failed to decode the selected image. Please choose a valid PNG or JPG.'),
      );
    };

    img.src = objectUrl;
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FileReader is unavailable to encode image data.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read encoded image data URL.'));
      }
    };
    reader.onerror = () => {
      reject(new Error('Failed to read compressed image blob.'));
    };
    reader.readAsDataURL(blob);
  });
}

async function encodeViaOffscreenCanvas(
  source: CanvasImageSource,
  targetWidth: number,
  targetHeight: number,
  mimeType: CompressibleMimeType,
  quality: number | undefined,
): Promise<string> {
  if (typeof OffscreenCanvas === 'undefined') {
    throw new Error('Canvas rendering is unavailable on this device.');
  }

  const canvas = new OffscreenCanvas(targetWidth, targetHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('OffscreenCanvas 2D context is unavailable.');
  }

  try {
    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    } else {
      ctx.clearRect(0, 0, targetWidth, targetHeight);
    }
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
    const blob = await canvas.convertToBlob(
      quality !== undefined ? { type: mimeType, quality } : { type: mimeType },
    );
    return await blobToDataUrl(blob);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Resizes and compresses a Blob or File into an IndexedDB-safe Data URL,
 * revoking temporary object URLs and releasing canvas memory immediately to avoid OOM on low-RAM Android devices.
 */
export async function compressImageDataUrl(
  fileOrBlob: Blob,
  options: CompressImageOptions = PORTRAIT_COMPRESSION_OPTIONS,
): Promise<string> {
  if (!(fileOrBlob instanceof Blob) || fileOrBlob.size <= 0) {
    throw new Error('Selected image file is empty or invalid.');
  }
  if (fileOrBlob.type && !fileOrBlob.type.toLowerCase().startsWith('image/')) {
    throw new Error(
      `Unsupported file type "${fileOrBlob.type}". Please choose an image file.`,
    );
  }

  const mimeType: CompressibleMimeType = options.mimeType ?? 'image/jpeg';
  const quality =
    mimeType === 'image/png'
      ? undefined
      : Math.min(1, Math.max(0.1, options.quality ?? 0.82));

  const img = await loadImageFromBlob(fileOrBlob);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  const { width: targetWidth, height: targetHeight } = computeScaledDimensions(
    srcWidth,
    srcHeight,
    options.maxDimension,
  );

  if (typeof document === 'undefined') {
    return encodeViaOffscreenCanvas(
      img,
      targetWidth,
      targetHeight,
      mimeType,
      quality,
    );
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    canvas.width = 0;
    canvas.height = 0;
    throw new Error('Canvas 2D context is unavailable on this device.');
  }

  try {
    if (mimeType === 'image/jpeg') {
      // Fill white behind transparent PNGs when exporting as JPEG so edges do not render black.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    } else {
      ctx.clearRect(0, 0, targetWidth, targetHeight);
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    const dataUrl =
      quality !== undefined
        ? canvas.toDataURL(mimeType, quality)
        : canvas.toDataURL(mimeType);

    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      throw new Error('Failed to encode compressed image.');
    }

    return dataUrl;
  } finally {
    // Release backing bitmap immediately to keep peak heap low on 2-3 GB Android phones.
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Compresses a user-selected image File for local IndexedDB storage.
 */
export async function compressImageFile(
  file: File,
  options: CompressImageOptions = PORTRAIT_COMPRESSION_OPTIONS,
): Promise<string> {
  return compressImageDataUrl(file, options);
}
