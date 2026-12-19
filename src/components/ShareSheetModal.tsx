import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  Loader2,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { buildPosterWhatsAppCaption, copyTextToClipboard } from '../lib/share';
import type { ExportArtifact, PosterConfig, UiLanguage } from '../types/poster';

interface ShareSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: PosterConfig;
  artifact: ExportArtifact | null;
  isRendering: boolean;
  shareFeedback: string | null;
  onShareWithCaption: (caption?: string) => void;
  onDownloadPoster: () => void;
  onSaveDraft: () => void;
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
}

export function ShareSheetModal({
  isOpen,
  onClose,
  config,
  artifact,
  isRendering,
  shareFeedback,
  onShareWithCaption,
  onDownloadPoster,
  onSaveDraft,
  uiLang,
  t,
}: ShareSheetModalProps) {
  const [attachCaption, setAttachCaption] = useState(true);
  const [captionText, setCaptionText] = useState(() =>
    buildPosterWhatsAppCaption(config, uiLang),
  );
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const isMemorial = config.templateId === 'condolence-memorial';

  useEffect(() => {
    if (isOpen) {
      setCaptionText(buildPosterWhatsAppCaption(config, uiLang));
      setCopiedCaption(false);
    }
  }, [isOpen, config, uiLang]);

  if (!isOpen) {
    return null;
  }

  const handleCopyCaption = async () => {
    const ok = await copyTextToClipboard(captionText);
    if (ok) {
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 2500);
    }
  };

  const handleSave = () => {
    onSaveDraft();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const formattedSize = artifact
    ? artifact.byteSize >= 1024 * 1024
      ? `${(artifact.byteSize / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(artifact.byteSize / 1024))} KB`
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl dark:border dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-emerald-700 px-4 py-3 text-white dark:border-slate-800 dark:bg-emerald-800">
          <div className="flex items-center gap-2">
            <Share2 className="h-5 w-5" aria-hidden="true" />
            <h2 id="share-sheet-title" className="font-telugu-ui text-base font-bold">
              {t('వాట్సాప్‌కు షేర్ చేయండి', 'Share to WhatsApp')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('మూసివేయి', 'Close Share Panel')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/90 hover:bg-white/15"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* File Readiness Pill */}
          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
            <span className="font-semibold text-stone-700 dark:text-slate-200">
              {config.imageType.toUpperCase()} • {config.formatId === 'whatsapp-status' ? '1080×1920' : config.formatId === 'whatsapp-group' ? '1080×1350' : '1080×1080'}
            </span>
            {isRendering || !formattedSize ? (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                {t('సిద్ధమవుతోంది...', 'Preparing...')}
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200">
                {formattedSize} • {t('సిద్ధం', 'Ready')}
              </span>
            )}
          </div>

          {/* Optional Attached Caption Control */}
          <div className="space-y-2 rounded-2xl border border-stone-200 bg-stone-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="font-telugu-ui text-xs font-bold text-stone-900 sm:text-sm dark:text-slate-100">
                {t('వాట్సాప్ క్యాప్షన్ జతచేయండి', 'Attach WhatsApp caption')}
              </span>
              <input
                type="checkbox"
                checked={attachCaption}
                onChange={(e) => setAttachCaption(e.currentTarget.checked)}
                className="h-4 w-4 rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
              />
            </label>

            {isMemorial && (
              <p className="font-telugu-ui inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                <span>
                  {t('గౌరవ మోడ్ • ప్రచార లింకులు లేవు', 'Dignified Mode • No promo links')}
                </span>
              </p>
            )}

            {attachCaption && (
              <>
                <textarea
                  rows={5}
                  value={captionText}
                  onChange={(e) => setCaptionText(e.currentTarget.value)}
                  aria-label={t('వాట్సాప్ క్యాప్షన్ టెక్స్ట్', 'WhatsApp caption text')}
                  placeholder={t('వాట్సాప్ క్యాప్షన్ ఇక్కడ రాయండి...', 'Write your WhatsApp caption...')}
                  className="font-telugu-ui w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
                <div className="flex items-center justify-between gap-2">
                  <p className="font-telugu-ui text-[10px] leading-snug text-stone-500 dark:text-slate-400">
                    {t(
                      'ఆండ్రాయిడ్ వాట్సాప్ క్యాప్షన్‌ను వదిలేస్తే పేస్ట్ చేయడానికి ఆటోమేటిక్‌గా కాపీ అవుతుంది.',
                      'Also copied automatically in case Android WhatsApp skips text when sharing an image.',
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyCaption()}
                    className="font-telugu-ui inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {copiedCaption ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedCaption ? t('కాపీ అయింది', 'Copied') : t('కాపీ', 'Copy')}</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {shareFeedback && (
            <p
              role="status"
              aria-live="polite"
              className="font-telugu-ui rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              {shareFeedback}
            </p>
          )}

          {/* Actions */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={isRendering || !artifact}
              onClick={() =>
                onShareWithCaption(attachCaption ? captionText.trim() || undefined : undefined)
              }
              className="font-telugu-ui inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {attachCaption
                  ? t('పోస్టర్ & క్యాప్షన్‌తో పంపండి', 'Send Image + Caption')
                  : t('పోస్టర్ మాత్రమే పంపండి', 'Send Image Only')}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onDownloadPoster}
                className="font-telugu-ui inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#102447] px-3 py-2 text-xs font-bold text-white hover:bg-[#19376d] dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{t('డౌన్‌లోడ్', 'Download Image')}</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="font-telugu-ui inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                {savedNotice ? (
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                ) : (
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{savedNotice ? t('సేవ్ అయింది', 'Saved!') : t('డ్రాఫ్ట్ సేవ్', 'Save Draft')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
