import {
  BookOpenText,
  Cake,
  Church,
  Cross,
  Flame,
  Flower2,
  Home,
  MoonStar,
  Sparkles,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { TEMPLATE_LIST } from '../lib/poster';
import type { TemplateId, UiLanguage } from '../types/poster';

interface TemplatePickerProps {
  selectedTemplateId: TemplateId;
  onSelectTemplate: (templateId: TemplateId) => void;
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
}

const TEMPLATE_ICONS: Record<TemplateId, ReactNode> = {
  'sunday-worship': <Church className="h-5 w-5" aria-hidden="true" />,
  'fasting-prayer': <Flame className="h-5 w-5" aria-hidden="true" />,
  'all-night-prayer': <MoonStar className="h-5 w-5" aria-hidden="true" />,
  'house-dedication': <Home className="h-5 w-5" aria-hidden="true" />,
  'revival-gospel': <Cross className="h-5 w-5" aria-hidden="true" />,
  'vbs-announcement': <Sparkles className="h-5 w-5" aria-hidden="true" />,
  'birthday-blessing': <Cake className="h-5 w-5" aria-hidden="true" />,
  'condolence-memorial': <Flower2 className="h-5 w-5" aria-hidden="true" />,
  'sermon-takeaway': <BookOpenText className="h-5 w-5" aria-hidden="true" />,
};

export function TemplatePicker({
  selectedTemplateId,
  onSelectTemplate,
  uiLang,
  t,
}: TemplatePickerProps) {
  return (
    <section
      aria-labelledby="step-1-heading"
      className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs sm:p-4"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-[#102447]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#102447]">
            {t('దశ 1', 'Step 1')}
          </span>
          <h2
            id="step-1-heading"
            className="font-telugu-ui mt-1 text-base font-bold text-stone-900 sm:text-lg"
          >
            {t('కూడిక / సందర్భం ఎంచుకోండి', 'Choose Church Template')}
          </h2>
        </div>
        <span className="text-xs font-medium text-stone-500">
          {t('9 1-ట్యాప్ టెంప్లేట్లు', '9 1-Tap Templates')}
        </span>
      </div>

      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1.5 sm:grid sm:grid-cols-2 sm:gap-2.5 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
        {TEMPLATE_LIST.map((spec) => {
          const isSelected = spec.id === selectedTemplateId;
          const isMemorial = spec.id === 'condolence-memorial';

          return (
            <button
              key={spec.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectTemplate(spec.id)}
              className={`font-telugu-ui group flex min-h-[68px] w-[196px] shrink-0 snap-start items-start gap-2.5 rounded-xl border p-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102447] sm:min-h-[76px] sm:w-auto sm:gap-3 sm:p-3 ${
                isSelected
                  ? isMemorial
                    ? 'border-slate-700 bg-slate-100 ring-2 ring-slate-600'
                    : 'border-amber-500 bg-amber-50/90 ring-2 ring-amber-400'
                  : 'border-stone-200 bg-stone-50/60 hover:border-stone-300 hover:bg-white'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                  isSelected
                    ? isMemorial
                      ? 'bg-slate-700 text-white'
                      : 'bg-[#102447] text-amber-300'
                    : 'bg-white text-[#102447] ring-1 ring-stone-200'
                }`}
              >
                {TEMPLATE_ICONS[spec.id]}
              </span>

              <span className="min-w-0 flex-1">
                {uiLang !== 'en' && (
                  <span className="block truncate text-sm font-bold text-stone-900">
                    {spec.nameTe}
                  </span>
                )}
                {uiLang !== 'te' && (
                  <span
                    className={`block truncate ${
                      uiLang === 'en'
                        ? 'text-sm font-bold text-stone-900'
                        : 'text-xs font-medium text-stone-600'
                    }`}
                  >
                    {spec.nameEn}
                  </span>
                )}
                <span className="mt-1 inline-block rounded-md bg-white/80 px-1.5 py-0.5 text-[11px] font-medium text-stone-600 ring-1 ring-stone-200/80">
                  {uiLang === 'en' ? spec.categoryEn : spec.categoryTe}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
