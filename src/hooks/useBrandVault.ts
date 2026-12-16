import { useCallback, useEffect, useState } from 'react';
import {
  clearBrandProfile,
  deleteFlyerDraft,
  exportVaultBackup,
  getBrandProfile,
  listSavedDrafts,
  restoreVaultBackup,
  saveBrandProfile,
  saveFlyerDraft,
} from '../lib/storage';
import { triggerFileDownload } from '../lib/share';
import type {
  ChurchBrandProfile,
  PosterConfig,
  SavedFlyerDraft,
} from '../types/poster';

/**
 * React hook wrapping the local IndexedDB "My Church Brand" Vault,
 * recent flyer drafts list, and validated JSON backup/restore flows.
 */
export function useBrandVault() {
  const [brand, setBrand] = useState<ChurchBrandProfile | null>(null);
  const [drafts, setDrafts] = useState<SavedFlyerDraft[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [vaultError, setVaultError] = useState<string | null>(null);

  const refreshVault = useCallback(async () => {
    setIsLoading(true);
    setVaultError(null);
    try {
      const [loadedBrand, loadedDrafts] = await Promise.all([
        getBrandProfile(),
        listSavedDrafts(),
      ]);
      setBrand(loadedBrand);
      setDrafts(loadedDrafts);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to access local church vault.';
      setVaultError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [loadedBrand, loadedDrafts] = await Promise.all([
          getBrandProfile(),
          listSavedDrafts(),
        ]);
        if (!active) return;
        setBrand(loadedBrand);
        setDrafts(loadedDrafts);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : 'Unable to access local church vault.';
        setVaultError(message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const saveBrand = useCallback(
    async (profile: ChurchBrandProfile): Promise<ChurchBrandProfile> => {
      const saved = await saveBrandProfile({
        ...profile,
        updatedAt: Date.now(),
      });
      setBrand(saved);
      setVaultError(null);
      return saved;
    },
    [],
  );

  const resetBrand = useCallback(async (): Promise<void> => {
    await clearBrandProfile();
    setBrand(null);
    setVaultError(null);
  }, []);

  const saveDraft = useCallback(
    async (config: PosterConfig, customLabel?: string): Promise<SavedFlyerDraft> => {
      const now = Date.now();
      const draftId = `draft-${config.templateId}-${now}`;
      const label =
        customLabel?.trim() ||
        config.fields.eventTitleTe.trim() ||
        config.fields.eventTitleEn.trim() ||
        'Church Poster Draft';

      const draft: SavedFlyerDraft = {
        id: draftId,
        label,
        config: {
          ...config,
          id: draftId,
          updatedAt: now,
        },
        createdAt: now,
        updatedAt: now,
      };

      const saved = await saveFlyerDraft(draft);
      const updatedList = await listSavedDrafts();
      setDrafts(updatedList);
      setVaultError(null);
      return saved;
    },
    [],
  );

  const removeDraft = useCallback(async (id: string): Promise<void> => {
    await deleteFlyerDraft(id);
    const updatedList = await listSavedDrafts();
    setDrafts(updatedList);
  }, []);

  const exportBackup = useCallback(async (): Promise<{ filename: string; draftsCount: number }> => {
    const result = await exportVaultBackup();
    triggerFileDownload(result.blob, result.filename);
    return {
      filename: result.filename,
      draftsCount: result.payload.drafts.length,
    };
  }, []);

  const restoreBackup = useCallback(
    async (
      rawJson: string,
    ): Promise<{ brandRestored: boolean; draftsRestored: number; brand: ChurchBrandProfile | null }> => {
      const outcome = await restoreVaultBackup(rawJson);
      const [loadedBrand, loadedDrafts] = await Promise.all([
        getBrandProfile(),
        listSavedDrafts(),
      ]);
      setBrand(loadedBrand);
      setDrafts(loadedDrafts);
      setVaultError(null);
      return {
        ...outcome,
        brand: loadedBrand,
      };
    },
    [],
  );

  return {
    brand,
    drafts,
    isLoading,
    vaultError,
    refreshVault,
    saveBrand,
    resetBrand,
    saveDraft,
    removeDraft,
    exportBackup,
    restoreBackup,
  };
}
