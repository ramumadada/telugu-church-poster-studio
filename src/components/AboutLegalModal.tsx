import {
  BookOpen,
  Building2,
  ExternalLink,
  HeartHandshake,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { OWNER_INFO } from '../lib/brand/ownerInfo';

interface AboutLegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
  t: (te: string, en: string) => string;
  onOpenAdvanced?: () => void;
}

export function AboutLegalModal({
  isOpen,
  onClose,
  isOnline,
  t,
  onOpenAdvanced,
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
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl dark:border dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#102447] px-4 py-3 text-white sm:px-5 dark:border-slate-700 dark:bg-slate-950">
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
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-100">
            <div className="flex items-start gap-2.5">
              <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
              <div>
                <h3 className="font-telugu-ui text-sm font-bold">
                  100% Free Forever • Zero Ads • Local-Only Privacy • FCRA-Safe
                </h3>
                <p className="font-telugu-ui mt-1 text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
                  {t(
                    'ఈ స్టూడియో ఎల్లప్పుడూ ఉచితం. ప్రకటనలు లేవు, బలవంతపు వాటర్‌మార్క్ లేదు, మరియు అంతర్జాతీయ విరాళాల లింకులు లేవు (FCRA-Safe).',
                    'Free forever for Telugu churches and fellowships. Zero ads, zero forced watermarks, and zero international donation links (FCRA-Safe).',
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Local-Only Privacy & Offline PWA */}
          <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-telugu-ui flex items-center gap-1.5 text-sm font-bold text-stone-900 dark:text-slate-100">
                {isOnline ? (
                  <Wifi className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                )}
                <span>{t('ఆఫ్‌లైన్ PWA స్థితి', 'Offline PWA Status')}</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isOnline
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 dark:ring-1 dark:ring-emerald-500/40'
                    : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 dark:ring-1 dark:ring-amber-500/40'
                }`}
              >
                {isOnline ? 'Online • Cached for Offline' : 'Offline Mode Active'}
              </span>
            </div>

            <div className="flex items-start gap-2 text-xs text-stone-700 dark:text-slate-300">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#102447] dark:text-amber-300" aria-hidden="true" />
              <p className="font-telugu-ui leading-relaxed">
                {t(
                  'మీ సంఘం లోగో, పాస్టర్ ఫోటో మరియు సేవ్ చేసిన డ్రాఫ్ట్‌లు అన్నీ మీ ఫోన్/బ్రౌజర్ IndexedDB లోనే భద్రపరచబడతాయి. ఏ సర్వర్‌కూ అప్‌లోడ్ చేయబడవు.',
                  'All church logos, pastor portraits, and poster drafts remain 100% locally in your browser IndexedDB. Nothing is uploaded to any server.',
                )}
              </p>
            </div>
          </div>

          {/* Owner, Maintainer & Contact Details (Digital Flumbra) */}
          <div className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-500/35 dark:bg-amber-950/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-telugu-ui flex items-center gap-1.5 text-sm font-bold text-[#102447] dark:text-amber-200">
                <Building2 className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
                <span>
                  {t('నిర్మాణం, యాజమాన్యం & నిర్వహణ', 'Owner, Builder & Maintainer')}:{' '}
                  {OWNER_INFO.companyName}
                </span>
              </h3>
              <span className="rounded-full bg-[#102447] px-2.5 py-0.5 text-[10px] font-bold text-amber-200 dark:bg-amber-400 dark:text-[#102447]">
                {OWNER_INFO.slogan}
              </span>
            </div>

            <p className="font-telugu-ui text-xs leading-relaxed text-stone-700 dark:text-slate-300">
              {t(OWNER_INFO.descriptionTe, OWNER_INFO.descriptionEn)}{' '}
              {t('స్థాపన:', 'Founded')} {t(OWNER_INFO.foundedDisplayTe, OWNER_INFO.foundedDisplayEn)} •{' '}
              {OWNER_INFO.founderName} ({OWNER_INFO.founderRole}).
            </p>

            <ul className="space-y-1.5 text-xs text-stone-800 dark:text-slate-200">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#102447] dark:text-amber-300" aria-hidden="true" />
                <span>{OWNER_INFO.addressSingleLine}</span>
              </li>
              <li className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <a
                  href={OWNER_INFO.emailHref}
                  className="inline-flex items-center gap-1.5 font-medium text-[#102447] underline decoration-[#102447]/30 underline-offset-2 hover:decoration-[#102447] dark:text-amber-200 dark:decoration-amber-300/40 dark:hover:decoration-amber-300"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{OWNER_INFO.email}</span>
                </a>
                <a
                  href={OWNER_INFO.phoneHref}
                  className="inline-flex items-center gap-1.5 font-medium text-[#102447] underline decoration-[#102447]/30 underline-offset-2 hover:decoration-[#102447] dark:text-amber-200 dark:decoration-amber-300/40 dark:hover:decoration-amber-300"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{OWNER_INFO.phoneDisplay}</span>
                </a>
                <a
                  href={OWNER_INFO.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 underline decoration-emerald-700/40 underline-offset-2 hover:decoration-emerald-800 dark:text-emerald-300 dark:decoration-emerald-400/40 dark:hover:decoration-emerald-300"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>WhatsApp: {OWNER_INFO.whatsappDisplay}</span>
                </a>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <a
                href={OWNER_INFO.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#102447]/25 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#102447] hover:bg-stone-50 dark:border-amber-400/40 dark:bg-slate-800 dark:text-amber-200 dark:hover:bg-slate-700"
              >
                <span>{t('వెబ్‌సైట్', 'Website')}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
              {OWNER_INFO.socialLinks.map((profile) => (
                <a
                  key={profile.id}
                  href={profile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={profile.ariaLabel}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-800 hover:border-[#102447] hover:text-[#102447] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-400 dark:hover:text-amber-200"
                >
                  <span>{profile.label}</span>
                  <span className="text-stone-500 dark:text-slate-400">({profile.handle})</span>
                </a>
              ))}
              <a
                href={OWNER_INFO.founderLinkedInUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:border-[#102447] hover:text-[#102447] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-400 dark:hover:text-amber-200"
              >
                <span>Founder LinkedIn</span>
              </a>
            </div>

            <p className="border-t border-amber-200/80 pt-2 text-[11px] font-semibold text-stone-700 dark:border-amber-500/30 dark:text-slate-200">
              {OWNER_INFO.copyrightText}{' '}
              <span className="font-normal text-stone-600 dark:text-slate-400">
                {t(
                  'యాప్ కోడ్ & డిజైన్ మాత్రమే — బైబిల్ & ఫాంట్లు వాటి ఓపెన్ లైసెన్స్ కిందే ఉంటాయి.',
                  'App source code & studio UI only; Bible texts and fonts remain under their upstream open licenses.',
                )}
              </span>
            </p>
          </div>

          {/* Scripture & Font Open Licenses */}
          <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <h3 className="font-telugu-ui flex items-center gap-1.5 text-sm font-bold text-stone-900 dark:text-slate-100">
              <BookOpen className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
              <span>{t('బైబిల్ & ఫాంట్ లైసెన్స్ వివరాలు', 'Scripture & Font Attributions')}</span>
            </h3>

            <ul className="space-y-2 text-xs leading-relaxed text-stone-700 dark:text-slate-300">
              <li>
                <strong className="text-stone-900 dark:text-slate-100">IRV Telugu Bible (2019):</strong> Provided by{' '}
                <strong className="text-stone-900 dark:text-slate-100">Bridge Connectivity Solutions Pvt. Ltd.</strong> under{' '}
                <strong className="text-stone-900 dark:text-slate-100">CC BY-SA 4.0</strong>.
              </li>
              <li>
                <strong className="text-stone-900 dark:text-slate-100">English KJV:</strong> Public Domain.
              </li>
              <li>
                <strong className="text-stone-900 dark:text-slate-100">Self-Hosted Telugu Web Fonts (SIL OFL 1.1):</strong> Anek Telugu, Noto Sans Telugu, Ramabhadra, Mandali, and Peddana — served locally with zero Google Fonts tracking.
              </li>
              <li>
                <strong className="text-stone-900 dark:text-slate-100">Background Photos:</strong> Open-licensed photos via Wikimedia Commons (CC / Public Domain) &amp; Lorem Picsum, plus 8 built-in offline SVG scenic backdrops.
              </li>
              <li>
                <strong className="text-stone-900 dark:text-slate-100">Telugu Voice Typing (Web Speech API):</strong> Browser speech recognition (<code className="rounded bg-stone-100 px-1 py-0.5 dark:bg-slate-900">te-IN</code> Telugu &amp; <code className="rounded bg-stone-100 px-1 py-0.5 dark:bg-slate-900">en-IN</code> Tenglish-to-Telugu) runs in-browser with zero audio stored by our app.
              </li>
              <li>
                <strong className="text-stone-900 dark:text-slate-100">Translation, Keyword &amp; Daily Design Services:</strong> Quick Ideas optionally uses MyMemory (translation) &amp; Datamuse (related keywords) alongside local Bible matching, plus an optional Cloudflare Worker daily seasonal schedule (<code className="rounded bg-stone-100 px-1 py-0.5 dark:bg-slate-900">worker/</code>) supporting Gemini, Workers AI, Groq, or OpenRouter with zero hardcoded secrets.
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 sm:px-5 dark:border-slate-700 dark:bg-slate-950/90">
          {onOpenAdvanced ? (
            <button
              type="button"
              onClick={onOpenAdvanced}
              className="font-telugu-ui text-[11px] font-medium text-stone-400 underline-offset-2 transition hover:text-stone-700 hover:underline dark:text-slate-500 dark:hover:text-slate-300"
            >
              {t('అధునాతన సెట్టింగ్‌లు', 'Advanced Settings')}
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="font-telugu-ui min-h-[44px] rounded-xl bg-[#102447] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#19376d] dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
          >
            {t('మూసివేయి', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
}
