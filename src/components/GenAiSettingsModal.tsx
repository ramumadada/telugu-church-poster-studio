import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Server,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearGenAiSettings,
  loadGenAiSettings,
  normalizeWorkerUrl,
  saveGenAiSettings,
} from '../lib/showcase';

export interface GenAiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshShowcase: () => Promise<void> | void;
  t: (te: string, en: string) => string;
}

export function GenAiSettingsModal({
  isOpen,
  onClose,
  onRefreshShowcase,
  t,
}: GenAiSettingsModalProps) {
  const [backendWorkerUrl, setBackendWorkerUrl] = useState<string>('');
  const [geminiFreeApiKey, setGeminiFreeApiKey] = useState<string>('');
  const [showGeminiKey, setShowGeminiKey] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const saved = loadGenAiSettings();
    setBackendWorkerUrl(saved.backendWorkerUrl);
    setGeminiFreeApiKey(saved.geminiFreeApiKey);
    setShowGeminiKey(false);
    setErrorMsg(null);
    setStatusMsg(null);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleSaveAndRefresh = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const trimmedUrl = backendWorkerUrl.trim();
    if (trimmedUrl && !normalizeWorkerUrl(trimmedUrl)) {
      setErrorMsg(
        t(
          'చెల్లుబాటు అయ్యే HTTPS Worker URL (లేదా http://localhost / /api మార్గం) నమోదు చేయండి.',
          'Please enter a valid HTTPS Cloudflare Worker URL (e.g. https://your-worker.workers.dev) or leave blank for same-origin/offline mode.',
        ),
      );
      return;
    }

    setIsSaving(true);
    try {
      saveGenAiSettings({
        backendWorkerUrl: trimmedUrl,
        geminiFreeApiKey: geminiFreeApiKey.trim(),
      });
      await onRefreshShowcase();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t('సెట్టింగ్స్ సేవ్ చేయడంలో లోపం జరిగింది.', 'Unable to save GenAI settings.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = async () => {
    setErrorMsg(null);
    setIsSaving(true);
    try {
      clearGenAiSettings();
      setBackendWorkerUrl('');
      setGeminiFreeApiKey('');
      await onRefreshShowcase();
      setStatusMsg(
        t(
          'GenAI సెట్టింగ్స్ క్లియర్ చేయబడ్డాయి. డిఫాల్ట్ క్యాలెండర్ షోకేస్ యాక్టివ్ అయింది.',
          'GenAI settings cleared. Using built-in calendar showcase.',
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="genai-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl dark:border dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#102447] px-4 py-3 text-white sm:px-5 dark:border-slate-700 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 id="genai-modal-title" className="font-telugu-ui text-base font-bold sm:text-lg">
              {t('ఉచిత GenAI & Cloudflare Worker సెటప్', 'Free GenAI & Worker Setup')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('మూసివేయి', 'Close Free GenAI Setup')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white/90 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSaveAndRefresh(e)} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            <p className="font-telugu-ui rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs leading-relaxed text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-100">
              {t(
                '100% ఐచ్ఛికం: ఏ సెట్టింగ్ లేకపోయినా క్యాలెండర్ ఆటో-షోకేస్ ఆఫ్‌లైన్‌లో పనిచేస్తుంది. రోజువారీ AI అప్‌డేట్ కోసం ఉచిత Cloudflare Worker లేదా మీ స్వంత Google AI Studio ఉచిత కీ జోడించవచ్చు.',
                '100% Optional: Works out-of-the-box offline with our Telugu liturgical calendar. Connect a $0/mo Cloudflare Worker or your own free Gemini key (stored strictly in localStorage) for daily AI enrichment.',
              )}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            {statusMsg && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
                <span>{statusMsg}</span>
              </div>
            )}

            {/* Cloudflare Worker URL */}
            <div className="space-y-1.5">
              <label
                htmlFor="genai-worker-url"
                className="font-telugu-ui flex items-center gap-1.5 text-xs font-bold text-stone-800 sm:text-sm dark:text-slate-200"
              >
                <Server className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
                <span>{t('Cloudflare Worker Backend URL', 'Cloudflare Worker Backend URL')}</span>
              </label>
              <input
                id="genai-worker-url"
                type="url"
                inputMode="url"
                value={backendWorkerUrl}
                onChange={(e) => setBackendWorkerUrl(e.target.value)}
                placeholder="https://telugu-church-posters.your-subdomain.workers.dev"
                className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-amber-400 dark:focus:outline-amber-400/25"
              />
              <p className="font-telugu-ui text-[11px] leading-relaxed text-stone-600 dark:text-slate-400">
                {t(
                  '$0/నెలకు Cloudflare Free Plan: రోజువారీ Cron (5 0 * * *) + KV Cache + Workers AI (రోజుకు 10,000 ఉచిత Neurons, API కీ అవసరం లేదు).',
                  'Runs on Cloudflare Free Plan ($0/month): Daily Cron + KV cache + Workers AI binding (10,000 free Neurons/day, zero external API key needed).',
                )}
              </p>
            </div>

            {/* Optional BYO Gemini Free Key */}
            <div className="space-y-1.5">
              <label
                htmlFor="genai-gemini-key"
                className="font-telugu-ui flex items-center gap-1.5 text-xs font-bold text-stone-800 sm:text-sm dark:text-slate-200"
              >
                <KeyRound className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                <span>
                  {t(
                    'ఐచ్ఛికం: Google AI Studio ఉచిత Gemini కీ (బ్రౌజర్‌లో మాత్రమే)',
                    'Optional BYO Google AI Studio Free Key (Local Browser Only)',
                  )}
                </span>
              </label>
              <div className="flex gap-2">
                <input
                  id="genai-gemini-key"
                  type={showGeminiKey ? 'text' : 'password'}
                  autoComplete="off"
                  value={geminiFreeApiKey}
                  onChange={(e) => setGeminiFreeApiKey(e.target.value)}
                  placeholder="AIza..."
                  className="min-h-[44px] flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-amber-400 dark:focus:outline-amber-400/25"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey((prev) => !prev)}
                  aria-label={
                    showGeminiKey
                      ? t('కీ దాచు', 'Hide Gemini API key')
                      : t('కీ చూపు', 'Show Gemini API key')
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {showGeminiKey ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <p className="font-telugu-ui text-[11px] leading-relaxed text-stone-600 dark:text-slate-400">
                {t(
                  'gemini-3.5-flash-lite (Interactions API) కోసం మీ బ్రౌజర్ localStorage లో మాత్రమే సేవ్ అవుతుంది — హార్డ్‌కోడెడ్ సీక్రెట్లు లేవు.',
                  'Used for gemini-3.5-flash-lite via Interactions API. Saved strictly in your browser localStorage — never logged or hardcoded.',
                )}
              </p>
            </div>

            {/* Free Token Tiers Guide */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
              <h3 className="font-telugu-ui mb-2 text-xs font-bold uppercase tracking-wide text-stone-700 dark:text-slate-200">
                {t('ఉచిత AI టోకెన్ & ప్రొవైడర్ గైడ్ ($0/నెలకు)', 'Free GenAI Tier Guide ($0/Month)')}
              </h3>
              <ul className="space-y-1.5 text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                <li>
                  <strong className="dark:text-slate-100">1. Google AI Studio (Free Tier):</strong> <code className="dark:rounded dark:bg-slate-900 dark:px-1 dark:text-amber-200">gemini-3.5-flash-lite</code>{' '}
                  / <code className="dark:rounded dark:bg-slate-900 dark:px-1 dark:text-amber-200">gemini-3.8-flash</code> — free API key from{' '}
                  <span className="font-medium text-[#102447] dark:text-amber-300">aistudio.google.com/apikey</span>.
                </li>
                <li>
                  <strong className="dark:text-slate-100">2. Cloudflare Workers AI (Zero-Key Binding):</strong>{' '}
                  <code className="dark:rounded dark:bg-slate-900 dark:px-1 dark:text-amber-200">@cf/aisingapore/gemma-sea-lion-v4-27b-it</code> included in Cloudflare Free Plan (10,000 Neurons/day).
                </li>
                <li>
                  <strong className="dark:text-slate-100">3. Groq Free Tier:</strong> <code className="dark:rounded dark:bg-slate-900 dark:px-1 dark:text-amber-200">openai/gpt-oss-20b</code> via Worker{' '}
                  <code className="dark:rounded dark:bg-slate-900 dark:px-1 dark:text-amber-200">GROQ_API_KEY</code> secret.
                </li>
                <li>
                  <strong className="dark:text-slate-100">4. OpenRouter Free:</strong> <code className="dark:rounded dark:bg-slate-900 dark:px-1 dark:text-amber-200">openrouter/free</code> via Worker{' '}
                  <code className="dark:rounded dark:bg-slate-900 dark:px-1 dark:text-amber-200">OPENROUTER_API_KEY</code> secret.
                </li>
              </ul>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 sm:px-5 dark:border-slate-700 dark:bg-slate-950/90">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleClear()}
              className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 sm:text-sm dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t('క్లియర్ చేయి', 'Clear Settings')}</span>
            </button>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onClose}
                className="font-telugu-ui min-h-[44px] rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 sm:text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {t('మూసివేయి', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#102447] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#19376d] disabled:opacity-60 sm:text-sm dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
              >
                <RefreshCw
                  className={`h-4 w-4 text-amber-300 dark:text-[#102447] ${isSaving ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{t('సేవ్ & షోకేస్ రీఫ్రెష్', 'Save & Refresh Showcase')}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
