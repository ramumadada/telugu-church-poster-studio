import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getPosterConfigSignature, renderPosterArtifact } from '../lib/poster';
import type { ExportArtifact, PosterConfig } from '../types/poster';

/**
 * Formats byte sizes cleanly for mobile readiness badges (e.g. "312 KB", "1.0 MB").
 */
export function formatExportByteSize(byteSize: number): string {
  if (!Number.isFinite(byteSize) || byteSize <= 0) {
    return '0 KB';
  }
  if (byteSize >= 1024 * 1024) {
    return `${(byteSize / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(byteSize / 1024))} KB`;
}

function revokeArtifactUrl(artifact: ExportArtifact | null): void {
  if (!artifact?.objectUrl || typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') {
    return;
  }
  try {
    URL.revokeObjectURL(artifact.objectUrl);
  } catch {
    // Ignore revoke errors in mocked test environments
  }
}

/**
 * Debounced background pre-renderer for PosterConfig.
 * Keeps a fresh ExportArtifact (Blob + File + objectUrl) ready before the user taps
 * "Share to WhatsApp" so navigator.share({ files }) executes synchronously in the click gesture.
 */
export function usePosterExport(config: PosterConfig, debounceMs = 150) {
  const targetSignature = useMemo(() => getPosterConfigSignature(config), [config]);

  const [artifact, setArtifact] = useState<ExportArtifact | null>(null);
  const [isRendering, setIsRendering] = useState<boolean>(true);
  const [renderError, setRenderError] = useState<string | null>(null);

  const latestConfigRef = useRef<PosterConfig>(config);
  const latestArtifactRef = useRef<ExportArtifact | null>(null);
  const renderSeqRef = useRef<number>(0);

  latestConfigRef.current = config;

  const performRender = useCallback(async (targetConfig: PosterConfig): Promise<ExportArtifact | null> => {
    const seq = ++renderSeqRef.current;
    setIsRendering(true);
    setRenderError(null);

    try {
      const nextArtifact = await renderPosterArtifact(targetConfig);
      if (seq !== renderSeqRef.current) {
        if (nextArtifact.objectUrl !== latestArtifactRef.current?.objectUrl) {
          revokeArtifactUrl(nextArtifact);
        }
        return null;
      }

      const prevArtifact = latestArtifactRef.current;
      latestArtifactRef.current = nextArtifact;
      setArtifact(nextArtifact);

      if (prevArtifact && prevArtifact.objectUrl !== nextArtifact.objectUrl) {
        revokeArtifactUrl(prevArtifact);
      }

      return nextArtifact;
    } catch (error) {
      if (seq === renderSeqRef.current) {
        const message =
          error instanceof Error ? error.message : 'Unable to prepare poster image.';
        setRenderError(message);
      }
      return null;
    } finally {
      if (seq === renderSeqRef.current) {
        setIsRendering(false);
      }
    }
  }, []);

  useEffect(() => {
    const currentConfig = latestConfigRef.current;
    if (latestArtifactRef.current?.signature === targetSignature) {
      setIsRendering(false);
      return;
    }

    setIsRendering(true);
    const timer = window.setTimeout(() => {
      void performRender(currentConfig);
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [targetSignature, debounceMs, performRender]);

  useEffect(() => {
    return () => {
      renderSeqRef.current += 1;
      revokeArtifactUrl(latestArtifactRef.current);
      latestArtifactRef.current = null;
    };
  }, []);

  const renderNow = useCallback(async (): Promise<ExportArtifact | null> => {
    return performRender(latestConfigRef.current);
  }, [performRender]);

  const isReady = Boolean(
    artifact && artifact.signature === targetSignature && !isRendering,
  );

  return {
    artifact,
    targetSignature,
    isRendering,
    isReady,
    renderError,
    renderNow,
  };
}
