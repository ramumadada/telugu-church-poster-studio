import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AboutLegalModal,
  BibleVerseModal,
  BilingualHeader,
  BrandVaultModal,
  ConceptToPosterModal,
  DraftsDrawer,
  FreeBackgroundModal,
  GenAiSettingsModal,
  HomePage,
  ShareSheetModal,
  StudioWorkspace,
  WebViewBanner,
  type AppViewMode,
  type StudioToolTab,
} from './components';
import {
  useBilingualUi,
  useBrandVault,
  usePosterExport,
  useThemeMode,
} from './hooks';
import type { ConceptGenerationResult } from './lib/concepts';
import {
  TEMPLATE_LIST,
  createDefaultPosterConfig,
  createOptimalABVariant,
} from './lib/poster';
import { sharePosterArtifact, triggerFileDownload } from './lib/share';
import {
  applyShowcaseCardToStudio,
  buildDailyShowcasePack,
  fetchDailyShowcase,
} from './lib/showcase';
import { applyBrandToPosterConfig } from './lib/storage';
import type {
  ABCompareViewMode,
  ABVariantId,
  BibleVerseSelection,
  ChurchBrandProfile,
  DailyShowcaseCard,
  DailyShowcasePack,
  PosterConfig,
  PosterFields,
  SavedFlyerDraft,
  SeasonalEventId,
  TemplateId,
} from './types/poster';

interface ABStudioState {
  variantA: PosterConfig;
  variantB: PosterConfig;
  activeVariant: ABVariantId;
  compareView: ABCompareViewMode;
}

function resolveInitialTemplateFromUrl(): TemplateId {
  if (typeof window === 'undefined') return 'sunday-worship';
  const raw = new URLSearchParams(window.location.search).get('template')?.trim();
  if (raw && TEMPLATE_LIST.some((tpl) => tpl.id === raw)) {
    return raw as TemplateId;
  }
  return 'sunday-worship';
}

function resolveInitialViewFromUrl(): AppViewMode {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  const rawTemplate = params.get('template')?.trim();
  if (rawTemplate && TEMPLATE_LIST.some((tpl) => tpl.id === rawTemplate)) {
    return 'studio';
  }
  if (window.location.hash === '#studio') {
    return 'studio';
  }
  return 'home';
}

function syncSharedFields(
  targetFields: PosterFields,
  sourceFields: PosterFields,
): PosterFields {
  return {
    ...sourceFields,
    portraitFrameStyle: targetFields.portraitFrameStyle,
    verse: { ...sourceFields.verse },
    sermonPoints: [...sourceFields.sermonPoints] as [string, string, string],
  };
}

