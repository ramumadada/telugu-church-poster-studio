import {
  ArrowRight,
  BookOpen,
  CalendarHeart,
  Flame,
  HeartHandshake,
  Home as HomeIcon,
  MessageSquareHeart,
  MoonStar,
  Sparkles,
  SunMedium,
  Wand2,
  type LucideIcon,
} from 'lucide-react';
import { TEMPLATE_LIST } from '../lib/poster';
import type {
  DailyShowcaseCard,
  DailyShowcasePack,
  PosterConfig,
  SeasonalEventId,
  TemplateId,
  UiLanguage,
} from '../types/poster';
import { DailyEventShowcase } from './DailyEventShowcase';
import { StudioAeoGrowthSection } from './StudioAeoGrowthSection';
import { StudioFooter } from './StudioFooter';

interface HomePageProps {
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
  activeConfig: PosterConfig;
  showcasePack: DailyShowcasePack | null;
  isLoadingShowcase: boolean;
  seasonOverride: SeasonalEventId | '';
  onChangeSeason: (season: SeasonalEventId | '') => void;
  onSelectTemplateAndOpen: (templateId: TemplateId) => void;
  onSelectShowcaseCardAndOpen: (card: DailyShowcaseCard, preserveBrand: boolean) => void;
  onOpenStudio: () => void;
  onOpenQuickIdeas: () => void;
  onOpenLegal: () => void;
}

const TEMPLATE_ICON_MAP: Record<TemplateId, LucideIcon> = {
  'sunday-worship': SunMedium,
  'fasting-prayer': Flame,
  'all-night-prayer': MoonStar,
  'house-dedication': HomeIcon,
  'revival-gospel': Sparkles,
  'vbs-announcement': CalendarHeart,
  'birthday-blessing': HeartHandshake,
  'condolence-memorial': MessageSquareHeart,
  'sermon-takeaway': BookOpen,
};

export function HomePage({
  uiLang,
  t,
  activeConfig,
  showcasePack,
  isLoadingShowcase,
  seasonOverride,
  onChangeSeason,
  onSelectTemplateAndOpen,
  onSelectShowcaseCardAndOpen,
  onOpenStudio,
  onOpenQuickIdeas,
  onOpenLegal,
}: HomePageProps) {
  return (
    <div className="bg-stone-50 text-stone-900 dark:bg-slate-950 dark:text-slate-100">
      <main className="mx-auto max-w-7xl space-y-8 px-4 pt-6 pb-8 sm:space-y-10 sm:px-6 sm:pt-10">
        {/* Clean Editorial Hero */}
        <section className="overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-br from-[#102447] via-[#15315f] to-[#0a1830] px-5 py-8 text-white shadow-md sm:px-10 sm:py-12 dark:border-slate-700">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h1 className="font-telugu-display text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                {t(
                  'సెకన్లలో అందమైన తెలుగు చర్చి పోస్టర్లు తయారు చేయండి',
                  'Create Crisp Telugu Church Posters in Seconds',
                )}
              </h1>

              <p className="font-telugu-ui max-w-xl text-sm leading-relaxed text-stone-200 sm:text-base">
                {t(
                  'ఆదివారం ఆరాధన, ఉపవాస ప్రార్థన, సువార్త సభలు మరియు పండుగల కోసం స్వచ్ఛమైన తెలుగు ఫాంట్లు, బైబిల్ వాక్యాలు మరియు వాట్సాప్ షేరింగ్‌తో సులభమైన పోస్టర్ ఎడిటర్.',
                  'Design Sunday Worship, Fasting Prayer, Revival, VBS, and seasonal WhatsApp posters with authentic Telugu fonts, inline Tenglish typing, voice input, and built-in Scripture lookup.',
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenStudio}
                  className="font-telugu-ui inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-[#102447] shadow-sm transition hover:bg-amber-300"
                >
                  <span>{t('పోస్టర్ తయారు చేయండి', 'Open Poster Studio')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onOpenQuickIdeas}
                  className="font-telugu-ui inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <Wand2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>{t('త్వరిత ఆలోచనలు', 'Quick Ideas')}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 lg:col-span-5">
              {[
                { val: '9', labelTe: 'టెంప్లేట్లు', labelEn: 'Templates' },
                { val: '12', labelTe: 'ఫిల్టర్లు', labelEn: 'Filters' },
                { val: '66', labelTe: 'బైబిల్ పుస్తకాలు', labelEn: 'Bible Books' },
              ].map((stat) => (
                <div
                  key={stat.labelEn}
                  className="rounded-2xl border border-white/15 bg-white/10 px-3 py-4 text-center backdrop-blur-xs"
                >
                  <div className="text-2xl font-extrabold text-amber-300 sm:text-3xl">
                    {stat.val}
                  </div>
                  <div className="font-telugu-ui mt-1 text-[11px] font-medium text-stone-200 sm:text-xs">
                    {t(stat.labelTe, stat.labelEn)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 9 Ready Church Templates */}
        <section id="templates" aria-labelledby="home-templates-heading" className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="home-templates-heading"
                className="font-telugu-ui text-lg font-bold text-stone-900 sm:text-xl dark:text-slate-100"
              >
                {t('టెంప్లేట్ ఎంచుకుని ప్రారంభించండి', 'Start With a Ready Template')}
              </h2>
              <p className="font-telugu-ui text-xs text-stone-600 sm:text-sm dark:text-slate-400">
                {t(
                  'ఏ కార్డుపైనైనా క్లిక్ చేసి వెంటనే ఎడిటర్‌లో మార్చుకోండి.',
                  'Tap any card to open the side-by-side editor with live preview.',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenStudio}
              className="font-telugu-ui text-xs font-bold text-[#102447] underline underline-offset-4 hover:text-amber-700 dark:text-amber-300 dark:hover:text-amber-200"
            >
              {t('స్టూడియోకు వెళ్ళండి', 'Go to Studio')} →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TEMPLATE_LIST.map((tpl) => {
              const Icon = TEMPLATE_ICON_MAP[tpl.id];
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplateAndOpen(tpl.id)}
                  className="group flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-400/70"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#102447] text-amber-300 transition group-hover:bg-amber-400 group-hover:text-[#102447] dark:bg-slate-800 dark:text-amber-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-telugu-ui truncate text-sm font-bold text-stone-900 dark:text-slate-100">
                      {t(tpl.nameTe, tpl.nameEn)}
                    </div>
                    <div className="font-telugu-ui mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                      {t(tpl.categoryTe, tpl.categoryEn)}
                    </div>
                  </div>
                  <ArrowRight
                    className="mt-1 h-4 w-4 shrink-0 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-[#102447] dark:group-hover:text-amber-300"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily Seasonal Showcase */}
        <section id="samples" className="scroll-mt-20">
          <DailyEventShowcase
            pack={showcasePack}
            isLoading={isLoadingShowcase}
            seasonOverride={seasonOverride}
            onChangeSeason={onChangeSeason}
            onSelectShowcaseCard={onSelectShowcaseCardAndOpen}
            uiLang={uiLang}
            t={t}
          />
        </section>

        {/* Bilingual Guide, Comparison, WhatsApp Invite & FAQ */}
        <div id="faq" className="scroll-mt-20">
          <StudioAeoGrowthSection
            uiLang={uiLang}
            t={t}
            activeConfig={activeConfig}
          />
        </div>
      </main>

      <div id="contact">
        <StudioFooter onOpenLegal={onOpenLegal} t={t} />
      </div>
    </div>
  );
}
