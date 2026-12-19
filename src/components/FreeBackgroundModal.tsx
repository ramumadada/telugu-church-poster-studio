import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  Globe,
  Image as ImageIcon,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  FREE_BG_QUERY_PRESETS,
  getRecommendedBackdropsForTemplate,
  importFreeBackgroundAsDataUrl,
  searchFreeBackgrounds,
  type FreeBackgroundSearchResult,
} from '../lib/backgrounds';
import type {
  ExportFormatId,
  FreeBackgroundItem,
  TemplateId,
  UiLanguage,
} from '../types/poster';

type BackgroundModalTab = 'offline' | 'online';

export interface FreeBackgroundModalProps {
  isOpen: boolean;
  onClose: () => void;
  templateId: TemplateId;
  formatId: ExportFormatId;
  uiLang: UiLanguage;
  currentBackgroundDataUrl?: string;
  currentAttribution?: string;
  onApplyBackground: (dataUrl: string, attribution?: string) => void;
  onClearBackground: () => void;
  t: (te: string, en: string) => string;
}

function getNeutralBadgeLabel(
  provider: FreeBackgroundItem['provider'],
  t: (te: string, en: string) => string,
): string {
  return provider === 'offline-scenic'
    ? t('సీనిక్', 'Scenic')
    : t('ఫోటో', 'Photo');
}

