import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BookOpen, Check, FileEdit, Search, Sparkles, X } from 'lucide-react';
import {
  BIBLE_BOOKS,
  loadBookChapterVerses,
  loadCuratedVerses,
  resolveVerseReference,
  searchBookMatches,
  type ChapterVerseEntry,
  type CuratedVersePreset,
} from '../lib/bible';
import { formatVerseDisplayText, TEMPLATE_LIST } from '../lib/poster';
import type { BibleVerseSelection, TemplateId } from '../types/poster';

interface BibleVerseModalProps {
  isOpen: boolean;
  onClose: () => void;
  templateId: TemplateId;
  currentVerse: BibleVerseSelection;
  showEnglishVerse: boolean;
  onSelectVerse: (verse: BibleVerseSelection, includeEnglish?: boolean) => void;
  t: (te: string, en: string) => string;
}

type ModalTab = 'curated' | 'full-bible' | 'custom';

function buildFallbackCuratedPresets(): CuratedVersePreset[] {
  return TEMPLATE_LIST.map((spec) => ({
    id: `fallback-${spec.id}`,
    templateId: spec.id,
    labelTe: spec.nameTe,
    labelEn: spec.nameEn,
    selection: spec.defaultFields.verse,
  }));
}

export function BibleVerseModal({
  isOpen,
  onClose,
  templateId,
  currentVerse,
  showEnglishVerse,
  onSelectVerse,
  t,
}: BibleVerseModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('curated');
  const [includeEnglish, setIncludeEnglish] = useState<boolean>(showEnglishVerse);

  // Curated tab state
  const [curatedList, setCuratedList] = useState<CuratedVersePreset[]>([]);
  const [curatedLoading, setCuratedLoading] = useState<boolean>(false);
  const [showAllOccasions, setShowAllOccasions] = useState<boolean>(false);

  // Full 66-book tab state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBookCode, setSelectedBookCode] = useState<string>('43-JHN');
  const [selectedChapter, setSelectedChapter] = useState<number>(3);
  const [chapterVerses, setChapterVerses] = useState<ChapterVerseEntry[]>([]);
  const [bibleLoading, setBibleLoading] = useState<boolean>(false);
  const [bibleError, setBibleError] = useState<string | null>(null);
  const [rangeStart, setRangeStart] = useState<number | null>(null);
  const [rangeEnd, setRangeEnd] = useState<number | null>(null);

  // Custom / BSI tab state
  const [customRefTe, setCustomRefTe] = useState<string>(currentVerse.referenceTe);
  const [customRefEn, setCustomRefEn] = useState<string>(currentVerse.referenceEn);
  const [customTextTe, setCustomTextTe] = useState<string>(currentVerse.textTe);
  const [customTextEn, setCustomTextEn] = useState<string>(currentVerse.textEn);

  useEffect(() => {
    if (!isOpen) return;
    setIncludeEnglish(showEnglishVerse);
    setCustomRefTe(currentVerse.referenceTe);
    setCustomRefEn(currentVerse.referenceEn);
    setCustomTextTe(currentVerse.textTe);
    setCustomTextEn(currentVerse.textEn);
  }, [isOpen, showEnglishVerse, currentVerse]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'curated') return;
    let active = true;
    setCuratedLoading(true);
    loadCuratedVerses()
      .then((items) => {
        if (active) {
          setCuratedList(items.length > 0 ? items : buildFallbackCuratedPresets());
        }
      })
      .catch(() => {
        if (active) {
          setCuratedList(buildFallbackCuratedPresets());
        }
      })
      .finally(() => {
        if (active) setCuratedLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'full-bible') return;
    let active = true;
    setBibleLoading(true);
    setBibleError(null);
    setRangeStart(null);
    setRangeEnd(null);

    loadBookChapterVerses(selectedBookCode, selectedChapter, includeEnglish)
      .then((verses) => {
        if (active) {
          setChapterVerses(verses);
        }
      })
      .catch(() => {
        if (active) {
          setChapterVerses([]);
          setBibleError(
            t(
              'పూర్తి బైబిల్ అధ్యాయం లోడ్ చేయలేకపోయాము (ఆఫ్‌లైన్‌లో కాష్ చేయబడకపోవచ్చు). దయచేసి ముఖ్య వాక్యాలు లేదా స్వంత వాక్యం ట్యాబ్ వాడండి.',
              'Unable to load this Bible chapter file right now. Try Curated Verses or Custom / BSI Paste.',
            ),
          );
        }
      })
      .finally(() => {
        if (active) setBibleLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, activeTab, selectedBookCode, selectedChapter, includeEnglish, t]);

  const filteredCurated = useMemo(() => {
    if (showAllOccasions) return curatedList;
    const matches = curatedList.filter((item) => item.templateId === templateId);
    return matches.length > 0 ? matches : curatedList;
  }, [curatedList, showAllOccasions, templateId]);

  const selectedBookMeta = useMemo(
    () => BIBLE_BOOKS.find((b) => b.code === selectedBookCode) ?? BIBLE_BOOKS[42],
    [selectedBookCode],
  );

  const quickBookMatches = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchBookMatches(searchQuery, 5);
  }, [searchQuery]);

  if (!isOpen) {
    return null;
  }

  const handleQuickLookup = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    setBibleError(null);
    setBibleLoading(true);
    try {
      const resolved = await resolveVerseReference(trimmed, includeEnglish);
      if (resolved) {
        if (resolved.bookCode && resolved.chapter) {
          setSelectedBookCode(resolved.bookCode);
          setSelectedChapter(resolved.chapter);
        }
        onSelectVerse(resolved, includeEnglish);
        onClose();
        return;
      }

      // If no chapter/verse number was entered, select top matching book
      const matches = searchBookMatches(trimmed, 1);
      if (matches.length > 0) {
        setSelectedBookCode(matches[0].code);
        setSelectedChapter(1);
      } else {
        setBibleError(
          t(
            'వాక్య రిఫరెన్స్ కనబడలేదు. ఉదా: "yohanu 3:16" లేదా "keerthana 23:1"',
            'Reference not recognized. Try e.g. "yohanu 3:16" or "keerthana 23:1".',
          ),
        );
      }
    } catch {
      setBibleError(
        t(
          'ఈ బైబిల్ పుస్తకం ఫైల్ ప్రస్తుతం అందుబాటులో లేదు. స్వంత వాక్యం ట్యాబ్‌లో పేస్ట్ చేయవచ్చు.',
          'Unable to fetch this book offline right now. You can paste a verse in the Custom / BSI tab.',
        ),
      );
    } finally {
      setBibleLoading(false);
    }
  };

  const handleVerseRowClick = (entry: ChapterVerseEntry) => {
    if (rangeStart === null) {
      setRangeStart(entry.verse);
      setRangeEnd(entry.verse);
      return;
    }

    if (rangeStart === entry.verse && rangeEnd === entry.verse) {
      // Second tap on same verse applies immediately!
      onSelectVerse(
        {
          referenceTe: entry.referenceTe,
          referenceEn: entry.referenceEn,
          textTe: entry.textTe,
          textEn: entry.textEn,
          source: 'irv-te',
          bookCode: entry.bookCode,
          chapter: entry.chapter,
          verseRange: String(entry.verse),
        },
        includeEnglish,
      );
      onClose();
      return;
    }

    const start = Math.min(rangeStart, entry.verse);
    const end = Math.max(rangeStart, entry.verse);
    setRangeStart(start);
    setRangeEnd(end);
  };

  const handleApplySelectedRange = () => {
    if (rangeStart === null) return;
    const end = rangeEnd ?? rangeStart;
    const picked = chapterVerses.filter((v) => v.verse >= rangeStart && v.verse <= end);
    if (picked.length === 0) return;

    const verseRange = end > rangeStart ? `${rangeStart}-${end}` : `${rangeStart}`;
    onSelectVerse(
      {
        referenceTe: `${selectedBookMeta.nameTe} ${selectedChapter}:${verseRange}`,
        referenceEn: `${selectedBookMeta.nameEn} ${selectedChapter}:${verseRange}`,
        textTe: picked.map((v) => v.textTe).join(' ').normalize('NFC'),
        textEn: picked.map((v) => v.textEn).filter(Boolean).join(' ').normalize('NFC'),
        source: 'irv-te',
        bookCode: selectedBookMeta.code,
        chapter: selectedChapter,
        verseRange,
      },
      includeEnglish,
    );
    onClose();
  };

  const handleApplyCustomVerse = (e: FormEvent) => {
    e.preventDefault();
    if (!customTextTe.trim()) return;
    onSelectVerse(
      {
        referenceTe: customRefTe.trim().normalize('NFC'),
        referenceEn: customRefEn.trim().normalize('NFC'),
        textTe: customTextTe.trim().normalize('NFC'),
        textEn: customTextEn.trim().normalize('NFC'),
        source: 'custom',
      },
      includeEnglish,
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bible-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl dark:border dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#102447] px-4 py-3 text-white sm:px-5 dark:border-slate-700 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 id="bible-modal-title" className="font-telugu-ui text-base font-bold sm:text-lg">
              {t('బైబిల్ వాక్యం ఎంచుకోండి', '1-Tap Bible Verse Picker')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('మూసివేయి', 'Close Bible Picker')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white/90 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs + Parallel English Toggle */}
        <div className="border-b border-stone-200 bg-stone-50 px-4 py-2.5 sm:px-5 dark:border-slate-700 dark:bg-slate-950/90">
          <div className="flex flex-wrap gap-2" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'curated'}
              onClick={() => setActiveTab('curated')}
              className={`font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                activeTab === 'curated'
                  ? 'bg-[#102447] text-white dark:border dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{t('ముఖ్య వాక్యాలు', 'Curated Verses')}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'full-bible'}
              onClick={() => setActiveTab('full-bible')}
              className={`font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                activeTab === 'full-bible'
                  ? 'bg-[#102447] text-white dark:border dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>{t('66 పుస్తకాలు (IRV తెలుగు)', 'Full 66-Book IRV')}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'custom'}
              onClick={() => setActiveTab('custom')}
              className={`font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                activeTab === 'custom'
                  ? 'bg-[#102447] text-white dark:border dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <FileEdit className="h-4 w-4" aria-hidden="true" />
              <span>{t('స్వంత / BSI వాక్యం', 'Edit / Paste Custom')}</span>
            </button>
          </div>

          <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeEnglish}
              onChange={(e) => setIncludeEnglish(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 accent-[#102447] dark:border-slate-600 dark:accent-amber-400"
            />
            <span className="font-telugu-ui">
              {t('ఇంగ్లీష్ (KJV) వాక్యాన్ని కూడా చేర్చు', 'Include Parallel English (KJV)')}
            </span>
          </label>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'curated' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-telugu-ui text-xs text-stone-600 dark:text-slate-300">
                  {t(
                    'మీ కూడిక సందర్భానికి తగిన బైబిల్ వాక్యాలను 1-ట్యాప్‌తో ఎంచుకోండి:',
                    'Recommended verses for church occasions (1-tap apply):',
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setShowAllOccasions((prev) => !prev)}
                  className="font-telugu-ui min-h-[44px] rounded-lg border border-stone-300 bg-stone-50 px-3 py-1 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {showAllOccasions
                    ? t('ఈ టెంప్లేట్ వాక్యాలు మాత్రమే', 'Filter to Current Template')
                    : t('అన్ని సందర్భాల వాక్యాలు చూపు', 'Show All 9 Occasions')}
                </button>
              </div>

              {curatedLoading ? (
                <p className="py-6 text-center text-sm text-stone-500 dark:text-slate-400">
                  {t('వాక్యాలు లోడ్ అవుతున్నాయి...', 'Loading curated verses...')}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredCurated.map((preset) => (
                    <div
                      key={preset.id}
                      className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:border-amber-400 hover:bg-amber-50/40 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-amber-400/70 dark:hover:bg-slate-800"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 dark:ring-1 dark:ring-amber-500/40">
                            {t(preset.labelTe, preset.labelEn)}
                          </span>
                          <p className="font-telugu-ui mt-1.5 text-sm leading-relaxed text-stone-900 dark:text-slate-100">
                            {formatVerseDisplayText(preset.selection.textTe, '“', '”')}
                          </p>
                          <p className="font-telugu-ui mt-1 text-xs font-bold text-[#102447] dark:text-amber-300">
                            {preset.selection.referenceTe} • {preset.selection.referenceEn}
                          </p>
                          {includeEnglish && preset.selection.textEn && (
                            <p className="mt-1 text-xs italic text-stone-600 dark:text-slate-400">
                              {formatVerseDisplayText(preset.selection.textEn, '“', '”')}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onSelectVerse(preset.selection, includeEnglish);
                            onClose();
                          }}
                          className="font-telugu-ui inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-[#102447] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#19376d] dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>{t('వాడండి', 'Use Verse')}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'full-bible' && (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleQuickLookup(e)} className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={t('బైబిల్ వాక్య శోధన', 'Search Bible reference')}
                  placeholder={t(
                    'ఉదా: "yohanu 3:16", "keerthana 23:1", "John 3:16"',
                    'Search e.g. "yohanu 3:16", "keerthana 23:1", "John 3:16"',
                  )}
                  className="font-telugu-ui min-h-[44px] flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#102447] px-4 py-2 text-xs font-bold text-white hover:bg-[#19376d] sm:text-sm dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>{t('వెతుకు', 'Lookup')}</span>
                </button>
              </form>

              {quickBookMatches.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {quickBookMatches.map((book) => (
                    <button
                      key={book.code}
                      type="button"
                      onClick={() => {
                        setSelectedBookCode(book.code);
                        setSelectedChapter(1);
                      }}
                      className="font-telugu-ui min-h-[44px] rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-800 hover:bg-amber-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-400/60 dark:hover:bg-slate-700"
                    >
                      {book.nameTe} ({book.nameEn})
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="bible-book-select"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('పుస్తకం (66 పుస్తకాలు)', 'Bible Book (66 Books)')}
                  </label>
                  <select
                    id="bible-book-select"
                    value={selectedBookCode}
                    onChange={(e) => {
                      setSelectedBookCode(e.target.value);
                      setSelectedChapter(1);
                    }}
                    className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {BIBLE_BOOKS.map((book) => (
                      <option key={book.code} value={book.code}>
                        {book.order}. {book.nameTe} ({book.nameEn})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bible-chapter-select"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('అధ్యాయం', 'Chapter')}
                  </label>
                  <select
                    id="bible-chapter-select"
                    value={selectedChapter}
                    onChange={(e) => setSelectedChapter(Number(e.target.value))}
                    className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {Array.from({ length: selectedBookMeta.chapters }, (_, i) => i + 1).map(
                      (ch) => (
                        <option key={ch} value={ch}>
                          {t(`అధ్యాయం ${ch}`, `Chapter ${ch}`)}
                        </option>
                      ),
                    )}
                  </select>
                </div>
              </div>

              {rangeStart !== null && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 dark:border-emerald-500/40 dark:bg-emerald-950/40">
                  <span className="font-telugu-ui text-xs font-bold text-emerald-950 dark:text-emerald-100">
                    {t('ఎంచుకున్నది:', 'Selected:')}{' '}
                    {selectedBookMeta.nameTe} {selectedChapter}:
                    {rangeEnd && rangeEnd > rangeStart
                      ? `${rangeStart}-${rangeEnd}`
                      : rangeStart}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRangeStart(null);
                        setRangeEnd(null);
                      }}
                      className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      {t('క్లియర్', 'Clear')}
                    </button>
                    <button
                      type="button"
                      onClick={handleApplySelectedRange}
                      className="min-h-[44px] rounded-lg bg-emerald-700 px-3.5 py-1 text-xs font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                    >
                      {t('పోస్టర్‌లో వాడండి', 'Apply to Poster')}
                    </button>
                  </div>
                </div>
              )}

              {bibleError && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
                >
                  {bibleError}
                </div>
              )}

              {bibleLoading ? (
                <p className="py-6 text-center text-sm text-stone-500 dark:text-slate-400">
                  {t('అధ్యాయం లోడ్ అవుతోంది...', 'Loading chapter verses...')}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {chapterVerses.map((v) => {
                    const isSelected =
                      rangeStart !== null &&
                      v.verse >= rangeStart &&
                      v.verse <= (rangeEnd ?? rangeStart);
                    return (
                      <button
                        key={v.verse}
                        type="button"
                        onClick={() => handleVerseRowClick(v)}
                        className={`font-telugu-ui block w-full rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? 'border-[#102447] bg-[#102447]/5 ring-1 ring-[#102447] dark:border-amber-400 dark:bg-amber-500/10 dark:ring-amber-400'
                            : 'border-stone-200 bg-white hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="mr-2 inline-block rounded bg-stone-200 px-1.5 py-0.5 text-xs font-bold text-stone-900 dark:bg-slate-700 dark:text-amber-200">
                          {v.verse}
                        </span>
                        <span className="text-sm leading-relaxed text-stone-900 dark:text-slate-100">
                          {v.textTe}
                        </span>
                        {includeEnglish && v.textEn && (
                          <span className="mt-1 block text-xs italic text-stone-600 dark:text-slate-400">
                            {v.textEn}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'custom' && (
            <form onSubmit={handleApplyCustomVerse} className="space-y-3">
              <p className="font-telugu-ui text-xs text-stone-600 dark:text-slate-300">
                {t(
                  'BSI తెలుగు అనువాదం లేదా మీ స్వంత వాక్య భాగాన్ని ఇక్కడ పేస్ట్ చేసి సవరించవచ్చు.',
                  'Paste or edit traditional BSI Telugu phrasing or custom scripture text below.',
                )}
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="custom-verse-ref-te"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('రిఫరెన్స్ (తెలుగు)', 'Reference (Telugu)')}
                  </label>
                  <input
                    id="custom-verse-ref-te"
                    type="text"
                    value={customRefTe}
                    onChange={(e) => setCustomRefTe(e.target.value)}
                    placeholder="యోహాను 3:16"
                    className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-verse-ref-en"
                    className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                  >
                    {t('రిఫరెన్స్ (English)', 'Reference (English)')}
                  </label>
                  <input
                    id="custom-verse-ref-en"
                    type="text"
                    value={customRefEn}
                    onChange={(e) => setCustomRefEn(e.target.value)}
                    placeholder="John 3:16"
                    className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-verse-text-te"
                  className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                >
                  {t('వాక్యం (తెలుగు)', 'Verse Text (Telugu)')}
                </label>
                <textarea
                  id="custom-verse-text-te"
                  rows={3}
                  required
                  value={customTextTe}
                  onChange={(e) => setCustomTextTe(e.target.value)}
                  className="font-telugu-ui w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-verse-text-en"
                  className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                >
                  {t('ఆంగ్ల వాక్యం (ఐచ్ఛికం)', 'English Verse (Optional)')}
                </label>
                <textarea
                  id="custom-verse-text-en"
                  rows={2}
                  value={customTextEn}
                  onChange={(e) => setCustomTextEn(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
                />
              </div>

              <button
                type="submit"
                className="font-telugu-ui min-h-[44px] w-full rounded-xl bg-[#102447] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#19376d] dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
              >
                {t('ఈ వాక్యాన్ని పోస్టర్‌లో వాడండి', 'Apply Custom Verse')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
