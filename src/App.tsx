import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Eye, Share2, Sparkles, Wand2, X } from 'lucide-react';
import {
  AboutLegalModal,
  BibleVerseModal,
  BilingualHeader,
  BrandVaultModal,
  ConceptToPosterModal,
  DailyEventShowcase,
  DraftsDrawer,
  FormatStyleOptions,
  FreeBackgroundModal,
  GenAiSettingsModal,
  PosterPreviewCard,
  StructuredFieldsEditor,
  StudioAeoGrowthSection,
  StudioFooter,
  TemplatePicker,
  WebViewBanner,
} from './components';
import { useBilingualUi, useBrandVault, usePosterExport } from './hooks';
import type { ConceptApiSource, ConceptGenerationResult } from './lib/concepts';
import {
  TEMPLATE_LIST,
  createDefaultPosterConfig,
  createOptimalABVariant,
} from './lib/poster';
import { applyShowcaseCardToStudio, buildDailyShowcasePack, fetchDailyShowcase } from './lib/showcase';
import { sharePosterArtifact, triggerFileDownload } from './lib/share';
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
  const [conceptBanner, setConceptBanner] = useState<ConceptGenerationResult | null>(null);
  const [showcaseLoadedCard, setShowcaseLoadedCard] = useState<DailyShowcaseCard | null>(null);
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
  const previewSectionRef = useRef<HTMLDivElement | null>(null);
  const step2SectionRef = useRef<HTMLDivElement | null>(null);
  const showcaseReqSeqRef = useRef(0);

  const activeConfig =
    abState.activeVariant === 'B' ? abState.variantB : abState.variantA;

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
      setConceptBanner(null);
      setShowcaseLoadedCard(null);
    },
    [brand],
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
      setConceptBanner(null);
      setShowcaseLoadedCard(card);
      step2SectionRef.current?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start',
      });
    },
    [brand],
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

  const handleLoadDraft = useCallback((draftConfig: PosterConfig) => {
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
  }, []);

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

  const handleApplyConceptResult = useCallback((result: ConceptGenerationResult) => {
    userEditedBeforeLoadRef.current = true;
    setAbState((prev) => ({
      ...prev,
      variantA: result.variantA,
      variantB: result.variantB,
      activeVariant: 'A',
    }));
    setConceptBanner(result);
    setShowcaseLoadedCard(null);
  }, []);

  const formatApiBadge = (source: ConceptApiSource): string => {
    switch (source) {
      case 'gemini-free':
        return 'Gemini Free';
      case 'cloudflare-workers-ai':
        return 'Workers AI';
      case 'groq-free':
        return 'Groq';
      case 'openrouter-free':
        return 'OpenRouter';
      case 'mymemory':
        return 'MyMemory';
      case 'datamuse':
        return 'Datamuse';
      case 'wikimedia':
        return 'Wikimedia';
      case 'picsum':
        return 'Picsum';
      case 'irv-bible':
        return 'IRV Bible';
      case 'offline-scenic':
      case 'deterministic-calendar':
      default:
        return 'Offline Scenic';
    }
  };

  const scrollToPreview = () => {
    previewSectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const handleSharePoster = useCallback(() => {
    setShareFeedback(null);
    const shareTitle =
      activeConfig.fields.eventTitleTe.trim() ||
      activeConfig.fields.eventTitleEn.trim() ||
      'Telugu Church Poster';

    if (artifact) {
      // Invoke sharePosterArtifact synchronously inside click gesture so Chromium user activation never expires
      void sharePosterArtifact(artifact, shareTitle).then((result) => {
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
  }, [activeConfig, artifact, renderNow, t]);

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
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <BilingualHeader
        uiLang={uiLang}
        onChangeUiLang={setUiLang}
        t={t}
        hasSavedBrand={Boolean(brand)}
        draftsCount={drafts.length}
        isOnline={isOnline}
        onOpenBrandVault={() => setIsBrandModalOpen(true)}
        onOpenDrafts={() => setIsDraftsOpen(true)}
        onOpenAbout={() => setIsAboutOpen(true)}
      />

      <WebViewBanner t={t} />

      <main className="mx-auto mt-3 max-w-7xl px-3 sm:mt-4 sm:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
          {/* Structured Left Editor Column (Below top preview on mobile for instant 1-tap share) */}
          <div className="order-2 space-y-4 lg:order-1 lg:col-span-7">
            <TemplatePicker
              selectedTemplateId={activeConfig.templateId}
              onSelectTemplate={handleSelectTemplate}
              uiLang={uiLang}
              t={t}
            />

            <div
              ref={step2SectionRef}
              id="step-2-section"
              className="scroll-mt-32 space-y-3 lg:scroll-mt-20"
            >
              {showcaseLoadedCard && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-950 shadow-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-telugu-ui font-bold text-emerald-900">
                      {t(
                        `నమూనా డిజైన్ లోడ్ అయింది: "${showcaseLoadedCard.titleTe}"`,
                        `Loaded Showcase Design: "${showcaseLoadedCard.titleEn}"`,
                      )}
                    </p>
                    <p className="font-telugu-ui text-[11px] text-emerald-800">
                      {t(
                        'ఇప్పుడు దిగువ మీ ఫోటో, సంఘం పేరు & సమయాలు మార్చి వాట్సాప్‌లో షేర్ చేయండి.',
                        'Swap your photo, church name, and service timings below — Option A & B are both styled!',
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowcaseLoadedCard(null)}
                    aria-label={t('సూచన మూసివేయి', 'Dismiss loaded design notice')}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-100"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              <StructuredFieldsEditor
                config={activeConfig}
                onUpdateFields={handleUpdateFields}
                onOpenBiblePicker={() => setIsBibleModalOpen(true)}
                uiLang={uiLang}
                t={t}
              />
            </div>

            {/* Concept -> Poster (Free API) Trigger Card */}
            <section
              aria-label={t('ఆలోచన → పోస్టర్ స్టూడియో', 'Concept to Poster Studio')}
              className="rounded-2xl border border-amber-300 bg-gradient-to-r from-[#102447] via-[#173566] to-[#102447] p-3.5 text-white shadow-sm sm:p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="font-telugu-ui">
                      {t('స్మార్ట్ ఆలోచన స్టూడియో • Telugu Voice + Free APIs', 'Smart Idea Studio • Telugu Voice + Free APIs')}
                    </span>
                  </div>
                  <p className="font-telugu-ui mt-1 text-sm font-semibold text-white">
                    {t(
                      'మీ కూడిక ఆలోచన చెబితే చాలు — వాక్యం, డిజైన్ & A/B పోస్టర్లు వెంటనే సిద్ధం!',
                      'Type or speak any church concept — auto-matches template, IRV Bible verse, backdrop & Option A/B!',
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsConceptModalOpen(true)}
                  className="font-telugu-ui inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#102447] shadow-xs transition hover:bg-amber-300 sm:text-sm"
                >
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t('ఆలోచన → పోస్టర్ (Free API)', 'Concept -> Poster (Free API)')}</span>
                </button>
              </div>

              {conceptBanner && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-amber-300/40 bg-white/10 px-3 py-2 text-xs text-white"
                >
                  <div className="min-w-0 space-y-1">
                    {uiLang !== 'en' && (
                      <p className="font-telugu-ui font-semibold text-amber-100">
                        {conceptBanner.summaryTe}
                      </p>
                    )}
                    {uiLang !== 'te' && (
                      <p className="text-[11px] text-white/90">{conceptBanner.summaryEn}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {conceptBanner.usedApis.map((api) => (
                        <span
                          key={api}
                          className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200"
                        >
                          {formatApiBadge(api)}
                        </span>
                      ))}
                      {!isOnline && (
                        <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                          {t('ఆఫ్‌లైన్ మోడ్', 'Offline Mode')}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConceptBanner(null)}
                    aria-label={t('సూచన బ్యానర్ మూసివేయి', 'Dismiss concept summary')}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>

            <DailyEventShowcase
              pack={showcasePack}
              isLoading={isShowcaseLoading}
              seasonOverride={seasonOverride}
              onChangeSeason={setSeasonOverride}
              onSelectShowcaseCard={handleSelectShowcaseCard}
              onOpenGenAiSettings={() => setIsGenAiModalOpen(true)}
              uiLang={uiLang}
              t={t}
            />

            <FormatStyleOptions
              config={activeConfig}
              onUpdateConfig={handleUpdateConfig}
              onOpenBackgroundModal={() => setIsBackgroundModalOpen(true)}
              uiLang={uiLang}
              t={t}
            />
          </div>

          {/* Sticky Live Preview & A/B Studio (Top above fold on mobile, sticky on desktop) */}
          <div
            ref={previewSectionRef}
            id="poster-preview-section"
            className="order-1 scroll-mt-32 lg:sticky lg:top-[72px] lg:order-2 lg:col-span-5 lg:max-h-[calc(100vh-5rem)] lg:scroll-mt-20 lg:overflow-y-auto"
          >
            <PosterPreviewCard
              variantA={abState.variantA}
              variantB={abState.variantB}
              activeVariant={abState.activeVariant}
              compareView={abState.compareView}
              artifact={artifact}
              isRendering={isRendering}
              isReady={isReady}
              renderError={renderError}
              shareFeedback={shareFeedback}
              onShareFeedbackChange={setShareFeedback}
              onSharePoster={handleSharePoster}
              onDownloadPoster={handleDownloadPoster}
              onSelectVariant={handleSelectVariant}
              onChangeCompareView={handleChangeCompareView}
              onAutoSuggestB={handleAutoSuggestB}
              onSwapAB={handleSwapAB}
              onApplyWinner={handleApplyWinner}
              onSaveDraft={handleSaveCurrentDraft}
              uiLang={uiLang}
              t={t}
            />
          </div>
        </div>

        <StudioAeoGrowthSection
          uiLang={uiLang}
          t={t}
          activeConfig={activeConfig}
        />
      </main>

      <StudioFooter onOpenLegal={() => setIsAboutOpen(true)} t={t} />

      {/* Mobile Sticky Bottom 1-Tap Thumb Dock (WhatsApp Quick Send, Save, Preview) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-amber-200 bg-white/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSharePoster}
            disabled={isRendering || !artifact}
            aria-label={t('వెంటనే వాట్సాప్ పంపండి', 'Quick Send to WhatsApp')}
            className="font-telugu-ui flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('వెంటనే షేర్', 'Quick Send')}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPoster}
            aria-label={t('పోస్టర్ సేవ్ చేయండి', 'Quick Save Poster')}
            className="font-telugu-ui inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#102447] bg-[#102447] px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#19376d]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t('సేవ్', 'Save')}</span>
          </button>

          <button
            type="button"
            onClick={scrollToPreview}
            aria-label={t('ప్రివ్యూకు వెళ్ళు', 'Scroll to Top Preview')}
            className="font-telugu-ui inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-800 shadow-xs hover:bg-stone-50"
          >
            <Eye className="h-4 w-4 text-[#102447]" aria-hidden="true" />
            <span>{t('ప్రివ్యూ', 'Preview')}</span>
          </button>
        </div>
      </div>

      {/* Modals & Drawers */}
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