export function FreeBackgroundModal({
  isOpen,
  onClose,
  templateId,
  formatId,
  uiLang,
  currentBackgroundDataUrl,
  currentAttribution,
  onApplyBackground,
  onClearBackground,
  t,
}: FreeBackgroundModalProps) {
  const [activeTab, setActiveTab] = useState<BackgroundModalTab>('offline');
  const [query, setQuery] = useState<string>('');
  const [searchResult, setSearchResult] = useState<FreeBackgroundSearchResult | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const searchAbortRef = useRef<AbortController | null>(null);
  const importAbortRef = useRef<AbortController | null>(null);
  const searchRequestSeqRef = useRef<number>(0);

  const recommendedOffline = useMemo(
    () => getRecommendedBackdropsForTemplate(templateId),
    [templateId],
  );

  const abortPendingRequests = useCallback(() => {
    searchAbortRef.current?.abort();
    searchAbortRef.current = null;
    importAbortRef.current?.abort();
    importAbortRef.current = null;
  }, []);

  useEffect(() => {
    if (!isOpen) {
      abortPendingRequests();
      setImportingId(null);
      setImportError(null);
      setSearchError(null);
      return;
    }
    return () => {
      abortPendingRequests();
    };
  }, [isOpen, abortPendingRequests]);

  const runOnlineSearch = useCallback(
    async (searchTerm: string) => {
      searchAbortRef.current?.abort();
      const controller =
        typeof AbortController !== 'undefined' ? new AbortController() : null;
      searchAbortRef.current = controller;

      const reqSeq = ++searchRequestSeqRef.current;
      setIsSearching(true);
      setSearchError(null);
      setImportError(null);

      try {
        const result = await searchFreeBackgrounds(searchTerm, formatId, {
          limit: 12,
          signal: controller?.signal,
        });
        if (reqSeq === searchRequestSeqRef.current) {
          setSearchResult(result);
        }
      } catch (err) {
        if (reqSeq !== searchRequestSeqRef.current) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setSearchError(
          err instanceof Error
            ? err.message
            : t(
                'ఫోటోలను లోడ్ చేయలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
                'Unable to load photos right now. Please try again.',
              ),
        );
      } finally {
        if (reqSeq === searchRequestSeqRef.current) {
          setIsSearching(false);
        }
      }
    },
    [formatId, t],
  );

  useEffect(() => {
    setSearchResult(null);
  }, [formatId]);

  useEffect(() => {
    if (isOpen && activeTab === 'online' && searchResult === null && !isSearching && !searchError) {
      void runOnlineSearch('');
    }
  }, [isOpen, activeTab, searchResult, isSearching, searchError, runOnlineSearch]);

  if (!isOpen) {
    return null;
  }

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runOnlineSearch(query);
  };

  const handlePresetClick = (presetQuery: string) => {
    setQuery(presetQuery);
    void runOnlineSearch(presetQuery);
  };

  const handleSelectOfflineItem = (item: FreeBackgroundItem) => {
    setImportError(null);
    onApplyBackground(item.fullUrl, undefined);
    onClose();
  };

  const handleSelectOnlineItem = async (item: FreeBackgroundItem) => {
    if (importingId) return;
    importAbortRef.current?.abort();
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    importAbortRef.current = controller;

    setImportError(null);
    setImportingId(item.id);
    try {
      const imported = await importFreeBackgroundAsDataUrl(item, {
        signal: controller?.signal,
      });
      const attribution =
        item.provider === 'offline-scenic' ? undefined : imported.attribution;
      onApplyBackground(imported.dataUrl, attribution);
      onClose();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setImportError(
        err instanceof Error
          ? err.message
          : t(
              'ఈ ఫోటోను జోడించలేకపోయాము. మరొక ఫోటోను ఎంచుకోండి.',
              'Unable to load this photo. Please try another background.',
            ),
      );
    } finally {
      setImportingId(null);
    }
  };

  const handleClear = () => {
    onClearBackground();
    onClose();
  };

  const onlineItems = searchResult?.items ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="free-bg-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl dark:border dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#102447] px-4 py-3 text-white sm:px-5 dark:border-slate-700 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2
              id="free-bg-modal-title"
              className="font-telugu-ui text-base font-bold sm:text-lg"
            >
              {t('బ్యాక్‌గ్రౌండ్ ఫోటోలు', 'Backgrounds')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('మూసివేయి', 'Close Backgrounds')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white/90 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 2 Tabs */}
        <div
          role="tablist"
          aria-label={t('బ్యాక్‌గ్రౌండ్ రకాలు', 'Background Sources')}
          className="grid grid-cols-2 gap-1.5 border-b border-stone-200 bg-stone-50 p-2 dark:border-slate-700 dark:bg-slate-950/70"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'offline'}
            onClick={() => setActiveTab('offline')}
            className={`font-telugu-ui flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
              activeTab === 'offline'
                ? 'bg-[#102447] text-white shadow-xs dark:bg-amber-400 dark:text-[#102447]'
                : 'bg-white text-stone-700 hover:bg-stone-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{t('సీనిక్ బ్యాక్‌గ్రౌండ్స్', 'Scenic Presets')}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'online'}
            onClick={() => setActiveTab('online')}
            className={`font-telugu-ui flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
              activeTab === 'online'
                ? 'bg-[#102447] text-white shadow-xs dark:bg-amber-400 dark:text-[#102447]'
                : 'bg-white text-stone-700 hover:bg-stone-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span>{t('ఫోటోలు వెతకండి', 'Search Photos')}</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {currentAttribution && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100">
              <span className="font-semibold">
                {t('ప్రస్తుత ఫోటో క్రెడిట్:', 'Photo credit:')}
              </span>{' '}
              {currentAttribution}
            </div>
          )}

          {importError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {importError}
            </div>
          )}

          {activeTab === 'offline' && (
            <div role="tabpanel" className="space-y-3">
              <p className="font-telugu-ui text-xs text-stone-600 sm:text-sm dark:text-slate-300">
                {t(
                  'ఇంటర్నెట్ లేకుండానే పనిచేసే 8 సుందర సీనిక్ బ్యాక్‌గ్రౌండ్స్ — మీ డిజైన్‌కు తగినవి ముందుగా చూపబడ్డాయి.',
                  '8 built-in scenic backdrops ready anytime — best matches for your design shown first.',
                )}
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {recommendedOffline.map((item, idx) => {
                  const isActive = currentBackgroundDataUrl === item.fullUrl;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSelectOfflineItem(item)}
                      className={`group relative flex min-h-[150px] flex-col overflow-hidden rounded-xl border text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102447] dark:focus-visible:outline-amber-400 ${
                        isActive
                          ? 'border-[#102447] bg-[#102447]/5 ring-2 ring-[#102447] dark:border-amber-400 dark:bg-amber-400/10 dark:ring-amber-400'
                          : 'border-stone-200 bg-white hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-amber-400'
                      }`}
                    >
                      <div className="relative h-24 w-full overflow-hidden bg-stone-200 dark:bg-slate-700">
                        <img
                          src={item.previewUrl}
                          alt={item.titleEn}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                        {idx < 2 && (
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-[#102447]">
                            {t('సిఫార్సు', 'Best Match')}
                          </span>
                        )}
                        {isActive && (
                          <span className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#102447] text-white shadow dark:bg-amber-400 dark:text-[#102447]">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-center p-2">
                        <span className="font-telugu-ui line-clamp-1 text-xs font-bold text-stone-900 dark:text-slate-100">
                          {uiLang === 'en' ? item.titleEn : item.titleTe}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'online' && (
            <div role="tabpanel" className="space-y-3.5">
              <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label={t('ఫోటో వెతుకు', 'Search photos')}
                    placeholder={t(
                      'ఉదా: Sunrise Clouds, Night Sky, White Lilies...',
                      'Search: Sunrise Clouds, Night Sky, Mountain Mist...',
                    )}
                    className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-amber-400 dark:focus:outline-amber-400/25"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="font-telugu-ui inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#102447] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#19376d] disabled:opacity-60 dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
                >
                  {isSearching ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{t('వెతుకు', 'Search')}</span>
                </button>
              </form>

              {/* Preset Query Chips */}
              <div className="flex flex-wrap gap-1.5">
                {FREE_BG_QUERY_PRESETS.map((preset) => {
                  const selected = query.trim().toLowerCase() === preset.query.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePresetClick(preset.query)}
                      className={`font-telugu-ui min-h-[44px] rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        selected
                          ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {uiLang === 'en' ? preset.labelEn : preset.labelTe}
                    </button>
                  );
                })}
              </div>

              {searchResult?.degradedOffline && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100"
                >
                  <WifiOff
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <p className="font-telugu-ui font-semibold">
                    {t(
                      'ఇంటర్నెట్ అందుబాటులో లేదు — అంతర్నిర్మిత సీనిక్ బ్యాక్‌గ్రౌండ్స్ చూపబడుతున్నాయి.',
                      'Offline right now — showing built-in scenic backdrops.',
                    )}
                  </p>
                </div>
              )}

              {searchError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  {searchError}
                </div>
              )}

              {isSearching && (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-stone-600 dark:text-slate-300">
                  <Loader2
                    className="h-5 w-5 animate-spin text-[#102447] dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <span className="font-telugu-ui">
                    {t('ఫోటోలు వెతుకుతున్నాము...', 'Searching photos...')}
                  </span>
                </div>
              )}

              {!isSearching && onlineItems.length === 0 && searchResult && (
                <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center text-xs text-stone-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                  {t(
                    'ఈ పదానికి ఫోటోలు కనుగొనబడలేదు. పైనున్న ప్రీసెట్‌లలో ఒకదాన్ని ప్రయత్నించండి.',
                    'No matching photos found. Try one of the chips above or Scenic Presets.',
                  )}
                </div>
              )}

              {!isSearching && onlineItems.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {onlineItems.map((item) => {
                    const isImportingThis = importingId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={Boolean(importingId)}
                        onClick={() => void handleSelectOnlineItem(item)}
                        className="group relative flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white text-left transition hover:border-[#102447] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102447] disabled:cursor-wait disabled:opacity-70 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-amber-400 dark:focus-visible:outline-amber-400"
                      >
                        <div className="relative h-28 w-full overflow-hidden bg-stone-200 dark:bg-slate-700">
                          <img
                            src={item.previewUrl}
                            alt={item.titleEn}
                            loading="lazy"
                            crossOrigin={item.previewUrl.startsWith('data:') ? undefined : 'anonymous'}
                            className="h-full w-full object-cover transition group-hover:scale-105"
                          />
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
                            {getNeutralBadgeLabel(item.provider, t)}
                          </span>
                          {isImportingThis && (
                            <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/60 text-xs font-bold text-white">
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              <span>{t('లోడ్ అవుతోంది...', 'Applying...')}</span>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-1 p-2.5">
                          <p className="font-telugu-ui line-clamp-1 text-xs font-bold text-stone-900 dark:text-slate-100">
                            {uiLang === 'en' ? item.titleEn : item.titleTe}
                          </p>
                          {(item.attribution || item.license) && (
                            <span className="line-clamp-1 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-600 dark:bg-slate-900/70 dark:text-slate-400">
                              {item.attribution || item.license}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 sm:px-5 dark:border-slate-700 dark:bg-slate-950/90">
          <button
            type="button"
            disabled={!currentBackgroundDataUrl || Boolean(importingId)}
            onClick={handleClear}
            className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/70"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('బ్యాక్‌గ్రౌండ్ తొలగించు', 'Clear Background')}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="font-telugu-ui min-h-[44px] rounded-xl bg-[#102447] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#19376d] sm:text-sm dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
          >
            {t('మూసివేయి', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
}
