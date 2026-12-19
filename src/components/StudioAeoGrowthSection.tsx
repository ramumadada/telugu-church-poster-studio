import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
  MessageSquareText,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  buildPastorInviteText,
  buildPosterWhatsAppCaption,
  buildWhatsAppInviteUrl,
  copyTextToClipboard,
  resolveStudioShareUrl,
} from '../lib/share';
import type { PosterConfig, UiLanguage } from '../types/poster';

export interface StudioAeoGrowthSectionProps {
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
  activeConfig: PosterConfig;
}

interface HowToStep {
  step: string;
  titleTe: string;
  titleEn: string;
  bodyTe: string;
  bodyEn: string;
}

interface ComparisonRow {
  featureTe: string;
  featureEn: string;
  studioTe: string;
  studioEn: string;
  genericTe: string;
  genericEn: string;
}

interface FaqItem {
  id: string;
  qTe: string;
  qEn: string;
  aTe: string;
  aEn: string;
}

const HOW_TO_STEPS: HowToStep[] = [
  {
    step: '01',
    titleTe: '9 టెంప్లేట్లలో ఒకటి ఎంచుకోండి',
    titleEn: 'Pick 1 of 9 Templates',
    bodyTe:
      'ఆదివారం ఆరాధన, ఉపవాస ప్రార్థన, జాగరణ, VBS, గృహ ప్రతిష్ట లేదా సంతాప కార్డులలో తగిన డిజైన్ ఎంచుకోండి.',
    bodyEn:
      'Start with weekly service, fasting prayer, all-night vigil, VBS, house dedication, birthday, or memorial layouts.',
  },
  {
    step: '02',
    titleTe: 'ఫోనెటిక్/వాయిస్ తెలుగు + 66-పుస్తకాల బైబిల్',
    titleEn: 'Type Telugu via Phonetic/Voice + 66-Book Bible',
    bodyTe:
      'ఇంగ్లీష్ అక్షరాలతో (aadivaram → ఆదివారం) లేదా తెలుగు వాయిస్‌తో టైప్ చేసి, IRV తెలుగు & KJV వాక్యం 1 ట్యాప్‌లో చేర్చండి.',
    bodyEn:
      'Type Tenglish phonetically or dictate by voice, then pick verified offline IRV Telugu & English KJV Scripture.',
  },
  {
    step: '03',
    titleTe: 'వాటర్‌మార్క్ లేని PNG/JPEG వాట్సాప్ షేర్',
    titleEn: 'Export Zero-Watermark PNG/JPEG to WhatsApp',
    bodyTe:
      'ఆప్షన్ A & B పోల్చి చూసి, 1080×1920 స్పష్టమైన పోస్టర్‌ను ఎటువంటి వాటర్‌మార్క్ లేకుండా వాట్సాప్‌లో పంపండి.',
    bodyEn:
      'Compare Option A & B side-by-side and send crisp 1080×1920 WhatsApp Status or group posters completely watermark-free.',
  },
];

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    featureTe: 'తెలుగు ఒత్తులు & గుణింతాలు (క్ష, శ్రీ)',
    featureEn: 'Telugu Conjuncts (క్ష, శ్రీ)',
    studioTe: '5 స్వంత యూనికోడ్ ఫాంట్లు • ఒత్తులు విరగవు',
    studioEn: 'Native Unicode + 5 self-hosted Telugu fonts (zero broken glyphs)',
    genericTe: 'తరచుగా ఫాంట్ లోపం / Unicode ఒత్తులు విరుగుతాయి',
    genericEn: 'Often splits Telugu conjuncts or requires manual font uploads',
  },
  {
    featureTe: '66 పుస్తకాల IRV బైబిల్',
    featureEn: '66-Book IRV Bible',
    studioTe: 'అంతర్నిర్మిత ఆఫ్‌లైన్ తెలుగు IRV + KJV వాక్యాలు',
    studioEn: 'Built-in offline 66-book IRV Telugu & KJV verse picker',
    genericTe: 'ప్రతిసారి వేరే యాప్ నుండి కాపీ-పేస్ట్ చేయాలి',
    genericEn: 'Manual copy-paste from external Bible websites or apps',
  },
  {
    featureTe: 'వాట్సాప్ 9:16 సేఫ్ జోన్లు',
    featureEn: 'WhatsApp 9:16 Safe Zones',
    studioTe: 'స్టేటస్ (9:16), గ్రూప్ (4:5) & 1:1 ప్రివ్యూ గైడ్లు',
    studioEn: '9:16 Status, 4:5 Group & 1:1 presets with preview safe-zone guides',
    genericTe: 'మాన్యువల్‌గా సైజు & మార్జిన్ అంచనా వేయాలి',
    genericEn: 'Generic canvas sizes without WhatsApp UI margin guides',
  },
  {
    featureTe: 'వాటర్‌మార్క్ & ప్రకటనలు లేవు',
    featureEn: 'Zero Watermarks & Ads',
    studioTe: '100% వాటర్‌మార్క్ రహితం • ప్రకటనలు సున్నా',
    studioEn: '100% watermark-free exports • Zero ads or paywalls',
    genericTe: 'ఉచిత ప్లాన్‌లో వాటర్‌మార్క్ లేదా ప్రకటనల అంతరాయం',
    genericEn: 'Watermarks, pop-up ads, or locked templates on free tier',
  },
  {
    featureTe: 'ఆఫ్‌లైన్ PWA + లాగిన్ లేదు',
    featureEn: 'Offline PWA + Zero Login',
    studioTe: 'ఖాతా అక్కర్లేదు • ఫోన్‌లోనే బ్రాండ్ & డ్రాఫ్ట్ సేవ్',
    studioEn: 'No sign-up needed • Works offline with local IndexedDB storage',
    genericTe: 'అకౌంట్ లాగిన్ & నిరంతర ఇంటర్నెట్ తప్పనిసరి',
    genericEn: 'Requires account sign-in and live cloud connectivity',
  },
  {
    featureTe: 'ధర',
    featureEn: 'Price',
    studioTe: '₹0 ఎప్పటికీ ఉచితం',
    studioEn: '₹0 Forever',
    genericTe: 'నెలవారీ సబ్‌స్క్రిప్షన్ అవసరం',
    genericEn: 'Recurring paid Pro subscription',
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-typing',
    qTe: 'ఫోన్‌లో తెలుగు కీబోర్డ్ లేకపోయినా తెలుగులో టైప్ చేయవచ్చా?',
    qEn: 'Can I type Telugu posters without installing a Telugu keyboard?',
    aTe: 'అవును. మీ సాధారణ ఇంగ్లీష్ కీబోర్డ్‌లో "aadivaram" అని టైప్ చేస్తే "ఆదివారం" వంటి సూచనలు వస్తాయి, లేదా తెలుగు వాయిస్ మైక్ & 1-ట్యాప్ క్రైస్తవ పదాల చిప్స్ ఉపయోగించవచ్చు.',
    aEn: 'Yes. Type phonetically using English letters (e.g. "aadivaram" → "ఆదివారం"), speak using Telugu Voice Typing (te-IN / en-IN), or tap built-in Christian greeting phrase chips.',
  },
  {
    id: 'faq-conjuncts',
    qTe: 'తెలుగు ఒత్తులు (క్ష, శ్రీ, ప్రార్థన) పోస్టర్‌లో విరిగిపోకుండా వస్తాయా?',
    qEn: 'Why do Telugu conjuncts like క్ష and శ్రీ stay crisp without breaking?',
    aTe: 'స్టూడియోలోని అన్ని పాఠ్యాలు Unicode NFC ఫార్మాట్‌లో ఉంచబడతాయి, Intl.Segmenter అక్షర విభజనతో ఒత్తులు విరగకుండా సర్దబడతాయి మరియు Ramabhadra, Anek Telugu, Noto Sans Telugu, Mandali, Peddana అనే 5 స్వంత SIL OFL 1.1 WOFF2 ఫాంట్లతో కాన్వాస్‌పై నేరుగా రెండర్ అవుతాయి.',
    aEn: 'All text is normalized to Unicode NFC (preserving ZWJ/ZWNJ), wrapped cleanly on akshara boundaries using Intl.Segmenter conjunct protection, and rendered on HTML5 Canvas with 5 self-hosted SIL OFL 1.1 Telugu fonts (Ramabhadra, Anek Telugu, Noto Sans Telugu, Mandali, Peddana).',
  },
  {
    id: 'faq-offline-bible',
    qTe: '66 పుస్తకాల తెలుగు బైబిల్ ఇంటర్నెట్ లేకపోయినా పనిచేస్తుందా?',
    qEn: 'Does the 66-book IRV Telugu Bible work offline?',
    aTe: 'అవును. PWA క్యాషింగ్ ద్వారా ఆదికాండము నుండి ప్రకటన వరకు మొత్తం 66 IRV తెలుగు పుస్తకాలు, KJV ఇంగ్లీష్ పుస్తకాలు మరియు క్యూరేటెడ్ వాక్యాలు మీ బ్రౌజర్‌లో ఆఫ్‌లైన్‌లోనూ లోడ్ అవుతాయి.',
    aEn: 'Yes. Once cached as an offline PWA, all 66 IRV Telugu books (CC BY-SA 4.0) and English KJV chapters load locally from your device, searchable in Telugu, English, or Tenglish (e.g. "yohanu 3:16").',
  },
  {
    id: 'faq-free',
    qTe: 'ఈ పోస్టర్ స్టూడియో నిజంగా ఉచితమేనా? వాటర్‌మార్క్ లేదా ప్రకటనలు ఉంటాయా?',
    qEn: 'Is it truly ₹0 free forever with zero watermarks or ads?',
    aTe: '100% ఉచితం. ఎగుమతి చేసిన PNG/JPEG పోస్టర్లపై ఎటువంటి బలవంతపు వాటర్‌మార్క్‌లు, ప్రకటనలు, పేవాల్‌లు లేదా అంతర్జాతీయ విరాళాల లింకులు ఉండవు.',
    aEn: 'Yes—100% free forever for churches and fellowships. Exports include zero forced watermarks, zero ad banners, zero paywalls, and zero external donation links (FCRA-safe).',
  },
  {
    id: 'faq-privacy',
    qTe: 'మా చర్చి లోగో & పాస్టర్ ఫోటోలు మీ సర్వర్‌లోకి అప్‌లోడ్ అవుతాయా?',
    qEn: 'Are my church logo, pastor photo, and drafts uploaded to any server?',
    aTe: 'లేదు. "నా సంఘం బ్రాండ్" వివరాలు, లోగో, ఫోటో మరియు సేవ్ చేసిన డ్రాఫ్ట్‌లు అన్నీ మీ ఫోన్ లేదా కంప్యూటర్ బ్రౌజర్ IndexedDB లోనే భద్రపరచబడతాయి; కావాలంటే JSON బ్యాకప్ తీసుకోవచ్చు.',
    aEn: 'Never. Your saved church brand, logo, pastor portrait, and drafts remain strictly inside your local browser IndexedDB with optional offline JSON backup export and restore.',
  },
  {
    id: 'faq-memorial',
    qTe: 'సంతాప ప్రకటన పోస్టర్‌లో ప్రచార వాక్యాలు రాకుండా ఎలా నియంత్రించబడుతుంది?',
    qEn: 'How does the Memorial layout preserve dignity and avoid promo text?',
    aTe: 'సంతాప ప్రకటన ఎంచుకున్నప్పుడు గౌరవప్రదమైన స్లేట్ రంగు వర్తించబడుతుంది, ఫుటర్ క్రెడిట్ ఆటోమేటిక్‌గా ఆపివేయబడుతుంది మరియు వాట్సాప్ క్యాప్షన్‌లో కూడా ఎలాంటి ప్రచార లింకులు ఉండవు.',
    aEn: 'Selecting the memorial template automatically enforces the Dignified Slate palette, turns off the footer studio credit by default, and keeps generated WhatsApp captions completely promo-free.',
  },
  {
    id: 'faq-ab-concept',
    qTe: 'A/B పోస్టర్ పోలిక & త్వరిత ఆలోచనలు ఎలా పనిచేస్తాయి?',
    qEn: 'How do A/B Comparison Studio and Quick Ideas work?',
    aTe: 'మీ కూడిక ఆలోచనను టైప్ చేసి లేదా మాట్లాడితే 32 నియమాలతో తగిన టెంప్లేట్, వాక్యం, బ్యాక్‌గ్రౌండ్ & ఆప్షన్ A/B డిజైన్లు వెంటనే సిద్ధమవుతాయి; పక్కపక్కనే పోల్చి ఉత్తమమైనదాన్ని ఎంచుకోవచ్చు.',
    aEn: 'Type or speak any service idea across 32 built-in rules or 12 quick presets—paired with 12 seasonal calendar windows—to auto-generate Option A and Option B variants for side-by-side comparison.',
  },
];

