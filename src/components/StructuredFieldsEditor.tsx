import { useMemo, useState, type ChangeEvent } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  ImagePlus,
  Phone,
  RefreshCw,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { getCuratedVersesForTemplate } from '../lib/bible';
import {
  PORTRAIT_FRAME_LIST,
  QUICK_HONORIFIC_CHIPS,
  buildQuickTimingChips,
  formatVerseDisplayText,
  getPosterTemplate,
  type PrimaryEditableFieldKey,
} from '../lib/poster';
import { normalizeTeluguNFC } from '../lib/telugu';
import {
  compressImageFile,
  DAIVAJANULU_HONORIFIC,
  LOGO_COMPRESSION_OPTIONS,
  PORTRAIT_COMPRESSION_OPTIONS,
} from '../lib/storage';
import type {
  PosterConfig,
  PosterFields,
  UiLanguage,
} from '../types/poster';
import { InlineTeluguInput } from './InlineTeluguInput';

interface StructuredFieldsEditorProps {
  config: PosterConfig;
  onUpdateFields: (updater: (prev: PosterFields) => PosterFields) => void;
  onOpenBiblePicker: () => void;
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
}

const PLAIN_INPUT_CLASS =
  'min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 transition focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-amber-400 dark:focus:outline-amber-400/20';

