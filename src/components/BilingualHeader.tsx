import { BookmarkCheck, FolderOpen, Info, Wifi, WifiOff } from 'lucide-react';
import type { UiLanguage } from '../types/poster';

interface BilingualHeaderProps {
  uiLang: UiLanguage;
  onChangeUiLang: (lang: UiLanguage) => void;
  t: (te: string, en: string) => string;
  hasSavedBrand: boolean;
  draftsCount: number;
  isOnline: boolean;
  onOpenBrandVault: () => void;
  onOpenDrafts: () => void;
  onOpenAbout: () => void;
}

const LANG_OPTIONS: Array<{ id: UiLanguage; label: string; ariaLabel: string }> = [
  { id: 'bilingual', label: 'తె+EN', ariaLabel: 'Bilingual Telugu and English UI' },
  { id: 'te', label: 'తెలుగు', ariaLabel: 'Telugu Only UI' },
  { id: 'en', label: 'EN', ariaLabel: 'English Only UI' },
];

export function BilingualHeader({
  uiLang,
  onChangeUiLang,
  t,
  hasSavedBrand,
  draftsCount,
  isOnline,
  onOpenBrandVault,
  onOpenDrafts,
  onOpenAbout,
}: BilingualHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-amber-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-3 py-1.5 sm:px-6 sm:py-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <img
              src="/icons/icon.svg"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-xl border border-amber-300/70 bg-[#102447] shadow-xs sm:h-10 sm:w-10"
            />
            <div className="min-w-0">
              <h1 className="font-telugu-ui truncate text-sm font-bold leading-tight text-[#102447] sm:text-lg">
                {t('తెలుగు చర్చి పోస్టర్ స్టూడియో', 'Telugu Church Poster Studio')}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-stone-600 sm:text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800 ring-1 ring-emerald-200">
                  {isOnline ? (
                    <Wifi className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <WifiOff className="h-3 w-3" aria-hidden="true" />
                  )}
                  {isOnline
                    ? t('ఆఫ్‌లైన్ సిద్ధం', 'Offline Ready')
                    : t('ఆఫ్‌లైన్ మోడ్', 'Offline Mode')}
                </span>
                <span className="hidden text-stone-500 sm:inline">
                  {t('ఉచితం • ప్రకటనలు & వాటర్‌మార్క్ లేవు', '100% Free • Zero Ads • No Watermark')}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAbout}
            aria-label={t('వివరాలు & గోప్యత', 'About, Offline & Legal Info')}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-stone-700 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102447] lg:hidden"
          >
            <Info className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-1.5 overflow-x-auto sm:flex-wrap lg:justify-end">
          <div
            role="group"
            aria-label={t('భాష ఎంపిక', 'UI Language Switcher')}
            className="inline-flex shrink-0 rounded-xl border border-stone-200 bg-stone-100 p-0.5"
          >
            {LANG_OPTIONS.map((option) => {
              const active = uiLang === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  aria-label={option.ariaLabel}
                  onClick={() => onChangeUiLang(option.id)}
                  className={`font-telugu-ui min-h-[40px] rounded-lg px-2 py-1 text-[11px] font-semibold transition sm:min-h-[44px] sm:px-3 sm:text-xs ${
                    active
                      ? 'bg-[#102447] text-white shadow-xs'
                      : 'text-stone-700 hover:bg-white/70'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenBrandVault}
              aria-label={t('నా సంఘం బ్రాండ్', 'My Church Brand')}
              className="font-telugu-ui inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-950 transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 sm:min-h-[44px] sm:px-3 sm:text-sm"
            >
              <BookmarkCheck className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span className="whitespace-nowrap sm:hidden">{t('బ్రాండ్', 'Brand')}</span>
              <span className="hidden sm:inline">{t('నా సంఘం బ్రాండ్', 'My Church Brand')}</span>
              {hasSavedBrand && (
                <span
                  aria-label="Brand saved"
                  className="h-2 w-2 rounded-full bg-emerald-600"
                />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenDrafts}
              className="font-telugu-ui inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102447] sm:min-h-[44px] sm:px-3 sm:text-sm"
            >
              <FolderOpen className="h-4 w-4 text-[#102447]" aria-hidden="true" />
              <span>{t('డ్రాఫ్ట్‌లు', 'Drafts')}</span>
              {draftsCount > 0 && (
                <span className="rounded-full bg-[#102447] px-1.5 py-0.5 text-[11px] font-bold text-white">
                  {draftsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAbout}
              aria-label={t('వివరాలు & గోప్యత', 'About, Offline & Legal Info')}
              className="hidden min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102447] lg:inline-flex"
            >
              <Info className="h-4 w-4" aria-hidden="true" />
              <span className="font-telugu-ui">{t('వివరాలు', 'About')}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