function openExternalUrlSafe(url: string): void {
  if (typeof document === 'undefined' || !document.body) return;
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
  }
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof Error && error.name === 'AbortError') ||
    (typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      (error as { name?: unknown }).name === 'AbortError')
  );
}

export function StudioAeoGrowthSection({
  uiLang,
  t,
  activeConfig,
}: StudioAeoGrowthSectionProps) {
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);
  const [captionStatus, setCaptionStatus] = useState<string | null>(null);

  const shareUrl = useMemo(() => resolveStudioShareUrl(), []);
  const pastorInviteText = useMemo(
    () => buildPastorInviteText(uiLang, shareUrl),
    [uiLang, shareUrl],
  );
  const whatsAppInviteUrl = useMemo(
    () => buildWhatsAppInviteUrl(pastorInviteText),
    [pastorInviteText],
  );
  const eventCaption = useMemo(
    () => buildPosterWhatsAppCaption(activeConfig, uiLang),
    [activeConfig, uiLang],
  );

  const isMemorial = activeConfig.templateId === 'condolence-memorial';

  const handleInvitePastors = async () => {
    setInviteStatus(null);
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share({
          title: t(
            'తెలుగు చర్చి పోస్టర్ స్టూడియో',
            'Telugu Church Poster Studio',
          ),
          text: pastorInviteText,
          url: shareUrl,
        });
        setInviteStatus(
          t(
            'తోటి పాస్టర్లకు స్టూడియో ఆహ్వానం పంపబడింది!',
            'Studio invitation shared with fellow pastors!',
          ),
        );
        return;
      } catch (error: unknown) {
        if (isAbortError(error)) {
          setInviteStatus(t('ఆహ్వాన షేర్ రద్దు చేయబడింది.', 'Invite share cancelled.'));
          return;
        }
        // Fall through to WhatsApp link / clipboard
      }
    }

    openExternalUrlSafe(whatsAppInviteUrl);
    const copied = await copyTextToClipboard(pastorInviteText);
    setInviteStatus(
      copied
        ? t(
            'వాట్సాప్ ఆహ్వాన లింక్ తెరవబడింది మరియు సందేశం కాపీ అయింది!',
            'Opened WhatsApp invite & copied invitation text!',
          )
        : t('వాట్సాప్ ఆహ్వాన లింక్ తెరవబడింది!', 'Opened WhatsApp invite link!'),
    );
  };

  const handleCopyInvite = async () => {
    setInviteStatus(null);
    const copied = await copyTextToClipboard(pastorInviteText);
    setInviteStatus(
      copied
        ? t(
            'స్టూడియో ఆహ్వానం క్లిప్‌బోర్డ్‌లోకి కాపీ అయింది!',
            'Studio invite copied to clipboard!',
          )
        : t(
            'కాపీ చేయలేకపోయాము. దయచేసి పై సందేశాన్ని సెలెక్ట్ చేసి కాపీ చేయండి.',
            'Clipboard unavailable. Please select and copy the message above.',
          ),
    );
  };

  const handleCopyCaption = async () => {
    setCaptionStatus(null);
    const copied = await copyTextToClipboard(eventCaption);
    setCaptionStatus(
      copied
        ? t(
            'వాట్సాప్ క్యాప్షన్ క్లిప్‌బోర్డ్‌లోకి కాపీ అయింది!',
            'WhatsApp caption copied to clipboard!',
          )
        : t(
            'కాపీ చేయలేకపోయాము. దయచేసి క్యాప్షన్‌ను సెలెక్ట్ చేసి కాపీ చేయండి.',
            'Clipboard unavailable. Please select and copy the caption above.',
          ),
    );
  };

  return (
    <section
      id="studio-guide-and-community"
      aria-labelledby="aeo-guide-heading"
      className="mt-8 space-y-6 border-t border-stone-200 pt-6 dark:border-slate-700"
    >
      {/* 1. Concise Direct Answer Box (AEO 40-60 word core summary) */}
      <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-stone-50 p-4 shadow-xs sm:p-5 dark:border-amber-500/35 dark:from-slate-800/90 dark:via-slate-900 dark:to-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#102447] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-300 dark:bg-amber-400 dark:text-[#102447]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{t('త్వరిత పరిచయం', 'Quick Answer')}</span>
          </span>
          <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            {t('₹0 ఎప్పటికీ ఉచితం • వాటర్‌మార్క్ లేదు', '₹0 Free Forever • Zero Watermarks')}
          </span>
        </div>

        <h2
          id="aeo-guide-heading"
          className="font-telugu-ui mt-2 text-base font-bold text-[#102447] sm:text-lg dark:text-amber-200"
        >
          {t(
            'తెలుగు చర్చి పోస్టర్ స్టూడియో అంటే ఏమిటి?',
            'What is Telugu Church Poster Studio?',
          )}
        </h2>

        {uiLang === 'te' ? (
          <p className="font-telugu-ui mt-1.5 text-sm leading-relaxed text-stone-700 dark:text-slate-300">
            తెలుగు చర్చి పోస్టర్ స్టూడియో అనేది ఆంధ్రప్రదేశ్, తెలంగాణ మరియు ప్రపంచవ్యాప్తంగా ఉన్న
            తెలుగు పాస్టర్లు, సంఘ మీడియా సహోదరుల కోసం రూపొందించబడిన ఉచిత, ఆఫ్‌లైన్-సిద్ధ వెబ్ యాప్
            (PWA). స్వచ్ఛమైన తెలుగు యూనికోడ్ ఫాంట్లు, 66 పుస్తకాల IRV బైబిల్ వాక్యాలు, ఫోనెటిక్ &amp;
            వాయిస్ టైపింగ్‌తో వాటర్‌మార్క్ &amp; ప్రకటనలు లేని 9:16 వాట్సాప్ పోస్టర్లను సెకన్లలో తయారు
            చేయండి.
          </p>
        ) : (
          <p className="mt-1.5 text-sm leading-relaxed text-stone-700 dark:text-slate-300">
            Telugu Church Poster Studio is a free, offline-ready Progressive Web App built for
            Telugu pastors and church media volunteers across Andhra Pradesh, Telangana, and the
            global diaspora. Create crisp 9:16 WhatsApp Status and group posters with authentic
            Telugu Unicode shaping, built-in 66-book IRV Bible verses, voice/phonetic typing, and
            zero watermarks or ads.
          </p>
        )}
      </div>

      {/* 2. Compact 3-Step How-To Cards */}
      <div>
        <h3 className="font-telugu-ui mb-3 text-sm font-bold text-stone-900 sm:text-base dark:text-slate-100">
          {t(
            '3 సులభ దశల్లో వాట్సాప్ పోస్టర్ తయారీ విధానం',
            'How to Create a Telugu Church Poster in 3 Steps',
          )}
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {HOW_TO_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#102447] text-xs font-bold text-amber-300 dark:bg-amber-400 dark:text-[#102447]">
                {item.step}
              </span>
              <h4 className="font-telugu-ui mt-2.5 text-sm font-bold text-stone-900 dark:text-slate-100">
                {t(item.titleTe, item.titleEn)}
              </h4>
              <p className="font-telugu-ui mt-1 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                {t(item.bodyTe, item.bodyEn)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Truthful Feature Comparison Table */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="border-b border-stone-200 bg-stone-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/80">
          <h3 className="font-telugu-ui text-sm font-bold text-[#102447] sm:text-base dark:text-amber-200">
            {t(
              'తెలుగు చర్చి పోస్టర్ స్టూడియో vs సాధారణ డిజైన్ యాప్‌లు',
              'Studio vs Generic Design Apps',
            )}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/70 text-stone-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200">
                <th scope="col" className="font-telugu-ui px-4 py-2.5 font-bold">
                  {t('ఫీచర్', 'Feature')}
                </th>
                <th scope="col" className="font-telugu-ui bg-emerald-50/70 px-4 py-2.5 font-bold text-emerald-950 dark:bg-emerald-950/45 dark:text-emerald-200">
                  {t('తెలుగు చర్చి పోస్టర్ స్టూడియో', 'Telugu Church Poster Studio')}
                </th>
                <th scope="col" className="font-telugu-ui px-4 py-2.5 font-bold text-stone-600 dark:text-slate-400">
                  {t('సాధారణ డిజైన్ యాప్‌లు', 'Generic Design Apps')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.featureEn} className="align-top">
                  <th
                    scope="row"
                    className="font-telugu-ui px-4 py-2.5 font-semibold text-stone-900 dark:text-slate-100"
                  >
                    {t(row.featureTe, row.featureEn)}
                  </th>
                  <td className="font-telugu-ui bg-emerald-50/40 px-4 py-2.5 font-medium text-emerald-950 dark:bg-emerald-950/25 dark:text-emerald-200">
                    <span className="inline-flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                      <span>{t(row.studioTe, row.studioEn)}</span>
                    </span>
                  </td>
                  <td className="font-telugu-ui px-4 py-2.5 text-stone-600 dark:text-slate-400">
                    {t(row.genericTe, row.genericEn)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Church-to-Church WhatsApp GTM Viral Card & 1-Tap Event Caption */}
      <div className="rounded-2xl border border-amber-300 bg-gradient-to-br from-[#102447] via-[#132c57] to-[#0a1830] p-4 text-white shadow-sm sm:p-5 dark:border-amber-500/45 dark:from-slate-900 dark:via-[#0f2344] dark:to-slate-950">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Left: Pastor-to-Pastor Viral Invite */}
          <div className="flex flex-col justify-between rounded-xl border border-amber-300/35 bg-white/5 p-3.5 sm:p-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-300">
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-telugu-ui">
                  {t('సంఘం నుండి సంఘానికి షేర్ చేయండి', 'Church-to-Church WhatsApp Invite')}
                </span>
              </div>
              <h3 className="font-telugu-ui mt-1 text-base font-bold text-white">
                {t(
                  'తోటి పాస్టర్లు & చర్చి మీడియా సహోదరులను ఆహ్వానించండి',
                  'Help Fellow Pastors & Church Media Volunteers',
                )}
              </h3>
              <pre className="font-telugu-ui mt-2.5 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/15 bg-black/25 p-2.5 text-[11px] leading-relaxed text-stone-100">
                {pastorInviteText}
              </pre>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => void handleInvitePastors()}
                aria-label={t(
                  'తోటి పాస్టర్లను వాట్సాప్‌లో ఆహ్వానించండి',
                  'Invite Fellow Pastors on WhatsApp',
                )}
                className="font-telugu-ui inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-[#102447] transition hover:bg-amber-300"
              >
                <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {t(
                    'తోటి పాస్టర్లను ఆహ్వానించండి',
                    'Invite Fellow Pastors on WhatsApp',
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyInvite()}
                className="font-telugu-ui inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('స్టూడియో ఆహ్వానం కాపీ', 'Copy Studio Invite')}</span>
              </button>
            </div>

            {inviteStatus && (
              <p
                role="status"
                aria-live="polite"
                className="font-telugu-ui mt-2 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-400/40"
              >
                {inviteStatus}
              </p>
            )}
          </div>

          {/* Right: 1-Tap Event WhatsApp Caption */}
          <div className="flex flex-col justify-between rounded-xl border border-white/20 bg-white/5 p-3.5 sm:p-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-300">
                  <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-telugu-ui">
                    {t('1-ట్యాప్ ఈవెంట్ వాట్సాప్ క్యాప్షన్', '1-Tap Event WhatsApp Caption')}
                  </span>
                </div>
                {isMemorial && (
                  <span className="font-telugu-ui inline-flex items-center gap-1 rounded-full bg-slate-200/15 px-2 py-0.5 text-[10px] font-semibold text-slate-200 ring-1 ring-slate-300/30">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {t('గౌరవ మోడ్ • ప్రచార లింకులు లేవు', 'Dignified Mode • Zero promo links')}
                    </span>
                  </span>
                )}
              </div>

              <h3 className="font-telugu-ui mt-1 text-base font-bold text-white">
                {t(
                  'మీ ప్రస్తుత పోస్టర్‌తో పాటు పంపే వాట్సాప్ టెక్స్ట్',
                  'Ready Text Caption for Your Active Poster',
                )}
              </h3>
              <pre className="font-telugu-ui mt-2.5 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/15 bg-black/25 p-2.5 text-[11px] leading-relaxed text-stone-100">
                {eventCaption}
              </pre>
            </div>

            <div className="mt-3">
              <button
                type="button"
                onClick={() => void handleCopyCaption()}
                className="font-telugu-ui inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
              >
                <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('వాట్సాప్ క్యాప్షన్ కాపీ', 'Copy WhatsApp Caption')}</span>
              </button>

              {captionStatus && (
                <p
                  role="status"
                  aria-live="polite"
                  className="font-telugu-ui mt-2 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-400/40"
                >
                  {captionStatus}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Collapsible Bilingual AEO FAQ Accordion */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#102447] dark:text-amber-300" aria-hidden="true" />
          <h3 className="font-telugu-ui text-sm font-bold text-stone-900 sm:text-base dark:text-slate-100">
            {t('తరచుగా అడిగే ప్రశ్నలు (FAQ)', 'Frequently Asked Questions')}
          </h3>
        </div>

        <div className="divide-y divide-stone-200 dark:divide-slate-700">
          {FAQ_ITEMS.map((faq) => (
            <details key={faq.id} className="group py-2.5 first:pt-0 last:pb-0">
              <summary className="font-telugu-ui flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-xs font-bold text-stone-900 transition hover:text-[#102447] sm:text-sm dark:text-slate-100 dark:hover:text-amber-300 [&::-webkit-details-marker]:hidden">
                <span>{t(faq.qTe, faq.qEn)}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-stone-500 transition-transform group-open:rotate-180 dark:text-slate-400"
                  aria-hidden="true"
                />
              </summary>
              <p className="font-telugu-ui mt-1.5 pr-6 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                {t(faq.aTe, faq.aEn)}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
