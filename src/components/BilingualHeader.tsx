import { FolderOpen, Home, Info, Moon, Palette, ShieldCheck, Sun } from 'lucide-react';
import type { UiLanguage } from '../types/poster';

export type AppViewMode = 'home' | 'studio';

interface BilingualHeaderProps {
  activeView: AppViewMode;
  onChangeView: (view: AppViewMode) => void;
  uiLang: UiLanguage;
  onChangeUiLang: (lang: UiLanguage) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  t: (te: string, en: string) => string;
  hasSavedBrand: boolean;
  draftsCount: number;
  onOpenBrandVault: () => void;
  onOpenDrafts: () => void;
  onOpenAbout: () => void;
}

const LANGUAGE_OPTIONS: ReadonlyArray<{ id: UiLanguage; label: string; ariaLabel: string }> = [
  { id: 'te', label: 'తెలుగు', ariaLabel: 'Telugu Only UI' },
  { id: 'en', label: 'EN', ariaLabel: 'English Only UI' },
];

export function BilingualHeader({
  activeView,
  onChangeView,
  uiLang,
  onChangeUiLang,
  isDark,
  onToggleTheme,
  t,
  hasSavedBrand,
  draftsCount,
  onOpenBrandVault,
  onOpenDrafts,
  onOpenAbout,
}: BilingualHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-1.5 px-2 sm:gap-2 sm:px-4">
        {/* Left: Clean Wordmark (no logo icon, no wifi badge, no tagline clutter) + Home/Studio Nav */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onChangeView('home')}
            className="font-telugu-ui min-w-0 truncate whitespace-nowrap text-left text-[11.5px] font-bold tracking-tight text-[#102447] transition hover:text-[#1d4ed8] sm:text-base dark:text-slate-100 dark:hover:text-amber-300"
          >
            <span className="sm:hidden">{t('పోస్టర్ స్టూడియో', 'Poster Studio')}</span>
            <span className="hidden sm:inline">
              {t('తెలుగు చర్చి పోస్టర్ స్టూడియో', 'Telugu Church Poster Studio')}
            </span>
          </button>

          <nav
            aria-label={t('పేజీ నావిగేషన్', 'Primary Navigation')}
            className="hidden items-center gap-1 rounded-lg border border-stone-200 bg-stone-100 p-0.5 md:flex dark:border-slate-700 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => onChangeView('home')}
              aria-current={activeView === 'home' ? 'page' : undefined}
              className={`font-telugu-ui inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                activeView === 'home'
                  ? 'bg-white text-[#102447] shadow-xs dark:bg-slate-950 dark:text-amber-300'
                  : 'text-stone-600 hover:text-stone-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('హోమ్', 'Home')}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeView('studio')}
              aria-current={activeView === 'studio' ? 'page' : undefined}
              className={`font-telugu-ui inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                activeView === 'studio'
                  ? 'bg-white text-[#102447] shadow-xs dark:bg-slate-950 dark:text-amber-300'
                  : 'text-stone-600 hover:text-stone-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('స్టూడియో', 'Studio')}</span>
            </button>
          </nav>
        </div>

        {/* Right: View Switch (mobile), Language (తెలుగు | EN), Theme Toggle, Brand, Drafts, Info */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {/* Mobile quick Home/Studio switch */}
          <button
            type="button"
            onClick={() => onChangeView(activeView === 'home' ? 'studio' : 'home')}
            aria-label={
              activeView === 'home'
                ? t('స్టూడియో తెరవండి', 'Open Studio')
                : t('హోమ్ పేజీ', 'Go to Home')
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 sm:h-9 sm:w-9 md:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {activeView === 'home' ? (
              <Palette className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
            ) : (
              <Home className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
            )}
          </button>

          {/* Two-Option Language Switcher: తెలుగు | EN */}
          <div
            role="group"
            aria-label={t('భాష మార్చండి', 'UI Language Switcher')}
            className="inline-flex shrink-0 items-center rounded-lg border border-stone-200 bg-stone-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = uiLang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeUiLang(opt.id)}
                  aria-pressed={active}
                  aria-label={opt.ariaLabel}
                  className={`font-telugu-ui whitespace-nowrap rounded-md px-1.5 py-1 text-[10.5px] font-bold sm:px-2.5 sm:text-xs ${
                    active
                      ? 'bg-[#102447] text-white shadow-xs dark:bg-amber-400 dark:text-slate-950'
                      : 'text-stone-700 hover:text-stone-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? t('లైట్ మోడ్', 'Switch to Light Mode') : t('డార్క్ మోడ్', 'Switch to Dark Mode')}
            title={isDark ? t('లైట్ మోడ్', 'Light Mode') : t('డార్క్ మోడ్', 'Dark Mode')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 transition hover:bg-stone-50 sm:h-9 sm:w-9 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
          >
            {isDark ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Brand Vault */}
          <button
            type="button"
            onClick={onOpenBrandVault}
            aria-label={t('నా సంఘం బ్రాండ్', 'My Church Brand')}
            className="font-telugu-ui relative inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-lg border border-amber-300/80 bg-amber-50 text-xs font-bold text-[#102447] transition hover:bg-amber-100 sm:h-9 sm:w-auto sm:px-3 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
            <span className="hidden sm:inline">{t('బ్రాండ్', 'My Church Brand')}</span>
            {hasSavedBrand && (
              <span
                className="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-500 sm:static"
                title={t('సేవ్ చేసిన బ్రాండ్ ఉంది', 'Saved brand active')}
              />
            )}
          </button>

          {/* Drafts */}
          <button
            type="button"
            onClick={onOpenDrafts}
            aria-label={t('సేవ్ చేసిన డ్రాఫ్ట్‌లు', 'Drafts')}
            className="font-telugu-ui inline-flex h-8 min-w-[2rem] items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-50 sm:h-9 sm:px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <FolderOpen className="h-4 w-4 shrink-0 text-[#102447] dark:text-amber-300" aria-hidden="true" />
            <span className="hidden lg:inline">{t('డ్రాఫ్ట్‌లు', 'Drafts')}</span>
            {draftsCount > 0 && (
              <span className="inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#102447] px-1 text-[10px] font-bold text-white dark:bg-amber-400 dark:text-slate-950">
                {draftsCount}
              </span>
            )}
          </button>

          {/* About & Legal Info */}
          <button
            type="button"
            onClick={onOpenAbout}
            aria-label={t('స్టూడియో వివరాలు & చట్టపరమైన సమాచారం', 'About & Legal')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 transition hover:bg-stone-50 sm:h-9 sm:w-9 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Info className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
