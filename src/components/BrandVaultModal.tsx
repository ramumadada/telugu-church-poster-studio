import { useEffect, useState, type ChangeEvent } from 'react';
import {
  BookmarkCheck,
  Download,
  ImagePlus,
  RotateCcw,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { FONT_PAIR_LIST, PORTRAIT_FRAME_LIST, POSTER_THEME_LIST } from '../lib/poster';
import {
  compressImageFile,
  createDefaultBrandProfile,
  LOGO_COMPRESSION_OPTIONS,
  PORTRAIT_COMPRESSION_OPTIONS,
} from '../lib/storage';
import { transliteratePhraseOffline } from '../lib/telugu';
import type {
  ChurchBrandProfile,
  FontPairId,
  ThemeId,
} from '../types/poster';

interface BrandVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  brand: ChurchBrandProfile | null;
  onSaveBrand: (profile: ChurchBrandProfile) => Promise<ChurchBrandProfile>;
  onSaveAndApply: (profile: ChurchBrandProfile) => Promise<void>;
  onClearBrand: () => Promise<void>;
  onExportBackup: () => Promise<{ filename: string; draftsCount: number }>;
  onRestoreBackup: (rawJson: string) => Promise<{
    brandRestored: boolean;
    draftsRestored: number;
  }>;
  t: (te: string, en: string) => string;
}

const PASTOR_FRAME_OPTIONS = PORTRAIT_FRAME_LIST.filter((frame) => frame.id !== 'none');

