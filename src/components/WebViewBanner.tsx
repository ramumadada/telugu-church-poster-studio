import { useMemo, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { canSharePosterFiles, detectInAppWebView } from '../lib/share';

interface WebViewBannerProps {
  t: (te: string, en: string) => string;
}

export function WebViewBanner({ t }: WebViewBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  const browserStatus = useMemo(() => {
    const info = detectInAppWebView();
    const canShare = canSharePosterFiles();
    return { info, canShare };
  }, []);

  const shouldShow =
    !dismissed &&
    (browserStatus.info.isInAppWebView ||
      browserStatus.info.isFirefox ||
      !browserStatus.canShare);

  if (!shouldShow) {
    return null;
  }

  const hostLabel = browserStatus.info.hostApp ?? (browserStatus.info.isFirefox ? 'Firefox' : 'this browser');

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto mt-3 max-w-7xl px-3 sm:px-6"
    >
      <div className="flex items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 shadow-xs dark:border-amber-500/40 dark:bg-amber-950/45 dark:text-amber-100">
        <div className="flex items-start gap-2.5">
          <ExternalLink
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300"
            aria-hidden="true"
          />
          <div className="font-telugu-ui text-sm leading-snug">
            <p className="font-bold">
              {t('1-ట్యాప్ షేర్ కోసం Chrome లో తెరవండి', 'Open in Chrome for 1-Tap Share')}
            </p>
            <p className="mt-0.5 text-xs text-amber-900 sm:text-sm dark:text-amber-200">
              {browserStatus.info.isInAppWebView
                ? t(
                    `మీరు ప్రస్తుతం ${hostLabel} ఇన్-యాప్ బ్రౌజర్‌లో ఉన్నారు. పైన ⋮ నొక్కి "Open in Chrome" ఎంచుకోండి లేదా క్రింద "Download Image" నొక్కి Gallery నుండి షేర్ చేయండి.`,
                    `You are viewing inside ${hostLabel}. Tap the ⋮ menu → "Open in Chrome" for direct WhatsApp sharing, or use Download Image below.`,
                  )
                : t(
                    `${hostLabel} లో నేరుగా ఫైల్ షేరింగ్ పరిమితంగా ఉండవచ్చు. 1-ట్యాప్ షేర్ కోసం Chrome వాడండి లేదా "Download Image" నొక్కి Gallery నుండి షేర్ చేయండి.`,
                    `Direct file sharing may be limited in ${hostLabel}. Use Chrome for 1-Tap Share, or tap Download Image below.`,
                  )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t('సూచన మూసివేయండి', 'Dismiss Chrome banner')}
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-amber-800 transition hover:bg-amber-200/60 dark:text-amber-200 dark:hover:bg-amber-500/20"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
