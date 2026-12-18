import { useMemo, useRef, useState, type ChangeEvent } from 'react';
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
  X,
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
import {
  PhoneticTeluguBar,
  type ActiveTeluguFieldTarget,
} from './PhoneticTeluguBar';

interface StructuredFieldsEditorProps {
  config: PosterConfig;
  onUpdateFields: (updater: (prev: PosterFields) => PosterFields) => void;
  onOpenBiblePicker: () => void;
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
}

type FocusableFieldId =
  | 'eventTitleTe'
  | 'subtitleTe'
  | 'dateTimeLabel'
  | 'secondaryTimingLabel'
  | 'venueOrAddress'
  | 'speakerOrHonoreeName'
  | 'customNote'
  | 'sermonPoint0'
  | 'sermonPoint1'
  | 'sermonPoint2'
  | 'sermonApplication'
  | 'churchNameTe';

export function StructuredFieldsEditor({
  config,
  onUpdateFields,
  onOpenBiblePicker,
  uiLang,
  t,
}: StructuredFieldsEditorProps) {
  const templateSpec = getPosterTemplate(config.templateId);
  const fields = config.fields;

  const [activeFieldId, setActiveFieldId] = useState<FocusableFieldId>('eventTitleTe');
  const [activeCaretPos, setActiveCaretPos] = useState<number | null>(null);
  const [showMoreDetails, setShowMoreDetails] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCompressingPortrait, setIsCompressingPortrait] = useState<boolean>(false);
  const [isCompressingLogo, setIsCompressingLogo] = useState<boolean>(false);
  const [isSwappingVerse, setIsSwappingVerse] = useState<boolean>(false);
  const activeInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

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

  const applyBarTextField = (
    field: keyof PosterFields,
    val: string,
    nextCaret?: number,
  ) => {
    setTextField(field, val);
    setActiveCaretPos(typeof nextCaret === 'number' ? nextCaret : val.length);
  };

  const applyBarSermonPoint = (
    index: 0 | 1 | 2,
    val: string,
    nextCaret?: number,
  ) => {
    setSermonPoint(index, val);
    setActiveCaretPos(typeof nextCaret === 'number' ? nextCaret : val.length);
  };

  const buildActiveTarget = (): ActiveTeluguFieldTarget => {
    switch (activeFieldId) {
      case 'subtitleTe':
        return {
          id: 'subtitleTe',
          labelTe: 'ఉపశీర్షిక / సందేశం',
          labelEn: 'Subtitle / Focus',
          value: fields.subtitleTe,
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) => applyBarTextField('subtitleTe', val, nextCaret),
        };
      case 'dateTimeLabel':
        return {
          id: 'dateTimeLabel',
          labelTe: 'తేదీ & సమయం',
          labelEn: 'Date & Time',
          value: fields.dateTimeLabel,
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) => applyBarTextField('dateTimeLabel', val, nextCaret),
        };
      case 'secondaryTimingLabel':
        return {
          id: 'secondaryTimingLabel',
          labelTe: 'రెండవ సమయం / వివరాలు',
          labelEn: 'Secondary Timing',
          value: fields.secondaryTimingLabel,
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) =>
            applyBarTextField('secondaryTimingLabel', val, nextCaret),
        };
      case 'venueOrAddress':
        return {
          id: 'venueOrAddress',
          labelTe: 'వేదిక / చిరునామా',
          labelEn: 'Venue / Address',
          value: fields.venueOrAddress,
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) => applyBarTextField('venueOrAddress', val, nextCaret),
        };
      case 'speakerOrHonoreeName':
        return {
          id: 'speakerOrHonoreeName',
          labelTe:
            config.templateId === 'birthday-blessing' ||
            config.templateId === 'condolence-memorial'
              ? 'పేరు'
              : 'వాక్య పరిచారకులు',
          labelEn: 'Speaker / Honoree Name',
          value: fields.speakerOrHonoreeName,
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) =>
            applyBarTextField('speakerOrHonoreeName', val, nextCaret),
        };
      case 'customNote':
        return {
          id: 'customNote',
          labelTe: 'ప్రత్యేక సమాచారం',
          labelEn: 'Special Note',
          value: fields.customNote,
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) => applyBarTextField('customNote', val, nextCaret),
        };
      case 'sermonPoint0':
        return {
          id: 'sermonPoint0',
          labelTe: 'ముఖ్యాంశం 1',
          labelEn: 'Sermon Point 1',
          value: fields.sermonPoints[0],
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) => applyBarSermonPoint(0, val, nextCaret),
        };
      case 'sermonPoint1':
        return {
          id: 'sermonPoint1',
          labelTe: 'ముఖ్యాంశం 2',
          labelEn: 'Sermon Point 2',
          value: fields.sermonPoints[1],
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) => applyBarSermonPoint(1, val, nextCaret),
        };
      case 'sermonPoint2':
        return {
          id: 'sermonPoint2',
          labelTe: 'ముఖ్యాంశం 3',
          labelEn: 'Sermon Point 3',
          value: fields.sermonPoints[2],
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) => applyBarSermonPoint(2, val, nextCaret),
        };
      case 'sermonApplication':
        return {
          id: 'sermonApplication',
          labelTe: 'ఈ వారపు అన్వయం',
          labelEn: 'Weekly Application',
          value: fields.sermonApplication,
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) =>
            applyBarTextField('sermonApplication', val, nextCaret),
        };
      case 'churchNameTe':
        return {
          id: 'churchNameTe',
          labelTe: 'సంఘం పేరు (తెలుగు)',
          labelEn: 'Church Name (Telugu)',
          value: fields.churchNameTe,
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) => applyBarTextField('churchNameTe', val, nextCaret),
        };
      case 'eventTitleTe':
      default:
        return {
          id: 'eventTitleTe',
          labelTe: 'కూడిక శీర్షిక',
          labelEn: 'Event Title (Telugu)',
          value: fields.eventTitleTe,
          caretPos: activeCaretPos,
          onApplyValue: (val, nextCaret) => applyBarTextField('eventTitleTe', val, nextCaret),
        };
    }
  };

  const trackCaret = (fieldId: FocusableFieldId, target: HTMLInputElement | HTMLTextAreaElement) => {
    activeInputRef.current = target;
    setActiveFieldId(fieldId);
    setActiveCaretPos(target.selectionStart ?? target.value.length);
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

  const renderPrimaryField = (promptKey: PrimaryEditableFieldKey, labelTe: string, labelEn: string) => {
    const labelText = t(labelTe, labelEn);

    switch (promptKey) {
      case 'eventTitleTe':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-event-title-te"
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800"
            >
              {labelText}
            </label>
            <div className="relative flex items-center">
              <input
                id="field-event-title-te"
                type="text"
                value={fields.eventTitleTe}
                onFocus={(e) => trackCaret('eventTitleTe', e.currentTarget)}
                onClick={(e) => trackCaret('eventTitleTe', e.currentTarget)}
                onKeyUp={(e) => trackCaret('eventTitleTe', e.currentTarget)}
                onChange={(e) => {
                  setTextField('eventTitleTe', e.currentTarget.value);
                  trackCaret('eventTitleTe', e.currentTarget);
                }}
                placeholder={templateSpec.defaultFields.eventTitleTe}
                className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white py-2 pl-3.5 pr-11 text-base font-semibold text-stone-900 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
              />
              {fields.eventTitleTe && (
                <button
                  type="button"
                  aria-label={t('హెడింగ్ ఖాళీ చేయి', 'Clear heading text')}
                  onClick={() => setTextField('eventTitleTe', '')}
                  className="absolute right-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        );

      case 'subtitleTe':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-subtitle-te"
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800"
            >
              {labelText}
            </label>
            <input
              id="field-subtitle-te"
              type="text"
              value={fields.subtitleTe}
              onFocus={(e) => trackCaret('subtitleTe', e.currentTarget)}
              onClick={(e) => trackCaret('subtitleTe', e.currentTarget)}
              onKeyUp={(e) => trackCaret('subtitleTe', e.currentTarget)}
              onChange={(e) => {
                setTextField('subtitleTe', e.currentTarget.value);
                trackCaret('subtitleTe', e.currentTarget);
              }}
              className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
            />
          </div>
        );

      case 'dateTimeLabel':
        return (
          <div key={promptKey} className="space-y-1.5">
            <label
              htmlFor="field-datetime-te"
              className="font-telugu-ui flex items-center gap-1.5 text-sm font-semibold text-stone-800"
            >
              <Clock className="h-4 w-4 text-[#102447]" aria-hidden="true" />
              <span>{labelText}</span>
            </label>
            <div className="relative flex items-center">
              <input
                id="field-datetime-te"
                type="text"
                value={fields.dateTimeLabel}
                onFocus={(e) => trackCaret('dateTimeLabel', e.currentTarget)}
                onClick={(e) => trackCaret('dateTimeLabel', e.currentTarget)}
                onKeyUp={(e) => trackCaret('dateTimeLabel', e.currentTarget)}
                onChange={(e) => {
                  setTextField('dateTimeLabel', e.currentTarget.value);
                  trackCaret('dateTimeLabel', e.currentTarget);
                }}
                className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white py-2 pl-3.5 pr-11 text-sm text-stone-900 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
              />
              {fields.dateTimeLabel && (
                <button
                  type="button"
                  aria-label={t('సమయం ఖాళీ చేయి', 'Clear schedule text')}
                  onClick={() => setTextField('dateTimeLabel', '')}
                  className="absolute right-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <div
              role="group"
              aria-label={t('1-ట్యాప్ సమయ ఎంపికలు', '1-Tap Timing Presets')}
              className="flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible"
            >
              {quickTimingChips.map((chip) => {
                const active = fields.dateTimeLabel === chip.value;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTextField('dateTimeLabel', chip.value)}
                    className={`font-telugu-ui min-h-[38px] shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#102447] bg-[#102447] text-white'
                        : 'border-amber-200 bg-amber-50/70 text-stone-800 hover:bg-amber-100'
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
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800"
            >
              {labelText}
            </label>
            <div className="relative flex items-center">
              <input
                id="field-venue-te"
                type="text"
                value={fields.venueOrAddress}
                onFocus={(e) => trackCaret('venueOrAddress', e.currentTarget)}
                onClick={(e) => trackCaret('venueOrAddress', e.currentTarget)}
                onKeyUp={(e) => trackCaret('venueOrAddress', e.currentTarget)}
                onChange={(e) => {
                  setTextField('venueOrAddress', e.currentTarget.value);
                  trackCaret('venueOrAddress', e.currentTarget);
                }}
                className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white py-2 pl-3.5 pr-11 text-sm text-stone-900 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
              />
              {fields.venueOrAddress && (
                <button
                  type="button"
                  aria-label={t('చిరునామా ఖాళీ చేయి', 'Clear location text')}
                  onClick={() => setTextField('venueOrAddress', '')}
                  className="absolute right-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        );

      case 'speakerOrHonoreeName':
        return (
          <div key={promptKey} className="space-y-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="field-speaker-te"
                className="font-telugu-ui text-sm font-semibold text-stone-800"
              >
                {labelText}
              </label>
              <div className="flex flex-wrap items-center gap-1">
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
                  className={`font-telugu-ui inline-flex min-h-[40px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#102447] ${
                    isDaivajanuluEnabled
                      ? 'border-[#102447] bg-[#102447] text-white'
                      : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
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
                      className={`font-telugu-ui min-h-[40px] rounded-lg border px-2 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#102447] ${
                        active
                          ? 'border-[#102447] bg-[#102447] text-white'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {titleChip}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                aria-label={t('గౌరవ పదవి', 'Speaker Honorific')}
                value={fields.speakerHonorific}
                onChange={(e) => setTextField('speakerHonorific', e.currentTarget.value)}
                placeholder={t('గౌరవ పదవి (ఐచ్ఛికం)', 'Honorific (optional)')}
                className="font-telugu-ui min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
              />
              <input
                id="field-speaker-te"
                type="text"
                value={fields.speakerOrHonoreeName}
                onFocus={(e) => trackCaret('speakerOrHonoreeName', e.currentTarget)}
                onClick={(e) => trackCaret('speakerOrHonoreeName', e.currentTarget)}
                onKeyUp={(e) => trackCaret('speakerOrHonoreeName', e.currentTarget)}
                onChange={(e) => {
                  setTextField('speakerOrHonoreeName', e.currentTarget.value);
                  trackCaret('speakerOrHonoreeName', e.currentTarget);
                }}
                className="font-telugu-ui min-h-[44px] rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-900 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20 sm:col-span-2"
              />
            </div>

            {templateSpec.supportsPortrait && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 pt-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {fields.portraitDataUrl && (
                    <img
                      src={fields.portraitDataUrl}
                      alt={t('ప్రస్తుత ఫోటో ప్రివ్యూ', 'Current speaker portrait')}
                      className="h-11 w-11 shrink-0 rounded-full border-2 border-amber-400 object-cover shadow-xs"
                    />
                  )}
                  <label className="font-telugu-ui inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50">
                    <ImagePlus className="h-4 w-4 text-[#102447]" aria-hidden="true" />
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
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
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
                        className={`font-telugu-ui min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-[#102447] bg-[#102447] text-white'
                            : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        <span>{uiLang === 'en' ? frame.nameEn : frame.nameTe}</span>
                        {uiLang === 'bilingual' && (
                          <span
                            className={`ml-1 text-[11px] font-normal ${
                              active ? 'text-amber-200' : 'text-stone-500'
                            }`}
                          >
                            ({frame.nameEn})
                          </span>
                        )}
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
          <div key={promptKey} className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
            <p className="font-telugu-ui text-sm font-bold text-emerald-950">
              {labelText}
            </p>
            {[0, 1, 2].map((idx) => {
              const pointIdx = idx as 0 | 1 | 2;
              const fieldKey = `sermonPoint${pointIdx}` as FocusableFieldId;
              return (
                <div key={fieldKey}>
                  <label
                    htmlFor={`field-sermon-point-${pointIdx}`}
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-emerald-900"
                  >
                    {t(`ముఖ్యాంశం ${pointIdx + 1}`, `Point ${pointIdx + 1}`)}
                  </label>
                  <input
                    id={`field-sermon-point-${pointIdx}`}
                    type="text"
                    value={fields.sermonPoints[pointIdx]}
                    onFocus={(e) => trackCaret(fieldKey, e.currentTarget)}
                    onClick={(e) => trackCaret(fieldKey, e.currentTarget)}
                    onKeyUp={(e) => trackCaret(fieldKey, e.currentTarget)}
                    onChange={(e) => {
                      setSermonPoint(pointIdx, e.currentTarget.value);
                      trackCaret(fieldKey, e.currentTarget);
                    }}
                    className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:outline-2 focus:outline-emerald-700/20"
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
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800"
            >
              {labelText}
            </label>
            <textarea
              id="field-sermon-application"
              rows={2}
              value={fields.sermonApplication}
              onFocus={(e) => trackCaret('sermonApplication', e.currentTarget)}
              onClick={(e) => trackCaret('sermonApplication', e.currentTarget)}
              onKeyUp={(e) => trackCaret('sermonApplication', e.currentTarget)}
              onChange={(e) => {
                setTextField('sermonApplication', e.currentTarget.value);
                trackCaret('sermonApplication', e.currentTarget);
              }}
              className="font-telugu-ui w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
            />
          </div>
        );

      case 'verse':
        return (
          <div
            key={promptKey}
            className="rounded-xl border border-amber-300 bg-amber-50/50 p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-amber-800" aria-hidden="true" />
                <span className="font-telugu-ui text-sm font-bold text-stone-900">
                  {labelText}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200">
                  {fields.verse.source === 'irv-te'
                    ? t('IRV తెలుగు', 'IRV Telugu')
                    : t('స్వంత / BSI', 'Custom / BSI')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSwappingVerse}
                  onClick={() => void handleQuickSwapVerse()}
                  className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3 py-2 text-xs font-bold text-[#102447] transition hover:bg-amber-50 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isSwappingVerse ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{t('తదుపరి వాక్యం', 'Next Verse')}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenBiblePicker}
                  className="font-telugu-ui min-h-[44px] rounded-xl bg-[#102447] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#19376d] sm:text-sm"
                >
                  {t('వాక్యం మార్చు / ఎంచుకోండి', 'Pick Bible Verse')}
                </button>
              </div>
            </div>

            <div className="mt-2.5 rounded-lg border border-amber-200/80 bg-white p-3">
              <p className="font-telugu-ui text-sm leading-relaxed text-stone-900">
                {formatVerseDisplayText(fields.verse.textTe, '“', '”')}
              </p>
              <p className="font-telugu-ui mt-1 text-xs font-bold text-[#102447]">
                — {fields.verse.referenceTe}
                {fields.verse.referenceEn ? ` (${fields.verse.referenceEn})` : ''}
              </p>
              {fields.showEnglishVerse && fields.verse.textEn && (
                <p className="mt-1.5 border-t border-stone-100 pt-1.5 text-xs italic text-stone-600">
                  {formatVerseDisplayText(fields.verse.textEn, '“', '”')}
                </p>
              )}
            </div>

            <label className="mt-2.5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-stone-700">
              <input
                type="checkbox"
                checked={fields.showEnglishVerse}
                onChange={(e) =>
                  onUpdateFields((prev) => ({
                    ...prev,
                    showEnglishVerse: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-stone-300 accent-[#102447]"
              />
              <span className="font-telugu-ui">
                {t('పోస్టర్‌లో ఆంగ్ల వాక్యం (KJV) కూడా చూపు', 'Show parallel English verse (KJV) on poster')}
              </span>
            </label>
          </div>
        );

      case 'customNote':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-custom-note"
              className="font-telugu-ui mb-1 block text-sm font-semibold text-stone-800"
            >
              {labelText}
            </label>
            <input
              id="field-custom-note"
              type="text"
              value={fields.customNote}
              onFocus={(e) => trackCaret('customNote', e.currentTarget)}
              onClick={(e) => trackCaret('customNote', e.currentTarget)}
              onKeyUp={(e) => trackCaret('customNote', e.currentTarget)}
              onChange={(e) => {
                setTextField('customNote', e.currentTarget.value);
                trackCaret('customNote', e.currentTarget);
              }}
              className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
            />
          </div>
        );

      case 'contactPhone':
        return (
          <div key={promptKey}>
            <label
              htmlFor="field-contact-phone"
              className="font-telugu-ui mb-1 flex items-center gap-1.5 text-sm font-semibold text-stone-800"
            >
              <Phone className="h-4 w-4 text-[#102447]" aria-hidden="true" />
              <span>{labelText}</span>
            </label>
            <input
              id="field-contact-phone"
              type="tel"
              value={fields.contactPhone}
              onChange={(e) => setTextField('contactPhone', e.currentTarget.value)}
              className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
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
      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-[#102447]/10 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-[#102447]">
            {t('దశ 2', 'Step 2')}
          </span>
          <h2
            id="step-2-heading"
            className="font-telugu-ui mt-1 text-base font-bold text-stone-900 sm:text-lg"
          >
            {t('వివరాలు నమోదు చేయండి', 'Edit Poster Details')}
          </h2>
        </div>
        <span className="font-telugu-ui text-xs text-stone-500">
          {uiLang === 'en' ? templateSpec.nameEn : templateSpec.nameTe}
        </span>
      </div>

      <div className="space-y-4">
        <PhoneticTeluguBar
          activeField={buildActiveTarget()}
          onAfterInsert={() => {
            window.requestAnimationFrame(() =>
              activeInputRef.current?.focus({ preventScroll: true }),
            );
          }}
          t={t}
        />

        {uploadError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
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
        <div className="border-t border-stone-200 pt-3">
          <button
            type="button"
            aria-expanded={showMoreDetails}
            onClick={() => setShowMoreDetails((prev) => !prev)}
            className="font-telugu-ui inline-flex min-h-[44px] w-full items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
          >
            <span>
              {t(
                'మరిన్ని వివరాలు & సంఘం పేరు / లోగో',
                'More Details & Church Name / Logo',
              )}
            </span>
            {showMoreDetails ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {showMoreDetails && (
            <div className="mt-3 space-y-3 rounded-xl border border-stone-200 bg-stone-50/50 p-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="field-church-name-te"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700"
                  >
                    {t('సంఘం పేరు (తెలుగు)', 'Church Name (Telugu)')}
                  </label>
                  <input
                    id="field-church-name-te"
                    type="text"
                    value={fields.churchNameTe}
                    onFocus={(e) => trackCaret('churchNameTe', e.currentTarget)}
                    onClick={(e) => trackCaret('churchNameTe', e.currentTarget)}
                    onKeyUp={(e) => trackCaret('churchNameTe', e.currentTarget)}
                    onChange={(e) => {
                      setTextField('churchNameTe', e.currentTarget.value);
                      trackCaret('churchNameTe', e.currentTarget);
                    }}
                    className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-church-name-en"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700"
                  >
                    {t('సంఘం పేరు (English)', 'Church Name (English)')}
                  </label>
                  <input
                    id="field-church-name-en"
                    type="text"
                    value={fields.churchNameEn}
                    onChange={(e) => setTextField('churchNameEn', e.currentTarget.value)}
                    className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="font-telugu-ui inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50">
                  <ImagePlus className="h-4 w-4 text-[#102447]" aria-hidden="true" />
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
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t('లోగో తొలగించు', 'Remove Logo')}</span>
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor="field-event-title-en"
                  className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700"
                >
                  {t('కూడిక బ్యాడ్జ్ / ఆంగ్ల శీర్షిక', 'English Badge / Title')}
                </label>
                <input
                  id="field-event-title-en"
                  type="text"
                  value={fields.eventTitleEn}
                  onChange={(e) => setTextField('eventTitleEn', e.currentTarget.value)}
                  className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>

              {!primaryKeySet.has('subtitleTe') && (
                <div>
                  <label
                    htmlFor="field-extra-subtitle"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700"
                  >
                    {t('ఉపశీర్షిక (తెలుగు)', 'Subtitle (Telugu)')}
                  </label>
                  <input
                    id="field-extra-subtitle"
                    type="text"
                    value={fields.subtitleTe}
                    onFocus={(e) => trackCaret('subtitleTe', e.currentTarget)}
                    onClick={(e) => trackCaret('subtitleTe', e.currentTarget)}
                    onKeyUp={(e) => trackCaret('subtitleTe', e.currentTarget)}
                    onChange={(e) => {
                      setTextField('subtitleTe', e.currentTarget.value);
                      trackCaret('subtitleTe', e.currentTarget);
                    }}
                    className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="field-secondary-timing"
                  className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700"
                >
                  {t('రెండవ సమయం / కార్యక్రమ వివరాలు', 'Secondary Service Timing / Schedule')}
                </label>
                <input
                  id="field-secondary-timing"
                  type="text"
                  value={fields.secondaryTimingLabel}
                  onFocus={(e) => trackCaret('secondaryTimingLabel', e.currentTarget)}
                  onClick={(e) => trackCaret('secondaryTimingLabel', e.currentTarget)}
                  onKeyUp={(e) => trackCaret('secondaryTimingLabel', e.currentTarget)}
                  onChange={(e) => {
                    setTextField('secondaryTimingLabel', e.currentTarget.value);
                    trackCaret('secondaryTimingLabel', e.currentTarget);
                  }}
                  className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>

              {!primaryKeySet.has('venueOrAddress') && (
                <div>
                  <label
                    htmlFor="field-extra-venue"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700"
                  >
                    {t('వేదిక / చిరునామా', 'Venue / Address')}
                  </label>
                  <input
                    id="field-extra-venue"
                    type="text"
                    value={fields.venueOrAddress}
                    onFocus={(e) => trackCaret('venueOrAddress', e.currentTarget)}
                    onClick={(e) => trackCaret('venueOrAddress', e.currentTarget)}
                    onKeyUp={(e) => trackCaret('venueOrAddress', e.currentTarget)}
                    onChange={(e) => {
                      setTextField('venueOrAddress', e.currentTarget.value);
                      trackCaret('venueOrAddress', e.currentTarget);
                    }}
                    className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                  />
                </div>
              )}

              {!primaryKeySet.has('customNote') && (
                <div>
                  <label
                    htmlFor="field-extra-note"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700"
                  >
                    {t('ప్రత్యేక గమనిక', 'Special Note')}
                  </label>
                  <input
                    id="field-extra-note"
                    type="text"
                    value={fields.customNote}
                    onFocus={(e) => trackCaret('customNote', e.currentTarget)}
                    onClick={(e) => trackCaret('customNote', e.currentTarget)}
                    onKeyUp={(e) => trackCaret('customNote', e.currentTarget)}
                    onChange={(e) => {
                      setTextField('customNote', e.currentTarget.value);
                      trackCaret('customNote', e.currentTarget);
                    }}
                    className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                  />
                </div>
              )}

              {!primaryKeySet.has('contactPhone') && (
                <div>
                  <label
                    htmlFor="field-extra-phone"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700"
                  >
                    {t('సంప్రదింపు ఫోన్', 'Contact Phone')}
                  </label>
                  <input
                    id="field-extra-phone"
                    type="tel"
                    value={fields.contactPhone}
                    onChange={(e) => setTextField('contactPhone', e.currentTarget.value)}
                    className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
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
