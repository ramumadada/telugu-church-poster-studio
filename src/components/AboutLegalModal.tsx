import { BookOpen, HeartHandshake, Lock, ShieldCheck, Wifi, WifiOff, X } from 'lucide-react';

interface AboutLegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
  t: (te: string, en: string) => string;
}

export function AboutLegalModal({
  isOpen,
  onClose,
  isOnline,
  t,
}: AboutLegalModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#102447] px-4 py-3 text-white sm:px-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 id="about-modal-title" className="font-telugu-ui text-base font-bold sm:text-lg">
              {t('స్టూడియో వివరాలు, ఆఫ్‌లైన్ & చట్టపరమైన సమాచారం', 'About, Offline Status & Legal')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('మూసివేయి', 'Close About Modal')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white/90 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Core Mission & FCRA-Safe Pledge */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
            <div className="flex items-start gap-2.5">
              <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <h3 className="font-telugu-ui text-sm font-bold">
                  100% Free Forever • Zero Ads • Local-Only Privacy • FCRA-Safe
                </h3>
                <p className="font-telugu-ui mt-1 text-xs leading-relaxed text-emerald-900">
                  {t(
                    'ఈ స్టూడియో ఎల్లప్పుడూ ఉచితం. ప్రకటనలు లేవు, బలవంతపు వాటర్‌మార్క్ లేదు, మరియు అంతర్జాతీయ విరాళాల లింకులు లేవు (FCRA-Safe).',
                    'Free forever for Telugu churches and fellowships. Zero ads, zero forced watermarks, and zero international donation links (FCRA-Safe).',
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Local-Only Privacy & Offline PWA */}
          <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-telugu-ui flex items-center gap-1.5 text-sm font-bold text-stone-900">
                {isOnline ? (
                  <Wifi className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-4 w-4 text-amber-700" aria-hidden="true" />
                )}
                <span>{t('ఆఫ్‌లైన్ PWA స్థితి', 'Offline PWA Status')}</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isOnline
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {isOnline ? 'Online • Cached for Offline' : 'Offline Mode Active'}
              </span>
            </div>

            <div className="flex items-start gap-2 text-xs text-stone-700">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#102447]" aria-hidden="true" />
              <p className="font-telugu-ui leading-relaxed">
                {t(
                  'మీ సంఘం లోగో, పాస్టర్ ఫోటో మరియు సేవ్ చేసిన డ్రాఫ్ట్‌లు అన్నీ మీ ఫోన్/బ్రౌజర్ IndexedDB లోనే భద్రపరచబడతాయి. ఏ సర్వర్‌కూ అప్‌లోడ్ చేయబడవు.',
                  'All church logos, pastor portraits, and poster drafts remain 100% locally in your browser IndexedDB. Nothing is uploaded to any server.',
                )}
              </p>
            </div>
          </div>

          {/* Scripture & Font Open Licenses */}
          <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-white p-4">
            <h3 className="font-telugu-ui flex items-center gap-1.5 text-sm font-bold text-stone-900">
              <BookOpen className="h-4 w-4 text-[#102447]" aria-hidden="true" />
              <span>{t('బైబిల్ & ఫాంట్ లైసెన్స్ వివరాలు', 'Scripture & Font Attributions')}</span>
            </h3>

            <ul className="space-y-2 text-xs leading-relaxed text-stone-700">
              <li>
                <strong>IRV Telugu Bible (2019):</strong> Provided by{' '}
                <strong>Bridge Connectivity Solutions Pvt. Ltd.</strong> under{' '}
                <strong>CC BY-SA 4.0</strong>.
              </li>
              <li>
                <strong>English KJV:</strong> Public Domain.
              </li>
              <li>
                <strong>Self-Hosted Telugu Web Fonts (SIL OFL 1.1):</strong> Anek Telugu, Noto Sans Telugu, Ramabhadra, Mandali, and Peddana — served locally with zero Google Fonts tracking.
              </li>
              <li>
                <strong>Free Backgrounds (Optional Online):</strong> Open-licensed photos via Wikimedia Commons (CC / Public Domain) &amp; Lorem Picsum, plus 8 built-in offline SVG scenic backdrops.
              </li>
              <li>
                <strong>Telugu Voice Typing (Web Speech API):</strong> Chrome / Edge browser speech recognition (<code>te-IN</code> Telugu &amp; <code>en-IN</code> Tenglish-to-Telugu) runs in-browser with zero audio stored by our app.
              </li>
              <li>
                <strong>Free Zero-Key Concept APIs &amp; Optional GenAI:</strong> Concept-to-Poster optionally calls MyMemory (translation) &amp; Datamuse (semantic keyword expansion) alongside local IRV Bible matching, plus an optional $0/mo Cloudflare Worker daily seasonal Cron (<code>worker/</code>) supporting Gemini 3.5 Flash-Lite, Workers AI, Groq, or OpenRouter free tiers with zero hardcoded secrets.
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-stone-200 bg-stone-50 px-4 py-3 text-right sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="font-telugu-ui min-h-[44px] rounded-xl bg-[#102447] px-5 py-2 text-sm font-bold text-white hover:bg-[#19376d]"
          >
            {t('మూసివేయి', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
}
