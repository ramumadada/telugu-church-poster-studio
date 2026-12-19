export interface SocialProfileLink {
  id: 'instagram' | 'youtube' | 'linkedin' | 'x';
  label: string;
  handle: string;
  url: string;
  ariaLabel: string;
}

export const OWNER_INFO = {
  companyName: 'Digital Flumbra',
  slogan: 'Building brands',
  foundedDate: '2026-07-11',
  foundedDisplayTe: 'జూలై 11, 2026',
  foundedDisplayEn: 'July 11, 2026',
  founderName: 'Ramu Madadha',
  founderRole: 'Founder & Strategy',
  founderLinkedInUrl: 'https://www.linkedin.com/in/ramumadadha/',
  websiteUrl: 'https://digitalflumbra.netlify.app/',
  contactPageUrl: 'https://digitalflumbra.netlify.app/#contact',
  email: 'digitalflumbra@gmail.com',
  emailHref: 'mailto:digitalflumbra@gmail.com',
  phoneDisplay: '+91 62815 42107',
  phoneHref: 'tel:+916281542107',
  whatsappDisplay: '+91 77290 73663',
  whatsappHref: 'https://wa.me/917729073663',
  facebookMessengerUrl: 'https://www.facebook.com/messages/t/61591630150224/',
  addressSingleLine:
    '5-104, Yallayyapeta, Thondangi Mandal, Kakinada, Andhra Pradesh, India - 533408',
  descriptionTe:
    'ఈ తెలుగు చర్చి పోస్టర్ స్టూడియోను కాకినాడకు చెందిన Digital Flumbra (సోషల్ మీడియా, SEO & వెబ్ డెవలప్‌మెంట్ ఏజెన్సీ) నిర్మించి, ఉచితంగా నిర్వహిస్తోంది.',
  descriptionEn:
    'Built and maintained free of charge for Telugu churches by Digital Flumbra — a social media, SEO, and web development agency based in Kakinada, Andhra Pradesh, India.',
  copyrightYear: 2026,
  copyrightText: '© 2026 Digital Flumbra. All rights reserved.',
  socialLinks: [
    {
      id: 'instagram',
      label: 'Instagram',
      handle: '@digital_flumbra',
      url: 'https://www.instagram.com/digital_flumbra',
      ariaLabel: 'Digital Flumbra on Instagram (@digital_flumbra)',
    },
    {
      id: 'youtube',
      label: 'YouTube',
      handle: '@DigitalFlumbra',
      url: 'https://youtube.com/@DigitalFlumbra',
      ariaLabel: 'Digital Flumbra on YouTube (@DigitalFlumbra)',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      handle: 'company/digital-flumbra',
      url: 'https://www.linkedin.com/company/digital-flumbra',
      ariaLabel: 'Digital Flumbra on LinkedIn',
    },
    {
      id: 'x',
      label: 'X',
      handle: '@digitalflumbra',
      url: 'https://x.com/digitalflumbra',
      ariaLabel: 'Digital Flumbra on X (@digitalflumbra)',
    },
  ] as readonly SocialProfileLink[],
} as const;
