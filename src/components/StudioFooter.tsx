import {
  ExternalLink,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Youtube,
} from 'lucide-react';
import { OWNER_INFO, type SocialProfileLink } from '../lib/brand/ownerInfo';

interface StudioFooterProps {
  onOpenLegal: () => void;
  t: (te: string, en: string) => string;
}

function XSocialIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function renderSocialIcon(id: SocialProfileLink['id']) {
  switch (id) {
    case 'instagram':
      return <Instagram className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'youtube':
      return <Youtube className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'linkedin':
      return <Linkedin className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'x':
      return <XSocialIcon className="h-3.5 w-3.5 shrink-0" />;
  }
}

export function StudioFooter({ onOpenLegal, t }: StudioFooterProps) {
  return (
    <footer
      aria-label={t(
        'యజమాని, సంప్రదింపు & కాపీరైట్ వివరాలు',
        'Ownership, Contact & Copyright',
      )}
      className="mt-6 border-t border-amber-300/40 bg-[#0b1a34] text-stone-200 pb-24 lg:pb-8"
    >
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-7 md:grid-cols-12">
          {/* Column 1: Owner & Builder Attribution */}
          <div className="space-y-3 md:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold tracking-wide text-amber-200">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {t('నిర్మాణం & నిర్వహణ', 'Built & Maintained by')} {OWNER_INFO.companyName}
              </span>
            </div>

            <div>
              <h2 className="font-telugu-ui text-base font-bold text-white sm:text-lg">
                {OWNER_INFO.companyName}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-amber-200/90">
                {OWNER_INFO.slogan} • {t('స్థాపన:', 'Founded')} {t(OWNER_INFO.foundedDisplayTe, OWNER_INFO.foundedDisplayEn)}
              </p>
            </div>

            <p className="font-telugu-ui max-w-md text-xs leading-relaxed text-stone-300">
              {t(OWNER_INFO.descriptionTe, OWNER_INFO.descriptionEn)}
            </p>

            <a
              href={OWNER_INFO.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300/40 bg-white/5 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/15 hover:text-amber-100"
            >
              <span>{t('Digital Flumbra వెబ్‌సైట్', 'Visit Digital Flumbra')}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>

          {/* Column 2: Contact & Location */}
          <div className="space-y-3 md:col-span-4">
            <h3 className="font-telugu-ui text-xs font-bold uppercase tracking-wider text-amber-200">
              {t('సంప్రదింపు వివరాలు', 'Contact & Support')}
            </h3>

            <ul className="space-y-2.5 text-xs text-stone-200">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <address className="not-italic leading-relaxed text-stone-300">
                  {OWNER_INFO.addressSingleLine}
                </address>
              </li>
              <li>
                <a
                  href={OWNER_INFO.emailHref}
                  className="inline-flex items-center gap-2 text-stone-200 transition hover:text-amber-200"
                >
                  <Mail className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <span>{OWNER_INFO.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={OWNER_INFO.phoneHref}
                  className="inline-flex items-center gap-2 text-stone-200 transition hover:text-amber-200"
                >
                  <Phone className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <span>{OWNER_INFO.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={OWNER_INFO.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-emerald-300 transition hover:text-emerald-200"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    WhatsApp: {OWNER_INFO.whatsappDisplay}
                  </span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Official Social Profiles & Studio Links */}
          <div className="space-y-3 md:col-span-3">
            <h3 className="font-telugu-ui text-xs font-bold uppercase tracking-wider text-amber-200">
              {t('అధికారిక సోషల్ మీడియా', 'Follow Digital Flumbra')}
            </h3>

            <div className="flex flex-wrap gap-2">
              {OWNER_INFO.socialLinks.map((profile) => (
                <a
                  key={profile.id}
                  href={profile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={profile.ariaLabel}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-stone-100 transition hover:border-amber-300/60 hover:bg-white/10 hover:text-amber-200"
                >
                  {renderSocialIcon(profile.id)}
                  <span>{profile.label}</span>
                </a>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 text-[11px] text-stone-300">
              <button
                type="button"
                onClick={onOpenLegal}
                className="font-telugu-ui underline decoration-stone-500 underline-offset-2 transition hover:text-amber-200"
              >
                {t('గోప్యత & లైసెన్సులు', 'Privacy & Licenses')}
              </button>
              <a
                href="/llms.txt"
                className="underline decoration-stone-500 underline-offset-2 transition hover:text-amber-200"
              >
                llms.txt
              </a>
              <a
                href="/sitemap.xml"
                className="underline decoration-stone-500 underline-offset-2 transition hover:text-amber-200"
              >
                sitemap.xml
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Open-License Boundary Bar */}
        <div className="mt-7 flex flex-col gap-2 border-t border-white/10 pt-5 text-[11px] leading-relaxed text-stone-400 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold text-stone-200">
            {OWNER_INFO.copyrightText}
          </p>
          <p className="font-telugu-ui">
            {t(
              'బైబిల్ టెక్స్ట్: IRV Telugu (CC BY-SA 4.0) & KJV (Public Domain) • ఫాంట్లు: SIL OFL 1.1 • పోస్టర్లపై ఎటువంటి వాటర్‌మార్క్ ఉండదు.',
              'App code & UI © Digital Flumbra. IRV Telugu Bible (CC BY-SA 4.0), KJV (Public Domain), and Telugu fonts (SIL OFL 1.1) retain their respective open licenses. Zero watermarks on exported posters.',
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