export function BrandVaultModal({
  isOpen,
  onClose,
  brand,
  onSaveBrand,
  onSaveAndApply,
  onClearBrand,
  onExportBackup,
  onRestoreBackup,
  t,
}: BrandVaultModalProps) {
  const [form, setForm] = useState<ChurchBrandProfile>(() =>
    brand ? { ...brand } : createDefaultBrandProfile(),
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(brand ? { ...brand } : createDefaultBrandProfile());
    setStatusMsg(null);
    setErrorMsg(null);
  }, [isOpen, brand]);

  if (!isOpen) {
    return null;
  }

  const handleUploadLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    try {
      const dataUrl = await compressImageFile(file, LOGO_COMPRESSION_OPTIONS);
      setForm((prev) => ({ ...prev, logoDataUrl: dataUrl }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process church logo.');
    }
  };

  const handleUploadPastorPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    try {
      const dataUrl = await compressImageFile(file, PORTRAIT_COMPRESSION_OPTIONS);
      setForm((prev) => ({ ...prev, pastorPhotoDataUrl: dataUrl }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process pastor photo.');
    }
  };

  const handleSaveOnly = async () => {
    setIsBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onSaveBrand({ ...form, updatedAt: Date.now() });
      setStatusMsg(
        t('మీ సంఘం బ్రాండ్ వివరాలు సేవ్ చేయబడ్డాయి!', 'My Church Brand saved locally!'),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save brand.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveApply = async () => {
    setIsBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onSaveAndApply({ ...form, updatedAt: Date.now() });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to apply brand.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleExportJson = async () => {
    setErrorMsg(null);
    try {
      const res = await onExportBackup();
      setStatusMsg(
        t(
          `బ్యాకప్ ఫైల్ డౌన్‌లోడ్ అయింది: ${res.filename}`,
          `Exported backup JSON: ${res.filename} (${res.draftsCount} drafts)`,
        ),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Backup export failed.');
    }
  };

  const readFileAsText = (file: File): Promise<string> => {
    if (typeof file.text === 'function') {
      return file.text();
    }
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Unable to read backup file.'));
      reader.readAsText(file);
    });
  };

  const handleRestoreFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setStatusMsg(null);
    setIsBusy(true);
    try {
      const rawJson = await readFileAsText(file);
      const result = await onRestoreBackup(rawJson);
      setStatusMsg(
        t(
          `బ్యాకప్ రీస్టోర్ అయింది (${result.draftsRestored} డ్రాఫ్ట్‌లు)!`,
          `Backup restored (${result.brandRestored ? 'Brand + ' : ''}${result.draftsRestored} drafts)!`,
        ),
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Invalid backup JSON file.',
      );
    } finally {
      input.value = '';
      setIsBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="brand-vault-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl dark:border dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#102447] px-4 py-3 text-white sm:px-5 dark:border-slate-700 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 id="brand-vault-title" className="font-telugu-ui text-base font-bold sm:text-lg">
              {t('నా సంఘం బ్రాండ్ వాల్ట్', 'My Church Brand Vault')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('మూసివేయి', 'Close Brand Vault')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white/90 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <p className="font-telugu-ui rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100">
            {t(
              'మీ సంఘం పేరు, లోగో, పాస్టర్ గారి వివరాలు ఒక్కసారి సేవ్ చేస్తే ప్రతి టెంప్లేట్‌లో ఆటోమేటిక్‌గా వస్తాయి (మీ ఫోన్‌లో మాత్రమే సేవ్ అవుతాయి).',
              'Save your church name, logo, pastor details & defaults once — they auto-fill every new poster privately on your device.',
            )}
          </p>

          {statusMsg && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          {/* Church Name */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="vault-church-name-te"
                className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
              >
                {t('సంఘం పేరు (తెలుగు)', 'Church Name (Telugu)')}
              </label>
              <div className="flex gap-1.5">
                <input
                  id="vault-church-name-te"
                  type="text"
                  value={form.churchNameTe}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      churchNameTe: e.target.value.normalize('NFC'),
                    }))
                  }
                  placeholder="కృపా ప్రార్థనా మందిరం"
                  className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
                />
                <button
                  type="button"
                  title={t('తెలుగులోకి మార్చు', 'Convert phonetic English to Telugu')}
                  aria-label={t('సంఘం పేరు తెలుగులోకి మార్చు', 'Convert church name to Telugu')}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      churchNameTe: transliteratePhraseOffline(prev.churchNameTe),
                    }))
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-stone-50 text-[#102447] hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
                >
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="vault-church-name-en"
                className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
              >
                {t('సంఘం పేరు (English)', 'Church Name (English)')}
              </label>
              <input
                id="vault-church-name-en"
                type="text"
                value={form.churchNameEn}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, churchNameEn: e.target.value }))
                }
                placeholder="Grace Prayer Fellowship"
                className="min-h-[44px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Church Logo */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            {form.logoDataUrl && (
              <img
                src={form.logoDataUrl}
                alt="Church logo preview"
                className="h-12 w-12 rounded-full border border-stone-300 object-cover dark:border-slate-600"
              />
            )}
            <label className="font-telugu-ui inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              <ImagePlus className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
              <span>
                {form.logoDataUrl
                  ? t('సంఘం లోగో మార్చు', 'Change Church Logo')
                  : t('సంఘం లోగో అప్‌లోడ్', 'Upload Church Logo')}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadLogo}
                className="sr-only"
              />
            </label>
            {form.logoDataUrl && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, logoDataUrl: undefined }))}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('తొలగించు', 'Remove')}</span>
              </button>
            )}
          </div>

          {/* Pastor Details */}
          <div className="space-y-3 rounded-xl border border-stone-200 p-3 dark:border-slate-700 dark:bg-slate-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-telugu-ui text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-slate-300">
                {t('పాస్టర్ గారి వివరాలు', 'Pastor Details')}
              </span>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-stone-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={form.useDaivajanuluHonorific}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      useDaivajanuluHonorific: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#102447] dark:accent-amber-400"
                />
                <span className="font-telugu-ui">
                  {t('"దైవజనులు" గౌరవ పదవి వాడు', 'Prefix "దైవజనులు" honorific')}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="vault-pastor-te"
                  className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                >
                  {t('పాస్టర్ పేరు (తెలుగు)', 'Pastor Name (Telugu)')}
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="vault-pastor-te"
                    type="text"
                    value={form.pastorNameTe}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        pastorNameTe: e.target.value.normalize('NFC'),
                      }))
                    }
                    placeholder="పాస్టర్ పి. జాన్ పాల్ గారు"
                    className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    aria-label={t('పాస్టర్ పేరు తెలుగులోకి మార్చు', 'Convert pastor name to Telugu')}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        pastorNameTe: transliteratePhraseOffline(prev.pastorNameTe),
                      }))
                    }
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-stone-50 text-[#102447] hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
                  >
                    <Wand2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="vault-pastor-en"
                  className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
                >
                  {t('పాస్టర్ పేరు (English)', 'Pastor Name (English)')}
                </label>
                <input
                  id="vault-pastor-en"
                  type="text"
                  value={form.pastorNameEn}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, pastorNameEn: e.target.value }))
                  }
                  placeholder="Pastor P. John Paul"
                  className="min-h-[44px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {form.pastorPhotoDataUrl && (
                  <img
                    src={form.pastorPhotoDataUrl}
                    alt="Pastor portrait preview"
                    className="h-11 w-11 rounded-full border border-stone-300 object-cover dark:border-slate-600"
                  />
                )}
                <label className="font-telugu-ui inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                  <ImagePlus className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
                  <span>
                    {form.pastorPhotoDataUrl
                      ? t('పాస్టర్ ఫోటో మార్చు', 'Change Pastor Photo')
                      : t('పాస్టర్ ఫోటో చేర్చు', 'Upload Pastor Photo')}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadPastorPhoto}
                    className="sr-only"
                  />
                </label>
                {form.pastorPhotoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, pastorPhotoDataUrl: undefined }))
                    }
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PASTOR_FRAME_OPTIONS.map((frame) => (
                  <button
                    key={frame.id}
                    type="button"
                    aria-pressed={form.pastorFrameStyle === frame.id}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, pastorFrameStyle: frame.id }))
                    }
                    className={`font-telugu-ui min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      form.pastorFrameStyle === frame.id
                        ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t(frame.nameTe, frame.nameEn)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Defaults */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="vault-default-timings"
                className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
              >
                {t('ఆదివారం సమయం', 'Default Sunday Timings')}
              </label>
              <input
                id="vault-default-timings"
                type="text"
                value={form.defaultTimings}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    defaultTimings: e.target.value.normalize('NFC'),
                  }))
                }
                className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="vault-default-phone"
                className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
              >
                {t('సంప్రదింపు ఫోన్', 'Default Contact Phone')}
              </label>
              <input
                id="vault-default-phone"
                type="tel"
                value={form.defaultPhone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, defaultPhone: e.target.value }))
                }
                placeholder="+91 98480 12345"
                className="min-h-[44px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="vault-default-address"
              className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
            >
              {t('సంఘం చిరునామా', 'Default Church Address')}
            </label>
            <input
              id="vault-default-address"
              type="text"
              value={form.defaultAddress}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  defaultAddress: e.target.value.normalize('NFC'),
                }))
              }
              className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="vault-theme-select"
                className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
              >
                {t('ఇష్టమైన రంగు థీమ్', 'Preferred Color Theme')}
              </label>
              <select
                id="vault-theme-select"
                value={form.preferredTheme}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    preferredTheme: e.target.value as ThemeId,
                  }))
                }
                className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              >
                {POSTER_THEME_LIST.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.nameTe} ({theme.nameEn})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="vault-font-select"
                className="font-telugu-ui mb-1 block text-xs font-semibold text-stone-700 dark:text-slate-300"
              >
                {t('ఇష్టమైన ఫాంట్ జత', 'Preferred Font Pair')}
              </label>
              <select
                id="vault-font-select"
                value={form.preferredFontPair}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    preferredFontPair: e.target.value as FontPairId,
                  }))
                }
                className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              >
                {FONT_PAIR_LIST.map((pair) => (
                  <option key={pair.id} value={pair.id}>
                    {pair.nameTe} ({pair.nameEn})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* JSON Backup & Restore */}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <p className="font-telugu-ui mb-2 text-xs font-bold text-stone-800 dark:text-slate-200">
              {t('JSON బ్యాకప్ & రీస్టోర్', 'JSON Backup & Restore')}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleExportJson()}
                className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
                <span>{t('బ్యాకప్ డౌన్‌లోడ్', 'Export JSON Backup')}</span>
              </button>

              <label className="font-telugu-ui inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                <Upload className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
                <span>{t('బ్యాకప్ రీస్టోర్', 'Restore JSON Backup')}</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => void handleRestoreFile(e)}
                  className="sr-only"
                />
              </label>

              {brand && (
                <button
                  type="button"
                  onClick={() => {
                    void onClearBrand().then(() => {
                      setForm(createDefaultBrandProfile());
                      setStatusMsg(t('బ్రాండ్ వివరాలు తొలగించబడ్డాయి.', 'Saved brand cleared.'));
                    });
                  }}
                  className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{t('రీసెట్', 'Clear Brand')}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap justify-end gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 sm:px-5 dark:border-slate-700 dark:bg-slate-950/90">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleSaveOnly()}
            className="font-telugu-ui min-h-[44px] rounded-xl border border-[#102447] bg-white px-4 py-2 text-xs font-bold text-[#102447] hover:bg-stone-100 sm:text-sm dark:border-amber-400/60 dark:bg-slate-800 dark:text-amber-200 dark:hover:bg-slate-700"
          >
            {t('సేవ్ చేయండి', 'Save Brand')}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleSaveApply()}
            className="font-telugu-ui min-h-[44px] rounded-xl bg-[#102447] px-4 py-2 text-xs font-bold text-white hover:bg-[#19376d] sm:text-sm dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
          >
            {t('సేవ్ చేసి పోస్టర్‌కు వర్తింపజేయండి', 'Save & Apply to Current Poster')}
          </button>
        </div>
      </div>
    </div>
  );
}