export function StructuredFieldsEditor({
  config,
  onUpdateFields,
  onOpenBiblePicker,
  uiLang,
  t,
}: StructuredFieldsEditorProps) {
  const templateSpec = getPosterTemplate(config.templateId);
  const fields = config.fields;

  const [showMoreDetails, setShowMoreDetails] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCompressingPortrait, setIsCompressingPortrait] = useState<boolean>(false);
  const [isCompressingLogo, setIsCompressingLogo] = useState<boolean>(false);
  const [isSwappingVerse, setIsSwappingVerse] = useState<boolean>(false);

  const quickTimingChips = useMemo(() => buildQuickTimingChips(), []);

  const primaryKeySet = new Set<PrimaryEditableFieldKey>(
    templateSpec.primaryFields.map((f) => f.key),
  );

  const setTextField = (field: keyof PosterFields, value: string) => {
    onUpdateFields((prev) => ({
      ...prev,
      [field]: normalizeTeluguNFC(value),
    }));
  };

  const setSermonPoint = (index: 0 | 1 | 2, value: string) => {
    onUpdateFields((prev) => {
      const nextPoints: [string, string, string] = [...prev.sermonPoints] as [
        string,
        string,
        string,
      ];
      nextPoints[index] = normalizeTeluguNFC(value);
      return {
        ...prev,
        sermonPoints: nextPoints,
      };
    });
  };

  const handleQuickSwapVerse = async () => {
    if (isSwappingVerse) return;
    setIsSwappingVerse(true);
    try {
      const presets = await getCuratedVersesForTemplate(config.templateId);
      if (presets.length === 0) return;
      const currentIdx = presets.findIndex(
        (item) =>
          (fields.verse.referenceEn && item.selection.referenceEn === fields.verse.referenceEn) ||
          item.selection.textTe === fields.verse.textTe,
      );
      const nextPreset = presets[(currentIdx + 1) % presets.length];
      if (!nextPreset) return;
      onUpdateFields((prev) => ({
        ...prev,
        verse: nextPreset.selection,
      }));
    } catch {
      // Fallback safely to opening full modal if curated JSON fails
      onOpenBiblePicker();
    } finally {
      setIsSwappingVerse(false);
    }
  };

  const handlePortraitUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsCompressingPortrait(true);
    try {
      const dataUrl = await compressImageFile(file, PORTRAIT_COMPRESSION_OPTIONS);
      onUpdateFields((prev) => ({
        ...prev,
        portraitDataUrl: dataUrl,
        showPortrait: true,
      }));
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : 'Unable to process portrait image.',
      );
    } finally {
      setIsCompressingPortrait(false);
    }
  };

  const handleLogoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsCompressingLogo(true);
    try {
      const dataUrl = await compressImageFile(file, LOGO_COMPRESSION_OPTIONS);
      onUpdateFields((prev) => ({
        ...prev,
        churchLogoDataUrl: dataUrl,
      }));
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : 'Unable to process church logo.',
      );
    } finally {
      setIsCompressingLogo(false);
    }
  };

  const isDaivajanuluEnabled = fields.speakerHonorific.trim() === DAIVAJANULU_HONORIFIC;

  const renderPrimaryField = (
    promptKey: PrimaryEditableFieldKey,
    labelTe: string,
    labelEn: string,
  ) => {
    const labelText = t(labelTe, labelEn);

    switch (promptKey) {
      case 'eventTitleTe':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-event-title-te"
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800 dark:text-slate-200"
            >
              {labelText}
            </label>
            <InlineTeluguInput
              id="field-event-title-te"
              value={fields.eventTitleTe}
              onChangeValue={(next) => setTextField('eventTitleTe', next)}
              placeholder={templateSpec.defaultFields.eventTitleTe}
              allowClear
              clearAriaLabel={t('హెడింగ్ ఖాళీ చేయి', 'Clear heading text')}
              inputClassName="text-base font-semibold"
              t={t}
            />
          </div>
        );

      case 'subtitleTe':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-subtitle-te"
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800 dark:text-slate-200"
            >
              {labelText}
            </label>
            <InlineTeluguInput
              id="field-subtitle-te"
              value={fields.subtitleTe}
              onChangeValue={(next) => setTextField('subtitleTe', next)}
              allowClear
              clearAriaLabel={t('ఉపశీర్షిక ఖాళీ చేయి', 'Clear subtitle text')}
              t={t}
            />
          </div>
        );

      case 'dateTimeLabel':
        return (
          <div key={promptKey} className="space-y-1.5">
            <label
              htmlFor="field-datetime-te"
              className="font-telugu-ui flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-slate-200"
            >
              <Clock className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
              <span>{labelText}</span>
            </label>
            <InlineTeluguInput
              id="field-datetime-te"
              value={fields.dateTimeLabel}
              onChangeValue={(next) => setTextField('dateTimeLabel', next)}
              allowClear
              clearAriaLabel={t('సమయం ఖాళీ చేయి', 'Clear schedule text')}
              t={t}
            />
            <div
              role="group"
              aria-label={t('1-ట్యాప్ సమయ ఎంపికలు', '1-Tap Timing Presets')}
              className="flex flex-wrap gap-1.5 pt-0.5"
            >
              {quickTimingChips.map((chip) => {
                const active = fields.dateTimeLabel === chip.value;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTextField('dateTimeLabel', chip.value)}
                    className={`font-telugu-ui min-h-[38px] shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#102447] dark:focus-visible:outline-amber-400 ${
                      active
                        ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                        : 'border-amber-200 bg-amber-50/70 text-stone-800 hover:bg-amber-100 dark:border-amber-700/50 dark:bg-amber-950/35 dark:text-amber-100 dark:hover:bg-amber-900/45'
                    }`}
                  >
                    <span>{uiLang === 'en' ? chip.chipLabelEn : chip.chipLabelTe}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'venueOrAddress':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-venue-te"
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800 dark:text-slate-200"
            >
              {labelText}
            </label>
            <InlineTeluguInput
              id="field-venue-te"
              value={fields.venueOrAddress}
              onChangeValue={(next) => setTextField('venueOrAddress', next)}
              allowClear
              clearAriaLabel={t('చిరునామా ఖాళీ చేయి', 'Clear location text')}
              t={t}
            />
          </div>
        );

      case 'speakerOrHonoreeName':
        return (
          <div
            key={promptKey}
            className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="field-speaker-te"
                className="font-telugu-ui block text-sm font-semibold text-stone-800 dark:text-slate-200"
              >
                {labelText}
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={isDaivajanuluEnabled}
                  onClick={() =>
                    onUpdateFields((prev) => ({
                      ...prev,
                      speakerHonorific:
                        prev.speakerHonorific.trim() === DAIVAJANULU_HONORIFIC
                          ? ''
                          : DAIVAJANULU_HONORIFIC,
                    }))
                  }
                  className={`font-telugu-ui inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#102447] dark:focus-visible:outline-amber-400 ${
                    isDaivajanuluEnabled
                      ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                      : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>దైవజనులు</span>
                </button>
                {QUICK_HONORIFIC_CHIPS.slice(1).map((titleChip) => {
                  const active = fields.speakerHonorific.trim() === titleChip;
                  return (
                    <button
                      key={titleChip}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setTextField('speakerHonorific', active ? '' : titleChip)
                      }
                      className={`font-telugu-ui min-h-[38px] rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#102447] dark:focus-visible:outline-amber-400 ${
                        active
                          ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {titleChip}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <InlineTeluguInput
                id="field-speaker-honorific"
                ariaLabel={t('గౌరవ పదవి', 'Speaker Honorific')}
                value={fields.speakerHonorific}
                onChangeValue={(next) => setTextField('speakerHonorific', next)}
                placeholder={t('గౌరవ పదవి (ఐచ్ఛికం)', 'Honorific (optional)')}
                allowClear
                clearAriaLabel={t('గౌరవ పదవి ఖాళీ చేయి', 'Clear honorific text')}
                t={t}
              />
              <InlineTeluguInput
                id="field-speaker-te"
                value={fields.speakerOrHonoreeName}
                onChangeValue={(next) => setTextField('speakerOrHonoreeName', next)}
                placeholder={t('పేరు నమోదు చేయండి...', 'Enter name...')}
                allowClear
                clearAriaLabel={t('పేరు ఖాళీ చేయి', 'Clear name text')}
                inputClassName="font-medium"
                t={t}
              />
            </div>

            {templateSpec.supportsPortrait && (
              <div className="space-y-2.5 border-t border-stone-200/80 pt-2.5 dark:border-slate-700">
                <div className="flex flex-wrap items-center gap-2">
                  {fields.portraitDataUrl && (
                    <img
                      src={fields.portraitDataUrl}
                      alt={t('ప్రస్తుత ఫోటో ప్రివ్యూ', 'Current speaker portrait')}
                      className="h-11 w-11 shrink-0 rounded-full border-2 border-amber-400 object-cover shadow-xs"
                    />
                  )}
                  <label className="font-telugu-ui inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
                    <ImagePlus
                      className="h-4 w-4 text-[#102447] dark:text-amber-300"
                      aria-hidden="true"
                    />
                    <span>
                      {isCompressingPortrait
                        ? t('ప్రాసెస్ అవుతోంది...', 'Compressing...')
                        : fields.portraitDataUrl
                          ? t('ఫోటో మార్చండి', 'Change Photo')
                          : t('ఫోటో చేర్చండి', 'Add Portrait Photo')}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePortraitUpload}
                      className="sr-only"
                    />
                  </label>

                  {fields.portraitDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateFields((prev) => ({
                          ...prev,
                          portraitDataUrl: undefined,
                          showPortrait: false,
                        }))
                      }
                      aria-label={t('ఫోటో తొలగించు', 'Remove Portrait Photo')}
                      className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t('తొలగించు', 'Remove')}</span>
                    </button>
                  )}
                </div>

                <div
                  role="group"
                  aria-label={t('ఫోటో ఫ్రేమ్ శైలి', 'Portrait Frame Style')}
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {PORTRAIT_FRAME_LIST.map((frame) => {
                    const active = fields.portraitFrameStyle === frame.id;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onUpdateFields((prev) => ({
                            ...prev,
                            portraitFrameStyle: frame.id,
                            showPortrait:
                              frame.id !== 'none' && prev.portraitDataUrl
                                ? true
                                : prev.showPortrait,
                          }))
                        }
                        className={`font-telugu-ui min-h-[38px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#102447] dark:focus-visible:outline-amber-400 ${
                          active
                            ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                            : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {uiLang === 'en' ? frame.nameEn : frame.nameTe}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );

      case 'sermonPoints':
        return (
          <div
            key={promptKey}
            className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-800/70 dark:bg-emerald-950/30"
          >
            <p className="font-telugu-ui text-sm font-bold text-emerald-950 dark:text-emerald-200">
              {labelText}
            </p>
            {[0, 1, 2].map((idx) => {
              const pointIdx = idx as 0 | 1 | 2;
              return (
                <div key={`sermonPoint${pointIdx}`}>
                  <label
                    htmlFor={`field-sermon-point-${pointIdx}`}
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-emerald-900 dark:text-emerald-300"
                  >
                    {t(`ముఖ్యాంశం ${pointIdx + 1}`, `Point ${pointIdx + 1}`)}
                  </label>
                  <InlineTeluguInput
                    id={`field-sermon-point-${pointIdx}`}
                    value={fields.sermonPoints[pointIdx]}
                    onChangeValue={(next) => setSermonPoint(pointIdx, next)}
                    inputClassName="border-emerald-300 focus:border-emerald-700 focus:outline-emerald-700/20 dark:border-emerald-700/80 dark:focus:border-emerald-400 dark:focus:outline-emerald-400/20"
                    t={t}
                  />
                </div>
              );
            })}
          </div>
        );

      case 'sermonApplication':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-sermon-application"
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800 dark:text-slate-200"
            >
              {labelText}
            </label>
            <InlineTeluguInput
              id="field-sermon-application"
              multiline
              rows={2}
              value={fields.sermonApplication}
              onChangeValue={(next) => setTextField('sermonApplication', next)}
              t={t}
            />
          </div>
        );

      case 'verse':
        return (
          <div
            key={promptKey}
            className="rounded-xl border border-amber-300 bg-amber-50/50 p-3 dark:border-amber-700/60 dark:bg-amber-950/25"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <BookOpen
                  className="h-4 w-4 text-amber-800 dark:text-amber-300"
                  aria-hidden="true"
                />
                <span className="font-telugu-ui text-sm font-bold text-stone-900 dark:text-slate-100">
                  {labelText}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200 dark:bg-slate-800 dark:text-amber-200 dark:ring-amber-700/60">
                  {fields.verse.source === 'irv-te'
                    ? t('తెలుగు బైబిల్', 'Telugu Bible')
                    : t('స్వంత వాక్యం', 'Custom Verse')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSwappingVerse}
                  onClick={() => void handleQuickSwapVerse()}
                  className="font-telugu-ui inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3 py-1.5 text-xs font-bold text-[#102447] transition hover:bg-amber-50 disabled:opacity-60 dark:border-amber-600/80 dark:bg-slate-800 dark:text-amber-200 dark:hover:bg-slate-700"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSwappingVerse ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{t('తదుపరి వాక్యం', 'Next Verse')}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenBiblePicker}
                  className="font-telugu-ui min-h-[42px] rounded-xl bg-[#102447] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#19376d] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                >
                  {t('వాక్యం మార్చు / ఎంచుకోండి', 'Pick Bible Verse')}
                </button>
              </div>
            </div>

            <div className="mt-2.5 rounded-lg border border-amber-200/80 bg-white p-3 dark:border-amber-800/50 dark:bg-slate-800/90">
              <p className="font-telugu-ui text-sm leading-relaxed text-stone-900 dark:text-slate-100">
                {formatVerseDisplayText(fields.verse.textTe, '“', '”')}
              </p>
              <p className="font-telugu-ui mt-1 text-xs font-bold text-[#102447] dark:text-amber-300">
                — {fields.verse.referenceTe}
                {fields.verse.referenceEn ? ` (${fields.verse.referenceEn})` : ''}
              </p>
              {fields.showEnglishVerse && fields.verse.textEn && (
                <p className="mt-1.5 border-t border-stone-100 pt-1.5 text-xs italic text-stone-600 dark:border-slate-700 dark:text-slate-300">
                  {formatVerseDisplayText(fields.verse.textEn, '“', '”')}
                </p>
              )}
            </div>

            <label className="mt-2 inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={fields.showEnglishVerse}
                onChange={(e) =>
                  onUpdateFields((prev) => ({
                    ...prev,
                    showEnglishVerse: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-stone-300 accent-[#102447] dark:border-slate-600 dark:accent-amber-400"
              />
              <span className="font-telugu-ui">
                {t('పోస్టర్‌లో ఆంగ్ల వాక్యం కూడా చూపు', 'Show parallel English verse on poster')}
              </span>
            </label>
          </div>
        );

      case 'customNote':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-custom-note"
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800 dark:text-slate-200"
            >
              {labelText}
            </label>
            <InlineTeluguInput
              id="field-custom-note"
              value={fields.customNote}
              onChangeValue={(next) => setTextField('customNote', next)}
              allowClear
              clearAriaLabel={t('గమనిక ఖాళీ చేయి', 'Clear note text')}
              t={t}
            />
          </div>
        );

      case 'contactPhone':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-contact-phone"
              className="font-telugu-ui mb-1 flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-slate-200"
            >
              <Phone className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
              <span>{labelText}</span>
            </label>
            <input
              id="field-contact-phone"
              type="tel"
              value={fields.contactPhone}
              onChange={(e) => setTextField('contactPhone', e.currentTarget.value)}
              className={PLAIN_INPUT_CLASS}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <section
      aria-labelledby="step-2-heading"
      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-[#102447]/10 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-[#102447] dark:bg-amber-400/15 dark:text-amber-300">
            {t('దశ 2', 'Step 2')}
          </span>
          <h2
            id="step-2-heading"
            className="font-telugu-ui mt-1 text-base font-bold text-stone-900 dark:text-slate-100"
          >
            {t('వివరాలు నమోదు చేయండి', 'Edit Poster Details')}
          </h2>
          <p className="font-telugu-ui mt-0.5 text-[11px] text-stone-500 dark:text-slate-400">
            {t(
              'ఏ బాక్స్‌లోనైనా ఇంగ్లీష్‌లో టైప్ చేయండి లేదా మైక్ నొక్కండి',
              'Type Tenglish or tap the mic right inside any box',
            )}
          </p>
        </div>
        <span className="font-telugu-ui text-xs font-medium text-stone-500 dark:text-slate-400">
          {uiLang === 'en' ? templateSpec.nameEn : templateSpec.nameTe}
        </span>
      </div>

      <div className="space-y-4">
        {uploadError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {uploadError}
          </div>
        )}

        <div className="space-y-3.5">
          {templateSpec.primaryFields.map((prompt) =>
            renderPrimaryField(prompt.key, prompt.labelTe, prompt.labelEn),
          )}
        </div>

        {/* Collapsible Secondary & Church Header Fields */}
        <div className="border-t border-stone-200 pt-3 dark:border-slate-700">
          <button
            type="button"
            aria-expanded={showMoreDetails}
            onClick={() => setShowMoreDetails((prev) => !prev)}
            className="font-telugu-ui inline-flex min-h-[44px] w-full items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm font-semibold text-stone-800 transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <span>
              {t(
                'మరిన్ని వివరాలు & సంఘం పేరు / లోగో',
                'More Details & Church Name / Logo',
              )}
            </span>
            {showMoreDetails ? (
              <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          {showMoreDetails && (
            <div className="mt-3 space-y-3 rounded-xl border border-stone-200 bg-stone-50/50 p-3 dark:border-slate-700 dark:bg-slate-800/40">
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label
                    htmlFor="field-church-name-te"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('సంఘం పేరు (తెలుగు)', 'Church Name (Telugu)')}
                  </label>
                  <InlineTeluguInput
                    id="field-church-name-te"
                    value={fields.churchNameTe}
                    onChangeValue={(next) => setTextField('churchNameTe', next)}
                    allowClear
                    clearAriaLabel={t('సంఘం పేరు ఖాళీ చేయి', 'Clear church name')}
                    t={t}
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-church-name-en"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('సంఘం పేరు (English)', 'Church Name (English)')}
                  </label>
                  <input
                    id="field-church-name-en"
                    type="text"
                    value={fields.churchNameEn}
                    onChange={(e) => setTextField('churchNameEn', e.currentTarget.value)}
                    className={PLAIN_INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="font-telugu-ui inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
                  <ImagePlus
                    className="h-4 w-4 text-[#102447] dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <span>
                    {isCompressingLogo
                      ? t('అప్‌లోడ్ అవుతోంది...', 'Compressing...')
                      : fields.churchLogoDataUrl
                        ? t('సంఘం లోగో మార్చు', 'Change Church Logo')
                        : t('సంఘం లోగో చేర్చు', 'Upload Church Logo')}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>

                {fields.churchLogoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateFields((prev) => ({
                        ...prev,
                        churchLogoDataUrl: undefined,
                      }))
                    }
                    className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t('లోగో తొలగించు', 'Remove Logo')}</span>
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor="field-event-title-en"
                  className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                >
                  {t('కూడిక బ్యాడ్జ్ / ఆంగ్ల శీర్షిక', 'English Badge / Title')}
                </label>
                <input
                  id="field-event-title-en"
                  type="text"
                  value={fields.eventTitleEn}
                  onChange={(e) => setTextField('eventTitleEn', e.currentTarget.value)}
                  className={PLAIN_INPUT_CLASS}
                />
              </div>

              {!primaryKeySet.has('subtitleTe') && (
                <div>
                  <label
                    htmlFor="field-extra-subtitle"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('ఉపశీర్షిక (తెలుగు)', 'Subtitle (Telugu)')}
                  </label>
                  <InlineTeluguInput
                    id="field-extra-subtitle"
                    value={fields.subtitleTe}
                    onChangeValue={(next) => setTextField('subtitleTe', next)}
                    allowClear
                    clearAriaLabel={t('ఉపశీర్షిక ఖాళీ చేయి', 'Clear subtitle text')}
                    t={t}
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="field-secondary-timing"
                  className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                >
                  {t('రెండవ సమయం / కార్యక్రమ వివరాలు', 'Secondary Service Timing / Schedule')}
                </label>
                <InlineTeluguInput
                  id="field-secondary-timing"
                  value={fields.secondaryTimingLabel}
                  onChangeValue={(next) => setTextField('secondaryTimingLabel', next)}
                  allowClear
                  clearAriaLabel={t('రెండవ సమయం ఖాళీ చేయి', 'Clear secondary timing')}
                  t={t}
                />
              </div>

              {!primaryKeySet.has('venueOrAddress') && (
                <div>
                  <label
                    htmlFor="field-extra-venue"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('వేదిక / చిరునామా', 'Venue / Address')}
                  </label>
                  <InlineTeluguInput
                    id="field-extra-venue"
                    value={fields.venueOrAddress}
                    onChangeValue={(next) => setTextField('venueOrAddress', next)}
                    allowClear
                    clearAriaLabel={t('చిరునామా ఖాళీ చేయి', 'Clear location text')}
                    t={t}
                  />
                </div>
              )}

              {!primaryKeySet.has('customNote') && (
                <div>
                  <label
                    htmlFor="field-extra-note"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('ప్రత్యేక గమనిక', 'Special Note')}
                  </label>
                  <InlineTeluguInput
                    id="field-extra-note"
                    value={fields.customNote}
                    onChangeValue={(next) => setTextField('customNote', next)}
                    allowClear
                    clearAriaLabel={t('గమనిక ఖాళీ చేయి', 'Clear note text')}
                    t={t}
                  />
                </div>
              )}

              {!primaryKeySet.has('contactPhone') && (
                <div>
                  <label
                    htmlFor="field-extra-phone"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('సంప్రదింపు ఫోన్', 'Contact Phone')}
                  </label>
                  <input
                    id="field-extra-phone"
                    type="tel"
                    value={fields.contactPhone}
                    onChange={(e) => setTextField('contactPhone', e.currentTarget.value)}
                    className={PLAIN_INPUT_CLASS}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