export function App() {
  const { uiLang, setUiLang, t } = useBilingualUi();
  const { isDark, toggleThemeMode } = useThemeMode();
  const {
    brand,
    drafts,
    isLoading: isVaultLoading,
    saveBrand,
    resetBrand,
    saveDraft,
    removeDraft,
    exportBackup,
    restoreBackup,
  } = useBrandVault();

  const [activeView, setActiveView] = useState<AppViewMode>(() =>
    resolveInitialViewFromUrl(),
  );
  const [activeStudioTab, setActiveStudioTab] = useState<StudioToolTab>('text');

  const [abState, setAbState] = useState<ABStudioState>(() => {
    const initialA = createDefaultPosterConfig(resolveInitialTemplateFromUrl(), null);
    return {
      variantA: initialA,
      variantB: createOptimalABVariant(initialA),
      activeVariant: 'A',
      compareView: 'edit',
    };
  });

  const [isBibleModalOpen, setIsBibleModalOpen] = useState(false);
  const [isConceptModalOpen, setIsConceptModalOpen] = useState(false);
  const [isBackgroundModalOpen, setIsBackgroundModalOpen] = useState(false);
  const [isGenAiModalOpen, setIsGenAiModalOpen] = useState(false);
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [isDraftsOpen, setIsDraftsOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);

  const [conceptBannerText, setConceptBannerText] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [seasonOverride, setSeasonOverride] = useState<SeasonalEventId | ''>('');
  const [showcasePack, setShowcasePack] = useState<DailyShowcasePack | null>(() =>
    buildDailyShowcasePack(new Date()),
  );
  const [isShowcaseLoading, setIsShowcaseLoading] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const hasAutoAppliedBrandRef = useRef(false);
  const userEditedBeforeLoadRef = useRef(false);
  const showcaseReqSeqRef = useRef(0);

  const activeConfig =
    abState.activeVariant === 'B' ? abState.variantB : abState.variantA;

  // Keep hash navigation synchronized with browser Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHashChange = () => {
      if (window.location.hash === '#studio') {
        setActiveView('studio');
      } else if (window.location.hash === '#home' || window.location.hash === '') {
        setActiveView('home');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleChangeView = useCallback((view: AppViewMode) => {
    setActiveView(view);
    if (typeof window !== 'undefined') {
      const targetHash = view === 'studio' ? '#studio' : '#home';
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${targetHash}`);
      }
      window.scrollTo?.({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const reqSeq = ++showcaseReqSeqRef.current;
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;

    if (seasonOverride) {
      setIsShowcaseLoading(true);
    }

    void fetchDailyShowcase({
      seasonOverride: seasonOverride || undefined,
      signal: controller?.signal,
    })
      .then((pack) => {
        if (!active || reqSeq !== showcaseReqSeqRef.current) return;
        setShowcasePack((prev) => {
          if (
            prev &&
            prev.dateIso === pack.dateIso &&
            prev.activeSeasonId === pack.activeSeasonId &&
            prev.generatedBy === pack.generatedBy &&
            pack.generatedBy === 'deterministic-calendar'
          ) {
            return prev;
          }
          return pack;
        });
      })
      .catch(() => {
        // Keep current calendar pack cleanly on fetch failure
      })
      .finally(() => {
        if (active && reqSeq === showcaseReqSeqRef.current) {
          setIsShowcaseLoading(false);
        }
      });

    return () => {
      active = false;
      controller?.abort();
    };
  }, [seasonOverride]);

  const refreshShowcase = useCallback(
    async (forceRefresh = true) => {
      const reqSeq = ++showcaseReqSeqRef.current;
      setIsShowcaseLoading(true);
      try {
        const pack = await fetchDailyShowcase({
          seasonOverride: seasonOverride || undefined,
          forceRefresh,
        });
        if (reqSeq === showcaseReqSeqRef.current) {
          setShowcasePack(pack);
        }
      } finally {
        if (reqSeq === showcaseReqSeqRef.current) {
          setIsShowcaseLoading(false);
        }
      }
    },
    [seasonOverride],
  );

  // Automatically hydrate initial poster with saved "My Church Brand" on launch
  useEffect(() => {
    if (isVaultLoading || hasAutoAppliedBrandRef.current) return;
    hasAutoAppliedBrandRef.current = true;
    if (brand && !userEditedBeforeLoadRef.current) {
      setAbState((prev) => {
        const nextA = applyBrandToPosterConfig(brand, prev.variantA);
        return {
          ...prev,
          variantA: nextA,
          variantB: createOptimalABVariant(nextA),
        };
      });
    }
  }, [isVaultLoading, brand]);

  const { artifact, isRendering, isReady, renderError, renderNow } =
    usePosterExport(activeConfig);

  const handleSelectTemplate = useCallback(
    (templateId: TemplateId) => {
      userEditedBeforeLoadRef.current = true;
      const nextA = createDefaultPosterConfig(templateId, brand);
      const nextB = createOptimalABVariant(nextA);
      setAbState((prev) => ({
        ...prev,
        variantA: nextA,
        variantB: nextB,
        activeVariant: 'A',
      }));
      setConceptBannerText(null);
    },
    [brand],
  );

  const handleSelectTemplateAndOpen = useCallback(
    (templateId: TemplateId) => {
      handleSelectTemplate(templateId);
      setActiveStudioTab('text');
      handleChangeView('studio');
    },
    [handleSelectTemplate, handleChangeView],
  );

  const handleSelectShowcaseCard = useCallback(
    (card: DailyShowcaseCard, preserveBrand: boolean) => {
      userEditedBeforeLoadRef.current = true;
      const { variantA, variantB } = applyShowcaseCardToStudio(card, brand, {
        preserveBrand,
      });
      setAbState((prev) => ({
        ...prev,
        variantA,
        variantB,
        activeVariant: 'A',
      }));
      setConceptBannerText(null);
      setActiveStudioTab('text');
      handleChangeView('studio');
    },
    [brand, handleChangeView],
  );

  const handleUpdateFields = useCallback(
    (updater: (prev: PosterFields) => PosterFields) => {
      userEditedBeforeLoadRef.current = true;
      setAbState((prev) => {
        const now = Date.now();
        if (prev.activeVariant === 'B') {
          const nextBFields = updater(prev.variantB.fields);
          return {
            ...prev,
            variantB: {
              ...prev.variantB,
              fields: nextBFields,
              updatedAt: now,
            },
            variantA: {
              ...prev.variantA,
              fields: syncSharedFields(prev.variantA.fields, nextBFields),
              updatedAt: now,
            },
          };
        }

        const nextAFields = updater(prev.variantA.fields);
        return {
          ...prev,
          variantA: {
            ...prev.variantA,
            fields: nextAFields,
            updatedAt: now,
          },
          variantB: {
            ...prev.variantB,
            fields: syncSharedFields(prev.variantB.fields, nextAFields),
            updatedAt: now,
          },
        };
      });
    },
    [],
  );

  const handleUpdateConfig = useCallback(
    (updater: (prev: PosterConfig) => PosterConfig) => {
      userEditedBeforeLoadRef.current = true;
      setAbState((prev) => {
        const isB = prev.activeVariant === 'B';
        const currentActive = isB ? prev.variantB : prev.variantA;
        const nextActive = updater(currentActive);
        const other = isB ? prev.variantA : prev.variantB;
        const formatChanged = nextActive.formatId !== currentActive.formatId;

        const syncedOther: PosterConfig = {
          ...other,
          formatId: nextActive.formatId,
          ...(formatChanged ? { showSafeZones: nextActive.showSafeZones } : {}),
        };

        return {
          ...prev,
          variantA: isB ? syncedOther : nextActive,
          variantB: isB ? nextActive : syncedOther,
        };
      });
    },
    [],
  );

  const handleSelectBibleVerse = useCallback(
    (verse: BibleVerseSelection, includeEnglish?: boolean) => {
      userEditedBeforeLoadRef.current = true;
      setAbState((prev) => {
        const now = Date.now();
        const nextShowEnA =
          includeEnglish !== undefined
            ? includeEnglish
            : prev.variantA.fields.showEnglishVerse;
        const nextShowEnB =
          includeEnglish !== undefined
            ? includeEnglish
            : prev.variantB.fields.showEnglishVerse;

        return {
          ...prev,
          variantA: {
            ...prev.variantA,
            fields: {
              ...prev.variantA.fields,
              verse: { ...verse },
              showEnglishVerse: nextShowEnA,
            },
            updatedAt: now,
          },
          variantB: {
            ...prev.variantB,
            fields: {
              ...prev.variantB.fields,
              verse: { ...verse },
              showEnglishVerse: nextShowEnB,
            },
            updatedAt: now,
          },
        };
      });
    },
    [],
  );

  const handleApplyFreeBackground = useCallback(
    (dataUrl: string, attribution?: string) => {
      userEditedBeforeLoadRef.current = true;
      const now = Date.now();
      setAbState((prev) => ({
        ...prev,
        variantA: {
          ...prev.variantA,
          customBackgroundDataUrl: dataUrl,
          customBackgroundAttribution: attribution,
          updatedAt: now,
        },
        variantB: {
          ...prev.variantB,
          customBackgroundDataUrl: dataUrl,
          customBackgroundAttribution: attribution,
          updatedAt: now,
        },
      }));
    },
    [],
  );

  const handleClearFreeBackground = useCallback(() => {
    userEditedBeforeLoadRef.current = true;
    const now = Date.now();
    setAbState((prev) => ({
      ...prev,
      variantA: {
        ...prev.variantA,
        customBackgroundDataUrl: undefined,
        customBackgroundAttribution: undefined,
        updatedAt: now,
      },
      variantB: {
        ...prev.variantB,
        customBackgroundDataUrl: undefined,
        customBackgroundAttribution: undefined,
        updatedAt: now,
      },
    }));
  }, []);

  const handleSaveAndApplyBrand = useCallback(
    async (profile: ChurchBrandProfile) => {
      const saved = await saveBrand(profile);
      userEditedBeforeLoadRef.current = true;
      setAbState((prev) => {
        if (prev.activeVariant === 'B') {
          const nextB = applyBrandToPosterConfig(saved, prev.variantB);
          return {
            ...prev,
            variantB: nextB,
            variantA: {
              ...prev.variantA,
              fields: syncSharedFields(prev.variantA.fields, nextB.fields),
              updatedAt: nextB.updatedAt,
            },
          };
        }
        const nextA = applyBrandToPosterConfig(saved, prev.variantA);
        return {
          ...prev,
          variantA: nextA,
          variantB: createOptimalABVariant(nextA),
        };
      });
    },
    [saveBrand],
  );

  const handleSaveCurrentDraft = useCallback(async () => {
    await saveDraft(activeConfig);
  }, [saveDraft, activeConfig]);

  const handleDuplicateDraft = useCallback(
    async (draft: SavedFlyerDraft) => {
      await saveDraft(draft.config, `${draft.label} (Copy)`);
    },
    [saveDraft],
  );

  const handleLoadDraft = useCallback(
    (draftConfig: PosterConfig) => {
      userEditedBeforeLoadRef.current = true;
      const loadedA: PosterConfig = {
        ...draftConfig,
        updatedAt: Date.now(),
      };
      setAbState((prev) => ({
        ...prev,
        variantA: loadedA,
        variantB: createOptimalABVariant(loadedA),
        activeVariant: 'A',
      }));
      handleChangeView('studio');
    },
    [handleChangeView],
  );

  const handleRestoreVaultBackup = useCallback(
    async (rawJson: string) => {
      const result = await restoreBackup(rawJson);
      if (result.brandRestored && result.brand) {
        const restoredBrand = result.brand;
        userEditedBeforeLoadRef.current = true;
        setAbState((prev) => {
          const nextA = applyBrandToPosterConfig(restoredBrand, prev.variantA);
          return {
            ...prev,
            variantA: nextA,
            variantB: createOptimalABVariant(nextA),
          };
        });
      }
      return {
        brandRestored: result.brandRestored,
        draftsRestored: result.draftsRestored,
      };
    },
    [restoreBackup],
  );

  const handleSelectVariant = useCallback((variant: ABVariantId) => {
    setAbState((prev) => ({
      ...prev,
      activeVariant: variant,
      compareView: 'edit',
    }));
  }, []);

  const handleChangeCompareView = useCallback((mode: ABCompareViewMode) => {
    setAbState((prev) => ({
      ...prev,
      compareView: mode,
    }));
  }, []);

  const handleAutoSuggestB = useCallback(() => {
    userEditedBeforeLoadRef.current = true;
    setAbState((prev) => ({
      ...prev,
      variantB: createOptimalABVariant(prev.variantA),
    }));
  }, []);

  const handleSwapAB = useCallback(() => {
    userEditedBeforeLoadRef.current = true;
    setAbState((prev) => ({
      ...prev,
      variantA: prev.variantB,
      variantB: prev.variantA,
    }));
  }, []);

  const handleApplyWinner = useCallback((winner: ABVariantId) => {
    setAbState((prev) => ({
      ...prev,
      activeVariant: winner,
      compareView: 'edit',
    }));
  }, []);

  const handleApplyConceptResult = useCallback(
    (result: ConceptGenerationResult) => {
      userEditedBeforeLoadRef.current = true;
      setAbState((prev) => ({
        ...prev,
        variantA: result.variantA,
        variantB: result.variantB,
        activeVariant: 'A',
      }));
      setConceptBannerText(
        t(
          'మీ ఆలోచన ఆధారంగా రెండు డిజైన్లు (A & B) సిద్ధమయ్యాయి. అవసరమైతే మార్చుకోండి!',
          'Created Option A and Option B from your idea — adjust anything you like below.',
        ),
      );
      setActiveStudioTab('text');
      handleChangeView('studio');
    },
    [handleChangeView, t],
  );

  const handleShareWithCaption = useCallback(
    (caption?: string) => {
      setShareFeedback(null);
      const shareTitle =
        activeConfig.fields.eventTitleTe.trim() ||
        activeConfig.fields.eventTitleEn.trim() ||
        'Telugu Church Poster';

      if (artifact) {
        void sharePosterArtifact(
          artifact,
          shareTitle,
          caption ? { caption } : undefined,
        ).then((result) => {
          setShareFeedback(result.message);
        });
        return;
      }

      void renderNow().then((fresh) => {
        if (!fresh) return;
        const fallbackFilename =
          fresh.file?.name ||
          `church-poster.${fresh.mimeType === 'image/png' ? 'png' : 'jpg'}`;
        triggerFileDownload(fresh.blob, fallbackFilename);
        setShareFeedback(
          t(
            'పోస్టర్ డౌన్‌లోడ్ చేయబడింది. Gallery నుండి WhatsApp లో షేర్ చేయండి.',
            'Poster downloaded. Attach it from your Gallery in WhatsApp.',
          ),
        );
      });
    },
    [activeConfig, artifact, renderNow, t],
  );

  const handleDownloadPoster = useCallback(() => {
    setShareFeedback(null);
    if (artifact) {
      triggerFileDownload(artifact.blob, artifact.file.name);
      setShareFeedback(
        t('పోస్టర్ మీ ఫోన్‌లోకి డౌన్‌లోడ్ అయింది!', 'Poster image downloaded!'),
      );
      return;
    }

    void renderNow().then((fresh) => {
      if (!fresh) return;
      triggerFileDownload(fresh.blob, fresh.file.name);
      setShareFeedback(
        t('పోస్టర్ మీ ఫోన్‌లోకి డౌన్‌లోడ్ అయింది!', 'Poster image downloaded!'),
      );
    });
  }, [artifact, renderNow, t]);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <BilingualHeader
        activeView={activeView}
        onChangeView={handleChangeView}
        uiLang={uiLang}
        onChangeUiLang={setUiLang}
        isDark={isDark}
        onToggleTheme={toggleThemeMode}
        t={t}
        hasSavedBrand={Boolean(brand)}
        draftsCount={drafts.length}
        onOpenBrandVault={() => setIsBrandModalOpen(true)}
        onOpenDrafts={() => setIsDraftsOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
      />

      {activeView === 'home' ? (
        <>
          <WebViewBanner t={t} />
          <HomePage
            uiLang={uiLang}
            t={t}
            activeConfig={activeConfig}
            showcasePack={showcasePack}
            isLoadingShowcase={isShowcaseLoading}
            seasonOverride={seasonOverride}
            onChangeSeason={setSeasonOverride}
            onSelectTemplateAndOpen={handleSelectTemplateAndOpen}
            onSelectShowcaseCardAndOpen={handleSelectShowcaseCard}
            onOpenStudio={() => handleChangeView('studio')}
            onOpenQuickIdeas={() => setIsConceptModalOpen(true)}
            onOpenLegal={() => setIsAboutOpen(true)}
          />
        </>
      ) : (
        <StudioWorkspace
          variantA={abState.variantA}
          variantB={abState.variantB}
          activeVariant={abState.activeVariant}
          compareView={abState.compareView}
          activeConfig={activeConfig}
          activeTab={activeStudioTab}
          onChangeTab={setActiveStudioTab}
          artifact={artifact}
          isRendering={isRendering}
          isReady={isReady}
          renderError={renderError}
          brand={brand}
          isOnline={isOnline}
          showcasePack={showcasePack}
          isLoadingShowcase={isShowcaseLoading}
          seasonOverride={seasonOverride}
          onChangeSeason={setSeasonOverride}
          onSelectTemplate={handleSelectTemplate}
          onSelectShowcaseCard={handleSelectShowcaseCard}
          onUpdateFields={handleUpdateFields}
          onUpdateConfig={handleUpdateConfig}
          onOpenBiblePicker={() => setIsBibleModalOpen(true)}
          onOpenBackgroundModal={() => setIsBackgroundModalOpen(true)}
          onOpenShareSheet={() => {
            setShareFeedback(null);
            setIsShareSheetOpen(true);
          }}
          onDownloadPoster={handleDownloadPoster}
          onSaveDraft={handleSaveCurrentDraft}
          onSelectVariant={handleSelectVariant}
          onChangeCompareView={handleChangeCompareView}
          onAutoSuggestB={handleAutoSuggestB}
          onSwapAB={handleSwapAB}
          onApplyWinner={handleApplyWinner}
          onApplyConceptResult={handleApplyConceptResult}
          conceptBanner={conceptBannerText}
          onDismissConceptBanner={() => setConceptBannerText(null)}
          uiLang={uiLang}
          t={t}
        />
      )}

      {/* Modals & Drawers */}
      <ShareSheetModal
        isOpen={isShareSheetOpen}
        onClose={() => setIsShareSheetOpen(false)}
        config={activeConfig}
        artifact={artifact}
        isRendering={isRendering}
        shareFeedback={shareFeedback}
        onShareWithCaption={handleShareWithCaption}
        onDownloadPoster={handleDownloadPoster}
        onSaveDraft={handleSaveCurrentDraft}
        uiLang={uiLang}
        t={t}
      />

      <ConceptToPosterModal
        isOpen={isConceptModalOpen}
        onClose={() => setIsConceptModalOpen(false)}
        currentFormatId={activeConfig.formatId}
        brand={brand}
        uiLang={uiLang}
        isOnline={isOnline}
        onApplyGenerated={handleApplyConceptResult}
        t={t}
      />

      <BibleVerseModal
        isOpen={isBibleModalOpen}
        onClose={() => setIsBibleModalOpen(false)}
        templateId={activeConfig.templateId}
        currentVerse={activeConfig.fields.verse}
        showEnglishVerse={activeConfig.fields.showEnglishVerse}
        onSelectVerse={handleSelectBibleVerse}
        t={t}
      />

      <FreeBackgroundModal
        isOpen={isBackgroundModalOpen}
        onClose={() => setIsBackgroundModalOpen(false)}
        templateId={activeConfig.templateId}
        formatId={activeConfig.formatId}
        uiLang={uiLang}
        currentBackgroundDataUrl={activeConfig.customBackgroundDataUrl}
        currentAttribution={activeConfig.customBackgroundAttribution}
        onApplyBackground={handleApplyFreeBackground}
        onClearBackground={handleClearFreeBackground}
        t={t}
      />

      <BrandVaultModal
        isOpen={isBrandModalOpen}
        onClose={() => setIsBrandModalOpen(false)}
        brand={brand}
        onSaveBrand={saveBrand}
        onSaveAndApply={handleSaveAndApplyBrand}
        onClearBrand={resetBrand}
        onExportBackup={exportBackup}
        onRestoreBackup={handleRestoreVaultBackup}
        t={t}
      />

      <DraftsDrawer
        isOpen={isDraftsOpen}
        onClose={() => setIsDraftsOpen(false)}
        drafts={drafts}
        onLoadDraft={handleLoadDraft}
        onDuplicateDraft={handleDuplicateDraft}
        onDeleteDraft={removeDraft}
        onSaveCurrentAsDraft={handleSaveCurrentDraft}
        t={t}
      />

      <AboutLegalModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        isOnline={isOnline}
        onOpenAdvanced={() => {
          setIsAboutOpen(false);
          setIsGenAiModalOpen(true);
        }}
        t={t}
      />

      <GenAiSettingsModal
        isOpen={isGenAiModalOpen}
        onClose={() => setIsGenAiModalOpen(false)}
        onRefreshShowcase={() => refreshShowcase(true)}
        t={t}
      />
    </div>
  );
}

export default App;
